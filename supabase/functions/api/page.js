// Page rules, page checks, and the builder that turns universal-pro into a product's own template.
import { ends95, n } from './calc.js';
// Looks you can start from. The original templates are only ever read, never changed.
export const LOOKS = { 'universal-pro': { name: 'Universal Pro', base: 'universal-pro', tags: [] }, valentine: { name: "Valentine's", base: 'valentine-hug', tags: ['valentines'] },
  // Works on any Shopify theme: copies the store's normal product page and adds plain sections to it.
  store: { name: "Your store's normal page", base: null, tags: [] } };
export const fileFor = (base) => (base ? `templates/product.${base}.json` : 'templates/product.json');
// Any holiday template you add later with one of these names shows up in the picker by itself.
const HOLIDAY = /^universal-(christmas|halloween|easter|mothers-day|fathers-day|july-4th|thanksgiving|black-friday|new-year|spring|summer|fall|winter|holiday)$/;
export const lookFor = (key) => (Object.hasOwn(LOOKS, key) ? LOOKS[key] : HOLIDAY.test(key) ? { name: key.replace('universal-', '').replace(/-/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase()), base: key, tags: [] } : null);
export const holidayKeys = (files) => files.map((f) => (f.match(/^templates\/product\.(.+)\.json$/) || [])[1]).filter((k) => k && HOLIDAY.test(k));
export const MARK = '-pt-';
export const SUFFIX_RE = /^(?:universal-[a-z0-9-]+|valentine|store)-pt-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slug = (s, max = 40) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/, '') || 'product';
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Shopify settings can hold Liquid code. Page text never should, so the braces are taken out.
const clean = (s) => String(s ?? '').replace(/\{[{%]|[%}]\}/g, '').trim();
export const paras = (s) => clean(s).split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${esc(x.trim())}</p>`).join('');
export const days = (s) => (s.delivery_min === s.delivery_max ? `${s.delivery_max}` : `${s.delivery_min}–${s.delivery_max}`);

// These questions always come from your template, so they are the same on every page.
export const STORE_FAQ = /arrive|when will|how fast|ship|deliver|track|return|refund|money.?back|right for me|doesn't love|don't like/i;

export function grade(text) {
  const t = String(text || '').replace(/[^\w\s.!?'-]/g, ' ');
  const sentences = Math.max(1, (t.match(/[.!?]+(\s|$)/g) || []).length);
  const words = t.split(/\s+/).filter((w) => /[a-z]/i.test(w));
  if (words.length < 8) return 0;
  const syl = (w) => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|[^laeiouytd]ed|[^laeiouy]e)$/, (m) => m[0]); return Math.max(1, (w.match(/[aeiouy]{1,2}/g) || []).length); };
  return Math.max(0, Math.round((0.39 * words.length / sentences + 11.8 * words.reduce((a, w) => a + syl(w), 0) / words.length - 15.59) * 10) / 10);
}

export function pageTexts(page) {
  const out = [['Title', page.title], ['Description', page.description], ['Search title', page.seo_title], ['Search text', page.seo_description]];
  (page.sections || []).forEach((s, i) => { out.push([`Picture section ${i + 1} title`, s.heading]); out.push([`Picture section ${i + 1}`, s.body]); });
  (page.faqs || []).forEach((f, i) => { out.push([`Question ${i + 1}`, f.q]); out.push([`Answer ${i + 1}`, f.a]); });
  return out.filter(([, t]) => t && String(t).trim());
}

const FAKE = /\b\d[\d,.]*\s*(?:\+|k\+?|m\+?|thousand|million)?\s*(?:happy |satisfied |verified |real )*(?:customers?|buyers?|people|reviews?|sold|orders|families|homes)\b/i;
const HYPE = /best[- ]?sell|sold out|#\s?1\b|number one|most[- ](?:loved|popular|gifted)|doctor|clinical|fda|cures?\b|guaranteed to|as seen on|only available here|trustpilot|(?:4\.\d|5)[- ]?(?:star|out of 5)/i;
const SPEC = /\b\d+(?:\.\d+)?\s?(?:mm|cm|mah|rpm|lumens?|lm|nm|kpa|psi|db|hz|khz|watts?|volts?|v|w|kg|ml)\b/i;

// Runs in the screen while you type, and again in the engine before anything is sent to Shopify.
export function checkPage(page, { product, assets, settings, permissions }) {
  const out = []; const stop = (where, msg) => out.push({ level: 'stop', where, msg }); const warn = (where, msg) => out.push({ level: 'warn', where, msg });
  if (!page) { stop('Page', 'Write the page first.'); return out; }
  if (!page.title?.trim()) stop('Title', 'Add a title.');
  if (!page.description?.trim()) stop('Description', 'Add a description.');
  const secs = page.sections || [], faqs = page.faqs || [];
  if (secs.length < 1) stop('Picture sections', 'Add at least one.');
  if (faqs.length > 4) stop('Questions', 'Too many. Your template adds shipping, tracking and refund questions, so keep yours to 4.');
  if (faqs.length < 3) warn('Questions', 'Add a few more so there are 6 to 7 in total.');
  const chosen = (assets || []).filter((a) => a.selected), pics = chosen.filter((a) => a.kind === 'image');
  if (!pics.length) stop('Photos', 'Pick at least one photo.');
  if (chosen.filter((a) => a.kind === 'video').length > 1) stop('Videos', 'Only one video per page.');
  secs.forEach((s, i) => {
    if (!s.asset_id || !pics.some((a) => a.id === s.asset_id)) stop(`Picture section ${i + 1}`, 'Choose one of your picked photos.');
    if (String(s.body || '').split(/\s+/).length > 45) warn(`Picture section ${i + 1}`, 'A bit long. Older buyers skip long text.');
  });
  for (const a of chosen) {
    if (a.origin === 'competitor' && !(permissions || []).some((p) => p.domain === a.domain && p.said_yes)) stop('Photos', `No saved yes from the owner of ${a.domain}.`);
    if (a.flagged && !a.flag_ok) stop('Photos', `One photo was flagged: ${a.flag_reason || 'another brand may be showing'}. Unpick it or tap "It's fine".`);
    else if (a.kind === 'image' && !a.checked) warn('Photos', 'Some photos have not been checked for other brands yet.');
  }
  if (String(page.description || '').split(/\s+/).length > 90) warn('Description', 'Keep it under about 90 words.');
  const want = days(settings).replace('–', '-');
  for (const [where, text] of pageTexts(page)) {
    if (/https?:|www\.|<\s*a\b|\]\(/i.test(text)) stop(where, 'No links allowed here.');
    if (FAKE.test(text)) warn(where, `"${text.match(FAKE)[0]}": make sure this number is real.`);
    if (HYPE.test(text)) warn(where, `"${text.match(HYPE)[0]}" needs to be true.`);
    if (SPEC.test(text)) warn(where, `"${text.match(SPEC)[0]}" may confuse people. Say it in plain words.`);
    for (const m of String(text).matchAll(/(\d+)\s*(?:-|–|to)\s*(\d+)\s*(?:business |working )?days/gi)) if (`${m[1]}-${m[2]}` !== want) stop(where, `Says ${m[1]}–${m[2]} days, but your delivery time is ${days(settings)} days.`);
    if (grade(text) > 7 && !/title|Search/i.test(where)) warn(where, `Reads at about grade ${Math.round(grade(text))}. Try shorter words.`);
  }
  for (const i of [1, 2, 3]) {
    const p = product['price_' + i], c = product['compare_' + i];
    if (!ends95(p)) stop(`Buy ${i} price`, 'Must be filled in and end in .95.');
    if (n(c) !== null && !ends95(c)) stop(`Buy ${i} old price`, 'Must end in .95.');
    if (n(c) !== null && n(p) !== null && n(c) <= n(p)) stop(`Buy ${i} old price`, 'Must be higher than the price.');
  }
  if (n(product.price_1) !== null && n(product.price_2) !== null && n(product.price_2) >= 2 * n(product.price_1) + 0.01) warn('Buy 2 price', 'Buying 2 saves nothing right now.');
  const flat = (x) => String(x).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), whole = flat(pageTexts(page).map(([, t]) => t).join(' '));
  for (const u of page.unsupported || []) if (whole.includes(flat(u.text)) && !(page.accepted || []).includes(u.text)) warn('Claim', `"${u.text}" is not in the supplier listing. ${u.why || ''}`);
  const seen = new Set(); return out.filter((x) => { const k = x.where + x.msg; return !seen.has(k) && seen.add(k); });
}

export const stripHeader = (s) => String(s).replace(/^\s*\/\*[\s\S]*?\*\//, '');
export const shopImage = (name) => (name ? `shopify://shop_images/${name}` : '');

/** Your template in, a full copy out for one product. Everything on it stays. Only the product's own parts are filled in. */
export function buildTemplate(base, opts) { return opts.look === 'store' ? buildAny(base, opts) : buildPresela(base, opts); }

const block = (html) => ({ type: 'custom-liquid', settings: { custom_liquid: html } });
/** Any theme. Uses the "Custom liquid" section, which Shopify's own themes all have. */
function buildAny(base, { page, settings, reviews, images }) {
  const t = structuredClone(base), S = t.sections; if (!S?.main || !t.order?.includes('main')) throw new Error("This theme's product page can't be copied. Ask Claude for help.");
  const range = days(settings), css = '<style>.pt{max-width:1000px;margin:0 auto;padding:22px 18px;font-size:18px;line-height:1.55}.pt h2{margin:0 0 10px;font-size:28px;line-height:1.2}.pt p{margin:0 0 10px}.pt-two{display:grid;gap:22px;align-items:center}.pt img{display:block;width:100%;height:auto;border-radius:12px}.pt details{border-top:1px solid rgba(128,128,128,.35);padding:14px 0}.pt summary{font-weight:700;cursor:pointer}.pt details p{margin:10px 0 0}.pt blockquote{margin:0 0 14px;padding:16px;border:1px solid rgba(128,128,128,.35);border-radius:12px}@media(min-width:750px){.pt-two{grid-template-columns:1fr 1fr}}</style>', add = [];
  const put = (id, name, html) => { S[id] = { ...block(css + html), name }; add.push(id); };
  (page.sections || []).forEach((s, i) => put(`pt_story_${i + 1}`, `Picture + words ${i + 1}`, `<div class="pt pt-two"><div>${images[s.asset_id] ? `<img src="{{ '${images[s.asset_id].replace(/[^\w. -]/g, '')}' | file_img_url: '1000x' }}" alt="" loading="lazy">` : ''}</div><div><h2>${esc(clean(s.heading))}</h2>${paras(s.body)}</div></div>`));
  const mine = (reviews || []).filter((r) => r.is_real).slice(0, 12);
  if (mine.length) put('pt_reviews', 'Reviews', `<div class="pt"><h2>What buyers say</h2>${mine.map((r) => `<blockquote><div aria-label="${r.rating} out of 5 stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>${paras(r.body)}<b>${esc(clean(r.name))}</b></blockquote>`).join('')}</div>`);
  put('pt_promise', 'Guarantee', '<div class="pt"><h2>30-day money-back guarantee</h2><p>Not happy with it? Contact us within 30 days of delivery and we will help you with your return and refund.</p></div>');
  const faqs = [...(page.faqs || []), { q: 'When will I get it?', a: `We ship within ${settings.ship_hours} hours. Delivery takes ${range} days. We email you a tracking link.` }, { q: "What if I don't like it?", a: 'You have 30 days to send it back. Contact us and we will help.' }].slice(0, 7);
  put('pt_faq', 'Questions', `<div class="pt"><h2>Questions? We have answers</h2>${faqs.map((f) => `<details><summary>${esc(clean(f.q))}</summary>${paras(f.a)}</details>`).join('')}</div>`);
  t.order.splice(t.order.indexOf('main') + 1, 0, ...add); return t;
}

function buildPresela(base, { page, settings, reviews, images, keepCount }) {
  const range = days(settings), need = (o, k, what) => { if (!o?.[k]) throw new Error(`Your template changed: "${what || k}" is missing. Ask Claude to update the tool.`); return o[k]; };
  // One delivery time everywhere: any "5–8 days" already on the template becomes your delivery setting.
  const t = JSON.parse(JSON.stringify(base), (k, v) => (typeof v === 'string' ? v.replace(/\b\d+\s?[–-]\s?\d+ (?=(?:business )?days)/g, `${range} `).replace(/(ships? (?:out )?within )\d+ hours/gi, `$1${settings.ship_hours} hours`) : v));
  const S = t.sections, main = need(S, 'main'), info = Object.values(main.blocks).find((b) => b.type === '_product-details'); if (!info) throw new Error('Your template changed: the product area is missing. Ask Claude to update the tool.');
  const byType = (type) => { const b = Object.values(info.blocks).find((x) => x.type === type); if (!b) throw new Error(`Your template changed: "${type}" is missing. Ask Claude to update the tool.`); return b; };
  Object.assign(byType('buy-buttons').settings, { presela_bundle_choices: true, presela_delivery_days: settings.delivery_max, presela_qty_1: 1, presela_qty_2: 2, presela_qty_3: 3 });
  byType('presela-hourly-purchases').settings.count = keepCount ?? '0';
  byType('presela-product-dropdowns').settings.use_product_description = true;

  const story = [];
  (page.sections || []).forEach((s, i) => {
    const id = `pt_story_${i + 1}`; story.push(id);
    const pad = { 'padding-block-start': 0, 'padding-block-end': 0, 'padding-inline-start': 0, 'padding-inline-end': 0 };
    const pic = { type: 'group', name: 'Picture', settings: { content_direction: 'column', width: 'custom', custom_width: 50, width_mobile: 'fill', ...pad },
      blocks: { image: { type: 'image', settings: { image: shopImage(images[s.asset_id]), image_ratio: 'adapt', width: 'fill', width_mobile: 'fill', border_radius: 14, ...pad } } }, block_order: ['image'] };
    const words = { type: 'group', name: 'Words', settings: { content_direction: 'column', gap: 10, width: 'custom', custom_width: 50, width_mobile: 'fill', ...pad },
      blocks: { heading: { type: 'text', settings: { text: `<h2>${esc(clean(s.heading))}</h2>`, width: '100%', max_width: 'none', alignment: 'left', type_preset: 'h2', ...pad } },
        body: { type: 'text', settings: { text: paras(s.body) || '<p></p>', width: '100%', max_width: 'none', alignment: 'left', type_preset: 'custom', font_size: '1.125rem', line_height: 'normal', ...pad } } }, block_order: ['heading', 'body'] };
    S[id] = { type: 'section', name: `Picture + words ${i + 1}`, blocks: { pic, words }, block_order: ['pic', 'words'],
      settings: { content_direction: 'row', vertical_on_mobile: true, horizontal_alignment: 'center', vertical_alignment: 'center', gap: 24, section_width: 'page-width', section_height: '', background_color: '', 'padding-block-start': 18, 'padding-block-end': 18 } };
  });
  // Valentine's templates carry a story written for one gift (like the hug necklace). Your picture sections take its place.
  for (const k of [...t.order]) if (/^presela-valentine-/.test(S[k]?.type)) { t.order.splice(t.order.indexOf(k), 1); delete S[k]; }
  const css = t.order.indexOf('presela_story'); t.order.splice((css >= 0 ? css : t.order.indexOf('main')) + 1, 0, ...story);

  const mine = (reviews || []).filter((r) => r.is_real).slice(0, 12), box = Object.values(S).flatMap((x) => Object.values(x.blocks || {})).find((b) => b.type === 'presela-customer-reviews');
  if (box && mine.length) { const ids = mine.map((r, i) => { const k = `pt_review_${i + 1}`; box.blocks[k] = { type: '_presela-review', settings: { rating: r.rating, show_title: false, title: '', text: paras(r.body), name: clean(r.name), verified: false, verified_label: '', date: clean(r.review_date) } }; return k; }); box.block_order = [...ids, ...box.block_order]; }

  const faq = Object.values(S).find((x) => x.type === 'presela-product-faq'); if (!faq) throw new Error('Your template changed: the questions are missing. Ask Claude to update the tool.');
  const keep = faq.block_order.filter((k) => STORE_FAQ.test(faq.blocks[k].settings.question)).slice(0, 3), old = faq.blocks; faq.blocks = {}; faq.block_order = [];
  (page.faqs || []).slice(0, 7 - keep.length).forEach((f, i) => { const k = `pt_q_${i + 1}`; faq.block_order.push(k);
    faq.blocks[k] = { type: 'question', settings: { question: clean(f.q), answer: paras(f.a), open_by_default: false, policy: 'none', link_text: '' } }; });
  for (const k of keep) { faq.blocks[k] = old[k]; faq.block_order.push(k); }
  return t;
}

/** The product itself. Buy 1/2/3 are real options with their own price, so cart and checkout always match the page. */
export function productInput({ product, page, handle, suffix, files, live, tags = [], vendor = 'My store' }) {
  const unit = clean(page.unit) || 'unit', units = clean(page.units) || 'units', c = (q) => { const v = q === 1 ? [product.item_cost, product.ship_cost, product.tax_cost].reduce((a, x) => a + (n(x) ?? 0), 0) : n(product['cost_' + q]); return v ? v.toFixed(2) : null; };
  const name = (q) => `${q} ${q === 1 ? unit : units}`;
  return {
    title: clean(page.title), handle, descriptionHtml: paras(page.description), vendor, templateSuffix: suffix, tags: ['product-tester', ...tags],
    ...(live ? {} : { status: 'DRAFT' }), seo: { title: clean(page.seo_title || page.title).slice(0, 70), description: clean(page.seo_description).slice(0, 160) },
    files, productOptions: [{ name: 'Pack', position: 1, values: [1, 2, 3].map((q) => ({ name: name(q) })) }],
    variants: [1, 2, 3].map((q) => ({ optionValues: [{ optionName: 'Pack', name: name(q) }], position: q, price: Number(product['price_' + q]).toFixed(2), ...(n(product['compare_' + q]) ? { compareAtPrice: Number(product['compare_' + q]).toFixed(2) } : {}),
      inventoryPolicy: 'CONTINUE', inventoryItem: { tracked: false, requiresShipping: true, ...(c(q) ? { cost: c(q) } : {}) } })),
  };
}
