// Competitor research: finds stores selling the same thing, judges the owner's checklist, and writes ad ideas from it.
import { ask, search, HAIKU, SONNET, PROMPTS, obj, list, str, bool, int, maybe } from './claude.js';
import { adDays, adPlan, landedCost, order } from './calc.js';
import { finishAds } from './ads.js';
import { domainOf } from './read.js';
const tag = (t) => String(t || '').replace(/<\/?page>/gi, ''), cut = (x, m) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, m);
const MARKET = ['aliexpress.com', 'aliexpress.us', 'temu.com', 'alibaba.com', 'dhgate.com', 'amazon.com', 'ebay.com', 'walmart.com', 'etsy.com', 'pinterest.com', 'youtube.com', 'facebook.com', 'instagram.com', 'tiktok.com'];
const isMarket = (d) => MARKET.some((m) => d === m || d.endsWith('.' + m));
const factLines = (p) => [...(p.facts || []).map((f) => f.fact).filter((f) => !/[$]\s?\d/.test(f)), ...String(p.my_claims || '').split('\n').map((x) => x.trim()).filter(Boolean)];

/** Searches the web. Returns up to 3 store pages to read, plus what buyers complain about. Every link comes from the search itself. */
export async function findRivals(db, { p, settings, have }) {
  const s = await search(db, { product: p.id, purpose: 'Find competitors', system: PROMPTS.find, blocked: ['pinterest.com', 'youtube.com', 'temu.com', 'aliexpress.com', 'alibaba.com'], content: `PRODUCT: ${p.page?.title || p.name}\nWHAT IT DOES:\n<page>${tag(factLines(p).slice(0, 10).join('\n')) || 'unknown'}</page>` });
  if (!s.results.length) return { stores: [], complaints: [] };
  const pages = s.results.slice(0, 40), r = await ask(db, { product: p.id, purpose: 'Sort competitors', model: HAIKU, system: PROMPTS.sort, maxTokens: 3000, schema: obj({ rivals: list(obj({ number: int, price: maybe, offer: str })), complaints: list(obj({ text: str, number: int })) }), content: `PRODUCT: ${p.page?.title || p.name}\n\nPAGES:\n<page>${pages.map((x, i) => `${i + 1}. ${tag(x.title)} ${x.url}`).join('\n')}</page>\n\nNOTES:\n<page>${tag(s.text).slice(0, 12000)}</page>` });
  const own = String(settings.store_name || '').toLowerCase().replace(/[^a-z0-9]/g, ''), seen = new Set(have), stores = [];
  for (const x of r.rivals) { const pg = pages[x.number - 1], d = pg && domainOf(pg.url); if (!d || seen.has(d) || isMarket(d) || (own.length > 3 && d.replace(/[^a-z0-9]/g, '').includes(own))) continue; seen.add(d); stores.push({ url: pg.url, site: d, title: pg.title, price: x.price > 0 ? x.price : null, offer: cut(x.offer, 160) }); if (stores.length >= 3) break; }
  return { stores, complaints: r.complaints.filter((c) => pages[c.number - 1]).slice(0, 6).map((c) => ({ text: cut(c.text, 200), url: pages[c.number - 1].url })) };
}

const YES = obj({ ok: bool, why: str });
/** Answers the checklist questions that need judgment, and sizes up each competitor. The number checks are done in calc.js. */
export async function judge(db, { p, settings, sources, ads }) {
  const top = adPlan(p, ads).groups.slice(0, 8), r = await ask(db, { product: p.id, purpose: 'Criteria report', model: SONNET, system: PROMPTS.judge(settings), maxTokens: 3000,
    schema: obj({ criteria: obj({ fits_35: YES, no_sizes: YES, easy_upsell: YES, all_year: YES }), rivals: list(obj({ number: int, same: bool, angle: str, offer: str, weak: str })), summary: str, openings: list(str) }),
    content: `PRODUCT: ${p.name}\nWHO BUYS: ${p.for_gift ? 'someone buying a gift' : 'someone buying it for themselves'}\n\nFACTS:\n<page>${tag(factLines(p).join('\n')) || 'none'}</page>\n\nCOMPETITORS:\n${sources.map((x, i) => `Competitor ${i + 1}: ${x.domain}\n<page>${tag(x.title)}\n${tag(x.raw_text).slice(0, 5000)}</page>`).join('\n') || 'none found'}\n\nADS RUNNING NOW:\n<page>${top.map((g) => tag(`${g.hook} (${g.days} days, ${g.copies} copies)`)).join('\n') || 'none read yet'}</page>\n\nTIKTOK SALES: ${p.tiktok ? `${p.tiktok.sold ?? '?'} sold, ${p.tiktok.period || 'last 30 days'}` : 'not read yet'}` });
  const criteria = Object.fromEntries(Object.entries(r.criteria).map(([k, v]) => [k, { ok: v.ok, why: cut(v.why, 240) }]));
  const rivals = sources.map((x, i) => { const y = r.rivals.find((v) => v.number === i + 1); return { source_id: x.id, site: x.domain, url: x.url, price: x.found?.price > 0 ? x.found.price : null, same: y ? y.same : null, angle: cut(y?.angle, 200), offer: cut(y?.offer, 160), weak: cut(y?.weak, 240), added: x.method !== 'found' }; });
  return { criteria, rivals, summary: cut(r.summary, 500), openings: r.openings.slice(0, 5).map((x) => cut(x, 240)), judged_at: new Date().toISOString() };
}

/** Hooks first, then the words, photos and videos. Built on the ads that are running now. */
export async function adIdeas(db, { p, settings, ads, reviews, link }) {
  const o = order(p.price_1, landedCost(p), settings), res = p.research || {}, top = adPlan(p, ads, o?.breakevenCpa ?? null).groups.slice(0, 10), real = reviews.filter((x) => x.is_real && x.product_id === p.id), $ = (v) => (v === null || v === undefined ? null : `$${Number(v).toFixed(2)}`);
  const r = await ask(db, { product: p.id, purpose: 'Ad ideas', model: SONNET, system: PROMPTS.adcopy(settings), maxTokens: 8000,
    schema: obj({ hooks: list(obj({ hook: str, from: str, why: str })), primaries: list(obj({ style: str, text: str })), headlines: list(str), descriptions: list(str), statics: list(obj({ headline: str, scene: str })), videos: list(obj({ title: str, shots: list(obj({ see: str, hear: str, say: str })) })) }),
    content: `PRODUCT: ${p.page?.title || p.name}\nWHO BUYS: ${p.for_gift ? 'someone buying a gift for a person they love' : 'someone buying it for themselves'}. ${p.page?.plan?.buyer || ''}\nPRICES: Buy 1 is ${$(p.price_1)}${p.compare_1 ? `, was ${$(p.compare_1)}` : ''}${p.price_2 ? `. Buy 2 is ${$(p.price_2)}` : ''}${p.price_3 ? `. Buy 3 is ${$(p.price_3)}` : ''}.\n\nFACTS:\n<page>${tag(factLines(p).join('\n'))}</page>\n\nOUR PAGE'S HOOK: ${tag(p.page?.hook) || 'none'}\nOUR ANGLE: ${tag(p.page?.plan?.angle) || 'none'}\n\nADS RUNNING NOW, best first:\n<page>${top.map((g) => tag(`- ${g.days} days, ${g.copies} copies, ${g.stores} stores. ${g.top.words || g.hook}${g.top.offer ? ` Offer: ${g.top.offer}` : ''}`)).join('\n') || 'none read yet'}</page>\n\nCOMPETITORS:\n<page>${(res.rivals || []).filter((x) => x.same !== false).map((x) => tag(`- ${x.site}: ${x.angle} Weak spot: ${x.weak}`)).join('\n') || 'none'}</page>\n\nOPENINGS THEY MISS:\n${(res.openings || []).join('\n') || 'none'}\n\nCOMPLAINTS about this kind of product:\n<page>${(res.complaints || []).map((x) => tag(x.text)).join('\n') || 'none'}</page>\n\nREVIEWS from our real buyers:\n<page>${real.slice(0, 12).map((x) => tag(x.body).slice(0, 400)).join('\n') || 'none'}</page>` });
  if (r.primaries.length < 3 || !r.hooks.length) throw new Error('The ad ideas came back short. Try again.');
  return { ...finishAds(r, { p, settings, reviews, link }), ads_read: ads.length, days: Math.max(0, ...ads.map((a) => adDays(a) || 0)), made_at: new Date().toISOString() };
}
