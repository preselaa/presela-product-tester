// Reads a product page. Honest reader: if a site says no, it stops and asks you to paste instead.
export const domainOf = (u) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch { return null; } };
export function safeUrl(u) {
  let x; try { x = new URL(String(u).trim()); } catch { throw new Error('That link does not look right.'); }
  if (x.protocol !== 'https:' && x.protocol !== 'http:') throw new Error('Use a normal web link.');
  const h = x.hostname.toLowerCase();
  if (!h.includes('.') || /^[\d.]+$/.test(h) || h.includes(':') || /(^|\.)(localhost|local|internal|lan|home|arpa)$/.test(h) || x.username || x.port) throw new Error('That link cannot be opened.');
  return x;
}
export async function get(u, { max = 4e6, accept = 'text/html,application/json;q=0.9,*/*;q=0.5', timeout = 20000 } = {}) {
  let x = safeUrl(u);
  for (let i = 0; i < 5; i++) {
    const r = await fetch(x, { redirect: 'manual', signal: AbortSignal.timeout(timeout), headers: { 'user-agent': 'Mozilla/5.0 (compatible; PreselaProductTester/1.0)', accept, 'accept-language': 'en-US,en;q=0.9' } });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { x = safeUrl(new URL(r.headers.get('location'), x).href); await r.body?.cancel(); continue; }
    if (Number(r.headers.get('content-length') || 0) > max) { await r.body?.cancel(); throw new Error('File is too big.'); }
    const chunks = []; let size = 0;
    for await (const c of r.body ?? []) { size += c.length; if (size > max) throw new Error('File is too big.'); chunks.push(c); }
    const b = new Uint8Array(size); let o = 0; for (const c of chunks) { b.set(c, o); o += c.length; }
    return { ok: r.ok, status: r.status, type: (r.headers.get('content-type') || '').split(';')[0].trim(), bytes: b, url: x.href, text: () => new TextDecoder().decode(b) };
  }
  throw new Error('That link keeps redirecting.');
}
const ent = (s) => String(s).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Math.min(+d, 0x10ffff)));
export const toText = (html) => ent(String(html).replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr)>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
// Customer photos and review photos are skipped, plus icons and logos.
const SKIP = /review|loox|judge\.?me|yotpo|stamped|okendo|ugc|customer|feedback|avatar|testimonial|trustpilot|icon|logo|badge|payment|sprite|flag|\.svg|\.gif|pixel|spacer|placeholder|favicon|1x1/i;
export function tidyImage(u, base) {
  let s = ent(String(u || '').trim()); if (!s || s.startsWith('data:')) return null;
  try { s = new URL(s, base).href; } catch { return null; }
  if (!/^https?:/.test(s) || SKIP.test(s) || /\/\d{1,3}x\d{1,3}\.(?:png|jpe?g|webp)|-\d{1,3}-\d{1,3}\.png/i.test(s)) return null; // small icons too
  s = s.replace(/^http:/, 'https:').replace(/(\.(?:jpe?g|png|webp))_[^/?]*$/i, '$1'); // AliExpress size tails
  if (/cdn\.shopify\.com|\/cdn\/shop\//.test(s)) { const x = new URL(s); x.searchParams.delete('width'); x.searchParams.delete('height'); x.searchParams.delete('crop'); s = x.href.replace(/_(?:\d+x\d*|\d*x\d+|small|medium|large|grande|compact)(?=\.(?:jpe?g|png|webp))/i, ''); }
  return s;
}
export const tidyList = (list, base, max = 40) => { const seen = new Set(), out = []; for (const u of list || []) { const s = tidyImage(u, base); const k = s?.split('?')[0]; if (s && !seen.has(k)) { seen.add(k); out.push(s); } if (out.length >= max) break; } return out; };
export const tidyVideos = (list, base) => [...new Set((list || []).map((u) => { try { return new URL(ent(u), base).href; } catch { return null; } }).filter((u) => u && /^https:/.test(u) && /\.(mp4|mov)(\?|$)/i.test(u) && !/review|ugc|customer|testimonial/i.test(u)))].slice(0, 8);

export function parseHtml(html, base) {
  const title = ent((html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i) || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim();
  const imgs = [], vids = []; let ld = '';
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const walk = (o) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(walk); if (/Product/.test(String(o['@type']))) { [].concat(o.image || []).forEach((i) => imgs.push(typeof i === 'string' ? i : i?.url)); const off = [].concat(o.offers || [])[0]; ld += `\nName: ${o.name || ''}\nPrice: ${off?.price ?? off?.lowPrice ?? ''} ${off?.priceCurrency || ''}\n${toText(String(o.description || ''))}\n`; } if (o['@graph']) walk(o['@graph']); }; walk(JSON.parse(m[1])); } catch { /* broken data on their site */ }
  }
  for (const m of html.matchAll(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)/gi)) imgs.push(m[1]);
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) { const s = m[0].match(/\b(?:data-src|data-zoom|data-original|src)=["']([^"']+)/i); if (s && !SKIP.test(m[0])) imgs.push(s[1].replace('{width}', '1200')); }
  for (const m of html.matchAll(/https?:[^"'\s<>\\]+\.(?:mp4|mov)[^"'\s<>\\]*/gi)) vids.push(m[0]);
  return { title, text: (ld + '\n' + toText(html)).trim().slice(0, 60000), images: tidyList(imgs, base), videos: tidyVideos(vids, base) };
}
export async function readPage(u) {
  const x = safeUrl(u);
  // Shopify stores share clean product data at the same address plus ".json".
  const m = x.pathname.match(/\/products\/([^/]+)/);
  if (m) try {
    const r = await get(`${x.origin}/products/${m[1]}.json`); const p = r.ok && JSON.parse(r.text()).product;
    if (p?.title) return { title: p.title, images: tidyList((p.images || []).map((i) => i.src), x.origin), videos: [], text: `Name: ${p.title}\nPrices: ${(p.variants || []).slice(0, 12).map((v) => `${v.title}: ${v.price}${v.compare_at_price ? ` (was ${v.compare_at_price})` : ''}`).join('; ')}\n${toText(p.body_html || '')}`.slice(0, 60000) };
  } catch { /* not a Shopify store, read it the normal way */ }
  const r = await get(x.href);
  if (!r.ok) return { blocked: true, why: `The site said no (${r.status}).` };
  const p = parseHtml(r.text(), r.url);
  if (p.text.length < 500 || /captcha|verify you are human|access denied|unusual traffic|enable javascript|robot check/i.test(p.text.slice(0, 1500))) return { blocked: true, why: 'The site blocked the tool.' };
  return p;
}
