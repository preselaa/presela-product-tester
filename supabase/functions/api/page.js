// Page rules, page checks, and the builder that turns universal-pro into a product's own template.
import { ends95, n } from './calc.js';
export const PREFIX = 'universal-pro-t-';
export const SUFFIX_RE = /^universal-pro-t-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slug = (s, max = 40) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/, '') || 'product';
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Shopify settings can hold Liquid code. Page text never should, so the braces are taken out.
const clean = (s) => String(s ?? '').replace(/\{[{%]|[%}]\}/g, '').trim();
export const paras = (s) => clean(s).split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${esc(x.trim())}</p>`).join('');
export const days = (s) => (s.delivery_min === s.delivery_max ? `${s.delivery_max}` : `${s.delivery_min}–${s.delivery_max}`);

// The delivery, tracking and refund answers are written here, never by AI, so they always match.
export const fixedFaqs = (s) => [
  { q: 'When will I get it?', a: `We ship within ${s.ship_hours} hours. It takes ${days(s)} days to reach you. We email you a tracking link.` },
  { q: "What if I don't like it?", a: 'You have 30 days to send it back. Email us and we will help you with your return and refund.' },
];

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
  if (faqs.length > 5) stop('Questions', 'Too many. Delivery and refund questions are added for you, so keep yours to 5.');
  if (faqs.length < 3) warn('Questions', 'Add a few more so there are 5 to 7 in total.');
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
    if (FAKE.test(text)) stop(where, `"${text.match(FAKE)[0]}" looks like a made-up number. Remove it.`);
    if (HYPE.test(text)) warn(where, `"${text.match(HYPE)[0]}" needs proof. Remove it unless it is true.`);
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
  for (const u of page.unsupported || []) if (whole.includes(flat(u.text)) && !(page.accepted || []).includes(u.text)) stop('Claim', `"${u.text}" is not in the supplier listing. ${u.why || ''} Change it, or tap "It's true".`);
  const seen = new Set(); return out.filter((x) => { const k = x.where + x.msg; return !seen.has(k) && seen.add(k); });
}

export const stripHeader = (s) => String(s).replace(/^\s*\/\*[\s\S]*?\*\//, '');
export const shopImage = (name) => (name ? `shopify://shop_images/${name}` : '');

/** universal-pro in, a brand-new template out. The original object is never changed. */
export function buildTemplate(base, { page, settings, reviews, images, keepCount }) {
  const t = structuredClone(base), S = t.sections, range = days(settings), opt = page.options || {};
  const need = (o, k, what) => { if (!o?.[k]) throw new Error(`universal-pro changed: "${what || k}" is missing. Ask Claude to update the tool.`); return o[k]; };
  const main = need(S, 'main'), info = need(main.blocks, 'product-details'), B = info.blocks;
  const byType = (type) => { const k = Object.keys(B).find((x) => B[x].type === type); if (!k) throw new Error(`universal-pro changed: block "${type}" is missing.`); return B[k]; };
  const real = (reviews || []).filter((r) => r.is_real);

  const quick = byType('presela-quick-reviews'); quick.settings.use_product_reviews = false;
  for (const i of [1, 2, 3]) { const r = real[i - 1]; quick.settings[`name_${i}`] = clean(r?.name); quick.settings[`text_${i}`] = clean(r?.body).slice(0, 220); quick.settings[`date_${i}`] = clean(r?.review_date); quick.settings[`verified_${i}`] = false; }
  // The short review cards always draw 5 stars, so only true 5-star reviews may go there.
  if (real.slice(0, 3).some((r) => r.rating !== 5)) { const five = real.filter((r) => r.rating === 5); for (const i of [1, 2, 3]) { const r = five[i - 1]; quick.settings[`name_${i}`] = clean(r?.name); quick.settings[`text_${i}`] = clean(r?.body).slice(0, 220); quick.settings[`date_${i}`] = clean(r?.review_date); } }
  quick.disabled = !quick.settings.text_1;

  const headKey = Object.keys(B).find((k) => B[k].blocks?.presela_flash_sale); const head = need(B, headKey, 'title group').blocks;
  head.presela_flash_sale.disabled = !opt.flash_sale;
  if (head.presela_review_summary) head.presela_review_summary.disabled = !opt.trustpilot;

  const stock = need(B, 'presela_stock_notice').settings;
  stock.presela_notice_low = stock.presela_notice_available = opt.low_stock ? 'LOW STOCK - SELLING FAST' : 'IN STOCK - READY TO SHIP';
  const buy = byType('buy-buttons').settings;
  Object.assign(buy, { presela_bundle_choices: true, presela_subscription_choices: false, presela_delivery_estimate: true, presela_delivery_days: settings.delivery_max,
    presela_label_1: 'Buy 1', presela_label_2: 'Buy 2', presela_label_3: 'Buy 3', presela_qty_1: 1, presela_qty_2: 2, presela_qty_3: 3,
    presela_pitch_1: '', presela_pitch_2: '', presela_pitch_3: '', presela_unit_label: clean(page.unit) || 'unit', presela_units_label: clean(page.units) || 'units' });
  const hourly = byType('presela-hourly-purchases').settings;
  hourly.count = keepCount ?? '0'; hourly.dispatch_text = `Ships within ${settings.ship_hours} hours`;
  if (B.presela_sellout_notice) B.presela_sellout_notice.disabled = true; // says "sold out 12 times last year", which a new product can't claim

  const dd = byType('presela-product-dropdowns').settings;
  Object.assign(dd, { title_1: 'Description', use_product_description: true, answer_1: '', title_2: 'Satisfaction Guarantee', title_3: 'Shipping & Delivery',
    answer_2: '<p>Not happy with it? Email us within 30 days of delivery. We will help you with your return and refund.</p>',
    answer_3: `<p>We ship within ${settings.ship_hours} hours. Delivery takes ${range} days. We email you a tracking link.</p>`,
    title_4: '', answer_4: '', title_5: '', answer_5: '', title_6: '', answer_6: '', open_first: false });

  const story = [];
  (page.sections || []).forEach((s, i) => {
    const id = `pt_story_${i + 1}`; story.push(id);
    const pad = { 'padding-block-start': 0, 'padding-block-end': 0, 'padding-inline-start': 0, 'padding-inline-end': 0 };
    const pic = { type: 'group', name: 'Picture', settings: { content_direction: 'column', width: 'custom', custom_width: 50, width_mobile: 'fill', ...pad },
      blocks: { image: { type: 'image', settings: { image: shopImage(images[s.asset_id]), image_ratio: 'adapt', width: 'fill', width_mobile: 'fill', border_radius: 14, ...pad } } }, block_order: ['image'] };
    const words = { type: 'group', name: 'Words', settings: { content_direction: 'column', gap: 10, width: 'custom', custom_width: 50, width_mobile: 'fill', ...pad },
      blocks: { heading: { type: 'text', settings: { text: `<h2>${esc(clean(s.heading))}</h2>`, width: '100%', max_width: 'none', alignment: 'left', type_preset: 'h2', text_color: '#0f1b33', ...pad } },
        body: { type: 'text', settings: { text: paras(s.body) || '<p></p>', width: '100%', max_width: 'none', alignment: 'left', type_preset: 'custom', font_size: '1.125rem', line_height: 'normal', text_color: '#33445f', ...pad } } }, block_order: ['heading', 'body'] };
    S[id] = { type: 'section', name: `Picture + words ${i + 1}`, blocks: { pic, words }, block_order: i % 2 ? ['words', 'pic'] : ['pic', 'words'],
      settings: { content_direction: 'row', vertical_on_mobile: true, horizontal_alignment: 'center', vertical_alignment: 'center', gap: 24, section_width: 'page-width', section_height: '', background_color: '', 'padding-block-start': 18, 'padding-block-end': 18 } };
  });

  const rev = need(S, 'presela_reviews'), rb = need(rev.blocks, 'presela_customer_reviews');
  const storeOnly = real.every((r) => !r.product_id);
  Object.assign(rb.settings, { summary_text: '', heading: storeOnly ? 'What shoppers say' : 'What buyers say', subheading: storeOnly ? 'about our store' : '' });
  rb.blocks = {}; rb.block_order = [];
  real.slice(0, 12).forEach((r, i) => { const k = `review_${i + 1}`; rb.block_order.push(k);
    rb.blocks[k] = { type: '_presela-review', settings: { rating: r.rating, show_title: false, title: '', text: paras(r.body), name: clean(r.name), verified: false, verified_label: '', date: clean(r.review_date) } }; });
  rev.disabled = !real.length;

  const faq = need(S, 'presela_faq'); faq.settings.purchase_shipping_text = `Order now · Arrives in ${range} days`;
  faq.blocks = {}; faq.block_order = [];
  [...(page.faqs || []), ...fixedFaqs(settings)].slice(0, 7).forEach((f, i) => { const k = `q_${i + 1}`; faq.block_order.push(k);
    faq.blocks[k] = { type: 'question', settings: { question: clean(f.q), answer: paras(f.a), open_by_default: false, policy: 'none', link_text: '' } }; });

  if (!opt.compare) delete S.presela_compare;
  t.order = ['main', 'presela_story', ...story, ...(opt.compare && S.presela_compare ? ['presela_compare'] : []), 'presela_reviews', 'presela_promise', 'presela_faq'];
  for (const k of t.order) need(S, k);
  const extra = Object.keys(S).filter((k) => !t.order.includes(k)); if (extra.length) throw new Error(`universal-pro has a new section (${extra.join(', ')}). Ask Claude to update the tool.`);
  return t;
}

/** The product itself. Buy 1/2/3 are real options with their own price, so cart and checkout always match the page. */
export function productInput({ product, page, handle, suffix, files, live }) {
  const unit = clean(page.unit) || 'unit', units = clean(page.units) || 'units', c = (q) => { const v = q === 1 ? [product.item_cost, product.ship_cost, product.tax_cost].reduce((a, x) => a + (n(x) ?? 0), 0) : n(product['cost_' + q]); return v ? v.toFixed(2) : null; };
  const name = (q) => `${q} ${q === 1 ? unit : units}`;
  return {
    title: clean(page.title), handle, descriptionHtml: paras(page.description), vendor: 'Presela', templateSuffix: suffix, tags: ['free-gift-eligible', 'product-tester'],
    ...(live ? {} : { status: 'DRAFT' }), seo: { title: clean(page.seo_title || page.title).slice(0, 70), description: clean(page.seo_description).slice(0, 160) },
    files, productOptions: [{ name: 'Pack', position: 1, values: [1, 2, 3].map((q) => ({ name: name(q) })) }],
    variants: [1, 2, 3].map((q) => ({ optionValues: [{ optionName: 'Pack', name: name(q) }], position: q, price: Number(product['price_' + q]).toFixed(2), ...(n(product['compare_' + q]) ? { compareAtPrice: Number(product['compare_' + q]).toFixed(2) } : {}),
      inventoryPolicy: 'CONTINUE', inventoryItem: { tracked: false, requiresShipping: true, ...(c(q) ? { cost: c(q) } : {}) } })),
  };
}
