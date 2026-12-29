// Money and Pass/Fail rules. Used by both the screen and the engine, so they always agree.
export const n = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));
export const landedCost = (p) => {
  const i = n(p.item_cost); if (i === null) return null;
  return round2(i + (n(p.ship_cost) ?? 0) + (n(p.tax_cost) ?? 0));
};
export const round2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
export const costFor = (p, qty) => {
  const one = landedCost(p);
  if (qty === 1) return one;
  const own = n(p['cost_' + qty]);
  return own !== null ? own : one === null ? null : round2(one * qty); // no bundle quote yet = assume full price each
};
// Money from one order before ads. Shipping protection counts at the share of buyers who keep it.
export function order(price, cost, s) {
  price = n(price); cost = n(cost);
  if (price === null || cost === null) return null;
  const income = price + Number(s.shipping_income) + Number(s.protection_price) * Number(s.protection_rate);
  const fees = income * Number(s.card_fee_pct) / 100 + Number(s.card_fee_fixed);
  const left = income - fees - cost;
  return { income: round2(income), fees: round2(fees), cost, breakevenCpa: round2(left), breakevenRoas: left > 0 ? round2(income / left) : null };
}
export const profitAt = (o, cpa) => (o ? round2(o.breakevenCpa - cpa) : null);
export const ends95 = (v) => n(v) !== null && Math.round(n(v) * 100) % 100 === 95;

export function verdict(p) {
  const cost = landedCost(p), price = n(p.price_1), ads = n(p.active_ads), days = n(p.longest_ad_days);
  const r = (label, ok, note) => ({ label, ok, note });
  const must = [
    r('Sells under $35', price === null ? null : price < 35, price === null ? 'Add a price' : '$' + price.toFixed(2)),
    r('Costs under $15', cost === null ? null : !p.cost_is_regular_price ? null : cost < 15,
      cost === null ? 'Add the supplier cost' : !p.cost_is_regular_price ? 'Confirm it is the normal price, not a deal' : '$' + cost.toFixed(2) + (cost <= 10 ? ' (great)' : cost < 15 ? ' (ok, $7-10 is better)' : '')),
    r('Makes sense for buyers 35+', p.fits_35 ?? null, p.fits_35 == null ? 'Your call' : ''),
    r('Under 250 active ads', ads === null ? null : ads < 250 || p.can_undercut === true, ads === null ? 'Check the Ad Library' : ads + ' ads' + (ads >= 250 && p.can_undercut ? ', but you can undercut' : '')),
    r('Ads running 30+ days', days === null ? null : days >= 30, days === null ? 'Check the Ad Library' : days + ' days'),
  ];
  const bonus = [r('No sizes', p.no_sizes ?? null, ''), r('Easy upsell', p.easy_upsell ?? null, ''), r('Sells all year', p.all_year ?? null, '')];
  const result = must.some((x) => x.ok === false) ? 'Fail' : must.some((x) => x.ok === null) ? 'Need info' : 'Pass';
  return { result, must, bonus };
}

// Turn copied Ad Library text into ads. Dates and counts are read exactly, never guessed.
export function parseAdLibrary(text, today = new Date()) {
  const t = String(text || '');
  const c = t.match(/~?\s*([\d,]+)\+?\s+results?\b/i);
  const total = c ? Number(c[1].replace(/,/g, '')) : null;
  const parts = t.split(/Library ID:\s*/i).slice(1);
  const ads = parts.map((part) => {
    const id = (part.match(/^\s*(\d{6,})/) || [])[1] || null;
    const s = part.match(/Started running on\s+([A-Z][a-z]{2,8}\.? \d{1,2}, \d{4}|\d{1,2} [A-Z][a-z]{2,8}\.? \d{4})/);
    const d = s ? new Date(s[1].replace('.', '') + ' UTC') : null;
    const ok = d && !isNaN(d);
    return { library_id: id, started_on: ok ? d.toISOString().slice(0, 10) : null,
      days_running: ok ? Math.max(0, Math.floor((today - d) / 864e5)) : null, body: part.slice(0, 1500) };
  }).filter((a) => a.library_id);
  const seen = new Set();
  return { total, ads: ads.filter((a) => !seen.has(a.library_id) && seen.add(a.library_id)) };
}

// What kind of link is this? You can always change it on screen.
export function kindOf(url) {
  let h; try { h = new URL(/^https?:/i.test(url) ? url : 'https://' + url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return null; }
  if (!h.includes('.')) return null;
  if (/(^|\.)kalodata\.com$/.test(h)) return 'kalodata';
  return /(^|\.)(aliexpress\.(com|us)|temu\.com|alibaba\.com|1688\.com|cjdropshipping\.com|dhgate\.com|banggood\.com|made-in-china\.com|zendrop\.com|spocket\.co|doba\.com|wiio\.io)$/.test(h) ? 'supplier' : 'competitor';
}
export const findLinks = (text) => [...new Set((String(text || '').match(/https?:\/\/[^\s<>"']+/gi) || []).map((u) => u.replace(/[),.;]+$/, '')))].slice(0, 8);

export const to95 = (v) => Math.max(4.95, round2(Math.round(v - 0.95) + 0.95));
// Starting prices: Buy 1 leaves room for about a $13 ad cost, unless a competitor is already cheaper.
export function suggestPrices(p, s, rival) {
  const c1 = landedCost(p); if (c1 === null) return null;
  const extra = Number(s.shipping_income) + Number(s.protection_price) * Number(s.protection_rate), keep = 1 - Number(s.card_fee_pct) / 100;
  const need = (cost, left) => (cost + left + Number(s.card_fee_fixed)) / keep - extra;
  const up = (v) => { let x = to95(v); while (x < v - 0.3) x = round2(x + 1); return x; };
  let one = Math.max(9.95, up(need(c1, 13)));
  if (n(rival) !== null && rival > need(c1, 5) && rival < one) one = to95(rival - 0.5);
  const gain = (price, qty) => order(price, costFor(p, qty), s).breakevenCpa;
  let two = to95(one * 1.75), three = to95(one * 2.4);
  while (gain(two, 2) < gain(one, 1) + 2 && two < one * 2 - 1) two = round2(two + 1);
  while (gain(three, 3) < gain(two, 2) + 2 && three < one * 3 - 1) three = round2(three + 1);
  return { price_1: one, price_2: two, price_3: three };
}

const big = (s) => { const m = String(s || '').replace(/[$,\s]/g, '').match(/^(-?[\d.]+)([kmb])?%?$/i); return m ? round2(Number(m[1]) * ({ k: 1e3, m: 1e6, b: 1e9 }[(m[2] || '').toLowerCase()] || 1)) : null; };
// Reads the labels on a Kalodata product page. Nothing is guessed: no label, no number.
export function parseKalodata(text, title = '') {
  const L = String(text || '').split('\n').map((x) => x.trim()).filter(Boolean), after = (re, ok) => { for (let i = 0; i < L.length; i++) if (re.test(L[i])) for (let k = 1; k <= 2; k++) if (ok.test(L[i + k] || '')) return L[i + k]; return null; };
  const usd = /^\$[\d.,]+[kmb]?$/i, num = /^[\d.,]+[kmb]?$/i;
  const d = { name: String(title).replace(/\s+[A-Z]{2} TikTok Data.*$/, '').trim() || null, period: (L.find((x) => /^Last \d+ Days?/i.test(x)) || '').replace(/\s*\(.*$/, '') || null,
    revenue: big(after(/^Revenue$/i, usd)), sold: big(after(/^Items? Sold$/i, num)), price: big(after(/^(Avg\. Unit Price|Price:?)$/i, usd)), rating: big(after(/^Rating:?$/i, /^\d(\.\d)?$/)) ?? (Number((L.find((x) => /^\d\.\d \/ 5$/.test(x)) || '').split(' ')[0]) || null),
    video_revenue: big(after(/^Video Revenue$/i, usd)), first_seen: (String(text).match(/earliest date recorded:\s*(\d\d\/\d\d\/\d{4})/i) || [])[1] || null };
  return d.revenue === null && d.sold === null ? null : d;
}
export function fromKalodataApi(d) {
  if (!d || (d.revenue == null && d.sales_volumn == null)) return null;
  return { name: d.product_name || null, period: 'Last 30 Days', revenue: n(d.revenue), sold: n(d.sales_volumn), price: n(d.unit_price) ?? n(d.min_price), rating: null, video_revenue: n(d.video_revenue), creators: n(d.creator_number), videos: n(d.video_number), first_seen: d.launch_date || null, trend: Array.isArray(d.revenue_trend) ? d.revenue_trend.map(Number).filter((x) => !isNaN(x)).slice(-60) : null };
}

/** Old price for a pack = what the same number costs bought one at a time. True, and it shows the saving. */
export const packOld = (one, qty, now) => { const v = Math.floor(round2(n(one) * qty) - 0.95) + 0.95; return n(one) !== null && v > (n(now) ?? 0) ? round2(v) : null; };
