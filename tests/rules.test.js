import test from 'node:test'; import assert from 'node:assert/strict';
import { order, profitAt, verdict, parseAdLibrary, costFor } from '../supabase/functions/api/calc.js';
import { checkPage, buildTemplate, productInput, SUFFIX_RE, lookFor } from '../supabase/functions/api/page.js';
import { safeUrl, tidyImage, parseHtml } from '../supabase/functions/api/read.js';
import { base, load } from './base.js';
const settings = { delivery_min: 5, delivery_max: 8, ship_hours: 24, shipping_income: 4.95, protection_price: 2.95, protection_rate: 2 / 3, card_fee_pct: 5.5, card_fee_fixed: 0.2 };
const product = { price_1: 14.95, price_2: 24.95, price_3: 34.95, compare_1: 29.95, item_cost: 5, ship_cost: 1, tax_cost: 0.5, cost_2: 10 };
const assets = [{ id: 'a', kind: 'image', origin: 'supplier', selected: true, checked: true }];
const page = { title: 'Seal Tape', unit: 'roll', units: 'rolls', description: 'Keeps water out.', sections: [{ heading: 'Stop leaks', body: 'Peel it. Stick it.', asset_id: 'a' }], faqs: [{ q: 'A?', a: 'Yes.' }, { q: 'B?', a: 'Yes.' }, { q: 'C?', a: 'Yes.' }] };
const ctx = { product, assets, settings, permissions: [] }; const stops = (p, c = ctx) => checkPage(p, c).filter((x) => x.level === 'stop');
const review = { name: 'Pat', body: 'Nice store.', rating: 5, is_real: true, product_id: null };

test('profit math by hand', () => { const o = order(14.95, 6.5, settings); // 14.95+4.95+1.9667=21.8667; fee 1.2027+.2; left 13.964
  assert.equal(o.income, 21.87); assert.equal(o.breakevenCpa, 13.96); assert.equal(profitAt(o, 12), 1.96); assert.equal(o.breakevenRoas, 1.57); assert.equal(costFor(product, 2), 10); assert.equal(costFor(product, 3), 19.5); });
test('pass or fail', () => { const p = { ...product, cost_is_regular_price: true, fits_35: true, active_ads: 100, longest_ad_days: 40 };
  assert.equal(verdict(p).result, 'Pass'); assert.equal(verdict({ ...p, active_ads: 400 }).result, 'Fail'); assert.equal(verdict({ ...p, active_ads: 400, can_undercut: true }).result, 'Pass'); assert.equal(verdict({ ...p, cost_is_regular_price: false }).result, 'Need info'); assert.equal(verdict({ ...p, price_1: 39.95 }).result, 'Fail'); assert.equal(verdict({ ...p, longest_ad_days: 12 }).result, 'Fail'); });
test('clean page has nothing to fix', () => assert.deepEqual(stops(page), []));
test('page rules catch problems', () => {
  assert.ok(stops({ ...page, faqs: [...page.faqs, { q: 'x', a: 'see https://x.com' }] }).length);
  assert.ok(stops({ ...page, description: 'Arrives in 3-5 days.' }).length); assert.equal(stops({ ...page, description: 'Arrives in 5–8 days.' }).length, 0);
  assert.ok(stops(page, { ...ctx, product: { ...product, price_2: 24.99 } }).length); const claims = (p) => checkPage(p, ctx).filter((x) => x.where === 'Claim').length, st = { ...page, description: 'It is steel. Nice.', unsupported: [{ text: 'It is steel', why: '' }] }; assert.equal(claims(st), 1); assert.equal(stops(st).length, 0); assert.equal(claims({ ...st, accepted: ['It is steel'] }), 0); assert.equal(claims({ ...st, description: 'Nice.' }), 0); });
test('competitor photos need a saved yes for that site only', () => { const a = [{ ...assets[0], origin: 'competitor', domain: 'x.com' }];
  assert.ok(stops(page, { ...ctx, assets: a }).length); assert.ok(stops(page, { ...ctx, assets: a, permissions: [{ domain: 'y.com', said_yes: true }] }).length); assert.equal(stops(page, { ...ctx, assets: a, permissions: [{ domain: 'x.com', said_yes: true }] }).length, 0); });
test('flagged photos block until cleared', () => { assert.ok(stops(page, { ...ctx, assets: [{ ...assets[0], flagged: true }] }).length); assert.equal(stops(page, { ...ctx, assets: [{ ...assets[0], flagged: true, flag_ok: true }] }).length, 0); });
test('template: a full copy, nothing on the original removed or changed', () => {
  const before = JSON.stringify(base), t = buildTemplate(base, { page, settings, reviews: [], images: { a: 'seal 1.jpg' } });
  assert.equal(JSON.stringify(base), before); assert.deepEqual(t.order, ['main', 'presela_story', 'pt_story_1', 'presela_compare', 'presela_reviews', 'presela_promise', 'presela_faq']);
  for (const k of ['presela_story', 'presela_compare', 'presela_reviews', 'presela_promise']) assert.deepEqual(t.sections[k], base.sections[k]);
  const a = base.sections.main.blocks['product-details'], b = t.sections.main.blocks['product-details']; assert.deepEqual(b.block_order, a.block_order);
  for (const k of a.block_order) if (!['buy_buttons_eYQEYi', 'presela_dispatch_status', 'presela_product_dropdowns'].includes(k)) assert.deepEqual(b.blocks[k], a.blocks[k], k);
  const s = JSON.stringify(t); for (const m of s.matchAll(/(\d+)\s?[–-]\s?(\d+) days/g)) assert.equal(`${m[1]}-${m[2]}`, '5-8'); assert.ok(s.includes('"presela_delivery_days":8') && s.includes('"count":"0"') && s.includes('shopify://shop_images/seal 1.jpg'));
  assert.equal(t.sections.presela_faq.block_order.length, 6); assert.ok(['ship', 'tracking', 'returns'].every((k) => t.sections.presela_faq.blocks[k])); });
test('changing delivery days changes them everywhere', () => { const s = JSON.stringify(buildTemplate(base, { page, settings: { ...settings, delivery_min: 7, delivery_max: 12 }, reviews: [], images: {} })); assert.ok(s.includes('7–12 days') && !s.includes('5–8')); });
test("Valentine's look works for any product", () => { const t = buildTemplate(load('valentine-hug'), { page, settings, reviews: [], images: {} }); assert.ok(!/hug necklace|sterling|hug-clip/i.test(JSON.stringify(t))); assert.deepEqual(t.order.slice(0, 2), ['main', 'pt_story_1']); assert.equal(lookFor('valentine').base, 'valentine-hug'); assert.equal(lookFor('universal-christmas').name, 'Christmas'); assert.equal(lookFor('universal-pro-socket'), null); });
test('your real reviews go first and liquid is stripped', () => { const t = buildTemplate(base, { page: { ...page, sections: [{ ...page.sections[0], body: '{{ shop.name }} {% raw %}' }] }, settings, reviews: [review, { ...review, is_real: false }], images: {} }); const b = t.sections.presela_reviews.blocks.presela_customer_reviews; assert.equal(b.block_order[0], 'pt_review_1'); assert.equal(b.block_order.length, 4); assert.ok(!JSON.stringify(t.sections.pt_story_1).includes('{{')); });
test('hourly number you typed survives an update', () => assert.ok(JSON.stringify(buildTemplate(base, { page, settings, reviews: [], images: {}, keepCount: '12' })).includes('"count":"12"')));
test('product is a draft with 3 packs', () => { const i = productInput({ product, page, handle: 'seal', suffix: 'universal-pro-pt-seal-1234', files: [] }); assert.equal(i.status, 'DRAFT'); assert.deepEqual(i.variants.map((v) => [v.price, v.inventoryItem.cost]), [['14.95', '6.50'], ['24.95', '10.00'], ['34.95', undefined]]); assert.ok(i.tags.includes('free-gift-eligible')); });
test('only tester templates can be written', () => { for (const x of ['universal-pro', 'universal-pro-socket', 'valentine-hug', 'universal-pro-pt-', 'universal-pro-pt-a/../x', 'universal-pro-pt-a.json']) assert.ok(!SUFFIX_RE.test(x), x); assert.ok(SUFFIX_RE.test('universal-pro-pt-seal-tape-12ab')); });
test('links are safe and photos are cleaned', () => { for (const x of ['http://127.0.0.1/', 'https://localhost/', 'file:///etc', 'http://[::1]/', 'https://a.internal/x', 'https://x.com:8080/']) assert.throws(() => safeUrl(x));
  assert.equal(tidyImage('//ae01.alicdn.com/kf/S1.jpg_960x960q75.jpg_.avif', 'https://a.com'), 'https://ae01.alicdn.com/kf/S1.jpg'); assert.equal(tidyImage('https://x.com/loox/1.jpg'), null); assert.equal(tidyImage('https://ae-pic-a1.aliexpress-media.com/kf/S1.png_220x220q75.png_.avif'), 'https://ae-pic-a1.aliexpress-media.com/kf/S1.png'); assert.equal(tidyImage('https://ae-pic-a1.aliexpress-media.com/kf/Sd03/232x96.png'), null);
  const h = parseHtml('<title>T</title><script>bad()</script><img src="/a.jpg"><img class="review-photo" src="/b.jpg"><p>Hello</p>', 'https://x.com'); assert.deepEqual(h.images, ['https://x.com/a.jpg']); assert.ok(!h.text.includes('bad')); });
test('ad library reading', () => { const d = parseAdLibrary('~240 results\nLibrary ID: 1234567890\nStarted running on Nov 3, 2026\nLibrary ID: 1234567890\nStarted running on Nov 3, 2026', new Date('2026-12-29T00:00:00Z')); assert.equal(d.total, 240); assert.equal(d.ads.length, 1); assert.equal(d.ads[0].days_running, 56); });
