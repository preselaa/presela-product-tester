// Every Claude call goes through here: hold the worst-case cost first, then record the real cost.
export const HAIKU = 'claude-haiku-5-5', SONNET = 'claude-sonnet-5-6';
// $ per million tokens: [input, output]. Haiku costs 5x more on prompts over 100k tokens.
const RATE = { [HAIKU]: (t) => (t > 100000 ? [0.5, 2.5] : [0.1, 0.5]), [SONNET]: () => [2, 10] };
export const cost = (model, i, o) => { const [a, b] = RATE[model](i); return (i * a + o * b) / 1e6; };

export async function ask(db, { product, purpose, model, system, content, schema, maxTokens = 4000 }) {
  const key = Deno.env.get('ANTHROPIC_API_KEY'); if (!key) throw new Error('Your Claude key is missing in Supabase secrets.');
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
    throw new Error(r.status === 401 ? 'Claude did not accept your key. Check ANTHROPIC_API_KEY in Supabase.' : r.status === 429 || r.status >= 500 ? 'Claude is busy. Try again in a minute.' : /credit|billing/i.test(e?.error?.message || '') ? 'Your Claude account has no credits left.' : `Claude could not do this: ${String(e?.error?.message || r.status).slice(0, 200)}`);
  }
  const d = await r.json(), u = d.usage || {}, i = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), o = u.output_tokens || 0;
  await settle(cost(model, i, o), i, o);
  if (d.stop_reason === 'max_tokens') throw new Error('Claude ran out of room. Try again.');
  if (d.stop_reason === 'refusal') throw new Error('Claude would not write this one.');
  try { return JSON.parse(d.content.filter((c) => c.type === 'text').map((c) => c.text).join('')); } catch { throw new Error('Claude sent a broken answer. Try again.'); }
}
export const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const list = (items) => ({ type: 'array', items });
export const str = { type: 'string' }, bool = { type: 'boolean' }, int = { type: 'integer' }, maybe = { anyOf: [{ type: 'number' }, { type: 'null' }] };
export { PROMPTS } from './prompts.js';
