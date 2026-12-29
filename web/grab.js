// The "Grab" bookmark. It runs only when you click it, on the page you are looking at, and only sends that page to your tool.
export const grabSource = (app) => `javascript:(${String(function (APP) {
  var ads = /facebook\.com$/.test(location.hostname.replace(/^www\./, '')) && location.pathname.indexOf('/ads/library') === 0;
  var bad = '[class*="review" i],[id*="review" i],[class*="feedback" i],[class*="loox" i],[class*="customer-photo" i]';
  var pics = [], vids = [];
  if (!ads) {
    document.querySelectorAll('img').forEach(function (i) { var s = i.currentSrc || i.src || ''; if (!s || s.indexOf('data:') === 0 || i.closest(bad)) return; if (i.naturalWidth >= 250 || (/alicdn|kwcdn/.test(s) && i.naturalWidth >= 40)) pics.push(s); });
    document.querySelectorAll('video,video source').forEach(function (v) { var s = v.currentSrc || v.src || ''; if (/^https/.test(s) && !v.closest(bad)) vids.push(s); });
  }
  var d = { type: 'pt-grab', what: ads ? 'ads' : 'page', url: location.href.split('#')[0], title: document.title, text: document.body.innerText.slice(0, ads ? 390000 : 58000), images: pics.slice(0, 60), videos: vids.slice(0, 8) };
  try { navigator.clipboard.writeText(JSON.stringify(d)).catch(function () {}); } catch (e) {}
  var w = window.open(APP + '#/grab', '_blank'), o = new URL(APP).origin;
  window.addEventListener('message', function f(e) { if (e.origin === o && e.data === 'pt-ready' && w) { w.postMessage(d, o); window.removeEventListener('message', f); } });
}).replace(/\n\s*/g, ' ')})(${JSON.stringify(app)})`;
export const readGrab = (d) => { try { if (typeof d === 'string') d = JSON.parse(d); } catch { return null; }
  if (d?.type !== 'pt-grab' || typeof d.text !== 'string' || !/^https?:/.test(d.url || '')) return null; const l = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string').slice(0, 60) : []);
  return { what: d.what === 'ads' ? 'ads' : 'page', url: d.url, title: String(d.title || '').slice(0, 300), text: d.text.slice(0, 390000), images: l(d.images), videos: l(d.videos) }; };
