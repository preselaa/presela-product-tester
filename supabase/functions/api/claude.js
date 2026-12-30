// Every Claude call goes through here: hold the worst-case cost first, then record the real cost.
export const HAIKU = 'claude-haiku-5-5', SONNET = 'claude-sonnet-5-6';
// $ per million tokens: [input, output]. Haiku costs 5x more on prompts over 100k tokens.
const RATE = { [HAIKU]: (t) => (t > 100000 ? [0.5, 2.5] : [0.1, 0.5]), [SONNET]: () => [2, 10] };
export const cost = (model, i, o) => { const [a, b] = RATE[model](i); return (i * a + o * b) / 1e6; };

// Fixes common paste mistakes: spaces, quotes, line breaks, or NAME=value.
const myKey = () => (Deno.env.get('ANTHROPIC_API_KEY') || '').replace(/^\s*ANTHROPIC_API_KEY\s*[=:]/i, '').replace(/[^A-Za-z0-9_-]/g, '');
/** Really tries the key (free). Returns 'ok' or what is wrong with it, never the key. */
export async function keyCheck() {
  const k = myKey(); if (!k) return 'missing';
  if (!k.startsWith('sk-ant-')) return 'What is saved is not a Claude key. A Claude key starts with sk-ant-. Make a new one and paste it again.';
  if (k.startsWith('sk-ant-admin')) return 'That is an admin key. Make a normal API key instead.';
  if (k.startsWith('sk-ant-oat')) return 'That is a login token, not an API key. Make an API key instead.';
  try { const r = await fetch('https://api.anthropic.com/v1/models?limit=1', { headers: { 'x-api-key': k, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(10000) }); await r.body?.cancel();
    return r.ok ? 'ok' : r.status === 401 ? 'Claude says this key is wrong. It may be cut off, turned off or deleted. Make a new one and paste the whole thing.' : r.status === 403 ? 'Claude says this key is not allowed to do this.' : 'ok'; } catch { return 'ok'; }
}

const fail = (msg, again) => Object.assign(new Error(msg), { again });
/** Asks once more by itself when Claude is busy, sends half an answer, or runs out of room (with more room). So one hiccup never stops a whole page. */
export async function ask(db, job) {
  let room = job.maxTokens || 4000; for (let tries = 0; ; tries++) try { return await askOnce(db, { ...job, maxTokens: room }); } catch (e) { if (!e.again || tries >= 2) throw e; console.error('trying again', job.purpose, e.message); if (e.again === 'room') room = Math.min(room * 3, 20000); else if (e.again === 'busy') await new Promise((r) => setTimeout(r, globalThis.ptQuick ? 1 : 6000 * (tries + 1))); }
}
async function askOnce(db, { product, purpose, model, system, content, schema, maxTokens = 4000 }) {
  const key = myKey(); if (!key) throw new Error('Your Claude key is missing in Supabase secrets.');
  const parts = typeof content === 'string' ? [{ type: 'text', text: content }] : content;
  const guess = Math.ceil((system.length + JSON.stringify(schema).length + parts.reduce((a, p) => a + (p.text?.length || 0), 0)) / 2.5) + parts.filter((p) => p.type === 'image').length * 5000 + 500;
  const { data: hold, error } = await db.rpc('reserve_ai', { p_product: product, p_purpose: purpose, p_model: model, p_max: cost(model, guess, maxTokens) });
  if (error) throw new Error(error.message.replace(/^.*?CAP: /, '') + (error.message.includes('CAP:') ? ' Raise it in Settings or wait until tomorrow.' : ''));
  const settle = (c, i = 0, o = 0) => db.from('ai_usage').update({ cost_usd: c, input_tokens: i, output_tokens: o, settled: true }).eq('id', hold);
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: AbortSignal.timeout(120000),
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: parts }], output_config: { format: { type: 'json_schema', schema } } }) });
  if (!r.ok) {
    const e = await r.json().catch(() => ({})); await settle(0); console.error('claude', r.status, e?.error?.type, e?.error?.message);
    throw fail(r.status === 401 ? 'Claude did not accept your key. Check ANTHROPIC_API_KEY in Supabase.' : r.status === 429 || r.status >= 500 ? 'Claude is busy. Try again in a minute.' : /credit|billing/i.test(e?.error?.message || '') ? 'Your Claude account has no credits left.' : `Claude could not do this: ${String(e?.error?.message || r.status).slice(0, 200)}`, (r.status === 429 || r.status >= 500) && 'busy');
  }
  const d = await r.json(), u = d.usage || {}, i = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), o = u.output_tokens || 0;
  await settle(cost(model, i, o), i, o);
  if (d.stop_reason === 'max_tokens') throw fail('Claude ran out of room. Try again.', 'room');
  if (d.stop_reason === 'refusal') throw new Error('Claude would not write this one.');
  try { return JSON.parse(d.content.filter((c) => c.type === 'text').map((c) => c.text).join('')); } catch { throw fail('Claude sent a broken answer. Try again.', 'broken'); }
}
/** Lets Claude search the web. Gives back its notes and every page the search really returned, so a link can never be made up. */
export async function search(db, { product, purpose, system, content, uses = 4, blocked = [] }) {
  const key = myKey(); if (!key) throw new Error('Your Claude key is missing in Supabase secrets.');
  const { data: hold, error } = await db.rpc('reserve_ai', { p_product: product, p_purpose: purpose, p_model: HAIKU, p_max: cost(HAIKU, 150000, 4000) + uses * 0.01 });
  if (error) throw new Error(error.message.replace(/^.*?CAP: /, ''));
  const messages = [{ role: 'user', content }], out = { text: '', results: [] }; let i = 0, o = 0, n = 0, usd = 0;
  const settle = () => db.from('ai_usage').update({ cost_usd: usd + n * 0.01, input_tokens: i, output_tokens: o, settled: true }).eq('id', hold);
  try {
    for (let turn = 0; turn < 3; turn++) {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: AbortSignal.timeout(100000), headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: HAIKU, max_tokens: 4000, system, messages, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: uses, blocked_domains: blocked, user_location: { type: 'approximate', country: 'US' } }] }) });
      if (!r.ok) { const e = await r.json().catch(() => ({})); console.error('search', r.status, e?.error?.message); throw new Error(/not enabled/i.test(e?.error?.message || '') ? 'Web search is turned off in your Claude account.' : 'The web search did not work.'); }
      const d = await r.json(), u = d.usage || {}, a = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), b = u.output_tokens || 0; i += a; o += b; usd += cost(HAIKU, a, b); n += u.server_tool_use?.web_search_requests || 0;
      for (const c of d.content || []) if (c.type === 'text') out.text += c.text; else if (c.type === 'web_search_tool_result' && Array.isArray(c.content)) for (const x of c.content) if (/^https:/.test(x.url || '') && !out.results.some((y) => y.url === x.url)) out.results.push({ url: x.url, title: String(x.title || '').slice(0, 200) });
      if (d.stop_reason !== 'pause_turn') break; messages.push({ role: 'assistant', content: d.content });
    }
  } finally { await settle(); }
  return out;
}
export const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const list = (items) => ({ type: 'array', items });
export const str = { type: 'string' }, bool = { type: 'boolean' }, int = { type: 'integer' }, maybe = { anyOf: [{ type: 'number' }, { type: 'null' }] };
export { PROMPTS } from './prompts.js';
