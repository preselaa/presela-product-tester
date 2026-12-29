// Page rules, page checks, and the builder that turns universal-pro into a product's own template.
import { ends95, n } from './calc.js';
// Looks you can start from. The original templates are only ever read, never changed.
export const LOOKS = { 'universal-pro': { name: 'Universal Pro', base: 'universal-pro', tags: [] }, valentine: { name: "Valentine's", base: 'valentine-hug', tags: ['valentines'] },
  // Works on any Shopify theme: copies the store's normal product page and adds plain sections to it.
  store: { name: "Your store's normal page", base: null, tags: [] } };
export const fileFor = (base) => (base ? `templates/product.${base}.json` : 'templates/product.json');
// Any template you make named universal-something shows up in the picker by itself. Pages made for one product (universal-pro-…, universal-health) stay out.
const HOLIDAY = /^universal-(?!pro(?:-|$)|health$)(?!.*-pt-)[a-z0-9]+(?:-[a-z0-9]+)*$/;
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

export const ICONS = ['bolt', 'lightbulb', 'moon', 'sun', 'plug', 'battery-full', 'hand', 'hand-fist', 'heart', 'house', 'shield', 'lock', 'droplet', 'fire', 'snowflake', 'wind', 'broom', 'scissors', 'wrench', 'screwdriver-wrench', 'car', 'bed', 'bath', 'utensils', 'paw', 'child', 'leaf', 'feather', 'gem', 'gift', 'box', 'suitcase', 'ruler', 'clock', 'eye', 'volume-xmark', 'magnet', 'arrows-rotate', 'recycle', 'piggy-bank', 'thumbs-up', 'check', 'star', 'people-group'];
// Parts you can turn off on one page. The rest of the template always stays.
export const PARTS = { hook: 'Big hook above the price', benefits: 'Benefits with icons', compare: 'Us vs them table', flash: 'Flash sale tag', trust: 'Trustpilot picture', quick: 'Short reviews at the top', lowstock: 'Low stock line', soldout: 'Sold out 12 times notice', hourly: 'Bought in the last hour', video: 'Video under the dropdowns', sticky: 'Sticky add to cart' };
export const COLORS = { blue: ['Presela blue', '#19376a'], black: ['Black', '#1c2025'], green: ['Green', '#0b5a4b'], red: ['Red', '#a51d2d'], pink: ['Pink', '#b0386a'], purple: ['Purple', '#4b2a86'], orange: ['Orange', '#b4480b'], teal: ['Teal', '#0b6170'] };
/** Your choices for every page, with this page's own choices on top. */
export const optionsFor = (settings, product) => { const o = { color: 'blue', off: [], ...(settings?.page_options || {}), ...(product?.page_options || {}) }; return { color: COLORS[o.color] ? o.color : 'blue', off: (Array.isArray(o.off) ? o.off : []).filter((k) => PARTS[k]) }; };
const row = (r) => [r.what, r.ours, r.theirs].map((x) => String(x ?? '').replace(/\s*[|\n]+\s*/g, ' ').trim()).join(' | ');

export function pageTexts(page) {
  const out = [['Title', page.title], ['Hook', page.hook], ...(page.benefits || []).map((b, i) => [`Benefit ${i + 1}`, b.text]), ['Description', page.description], ...(page.bullets || []).map((b, i) => [`Bullet ${i + 1}`, `${b.bold}: ${b.text}`]), ['Buy 2 line', page.pitch_2], ['Buy 3 line', page.pitch_3], ['Table title', page.compare?.heading], ...(page.compare?.rows || []).map((r, i) => [`Table row ${i + 1}`, `${r.what}: ours ${r.ours}. Others ${r.theirs}`]), ['Search title', page.seo_title], ['Search text', page.seo_description]];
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
  if (String(page.hook || '').length > 90) warn('Hook', 'Shorter hits harder. Aim for one line.');
  if ((page.compare?.rows || []).length > 6) stop('Table', 'Only 6 rows fit.');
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
    if (grade(text) > 7 && /^(Description|Picture section \d+|Answer \d+)$/.test(where)) warn(where, `Reads at about grade ${Math.round(grade(text))}. Try shorter words.`);
  }
  for (const i of [1, 2, 3]) {
    const p = product['price_' + i], c = product['compare_' + i];
    if (!ends95(p)) stop(`Buy ${i} price`, 'Must be filled in and end in .95.');
    if (n(c) !== null && !ends95(c)) stop(`Buy ${i} old price`, 'Must end in .95.');
    if (n(c) !== null && n(p) !== null && n(c) <= n(p)) stop(`Buy ${i} old price`, 'Must be higher than the price.');
  }
  if (n(product.price_1) !== null && n(product.price_2) !== null && n(product.price_2) >= 2 * n(product.price_1) + 0.01) warn('Buy 2 price', 'Buying 2 saves nothing right now.');
  if (page.checked_key === null) warn('Claim', 'Claude could not check your claims yet. It will try again before you publish.');
  const flat = (x) => String(x).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), whole = flat(pageTexts(page).map(([, t]) => t).join(' '));
  for (const u of page.unsupported || []) if (whole.includes(flat(u.text)) && !(page.accepted || []).includes(u.text)) warn('Claim', `"${u.text}" is not in the supplier listing. ${u.why || ''}`);
  const seen = new Set(); return out.filter((x) => { const k = x.where + x.msg; return !seen.has(k) && seen.add(k); });
}

/** Same shape as your own pages: a bold first line, then short bullets with a bold start. */
export const descHtml = (page) => { const [first = '', ...rest] = clean(page.description).split(/\n+/).map((x) => x.trim()).filter(Boolean), list = (page.bullets || []).filter((b) => clean(b.bold) || clean(b.text));
  return `<p><strong>${esc(first)}</strong>${rest.length ? ' ' + esc(rest[0]) : ''}</p>${rest.slice(1).map((x) => `<p>${esc(x)}</p>`).join('')}${list.length ? `<ul>${list.map((b) => `<li><strong>${esc(clean(b.bold))}</strong>${clean(b.text) ? ` – ${esc(clean(b.text))}` : ''}</li>`).join('')}</ul>` : ''}`; };
const mix = (hex, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + 255 * t).toString(16).padStart(2, '0')).join('');
const dark = (hex) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.7).toString(16).padStart(2, '0')).join('');
const FA = '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" crossorigin="anonymous" referrerpolicy="no-referrer">';
function hookHtml(page, off, hex) {
  const hook = off.includes('hook') ? '' : clean(page.hook), items = off.includes('benefits') ? [] : (page.benefits || []).filter((b) => clean(b.text)).slice(0, 6); if (!hook && !items.length) return '';
  return `${FA}<style>.pt-hook{display:grid;gap:10px;width:100%;margin:2px 0}.pt-hook p{margin:0;font-size:21px;font-weight:900;line-height:1.2;letter-spacing:-.02em;color:#111;text-wrap:balance}.pt-hook ul{display:grid;gap:8px;margin:0;padding:0;list-style:none}.pt-hook li{display:flex;align-items:center;gap:10px;font-size:17px;font-weight:600;line-height:1.3;color:#222}.pt-hook i{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:${mix(hex, 0.9)};color:${hex};font-size:14px}</style><div class="pt-hook">${hook ? `<p>${esc(hook)}</p>` : ''}${items.length ? `<ul>${items.map((b) => `<li><i class="fa-solid fa-${ICONS.includes(b.icon) ? b.icon : 'check'}" aria-hidden="true"></i>${esc(clean(b.text))}</li>`).join('')}</ul>` : ''}</div>`;
}
/** Swaps the brand blue for another color, on this one page only. */
function paint(t, hex) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(','), line = mix(hex, 0.75), soft = mix(hex, 0.92), deep = dark(hex), map = { '#19376a': hex, '#142b50': deep, '#24508f': mix(hex, 0.12), '#3a7bd5': mix(hex, 0.25), '#0f1b33': '#111111' };
  for (const c of ['#bcdce4', '#d6e7f0', '#dce7f0', '#d7e2ee', '#e3ebf4', '#e6edf5']) map[c] = line; for (const c of ['#e6eef8', '#e9f1fb', '#f4f8fd', '#f2f6fc', '#f4f7fb', '#f3f8fc', '#ecf5fa']) map[c] = soft;
  const out = JSON.parse(JSON.stringify(t), (k, v) => (typeof v === 'string' ? v.replace(/#[0-9a-f]{6}\b/gi, (c) => map[c.toLowerCase()] || c).replace(/rgba\(25,\s?55,\s?106/g, `rgba(${rgb}`) : v));
  const swap = [['#19376A', hex], ['#19376a', hex], ['#142B50', deep], ['#142b50', deep], ['#D6E7F0', line], ['#d6e7f0', line], ['#BCDCE4', line], ['#bcdce4', line]].map(([a, b]) => ` | replace: '${a}', '${b}'`).join('');
  return { t: out, css: `{%- capture pt_vars -%}{%- render 'theme-styles-variables' -%}{%- render 'color-palette' -%}{%- endcapture -%}{{ pt_vars${swap} }}<style id="pt-color">.ps-sale{background:${hex}!important}.ps-sale-clock b{background:rgba(0,0,0,.25)!important}.ps-bundle-popular,.ps-bundle-save{background:${hex}!important;border-color:${hex}!important}.ps-bundle-card[aria-pressed=true]{border-color:${hex}!important;background:${soft}!important}html body .ps-bundle-card:not([aria-pressed=true]){background:${soft}!important;border-color:${line}!important}html body .ps-bundle-card[aria-pressed=true] .ps-bundle-radio{border-color:${hex}!important}html body .ps-bundle-radio::before,html body .ps-bundle-radio::after{background-color:${hex}!important}html body .presela-main-price-saving,html body .ps-qr__check,html body .presela-delivery-estimate__icon,html body .ps-hourly-stock-dot{background-color:${hex}!important;border-color:${hex}!important}html body .product-details .price,html body .product-details .price bdi,html body .presela-delivery-estimate time,html body .ps-hourly,html body .ps-hourly strong,html body .ps-hourly-stock,html body .presela-dispatch-label{color:${hex}!important}html body .ps-qr__dots button[aria-current=true]{background:${hex}!important}html body .add-to-cart-button.button-custom,html body .sticky-add-to-cart__bar .sticky-add-to-cart__button,html body .cmp-btn,html body .presela-faq__purchase-button{background:${hex}!important;border-color:${hex}!important;color:#fff!important}.presela-theme presela-delivery-estimate.presela-delivery-estimate[data-eligible]:not([hidden]){background:${soft}!important}</style>` };
}

export const stripHeader = (s) => String(s).replace(/^\s*\/\*[\s\S]*?\*\//, '');
export const shopImage = (name) => (name ? `shopify://shop_images/${name}` : '');

/** Your template in, a full copy out for one product. Everything on it stays. Only the product's own parts are filled in. */
export function buildTemplate(base, opts) { return opts.look === 'store' ? buildAny(base, opts) : buildPresela(base, opts); }

const block = (html) => ({ type: 'custom-liquid', settings: { custom_liquid: html } });
/** Any theme. Uses the "Custom liquid" section, which Shopify's own themes all have. */
function buildAny(base, { page, settings, reviews, images, options }) {
  const t = structuredClone(base), S = t.sections; if (!S?.main || !t.order?.includes('main')) throw new Error("This theme's product page can't be copied. Ask Claude for help.");
  const range = days(settings), css = '<style>.pt{max-width:1000px;margin:0 auto;padding:22px 18px;font-size:18px;line-height:1.55}.pt h2{margin:0 0 10px;font-size:28px;line-height:1.2}.pt p{margin:0 0 10px}.pt-two{display:grid;gap:22px;align-items:center}.pt img{display:block;width:100%;height:auto;border-radius:12px}.pt details{border-top:1px solid rgba(128,128,128,.35);padding:14px 0}.pt summary{font-weight:700;cursor:pointer}.pt details p{margin:10px 0 0}.pt blockquote{margin:0 0 14px;padding:16px;border:1px solid rgba(128,128,128,.35);border-radius:12px}@media(min-width:750px){.pt-two{grid-template-columns:1fr 1fr}}</style>', add = [];
  const put = (id, name, html) => { S[id] = { ...block(css + html), name }; add.push(id); };
  const o = options || { color: 'blue', off: [] }, top = hookHtml(page, o.off, COLORS[o.color][1]); if (top) put('pt_hook', 'Hook and benefits', `<div class="pt">${top}</div>`);
  (page.sections || []).forEach((s, i) => put(`pt_story_${i + 1}`, `Picture + words ${i + 1}`, `<div class="pt pt-two"><div>${images[s.asset_id] ? `<img src="{{ '${images[s.asset_id].replace(/[^\w. -]/g, '')}' | file_img_url: '1000x' }}" alt="" loading="lazy">` : ''}</div><div><h2>${esc(clean(s.heading))}</h2>${paras(s.body)}</div></div>`));
  const cmp = page.compare; if (cmp?.rows?.length && !o.off.includes('compare')) put('pt_compare', 'Us vs them', `<div class="pt"><h2>${esc(clean(cmp.heading))}</h2><table style="width:100%;border-collapse:collapse"><tr><th></th><th>Ours</th><th>${esc(clean(cmp.theirs))}</th></tr>${cmp.rows.slice(0, 6).map((r) => `<tr><th style="text-align:left;padding:10px 6px">${esc(clean(r.what))}</th><td style="padding:10px 6px">✓ ${esc(clean(r.ours))}</td><td style="padding:10px 6px">✗ ${esc(clean(r.theirs))}</td></tr>`).join('')}</table></div>`);
  const mine = (reviews || []).filter((r) => r.is_real).slice(0, 12);
  if (mine.length) put('pt_reviews', 'Reviews', `<div class="pt"><h2>What buyers say</h2>${mine.map((r) => `<blockquote><div aria-label="${r.rating} out of 5 stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>${paras(r.body)}<b>${esc(clean(r.name))}</b></blockquote>`).join('')}</div>`);
  put('pt_promise', 'Guarantee', '<div class="pt"><h2>30-day money-back guarantee</h2><p>Not happy with it? Contact us within 30 days of delivery and we will help you with your return and refund.</p></div>');
  const faqs = [...(page.faqs || []), { q: 'When will I get it?', a: `We ship within ${settings.ship_hours} hours. Delivery takes ${range} days. We email you a tracking link.` }, { q: "What if I don't like it?", a: 'You have 30 days to send it back. Contact us and we will help.' }].slice(0, 7);
  put('pt_faq', 'Questions', `<div class="pt"><h2>Questions? We have answers</h2>${faqs.map((f) => `<details><summary>${esc(clean(f.q))}</summary>${paras(f.a)}</details>`).join('')}</div>`);
  t.order.splice(t.order.indexOf('main') + 1, 0, ...add); return t;
}

function buildPresela(base, { page, settings, reviews, images, keepCount, options }) {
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

  const { color, off } = options || { color: 'blue', off: [] }, hex = COLORS[color][1], buy = byType('buy-buttons').settings;
  if (clean(page.pitch_2)) buy.presela_pitch_2 = clean(page.pitch_2); if (clean(page.pitch_3)) buy.presela_pitch_3 = clean(page.pitch_3);
  const cmp = t.order.find((k) => S[k]?.type === 'presela-compare'), ours = clean(page.title).length <= 22 ? clean(page.title) : clean(settings.store_name) || 'Ours';
  if (page.compare?.rows?.length && !off.includes('compare')) {
    const set = { heading: clean(page.compare.heading), ours, theirs: clean(page.compare.theirs), rows: page.compare.rows.slice(0, 6).map(row).map(clean).join('\n') };
    if (cmp) Object.assign(S[cmp].settings, set);
  }
  const drop = (o, k) => { o.block_order = o.block_order.filter((x) => x !== k); delete o.blocks[k]; };
  if (off.includes('compare') && cmp) { t.order = t.order.filter((k) => k !== cmp); delete S[cmp]; }
  if (off.includes('sticky')) main.settings.enable_sticky_add_to_cart = false;
  const group = Object.values(info.blocks).find((b) => b.type === 'group' && Object.values(b.blocks || {}).some((x) => x.type === 'price')), text = (b) => String(b.settings?.custom_liquid || '');
  for (const [k, b] of Object.entries(info.blocks)) if ((off.includes('quick') && b.type === 'presela-quick-reviews') || (off.includes('lowstock') && b.type === 'product-inventory') || (off.includes('hourly') && b.type === 'presela-hourly-purchases') || (off.includes('soldout') && /Low Stock Notice/i.test(text(b))) || (off.includes('video') && /ps-pdp-video/.test(text(b)))) drop(info, k);
  if (group) {
    for (const [k, b] of Object.entries(group.blocks)) if ((off.includes('flash') && /presela-plush-flash/.test(text(b))) || (off.includes('trust') && /trustpilot/i.test(text(b)))) drop(group, k);
    const html = hookHtml(page, off, hex); if (html) { group.blocks.pt_hook = { ...block(html), name: 'Hook and benefits' }; group.block_order.splice(group.block_order.findIndex((k) => group.blocks[k].type === 'price'), 0, 'pt_hook'); }
  }
  if (color === 'blue') return t;
  const p = paint(t, hex); p.t.sections.pt_color = { ...block(p.css), name: 'Page color' }; p.t.sections.pt_color.settings['padding-block-start'] = 0; p.t.sections.pt_color.settings['padding-block-end'] = 0; p.t.order.push('pt_color'); return p.t;
}

/** The product itself. Buy 1/2/3 are real options with their own price, so cart and checkout always match the page. */
export function productInput({ product, page, handle, suffix, files, live, tags = [], vendor = 'My store' }) {
  const unit = clean(page.unit) || 'unit', units = clean(page.units) || 'units', c = (q) => { const v = q === 1 ? [product.item_cost, product.ship_cost, product.tax_cost].reduce((a, x) => a + (n(x) ?? 0), 0) : n(product['cost_' + q]); return v ? v.toFixed(2) : null; };
  const name = (q) => `${q} ${q === 1 ? unit : units}`;
  return {
    title: clean(page.title), handle, descriptionHtml: descHtml(page), vendor, templateSuffix: suffix, tags: ['product-tester', ...tags],
    ...(live ? {} : { status: 'DRAFT' }), seo: { title: clean(page.seo_title || page.title).slice(0, 70), description: clean(page.seo_description).slice(0, 160) },
    files, productOptions: [{ name: 'Pack', position: 1, values: [1, 2, 3].map((q) => ({ name: name(q) })) }],
    variants: [1, 2, 3].map((q) => ({ optionValues: [{ optionName: 'Pack', name: name(q) }], position: q, price: Number(product['price_' + q]).toFixed(2), ...(n(product['compare_' + q]) ? { compareAtPrice: Number(product['compare_' + q]).toFixed(2) } : {}),
      inventoryPolicy: 'CONTINUE', inventoryItem: { tracked: false, requiresShipping: true, ...(c(q) ? { cost: c(q) } : {}) } })),
  };
}
