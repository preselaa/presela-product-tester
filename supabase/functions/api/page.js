// Page rules, page checks, and the builder that turns universal-pro into a product's own template.
import { ends95, n } from './calc.js';
import { isOn } from './rules.js';
import { sampleSection } from './samples.js';
import { applyFit, cutPrices, needsFit } from './fit.js';
import { applyDesign, designTexts } from './design.js';
// Looks you can start from. The original templates are only ever read, never changed.
export const LOOKS = { 'universal-pro': { name: 'Universal Pro', base: 'universal-pro', tags: [] }, valentine: { name: "Red gift template (Valentine's sale bar on top)", base: 'valentine-hug', tags: ['valentines'] },
  // Works on any Shopify theme: copies the store's normal product page and adds plain sections to it.
  store: { name: "Your store's normal page", base: null, tags: [] } };
// The red gift template sells all year. Only the bar at the top says Valentine's, and the theme adds that bar by itself.
export const YEAR_ROUND = `PAGE STYLE: the red gift template. Sell this as a gift for any day of the year: a birthday, an anniversary, or just because. The store's own bar at the top already says Valentine's. You never do. Never write Valentine's, February, March, a countdown, or a last day to order.`;
export const isGift = (p) => p?.for_gift === true || p?.template_base === 'valentine';
const HOLIDAY_WORDS = /valentine\S*|\bfebruary\b|\bfeb\.? ?\d+/i;
export const fileFor = (base) => (base ? `templates/product.${base}.json` : 'templates/product.json');
// Any template you make named universal-something shows up in the picker by itself. Pages made for one product (universal-pro-…, universal-health) stay out.
const HOLIDAY = /^universal-(?!pro(?:-|$)|health$)(?!.*-pt-)[a-z0-9]+(?:-[a-z0-9]+)*$/;
// You can also add any other template from your theme. Pages this tool made (-pt-) can't be copied from.
const OTHER = /^(?!.*-pt-)[a-z0-9][a-z0-9_-]{0,59}$/;
export const lookFor = (key) => (typeof key !== 'string' ? null : Object.hasOwn(LOOKS, key) ? LOOKS[key] : OTHER.test(key) ? { name: (HOLIDAY.test(key) ? key.replace('universal-', '') : key).replace(/[-_]/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase()), base: key, tags: [] } : null);
export const templateKeys = (files) => files.map((f) => (f.match(/^templates\/product\.(.+)\.json$/) || [])[1]).filter((k) => k && OTHER.test(k) && !Object.values(LOOKS).some((l) => l.base === k)).sort();
export const holidayKeys = (files) => files.map((f) => (f.match(/^templates\/product\.(.+)\.json$/) || [])[1]).filter((k) => k && HOLIDAY.test(k));
export const MARK = '-pt-';
export const SUFFIX_RE = /^[a-z0-9][a-z0-9_-]{0,59}-pt-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slug = (s, max = 40) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/, '') || 'product';
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Shopify settings can hold Liquid code. Page text never should, so the braces are taken out.
const clean = (s) => String(s ?? '').replace(/\{[{%]|[%}]\}|\*\*|__/g, '').trim();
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

export const ICONS = ['bolt', 'lightbulb', 'moon', 'sun', 'plug', 'battery-full', 'hand', 'hand-fist', 'heart', 'house', 'shield', 'lock', 'droplet', 'fire', 'snowflake', 'wind', 'broom', 'scissors', 'wrench', 'screwdriver-wrench', 'car', 'bed', 'bath', 'utensils', 'paw', 'child', 'leaf', 'feather', 'gem', 'gift', 'box', 'suitcase', 'ruler', 'clock', 'eye', 'volume-xmark', 'magnet', 'arrows-rotate', 'recycle', 'piggy-bank', 'thumbs-up', 'check', 'star', 'people-group', 'jar', 'bottle-water', 'wine-bottle', 'prescription-bottle', 'mug-hot', 'kitchen-set', 'sink', 'faucet', 'shower', 'toilet', 'pump-soap', 'couch', 'dog', 'cat', 'baby', 'person-cane', 'truck', 'warehouse', 'toolbox', 'hammer', 'key', 'seedling', 'briefcase', 'plane', 'book', 'music', 'mobile-screen', 'camera', 'umbrella', 'tree'];
// Parts you can turn off on one page. The rest of the template always stays.
export const PARTS = { hook: 'Big hook above the price', benefits: 'Benefits with icons', compare: 'Us vs them table', flash: 'Flash sale tag', trust: 'Trustpilot picture', quick: 'Short reviews at the top', lowstock: 'Low stock line', soldout: 'Sold out 12 times notice', hourly: 'Bought in the last hour', video: 'Video under the dropdowns', sticky: 'Sticky add to cart' };
export const COLORS = { blue: ['Same as template', '#19376a'], black: ['Black', '#1b1c1e'], green: ['Green', '#0b5a4b'], red: ['Red', '#a51d2d'], pink: ['Pink', '#b0386a'], purple: ['Purple', '#4b2a86'], orange: ['Orange', '#b4480b'], teal: ['Teal', '#0b6170'] };
/** Your choices for every page, with this page's own choices on top. */
export const optionsFor = (settings, product) => { const o = { color: (!product?.page?.design?.off && product?.page?.design?.accent) || 'blue', off: [], ...(settings?.page_options || {}), ...(product?.page_options || {}) }; if (o.color === 'auto') o.color = product?.page?.design?.accent || 'blue'; return { color: COLORS[o.color] || /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : 'blue', off: (Array.isArray(o.off) ? o.off : []).filter((k) => PARTS[k]), reviews: o.reviews === 'template' ? 'template' : 'slots', chrome: typeof product?.page_options?.chrome === 'boolean' ? product.page_options.chrome : isOn(settings, 'b_chrome') }; };

/** 3 short reviews at the top and 5 longer ones at the bottom. Only real ones are ever written to Shopify. Empty spots are left out there, and the app's private preview fills them with samples. */
export const SAMPLE = 'SAMPLE REVIEW'; // what old drafts still have in empty spots
const len = (r) => String(r.body || '').length;
export function pickReviews(reviews, guide = null) {
  const real = (reviews || []).filter((r) => r.is_real), top = real.filter((r) => r.place === 'top' && r.rating === 5).slice(0, 3), auto = real.filter((r) => !r.place).sort((a, b) => len(a) - len(b));
  // The buyer study says which real review speaks to each buying reason. Those go first, strongest reasons on top.
  const fits = (from, to) => (guide?.covered || []).slice(from, to).map((id) => auto.find((r) => r.id === id)).filter((r, i, l) => r && l.indexOf(r) === i), take = (r) => auto.splice(auto.indexOf(r), 1);
  for (const r of fits(0, 8)) if (top.length < 3 && r.rating === 5 && len(r) <= 170) { top.push(r); take(r); }
  for (const r of [...auto]) if (top.length < 3 && r.rating === 5 && len(r) <= 170) { top.push(r); auto.splice(auto.indexOf(r), 1); } // the top cards always show 5 stars
  const fixed = real.filter((r) => r.place === 'bottom').slice(0, 5); for (const r of fits(3, 8)) if (fixed.length < 5) { fixed.push(r); take(r); }
  const more = auto.reverse().slice(0, 5 - fixed.length), mixed = [0, 3, 1, 4, 2].map((i) => more[i]).filter(Boolean); // long, short, long, short
  return { top, bottom: [...fixed, ...mixed].slice(0, 5) };
}
const FROM_APP = /\((\d) from the app\)/, blocksOf = (t) => Object.values(t?.sections || {}).flatMap((x) => Object.values(x.blocks || {})), oldSample = (x) => !x || /SAMPLE REVIEW/.test(x);
/** How many of the 8 spots have no real review on the saved page. Counts what is really in Shopify, so reviews typed there count too. */
export function emptySpots(text) {
  let t; try { t = typeof text === 'string' ? JSON.parse(stripHeader(text)) : text; } catch { return 0; } const plain = t.sections?.pt_reviews?.name?.match(/Reviews, (\d) of 8/); if (plain) return 8 - plain[1];
  const quick = blocksOf(t).flatMap((b) => Object.values(b.blocks || {})).concat(blocksOf(t)).find((b) => b.type === 'presela-quick-reviews' && FROM_APP.test(b.name || '')), box = blocksOf(t).find((b) => b.type === 'presela-customer-reviews' && (FROM_APP.test(b.name || '') || (b.block_order || []).some((k) => /^pt_(rv|real)_/.test(k))));
  const bad = (x, name, date) => oldSample(x) || name === 'Sample name' || date === 'Order date';
  return (quick ? [1, 2, 3].filter((i) => bad(quick.settings['text_' + i], quick.settings['name_' + i], quick.settings['date_' + i])).length : 0) + (box ? Math.max(0, 5 - (box.block_order || []).filter((k) => { const x = box.blocks[k].settings; return !bad(x.text, x.name, x.date); }).length) : 0);
}
/** Old drafts had the words SAMPLE REVIEW in empty spots. Those must be rebuilt before going live. */
export const hasOldSamples = (text) => /SAMPLE REVIEW|"Sample name"|"Order date"/.test(String(text || ''));
/** Reviews you typed over a sample in the Shopify editor. They are kept when the draft is updated. */
export function typedReviews(old) {
  const all = Object.values(old?.sections || {}), quick = all.flatMap((s) => Object.values(s.blocks || {})).flatMap((b) => Object.values(b.blocks || {})).find((b) => b.type === 'presela-quick-reviews'), box = all.flatMap((s) => Object.values(s.blocks || {})).find((b) => b.type === 'presela-customer-reviews');
  const mine = Number((quick?.name || '').match(/\((\d) from the app\)/)?.[1] ?? 3), top = [1, 2, 3].slice(mine).map((i) => ({ name: quick.settings['name_' + i], date: quick.settings['date_' + i], text: quick.settings['text_' + i], verified: quick.settings['verified_' + i] })).filter((r) => r.text && !r.text.includes(SAMPLE));
  return { top, bottom: (box?.block_order || []).filter((k) => /^pt_rv_/.test(k) || (FROM_APP.test(box.name || '') && !/^pt_real_/.test(k))).map((k) => box.blocks[k].settings).filter((s) => s.text && !s.text.includes(SAMPLE)) };
}
function placeReviews(info, box, reviews, typed, guide) {
  const { top, bottom } = pickReviews(reviews, guide), quick = Object.values(info.blocks).find((b) => b.type === 'presela-quick-reviews');
  if (quick) { quick.name = `Short reviews (${top.length} from the app)`; quick.settings.use_product_reviews = false; const rows = [...top.map((r) => ({ name: clean(r.name), date: clean(r.review_date), text: clean(r.body), verified: !!r.verified })), ...(typed?.top || [])];
    for (const i of [0, 1, 2]) { const r = rows[i] || { name: '', date: '', text: '', verified: false }; Object.assign(quick.settings, { [`name_${i + 1}`]: r.name, [`date_${i + 1}`]: r.date, [`text_${i + 1}`]: r.text, [`verified_${i + 1}`]: r.verified }); } }
  if (box) { box.blocks = {}; box.block_order = []; const put = (k, settings) => { box.blocks[k] = { type: '_presela-review', settings }; box.block_order.push(k); };
    bottom.forEach((r, i) => put(`pt_real_${i + 1}`, { rating: r.rating, show_title: false, title: '', text: paras(r.body), name: clean(r.name), verified: !!r.verified, verified_label: 'Verified customer', date: clean(r.review_date) }));
    (typed?.bottom || []).slice(0, 5 - box.block_order.length).forEach((s, i) => put(`pt_rv_${i + 1}`, s));
    box.name = `Customer reviews (${bottom.length} from the app)`; }
  // With no short review yet the theme leaves the box out. This marks the spot for the app's preview and takes up no room.
  if (quick && !quick.settings.text_1) { const at = info.block_order.findIndex((k) => info.blocks[k] === quick); info.blocks.pt_spot = { ...block('<style>div:has(>template[data-pt-qr]){display:none!important}</style><template data-pt-qr></template>'), name: 'Empty review spot (hidden)' }; info.block_order.splice(at, 0, 'pt_spot'); }
}
/** The real color for a choice. Light picks are darkened until white words on them are easy to read. */
export const hexFor = (color) => { if (COLORS[color]) return COLORS[color][1]; let h = String(color).toLowerCase(); const lum = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (let i = 0; i < 30 && 1.05 / (lum(h) + 0.05) < 4.5; i++) h = '#' + [1, 3, 5].map((k) => Math.round(parseInt(h.slice(k, k + 2), 16) * 0.93).toString(16).padStart(2, '0')).join(''); return h; };
const row = (r) => [r.what, r.ours, r.theirs].map((x) => String(x ?? '').replace(/\s*[|\n]+\s*/g, ' ').trim()).join(' | ');

export function pageTexts(page) {
  const out = [['Title', page.title], ['Hook', page.hook], ...(page.benefits || []).map((b, i) => [`Benefit ${i + 1}`, b.text]), ['Description', page.description], ...(page.bullets || []).map((b, i) => [`Bullet ${i + 1}`, `${b.bold}: ${b.text}`]), ['Buy 2 line', page.pitch_2], ['Buy 3 line', page.pitch_3], ['Table title', page.compare?.heading], ...(page.compare?.rows || []).map((r, i) => [`Table row ${i + 1}`, `${r.what}: ours ${r.ours}. ${page.compare.theirs || 'Others'}: ${r.theirs}`]), ['Search title', page.seo_title], ['Search text', page.seo_description]];
  (page.sections || []).forEach((s, i) => { out.push([`Picture section ${i + 1} title`, s.heading]); out.push([`Picture section ${i + 1}`, s.body]); });
  (page.videos || []).forEach((v, i) => { out.push([`Video section ${i + 1} title`, v.heading]); out.push([`Video section ${i + 1}`, v.body]); });
  (page.faqs || []).forEach((f, i) => { out.push([`Question ${i + 1}`, f.q]); out.push([`Answer ${i + 1}`, f.a]); });
  (page.fit?.texts || []).forEach((x, i) => out.push([`Template words ${i + 1}`, x.now]));
  if (page.design && !page.design.off) out.push(...designTexts(page.design));
  return out.filter(([, t]) => t && String(t).trim());
}

const FAKE = /\b\d[\d,.]*\s*(?:\+|k\+?|m\+?|thousand|million)?\s*(?:happy |satisfied |verified |real )*(?:customers?|buyers?|people|reviews?|sold|orders|families|homes)\b/i;
const HYPE = /best[- ]?sell|sold out|#\s?1\b|number one|most[- ](?:loved|popular|gifted)|doctor|clinical|fda|cures?\b|guaranteed to|as seen on|only available here|trustpilot|(?:4\.\d|5)[- ]?(?:star|out of 5)/i;
const SPEC = /\b\d+(?:\.\d+)?\s?(?:mm|cm|mah|rpm|lumens?|lm|nm|kpa|psi|db|hz|khz|watts?|volts?|v|w|kg|ml)\b/i;

// Runs in the screen while you type, and again in the engine before anything is sent to Shopify.
export function checkPage(page, { product, assets, settings, permissions }) {
  // stop: Shopify can't make a page without it. later: the draft is still made, but fix it before it goes live. warn: a note.
  const late = (where, msg) => out.push({ level: 'later', where, msg });
  const out = []; const stop = (where, msg) => out.push({ level: 'stop', where, msg }); const warn = (where, msg) => out.push({ level: 'warn', where, msg });
  const on = (id) => isOn(settings, id); // the Rules page
  if (!page) { stop('Page', 'Write the page first.'); return out; }
  if (!page.title?.trim()) stop('Title', 'Add a title.');
  if (!page.description?.trim()) stop('Description', 'Add a description.');
  if (on('c_long') && String(page.hook || '').length > 90) warn('Hook', 'Shorter hits harder. Aim for one line.');
  if ((page.compare?.rows || []).length > 8) late('Table', 'Only 8 rows fit.');
  const secs = page.sections || [], faqs = page.faqs || [];
  if (secs.length < 1) stop('Picture sections', 'Add at least one.');
  if (secs.length > 6) late('Picture sections', 'Only 6 fit.');
  if (faqs.length > 6) late('Questions', 'Too many. Your template adds shipping, tracking and refund questions, so keep yours to 6.');
  if (on('c_fewfaq') && faqs.length < 3) warn('Questions', 'Add a few more so there are 6 to 7 in total.');
  const chosen = (assets || []).filter((a) => a.selected), pics = chosen.filter((a) => a.kind === 'image');
  if (!pics.length) stop('Photos', 'Pick at least one photo.');
  const vids = chosen.filter((a) => a.kind === 'video'); if (vids.length > 6) late('Videos', 'Only 6 videos per page.');
  (page.videos || []).forEach((v, i) => { const own = (v.ids || []).filter((id) => chosen.some((a) => a.id === id)); if (!own.length) late(`Video section ${i + 1}`, 'Pick a video for it, or remove it.'); if (own.length > 3) late(`Video section ${i + 1}`, 'Only 3 fit side by side.'); });
  secs.forEach((s, i) => {
    if (!s.asset_id || !pics.some((a) => a.id === s.asset_id)) late(`Picture section ${i + 1}`, 'Choose one of your picked photos.');
    if (on('c_long') && String(s.body || '').split(/\s+/).length > 45) warn(`Picture section ${i + 1}`, 'A bit long. Older buyers skip long text.');
  });
  for (const a of chosen) {
    if (a.origin === 'competitor' && !(permissions || []).some((p) => p.domain === a.domain && p.said_yes)) stop('Photos', `No saved yes from the owner of ${a.domain}.`);
    if (a.flagged && !a.flag_ok && on('c_flag')) late('Photos', `One photo was flagged: ${a.flag_reason || 'another brand may be showing'}. Unpick it or tap "It's fine".`);
    else if (a.kind === 'image' && !a.checked && on('c_unchecked')) warn('Photos', 'Some photos have not been checked for other brands yet.');
  }
  if (on('c_long') && String(page.description || '').split(/\s+/).length > 90) warn('Description', 'Keep it under about 90 words.');
  const want = days(settings).replace('–', '-');
  for (const [where, text] of pageTexts(page)) {
    if (product?.template_base === 'valentine' && HOLIDAY_WORDS.test(text)) late(where, `Take out "${text.match(HOLIDAY_WORDS)[0]}". This page sells gifts all year. Only the top bar says Valentine's.`);
    if (on('c_links') && /https?:|www\.|<\s*a\b|\]\(/i.test(text)) late(where, 'No links allowed here.');
    if (on('c_numbers') && FAKE.test(text)) warn(where, `"${text.match(FAKE)[0]}": make sure this number is real.`);
    if (on('c_hype') && HYPE.test(text)) warn(where, `"${text.match(HYPE)[0]}" needs to be true.`);
    if (on('c_specs') && SPEC.test(text)) warn(where, `"${text.match(SPEC)[0]}" may confuse people. Say it in plain words.`);
    if (on('c_days')) for (const m of String(text).matchAll(/(\d+)\s*(?:-|–|to)\s*(\d+)\s*(?:business |working )?days/gi)) if (`${m[1]}-${m[2]}` !== want) late(where, `Says ${m[1]}–${m[2]} days, but your delivery time is ${days(settings)} days.`);
    if (on('c_grade') && grade(text) > 7 && /^(Description|Picture section \d+|Answer \d+)$/.test(where)) warn(where, `Reads at about grade ${Math.round(grade(text))}. Try shorter words.`);
  }
  for (const i of [1, 2, 3]) {
    const p = product['price_' + i], c = product['compare_' + i];
    if (!(n(p) > 0)) stop(`Buy ${i} price`, 'Must be filled in.'); else if (on('c_95') && !ends95(p)) late(`Buy ${i} price`, 'Must end in .95.');
    if (on('c_95') && n(c) !== null && !ends95(c)) late(`Buy ${i} old price`, 'Must end in .95.');
    if (on('c_old') && n(c) !== null && n(p) !== null && n(c) <= n(p)) late(`Buy ${i} old price`, 'Must be higher than the price.');
  }
  if (on('c_two') && n(product.price_1) !== null && n(product.price_2) !== null && n(product.price_2) >= 2 * n(product.price_1) + 0.01) warn('Buy 2 price', 'Buying 2 saves nothing right now.');
  if (page.checked_key === null) warn('Claim', 'Claude could not check your claims yet. It will try again before you publish.');
  const flat = (x) => String(x).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), whole = flat(pageTexts(page).map(([, t]) => t).join(' '));
  if (on('c_claims')) for (const u of page.unsupported || []) if (whole.includes(flat(u.text)) && !(page.accepted || []).includes(u.text)) warn('Claim', `"${u.text}" ${u.why || 'is not in the supplier listing.'}`);
  const seen = new Set(); return out.filter((x) => { const k = x.where + x.msg; return !seen.has(k) && seen.add(k); });
}

/** Same shape as your own pages: a bold first line, then short bullets with a bold start. */
export const descHtml = (page) => { const [first = '', ...rest] = clean(page.description).split(/\n+/).map((x) => x.trim()).filter(Boolean), list = (page.bullets || []).filter((b) => clean(b.bold) || clean(b.text));
  return `<p><strong>${esc(first)}</strong>${rest.length ? ' ' + esc(rest[0]) : ''}</p>${rest.slice(1).map((x) => `<p>${esc(x)}</p>`).join('')}${list.length ? `<ul>${list.map((b) => `<li><strong>${esc(clean(b.bold))}</strong>${clean(b.text) ? ` – ${esc(clean(b.text))}` : ''}</li>`).join('')}</ul>` : ''}`; };
const mix = (hex, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + 255 * t).toString(16).padStart(2, '0')).join('');
const dark = (hex) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.7).toString(16).padStart(2, '0')).join('');
const FA = '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" crossorigin="anonymous" referrerpolicy="no-referrer">';
/** One to three videos (or photos) with a heading. Side by side on a computer, swipe on a phone. A video only loads and plays when it is on the screen. order = the picked videos, in page order. */
function videoHtml(v, order, images) {
  const items = (v.ids || []).slice(0, 3).map((id) => { const k = order.indexOf(id) + 1; if (images[id]) return `<div class="pt-vid"><img src="{{ '${images[id].replace(/[^\w. -]/g, '')}' | file_img_url: '900x' }}" alt="" loading="lazy"></div>`;
    return k < 1 ? '' : `{%- assign pt_n = 0 -%}{%- for m in product.media -%}{%- if m.media_type == 'video' -%}{%- assign pt_n = pt_n | plus: 1 -%}{%- if pt_n == ${k} -%}{%- assign pt_src = '' -%}{%- assign pt_mp4 = m.sources | where: 'format', 'mp4' | sort: 'width' -%}{%- for s in pt_mp4 -%}{%- if pt_src == '' or s.width <= 800 -%}{%- assign pt_src = s.url -%}{%- endif -%}{%- endfor -%}<div class="pt-vid"><video muted loop playsinline preload="none" poster="{{ m.preview_image | image_url: width: 700 }}" data-src="{{ pt_src }}" style="aspect-ratio:{{ m.aspect_ratio | default: 0.5625 }}"></video></div>{%- endif -%}{%- endif -%}{%- endfor -%}`; }).filter(Boolean); if (!items.length) return '';
  return `<style>.pt-vids{max-width:1100px;margin:0 auto;padding:18px 16px}.pt-vids h2{margin:0 0 8px;font-size:clamp(26px,6vw,36px);line-height:1.12;letter-spacing:-.02em;text-align:center;text-wrap:balance}.pt-vids>p{margin:0 auto 18px;max-width:60ch;text-align:center;font-size:18px;line-height:1.5}.pt-row{display:flex;gap:12px;justify-content:center}.pt-vid{flex:1 1 0;min-width:0;max-width:440px}.pt-vid video,.pt-vid img{display:block;width:100%;height:auto;max-height:640px;object-fit:cover;border-radius:14px;background:#000}@media(max-width:749px){.pt-row.many{justify-content:flex-start;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin-inline:-16px;padding-inline:16px}.pt-row.many::-webkit-scrollbar{display:none}.pt-row.many .pt-vid{flex:0 0 78%;scroll-snap-align:center}}</style><div class="pt-vids"><h2>${esc(clean(v.heading))}</h2>${paras(v.body)}<div class="pt-row${items.length > 1 ? ' many' : ''}">${items.join('')}</div></div><script>(function(){var v=document.querySelectorAll('.pt-vid video[data-src]:not([data-on])');if(!v.length)return;var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;function load(e){if(!e.src)e.src=e.getAttribute('data-src')}[].forEach.call(v,function(e){e.setAttribute('data-on','');if(still||!window.IntersectionObserver){e.controls=true;load(e);return}new IntersectionObserver(function(x){if(x[x.length-1].isIntersecting){load(e);var p=e.play();if(p&&p.catch)p.catch(function(){e.controls=true})}else if(e.src)e.pause()},{rootMargin:'150px 0px',threshold:.15}).observe(e)})})()</script>`;
}
function hookHtml(page, off, hex) {
  const hook = off.includes('hook') ? '' : clean(page.hook), items = off.includes('benefits') ? [] : (page.benefits || []).filter((b) => clean(b.text)).slice(0, 4); if (!hook && !items.length) return '';
  return `${FA}<style>.pt-hook{display:grid;gap:10px;width:100%;margin:2px 0}.pt-hook p{margin:0;font-size:21px;font-weight:900;line-height:1.2;letter-spacing:-.02em;color:#111;text-wrap:balance}.pt-hook ul{display:grid;gap:8px;margin:0;padding:0;list-style:none}.pt-hook li{display:flex;align-items:center;gap:10px;font-size:17px;font-weight:600;line-height:1.3;color:#222}.pt-hook i{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:${mix(hex, 0.9)};color:${hex};font-size:14px}</style><div class="pt-hook">${hook ? `<p>${esc(hook)}</p>` : ''}${items.length ? `<ul>${items.map((b) => `<li><i class="fa-solid fa-${ICONS.includes(b.icon) ? b.icon : 'check'}" aria-hidden="true"></i>${esc(clean(b.text))}</li>`).join('')}</ul>` : ''}</div>`;
}
/** Turns any brand blue (dark, light or pale) into the same shade of the new color. Leaves every other color alone. Also runs in the shopper's browser, so it must not use anything outside itself. */
export function shiftBlue(r, g, b, to) {
  var hsl = function (x) { var R = x[0] / 255, G = x[1] / 255, B = x[2] / 255, M = Math.max(R, G, B), m = Math.min(R, G, B), d = M - m, L = (M + m) / 2, H = 0; if (d) { H = M === R ? ((G - B) / d + 6) % 6 : M === G ? (B - R) / d + 2 : (R - G) / d + 4; } return [H * 60, d ? d / (1 - Math.abs(2 * L - 1)) : 0, L]; };
  var c = hsl([r, g, b]); if (c[0] < 191 || c[0] > 238 || c[1] < 0.12 || c[2] > 0.995) return null; if (r === 25 && g === 55 && b === 106) return to;
  var t = hsl(to), L = c[2] < 0.42 ? Math.min(0.42, c[2] * t[2] / 0.257) : c[2], S = Math.min(t[1], c[1] * 1.1, c[2] > 0.8 ? 0.45 : 1), C = (1 - Math.abs(2 * L - 1)) * S, h = t[0] / 60, X = C * (1 - Math.abs(h % 2 - 1)), k = L - C / 2, p = h < 1 ? [C, X, 0] : h < 2 ? [X, C, 0] : h < 3 ? [0, C, X] : h < 4 ? [0, X, C] : h < 5 ? [X, 0, C] : [C, 0, X];
  return p.map(function (v) { return Math.round((v + k) * 255); });
}
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), toHex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
/** One page in another color: the page itself, plus the logo, top bar, footer and cart drawer while a shopper is on it. */
function paint(t, hex, chrome = true) {
  const to = rgbOf(hex), line = mix(hex, 0.75), soft = mix(hex, 0.92), deep = dark(hex);
  const fix = (v) => v.replace(/#[0-9a-f]{6}\b/gi, (c) => { const n = shiftBlue(...rgbOf(c), to); return n ? toHex(n) : c; }).replace(/rgba\((\d+),\s?(\d+),\s?(\d+)/g, (m, r, g, b) => { const n = shiftBlue(+r, +g, +b, to); return n ? `rgba(${n.join(',')}` : m; });
  const out = JSON.parse(JSON.stringify(t), (k, v) => (typeof v === 'string' ? fix(v) : v));
  const swap = [['#19376A', hex], ['#19376a', hex], ['#142B50', deep], ['#142b50', deep], ['#D6E7F0', line], ['#d6e7f0', line], ['#BCDCE4', line], ['#bcdce4', line]].map(([a, b]) => ` | replace: '${a}', '${b}'`).join('');
  const js = `(function(){var to=[${to.join(',')}],f=${String(shiftBlue).replace(/\s*\n\s*/g, ' ')};function s(v){return v.replace(/#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})(?![0-9a-f])/gi,function(m,a,b,c){var n=f(parseInt(a,16),parseInt(b,16),parseInt(c,16),to);return n?'rgb('+n.join(',')+')':m}).replace(/rgb(a?)\\((\\d+),? (\\d+),? (\\d+)/g,function(m,a,x,y,z){var n=f(+x,+y,+z,to);return n?'rgb'+a+'('+n.join(', '):m})}var seen=new Set();function w(l){for(var i=0;i<l.length;i++){var r=l[i];if(r.cssRules&&r.cssRules.length)w(r.cssRules);if(!r.style||seen.has(r))continue;seen.add(r);for(var j=0;j<r.style.length;j++){var p=r.style[j],v=r.style.getPropertyValue(p);if(!/#|rgb/.test(v))continue;var n=s(v);if(n!==v)r.style.setProperty(p,n,r.style.getPropertyPriority(p))}}}function go(){for(var i=0;i<document.styleSheets.length;i++){var q=document.styleSheets[i].ownerNode;if(q&&q.id==='px-look')continue;try{w(document.styleSheets[i].cssRules)}catch(e){}}}go();document.addEventListener('DOMContentLoaded',go);window.addEventListener('load',go)})();`;
  const css = `{%- capture pt_vars -%}{%- render 'theme-styles-variables' -%}{%- render 'color-palette' -%}{%- endcapture -%}{{ pt_vars${swap} }}<style id="pt-color">header .header-logo img{opacity:0!important}header .header-logo [data-testid="header-logo"]{display:inline-block;background:${hex};-webkit-mask:url("{{ settings.logo | image_url: width: 600 }}") center/contain no-repeat;mask:url("{{ settings.logo | image_url: width: 600 }}") center/contain no-repeat}.ps-sale{background:${hex}!important}.ps-sale-clock b{background:rgba(0,0,0,.25)!important}.ps-footer{background:${deep}!important}.ps-footer .ps-footer-logo{filter:brightness(0) invert(1)}.cart-bubble__background{background:${hex}!important}#cart-drawer .ps-cart-ribbon,#cart-drawer button[name=checkout]{background:${hex}!important;border-color:${hex}!important;color:#fff!important}.ps-bundle-popular,.ps-bundle-save{background:${hex}!important;border-color:${hex}!important}.ps-bundle-card[aria-pressed=true]{border-color:${hex}!important;background:${soft}!important}html body .add-to-cart-button.button-custom,html body .sticky-add-to-cart__bar .sticky-add-to-cart__button,html body .cmp-btn,html body .presela-faq__purchase-button{background:${hex}!important;border-color:${hex}!important;color:#fff!important}</style><script id="pt-color-js">${js}</script>`;
  if (!chrome) return { t: out, css: css.replace(/header \.header-logo img[\s\S]*?#cart-drawer button\[name=checkout\]\{[^}]*\}/, '').replace(/<script[\s\S]*<\/script>/, '') };
  return { t: out, css };
}

export const stripHeader = (s) => String(s).replace(/^\s*\/\*[\s\S]*?\*\//, '');
export const shopImage = (name) => (name ? `shopify://shop_images/${name}` : '');

/** Your template in, a full copy out for one product. Everything on it stays. Only the product's own parts are filled in. */
/** Can the full copy be used? Templates without your Universal Pro parts get their own page plus simple sections under it. */
const isPresela = (t) => { const info = Object.values(t.sections?.main?.blocks || {}).find((b) => b.type === '_product-details'); return !!info && ['buy-buttons'].every((k) => Object.values(info.blocks || {}).some((b) => b.type === k)); };
export function buildTemplate(base, opts) {
  const t = build(base, opts), key = lookFor(opts.look)?.base, fit = opts.page?.fit; if (key && needsFit({}, key)) { if (fit?.look === key) applyFit(t, fit, { images: opts.images || {}, title: clean(opts.page.title), icons: (opts.page.benefits || []).map((b) => b.icon) }); cutPrices(t); }
  if (designable(opts.look) && opts.page?.design?.sections?.length && !opts.page.design.off) applyDesign(t, opts.page.design, { images: opts.images || {}, settings: opts.settings, title: clean(opts.page.title), accent: hexFor(opts.options?.color || 'blue') });
  if (opts.rev) stamp(t, opts.rev); return t;
}
/** Only a template with no story of its own gets a custom design. The others already have one. */
export const designable = (look) => lookFor(look)?.base === 'universal-pro';
/** A hidden note with the version, so the tool can tell for sure which version Shopify is showing. */
function stamp(t, rev) {
  const spots = [], walk = (o) => { if (o?.disabled) return; if (o?.type === 'custom-liquid' && typeof o.settings?.custom_liquid === 'string') spots.push(o); for (const k of o?.block_order || Object.keys(o?.blocks || {})) walk(o.blocks[k]); }; for (const k of t.order || []) walk(t.sections[k]);
  let x = 5381; for (const c of JSON.stringify(t)) x = ((x * 33) ^ c.codePointAt(0)) >>> 0; const mark = `<!--pt:${rev}-${x.toString(36)}-->`; const at = spots.find((o) => !/pt-samples/.test(o.settings.custom_liquid)); if (at) at.settings.custom_liquid = mark + at.settings.custom_liquid; return mark;
}
export const MARK_RE = /<!--pt:(\d+)-([a-z0-9]+)-->/;
function build(base, opts) {
  if (opts.look === 'store') return buildAny(base, opts); if (Object.hasOwn(LOOKS, opts.look) || HOLIDAY.test(opts.look)) return buildPresela(base, opts);
  if (isPresela(base)) try { return buildPresela(base, opts); } catch { /* missing a part, so use the simple way */ } return buildAny(base, opts);
}
/** Tries a template before it is added. Says 'full', 'simple', or throws. */
export function tryLook(base, look, settings) {
  const page = { title: 'Test', hook: 'Test', benefits: [], description: 'Test', bullets: [], sections: [1, 2, 3].map(() => ({ heading: 'Test', body: 'Test', asset_id: 'a' })), faqs: [{ q: 'Test', a: 'Test' }], compare: { heading: 'Test', theirs: 'Test', rows: [] } };
  const t = buildTemplate(base, { look, page, settings, reviews: [], images: { a: 'a.jpg' }, options: { color: 'blue', off: [], reviews: 'slots' }, samples: [] }); return t.sections.pt_faq || t.sections.pt_promise ? 'simple' : 'full';
}

const block = (html) => ({ type: 'custom-liquid', settings: { custom_liquid: html } });
/** Any theme. Uses the "Custom liquid" section, which Shopify's own themes all have. */
function buildAny(base, { page, settings, reviews, images, options, guide, look, videos = [], samples = [] }) {
  const t = structuredClone(base), S = t.sections; if (!S?.main || !t.order?.includes('main')) throw new Error("This theme's product page can't be copied. Ask Claude for help.");
  const range = days(settings), css = '<style>.pt{max-width:1000px;margin:0 auto;padding:22px 18px;font-size:18px;line-height:1.55}.pt h2{margin:0 0 10px;font-size:28px;line-height:1.2}.pt p{margin:0 0 10px}.pt-two{display:grid;gap:22px;align-items:center}.pt img{display:block;width:100%;height:auto;border-radius:12px}.pt details{border-top:1px solid rgba(128,128,128,.35);padding:14px 0}.pt summary{font-weight:700;cursor:pointer}.pt details p{margin:10px 0 0}.pt blockquote{margin:0 0 14px;padding:16px;border:1px solid rgba(128,128,128,.35);border-radius:12px}@media(min-width:750px){.pt-two{grid-template-columns:1fr 1fr}}</style>', add = [];
  const put = (id, name, html) => { S[id] = { ...block(id === 'pt_samples' ? html : css + html), name }; add.push(id); };
  const o = options || { color: 'blue', off: [] }, top = hookHtml(page, o.off, hexFor(o.color)); if (top) put('pt_hook', 'Hook and benefits', `<div class="pt">${top}</div>`);
  (page.sections || []).forEach((s, i) => put(`pt_story_${i + 1}`, `Picture + words ${i + 1}`, `<div class="pt pt-two"><div>${images[s.asset_id] ? `<img src="{{ '${images[s.asset_id].replace(/[^\w. -]/g, '')}' | file_img_url: '1000x' }}" alt="" loading="lazy">` : ''}</div><div><h2>${esc(clean(s.heading))}</h2>${paras(s.body)}</div></div>`));
  (page.videos || []).forEach((v, i) => { const html = videoHtml(v, videos, images); if (html) put(`pt_video_${i + 1}`, `Videos ${i + 1}`, html); });
  const cmp = page.compare; if (cmp?.rows?.length && !o.off.includes('compare')) put('pt_compare', 'Us vs them', `<div class="pt"><h2>${esc(clean(cmp.heading))}</h2><table style="width:100%;border-collapse:collapse"><tr><th></th><th>Ours</th><th>${esc(clean(cmp.theirs))}</th></tr>${cmp.rows.slice(0, 8).map((r) => `<tr><th style="text-align:left;padding:10px 6px">${esc(clean(r.what))}</th><td style="padding:10px 6px">✓ ${esc(clean(r.ours))}</td><td style="padding:10px 6px">✗ ${esc(clean(r.theirs))}</td></tr>`).join('')}</table></div>`);
  const slots = options?.reviews === 'slots', picked = pickReviews(reviews, guide), mine = slots ? [...picked.top, ...picked.bottom] : (reviews || []).filter((r) => r.is_real).slice(0, 12);
  if (mine.length || slots) put('pt_reviews', slots ? `Reviews, ${mine.length} of 8` : 'Reviews', `<div class="pt" data-pt-rv="${mine.length}"${mine.length ? '' : ' hidden'}><h2>What buyers say</h2>${mine.map((r) => `<blockquote><div aria-label="${r.rating} out of 5 stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>${paras(r.body)}<b>${esc(clean(r.name))}</b></blockquote>`).join('')}</div>`);
  const smp = slots && sampleSection(samples, { plain: mine.length }); if (smp) put('pt_samples', `Sample reviews (${smp.count}, private preview only)`, smp.html);
  put('pt_promise', 'Guarantee', '<div class="pt"><h2>30-day money-back guarantee</h2><p>Not happy with it? Contact us within 30 days of delivery and we will help you with your return and refund.</p></div>');
  const faqs = [...(page.faqs || []), { q: 'When will I get it?', a: `We ship within ${settings.ship_hours} hours. Delivery takes ${range} days. We email you a tracking link.` }, { q: "What if I don't like it?", a: 'You have 30 days to send it back. Contact us and we will help.' }].slice(0, 8);
  put('pt_faq', 'Questions', `<div class="pt"><h2>Questions? We have answers</h2>${faqs.map((f) => `<details><summary>${esc(clean(f.q))}</summary>${paras(f.a)}</details>`).join('')}</div>`);
  t.order.splice(t.order.indexOf('main') + 1, 0, ...add); if (o.color === 'blue' || look === 'store') return t; // other themes keep their own colors
  const p = paint(t, hexFor(o.color), o.chrome ?? isOn(settings, 'b_chrome')); p.t.sections.pt_color = { ...block(p.css), name: 'Page color' }; p.t.order.push('pt_color'); return p.t;
}

function buildPresela(base, { page, settings, reviews, images, keepCount, options, typed, guide, videos = [], samples = [] }) {
  const need = (o, k, what) => { if (!o?.[k]) throw new Error(`Your template changed: "${what || k}" is missing. Ask Claude to update the tool.`); return o[k]; };
  // A true copy: every setting, notice and number stays exactly as it is on the template. Only the "delivery by" date is set, from Settings (5 days).
  const t = structuredClone(base);
  const S = t.sections, main = need(S, 'main'), info = Object.values(main.blocks).find((b) => b.type === '_product-details'); if (!info) throw new Error('Your template changed: the product area is missing. Ask Claude to update the tool.');
  const byType = (type) => { const b = Object.values(info.blocks).find((x) => x.type === type); if (!b) throw new Error(`Your template changed: "${type}" is missing. Ask Claude to update the tool.`); return b; };
  Object.assign(byType('buy-buttons').settings, { presela_bundle_choices: true, ...(isOn(settings, 'b_date') ? { presela_delivery_days: settings.delivery_min } : {}), presela_qty_1: 1, presela_qty_2: 2, presela_qty_3: 3 });
  const hourly = Object.values(info.blocks).find((b) => b.type === 'presela-hourly-purchases'); if (hourly && Number(keepCount) > 0) hourly.settings.count = keepCount; // a number you typed in Shopify is kept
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
  // Videos go between the picture sections, so the page keeps moving.
  (page.videos || []).forEach((v, i) => { const html = videoHtml(v, videos, images); if (!html) return; const id = `pt_video_${i + 1}`; S[id] = { ...block(html), name: `Videos ${i + 1}` }; story.splice(Math.min(story.length, 1 + i * 2), 0, id); });
  // The red gift templates carry a story written for one gift (like the hug necklace). Your picture sections take its place.
  for (const k of [...t.order]) if (/^presela-valentine-/.test(S[k]?.type)) { t.order.splice(t.order.indexOf(k), 1); delete S[k]; }
  const css = t.order.indexOf('presela_story'); t.order.splice((css >= 0 ? css : t.order.indexOf('main')) + 1, 0, ...story);

  const mine = (reviews || []).filter((r) => r.is_real).slice(0, 12), deep = (x) => Object.values(x.blocks || {}).flatMap((b) => [b, ...deep(b)]), box = Object.values(S).flatMap(deep).find((b) => b.type === 'presela-customer-reviews');
  // Older templates have the short reviews typed into a custom block, and those are about another product. The real review block takes that spot.
  if (options?.reviews === 'slots' && !Object.values(info.blocks).some((b) => b.type === 'presela-quick-reviews')) { const k = info.block_order.find((x) => /quick.?reviews/i.test(`${x} ${info.blocks[x].name || ''}`) && info.blocks[x].type === 'custom-liquid');
    if (k) { const css = (info.blocks[k].settings.custom_liquid.match(/<style[\s\S]*?<\/style>/gi) || []).join(''); info.blocks.pt_quick_css = { ...block(css), name: 'Look of the photos' }; info.blocks[k] = { type: 'presela-quick-reviews', name: 'Quick reviews', settings: { use_product_reviews: false } }; info.block_order.splice(info.block_order.indexOf(k), 0, 'pt_quick_css'); } }
  if (options?.reviews === 'slots') placeReviews(info, box, reviews, typed, guide);
  else if (box && mine.length) { const ids = mine.map((r, i) => { const k = `pt_review_${i + 1}`; box.blocks[k] = { type: '_presela-review', settings: { rating: r.rating, show_title: false, title: '', text: paras(r.body), name: clean(r.name), verified: false, verified_label: '', date: clean(r.review_date) } }; return k; }); box.block_order = [...ids, ...box.block_order]; }

  const faq = Object.values(S).find((x) => x.type === 'presela-product-faq'); if (!faq) throw new Error('Your template changed: the questions are missing. Ask Claude to update the tool.');
  const keep = !isOn(settings, 'b_storefaq') ? [] : faq.block_order.filter((k) => STORE_FAQ.test(faq.blocks[k].settings.question)).slice(0, 3), old = faq.blocks; faq.blocks = {}; faq.block_order = [];
  (page.faqs || []).slice(0, 6).forEach((f, i) => { const k = `pt_q_${i + 1}`; faq.block_order.push(k);
    faq.blocks[k] = { type: 'question', settings: { question: clean(f.q), answer: paras(f.a), open_by_default: false, policy: 'none', link_text: '' } }; });
  for (const k of keep) { faq.blocks[k] = old[k]; faq.block_order.push(k); }

  const { color, off } = options || { color: 'blue', off: [] }, hex = hexFor(color), buy = byType('buy-buttons').settings;
  if (clean(page.pitch_2)) buy.presela_pitch_2 = clean(page.pitch_2); if (clean(page.pitch_3)) buy.presela_pitch_3 = clean(page.pitch_3);
  const cmp = t.order.find((k) => S[k]?.type === 'presela-compare'), ours = clean(page.title).length <= 22 ? clean(page.title) : clean(settings.store_name) || 'Ours';
  if (page.compare?.rows?.length && !off.includes('compare')) {
    const set = { heading: clean(page.compare.heading), ours, theirs: clean(page.compare.theirs), rows: page.compare.rows.slice(0, 8).map(row).map(clean).join('\n') };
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
  if (options?.reviews === 'slots') { const q = Object.values(info.blocks).find((b) => b.type === 'presela-quick-reviews'), smp = sampleSection(samples, { top: q ? [1, 2, 3].filter((i) => q.settings['text_' + i]).length : 3, bottom: box ? box.block_order.length : 5 }); if (smp) { S.pt_samples = { ...block(smp.html), name: `Sample reviews (${smp.count}, private preview only)` }; t.order.push('pt_samples'); } }
  if (color === 'blue') return t;
  const p = paint(t, hex, options.chrome ?? isOn(settings, 'b_chrome')), P = p.t.sections.main.blocks, host = Object.values(P).flatMap((b) => Object.values(b.blocks || {})).flatMap((b) => [b, ...Object.values(b.blocks || {})]).find((b) => b.type === 'custom-liquid');
  if (host) host.settings.custom_liquid = p.css + host.settings.custom_liquid; else { p.t.sections.pt_color = { ...block(p.css), name: 'Page color' }; p.t.order.push('pt_color'); }
  return p.t;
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
