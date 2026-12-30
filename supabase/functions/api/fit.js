// Any template can be copied, even one made for another product. This finds the parts that still talk about that product,
// has Claude rewrite them for the new one (same design, new words and photos), and takes out the parts that can't be used.
const STORE = new Set(['universal-pro', 'valentine', 'store']); // these have no other product's words in them
export const needsFit = (page, base) => !!base && !STORE.has(base) && page?.fit?.look !== base;
const TOKEN = /<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>|<!--[\s\S]*?-->|\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}|<[^>]+>/gi;
const NOT_WORDS = /color|colour|font|size|width|height|align|preset|position|icon|link|url|image|video|handle|class|padding|radius|background|direction|ratio|^type|^id$|^count$|^alt/i;
const plain = (v) => String(v).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wordy = (k, v) => typeof v === 'string' && !NOT_WORDS.test(k) && !/^(shopify:|https?:|\/|#|t:)|\{[{%]/.test(v.trim()) && /[a-z]{2}/i.test(plain(v)) && (/\s/.test(plain(v)) || /^[A-Z]/.test(plain(v)));
/** The words between the tags of a custom part, in order. */
const pieces = (html) => { const out = []; let at = 0; for (const m of [...String(html).matchAll(TOKEN), null]) { const end = m ? m.index : html.length, t = html.slice(at, end); if (/[a-z]{2}/i.test(t.replace(/&\w+;/g, ''))) out.push({ from: at, to: end, text: t }); at = m ? end + m[0].length : end; } return out; };
const IMG = /<img\b[^>]*>/gi, get = (o, path) => path.reduce((x, k) => x?.[k], o);

/** What a theme section has written into its own code: other products' words, photos, and starting texts. */
export function readSection(src) {
  let schema = {}; try { schema = JSON.parse((String(src).match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema/) || [])[1]); } catch { /* no settings */ }
  const code = String(src).replace(/\{%-?\s*schema[\s\S]*$/, ''), body = code.replace(/\{%-?\s*(stylesheet|javascript|style|comment)\s*-?%\}[\s\S]*?\{%-?\s*end\1\s*-?%\}/g, ' ');
  const words = pieces(body).map((x) => x.text.trim()).filter((x) => x.length > 6 && !/[{}=]/.test(x)).length, own = (code.match(/'[^']+\.(?:jpe?g|png|webp|gif|mp4)'/gi) || []).length;
  const defaults = (l) => Object.fromEntries((l || []).filter((x) => x.id && wordy(x.id, x.default)).map((x) => [x.id, x.default]));
  return { fixed: words > 8 || own > 0, defaults: defaults(schema.settings), blocks: Object.fromEntries((schema.blocks || []).map((b) => [b.type, defaults(b.settings)])) };
}
/** Which section files have to be read before the parts can be listed. */
export const sectionFiles = (t) => [...new Set((t.order || []).filter((k) => !k.startsWith('pt_')).map((k) => t.sections[k]?.type).filter((x) => x && !/^(section|custom-liquid|product-information|main-product|presela-product-faq|presela-compare)$/.test(x)))].slice(0, 20);

/** Lists every part of a built page that is not ours: { path, texts, pics, video, stay }. gone = parts that can never be used for another product. */
export function listParts(t, read = {}) {
  const units = [], gone = [];
  const scan = (node, path, u, starts = {}) => {
    for (const [k, v] of Object.entries(node.settings || {})) { const at = [...path, 'settings', k];
      if (k === 'custom_liquid') { pieces(v).forEach((p, i) => u.texts.push({ at, i, was: p.text })); (v.match(IMG) || []).forEach((was, i) => u.pics.push({ at, i })); if (/<video|<iframe/i.test(v)) u.video = true; }
      else if (typeof v === 'string' && /^shopify:\/\/shop_images\//.test(v)) u.pics.push({ at }); else if (typeof v === 'string' && /^(shopify:\/\/files\/videos|gid:\/\/shopify\/Video)/.test(v)) u.video = true; else if (/product|collection/.test(k) && typeof v === 'string' && v && !/\s/.test(v) && node.type !== 'product-information') u.video = true;
      else if (wordy(k, v)) u.texts.push({ at, was: v }); }
    for (const [k, v] of Object.entries(starts)) if (v !== true && node.settings?.[k] === undefined) u.texts.push({ at: [...path, 'settings', k], was: null, start: v });
    for (const k of node.block_order || Object.keys(node.blocks || {})) scan(node.blocks[k], [...path, 'blocks', k], u);
  };
  const add = (node, path, starts, stay = false, skip = null) => { const u = { path, name: node.name && !/^t:/.test(node.name) ? node.name : node.type, texts: [], pics: [], video: false, stay }; scan(node, path, u, starts); if (skip) u.texts = u.texts.filter((x) => !skip.test(x.at.at(-1))); if (stay && !starts?.head) u.pics = []; if (u.texts.length || u.pics.length || (u.video && !stay)) units.push(u); };
  const own = (html) => /Low Stock Notice|presela-plush-flash|trustpilot|data-pt-|pt-hook/i.test(html || ''); // the store's own notices always stay as they are
  const theirs = (b) => b.type === 'custom-liquid' && /verified (buyer|customer)|take theirs|customer reviews|ps-ugc/i.test(b.settings?.custom_liquid || '') && !own(b.settings.custom_liquid) && !/^\s*<style[\s\S]*<\/style>\s*$/.test(b.settings.custom_liquid); // reviews and photos from another product's buyers
  const info = (node, path) => { for (const k of node.block_order || Object.keys(node.blocks || {})) { const b = node.blocks[k], at = [...path, 'blocks', k]; if (k.startsWith('pt_') || own(b.settings?.custom_liquid) || /^(presela-quick-reviews|presela-customer-reviews|price|variant-picker|payment-icons|product-inventory)$/.test(b.type)) continue; if (theirs(b)) gone.push(at); else if (b.type === 'group') info(b, at); else if (b.type === 'text' && /product\.title/.test(b.settings?.text || '')) continue; else add(b, at, {}, /^(buy-buttons|presela-product-dropdowns|presela-hourly-purchases)$/.test(b.type) || /ps-pdp-video/.test(b.settings?.custom_liquid || ''), /^presela_pitch|^answer_1$/); } };
  for (const k of t.order || []) { const s = t.sections[k], path = ['sections', k]; if (!s || k.startsWith('pt_') || s.disabled) continue;
    if (s.type === 'product-information') { for (const b of Object.keys(s.blocks || {})) if (s.blocks[b].type === '_product-details') info(s.blocks[b], [...path, 'blocks', b]); continue; }
    if (/recommend/.test(s.type)) continue;
    if (JSON.stringify(s).includes('"presela-customer-reviews"')) { for (const b of Object.keys(s.blocks || {})) { const at = [...path, 'blocks', b]; if (s.blocks[b].type === 'presela-customer-reviews') add({ ...s.blocks[b], blocks: {}, block_order: [] }, at, {}, true, /^summary_text$/); else if (theirs(s.blocks[b])) gone.push(at); } continue; }
    if (/^presela-(product-faq|compare)$/.test(s.type)) { const left = (s.block_order || []).filter((b) => !b.startsWith('pt_')); add({ ...s, blocks: Object.fromEntries(left.map((b) => [b, s.blocks[b]])), block_order: left }, path, {}, true, s.type === 'presela-compare' ? /^(heading|ours|theirs|rows)$/ : null); continue; }
    if (/review|testimonial|tiktok/i.test(s.type) || read[s.type]?.fixed || (theirs(s) && /verified (buyer|customer)|take theirs/i.test(pieces(s.settings.custom_liquid).map((x) => x.text).join(' ')))) { gone.push(path); continue; } // another product's reviews, or words and photos built into the section
    const kids = s.block_order || Object.keys(s.blocks || {}), promise = /money.?back/i.test(JSON.stringify(s)) && /promise|guarantee/i.test(k + JSON.stringify(s).slice(0, 4000));
    if (kids.length && !/^(section|custom-liquid)$/.test(s.type)) { add({ ...s, blocks: {}, block_order: [] }, path, { ...read[s.type]?.defaults, head: true }, !/shopify:\/\/files\/videos|gid:\/\/shopify\/Video/.test(JSON.stringify(s.settings || {}))); for (const b of kids) add(s.blocks[b], [...path, 'blocks', b], read[s.type]?.blocks?.[s.blocks[b].type]); } else add(s, path, read[s.type]?.defaults, promise);
  }
  return { units, gone };
}
/** The list, written out for Claude. */
export const describeParts = (units) => units.map((u, i) => `PART ${i + 1}: ${u.name}${u.stay ? ' (never remove)' : ''}${u.pics.length ? `. Photo spots: ${u.pics.length}` : ''}\n${u.texts.map((x, n) => `[${n + 1}] ${String(x.was ?? x.start).trim().slice(0, 600)}`).join('\n')}`).join('\n\n');

/** Turns Claude's answer into a small list of changes that is saved with the page. */
export function makeFit(look, { units, gone }, answer, pics) {
  const drop = gone.map((path) => ({ path })), texts = [], photos = []; let next = 0;
  units.forEach((u, i) => { const a = answer.parts.find((x) => x.number === i + 1), act = a?.action || (u.stay ? 'keep' : 'remove'); // a part nobody answered for is safer gone
    if (!u.stay && (act === 'remove' || (act === 'rewrite' && u.video) || (act !== 'keep' && u.pics.length && !pics.length))) return drop.push({ path: u.path }); if (act === 'keep' && !(a?.texts || []).length) return;
    for (const x of a?.texts || []) { const w = u.texts[x.number - 1]; if (!w) continue; const was = w.was ?? null, now = String(x.text).replace(/\{[{%]|[%}]\}|<[^>]*>/g, '').trim(), bars = (s) => String(s).split('\n')[0].split('|').length; if (bars(was ?? w.start) !== bars(now) && now) continue; texts.push({ at: w.at, ...(w.i === undefined ? {} : { i: w.i }), was, now, name: u.name }); }
    if (act !== 'keep') u.pics.forEach((w, n) => photos.push({ at: w.at, ...(w.i === undefined ? {} : { i: w.i }), asset_id: (pics[(a?.photos || [])[n] - 1] || pics[next % pics.length]).id }) && next++); });
  return { look, drop, texts, photos };
}

/** Puts the saved changes on a freshly copied template. If your template changed since, that part is left out instead of showing old words. */
export function applyFit(t, fit, { images, title, icons = [] }) {
  const cut = (path) => { const k = path.at(-1), up = get(t, path.slice(0, -2)), box = path.length === 2 ? t.sections : up?.blocks; if (!box?.[k]) return; delete box[k]; if (path.length === 2) t.order = t.order.filter((x) => x !== k); else if (up.block_order) up.block_order = up.block_order.filter((x) => x !== k); };
  const stale = new Set(), partOf = (at) => at.slice(0, at.lastIndexOf('settings')), html = new Map();
  for (const x of fit.texts) { const o = get(t, x.at.slice(0, -1)), k = x.at.at(-1); if (!o) continue;
    if (x.i !== undefined) { const id = JSON.stringify(x.at); if (!html.has(id)) html.set(id, { o, k, list: pieces(o[k]), src: o[k], at: x.at, set: [] }); const h = html.get(id), p = h.list.find((y) => y.text === x.was && !h.set.some((z) => z.p === y)); if (p) h.set.push({ p, now: x.now }); else stale.add(JSON.stringify(partOf(x.at))); }
    else if ((o[k] ?? null) !== x.was) stale.add(JSON.stringify(partOf(x.at))); else o[k] = /^\s*<p/i.test(x.was || '') ? x.now.split(/\n+/).map((l) => `<p>${esc(l)}</p>`).join('') : x.now; }
  for (const h of html.values()) { let s = h.src; for (const { p, now } of h.set.sort((a, b) => b.p.from - a.p.from)) s = s.slice(0, p.from) + p.text.match(/^\s*/)[0] + esc(now) + p.text.match(/\s*$/)[0] + s.slice(p.to); h.o[h.k] = s; }
  const file = (id) => String(images[id] || '').replace(/[^\w. -]/g, ''), spots = new Map();
  for (const x of fit.photos) { const o = get(t, x.at.slice(0, -1)), k = x.at.at(-1); if (!o || !file(x.asset_id)) continue; if (x.i === undefined) { o[k] = `shopify://shop_images/${file(x.asset_id)}`; if (o.alt !== undefined) o.alt = title; } else { const id = JSON.stringify(x.at); if (!spots.has(id)) spots.set(id, { o, k, by: {} }); spots.get(id).by[x.i] = file(x.asset_id); } }
  for (const { o, k, by } of spots.values()) { let i = 0; o[k] = o[k].replace(IMG, (m) => { const f = by[i++]; return f ? m.replace(/\s(?:src|srcset|sizes|alt|data-src)=("[^"]*"|'[^']*')/gi, '').replace(/^<img/i, `<img src="{{ '${f}' | file_img_url: '1200x' }}" alt="${esc(title)}"`) : m; }); }
  for (const d of fit.drop) cut(d.path); for (const p of stale) { const path = JSON.parse(p); if (!/^(buy-buttons|presela-product-dropdowns|presela-product-faq|presela-compare)$/.test(get(t, path)?.type)) cut(path); }
  for (const k of [...t.order]) { const s = t.sections[k]; if (fit.drop.some((d) => d.path.length > 2 && d.path[1] === k) && s.type !== 'product-information' && s.block_order && !s.block_order.length) cut(['sections', k]); }
  // Small drawings built into the old design, like paw prints. They turn into a plain check mark, unless this page picked that icon itself.
  const odd = ['paw', 'cat', 'dog', 'bone', 'fish', 'feather', 'tooth', 'cow', 'power-off'].filter((x) => !icons.includes(x)); t.sections.pt_fit = { type: 'custom-liquid', name: 'Plain icons', settings: { custom_liquid: `<style>${odd.map((x) => `i.fa-${x}::before`).join(',')}{content:"\\f00c"!important}.shopify-section:has(>style:only-child){display:none}</style>` } }; t.order.push('pt_fit');
  for (const at of new Set([...fit.texts, ...fit.photos].map((x) => JSON.stringify(partOf(x.at))))) { const o = get(t, JSON.parse(at))?.settings; for (const k of Object.keys(o || {})) if (o[k] === true && /wave|sound|paw/i.test(k)) o[k] = false; }
  // The template's own story already shows the photos, so ours would only repeat them.
  if (new Set(fit.photos.map((x) => x.at[1])).size && fit.photos.length >= 3) for (const k of [...t.order]) if (/^pt_story_\d+$/.test(k)) cut(['sections', k]);
  return t;
}
/** No other product's price can stay on a button. */
export function cutPrices(t) { const walk = (o) => { for (const [k, v] of Object.entries(o || {})) if (typeof v === 'string' && k !== 'custom_liquid' && !NOT_WORDS.test(k)) o[k] = v.replace(/\s*(?:now )?(?:for |only |just )+\$\d+(?:\.\d\d)?/gi, ''); else if (v && typeof v === 'object') walk(v); }; for (const [k, s] of Object.entries(t.sections)) if (!k.startsWith('pt_')) walk(s); return t; }
