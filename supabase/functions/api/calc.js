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
