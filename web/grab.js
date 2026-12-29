// The "Grab" bookmark. It runs only when you click it, on the page you are looking at, and only sends that page to your tool.
export const grabSource = (app) => `javascript:(${String(function (APP) {
  var ads = /facebook\.com$/.test(location.hostname.replace(/^www\./, '')) && location.pathname.indexOf('/ads/library') === 0;
  var bad = '[class*="review" i],[id*="review" i],[class*="feedback" i],[class*="loox" i],[class*="customer-photo" i]';
  var side = '[class*="sidecart" i],[class*="side-cart" i],[class*="cart-drawer" i],[id*="cart-drawer" i],[class*="mini-cart" i],[class*="minicart" i],header,footer,nav,[class*="footer" i],[class*="category" i][class*="menu" i],[class*="categoey" i]';
  var pics = [], vids = [], hidden = [], junk = [];
  var other = function (el) { var a = el.closest('a[href]'); if (!a) return false; var u; try { u = new URL(a.href); } catch (e) { return false; } return /\/(item|products?|goods|dp|p)\//.test(u.pathname) && u.pathname !== location.pathname; };
  var walk = function (root) {
    root.querySelectorAll('img').forEach(function (i) { var s = i.currentSrc || i.src || ''; if (!s || s.indexOf('data:') === 0 || i.closest(bad) || i.closest(side) || other(i)) return; var r = i.naturalWidth / (i.naturalHeight || 1); if (r > 2.2 || r < 0.4) return; if (i.naturalWidth >= 250 || (/alicdn|aliexpress-media|kwcdn/.test(s) && i.naturalWidth >= 100)) pics.push(s); });
    root.querySelectorAll('video,video source').forEach(function (v) { var s = v.currentSrc || v.src || ''; if (/^https/.test(s) && !v.closest(bad) && !other(v)) vids.push(s); });
    root.querySelectorAll('*').forEach(function (e) { if (e.shadowRoot) { Array.prototype.forEach.call(e.shadowRoot.children, function (c) { if (c.tagName !== 'STYLE' && c.innerText) hidden.push(c.innerText); }); walk(e.shadowRoot); } });
  };
  var text = document.body.innerText;
  if (!ads) {
    walk(document);
    document.querySelectorAll('a[href]').forEach(function (a) { if (other(a) && a.innerText.trim().length > 12) junk.push(a.innerText.trim()); });
    document.querySelectorAll(side).forEach(function (n) { var t = (n.innerText || '').trim(); if (t.length > 12) junk.push(t); });
    junk.sort(function (a, b) { return b.length - a.length; }).forEach(function (j) { text = text.split(j).join(''); });
    text = hidden.join('\n').slice(0, 20000) + '\n' + text;
  }
  var d = { type: 'pt-grab', what: ads ? 'ads' : 'page', url: location.href.split('#')[0].split('?')[0] + (ads || /kalodata\.com$/.test(location.hostname) ? location.search : ''), title: document.title, text: text.slice(0, ads ? 390000 : 58000), images: pics.slice(0, 60), videos: vids.slice(0, 8) };
  try { navigator.clipboard.writeText(JSON.stringify(d)).catch(function () {}); } catch (e) {}
  var w = window.open(APP + '#/grab', '_blank'), o = new URL(APP).origin;
  window.addEventListener('message', function f(e) { if (e.origin === o && e.data === 'pt-ready' && w) { w.postMessage(d, o); window.removeEventListener('message', f); } });
}).replace(/\n\s*/g, ' ')})(${JSON.stringify(app)})`;
export const readGrab = (d) => { try { if (typeof d === 'string') d = JSON.parse(d); } catch { return null; }
  if (d?.type !== 'pt-grab' || typeof d.text !== 'string' || !/^https?:/.test(d.url || '')) return null; const l = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string').slice(0, 60) : []);
  return { what: d.what === 'ads' ? 'ads' : /^https:\/\/(www\.)?kalodata\.com\//.test(d.url) ? 'kalodata' : 'page', url: d.url, title: String(d.title || '').slice(0, 300), text: d.text.slice(0, 390000), images: l(d.images), videos: l(d.videos) }; };
