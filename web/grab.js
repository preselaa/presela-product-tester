// The "Grab" bookmark. It runs only when you click it, on the page you are looking at, and only sends that page to your tool.
// Keep comments out of the function below. It is squeezed onto one line, so a // comment would cut it off.
// isBad: "preview" also has the word review in it, and AliExpress calls its main photos and video that.
// away: a photo that links to another page is a related product, not this one.
// parts: AliExpress only loads the description, its photos and the full specs when you scroll to them. Chrome lets the new tab open up to 5 seconds after your click.
export const grabSource = (app) => `javascript:(${String(function (APP) {
  var ads = /facebook\.com$/.test(location.hostname.replace(/^www\./, '')) && location.pathname.indexOf('/ads/library') === 0;
  var isBad = function (el) { for (; el && el.getAttribute; el = el.parentElement) if (/(^|[^p])review|feedback|loox|customer-photo/i.test((el.getAttribute('class') || '') + ' ' + (el.id || ''))) return true; return false; };
  var side = '[class*="sidecart" i],[class*="side-cart" i],[class*="cart-drawer" i],[id*="cart-drawer" i],[class*="mini-cart" i],[class*="minicart" i],header,footer,nav,[class*="footer" i],[class*="category" i][class*="menu" i],[class*="categoey" i]';
  var pics = [], vids = [], hidden = [], junk = [];
  var other = function (el) { var a = el.closest('a[href]'); if (!a) return false; var u; try { u = new URL(a.href); } catch (e) { return false; } return /\/(item|products?|goods|dp|p)\//.test(u.pathname) && u.pathname !== location.pathname; };
  var away = function (el) { var a = el.closest('a[href]'); if (!a) return false; var u; try { u = new URL(a.href); } catch (e) { return false; } return /^http/.test(u.protocol) && u.pathname !== location.pathname && !/\.(jpe?g|png|webp|avif|gif)/i.test(u.pathname); };
  var walk = function (root) {
    root.querySelectorAll('img').forEach(function (i) { var s = i.currentSrc || i.src || ''; if (!s || s.indexOf('data:') === 0 || isBad(i) || i.closest(side) || away(i)) return; var r = i.naturalWidth / (i.naturalHeight || 1); if (r > 2.2 || r < 0.4) return; if (i.naturalWidth >= 250 || (/alicdn|aliexpress-media|kwcdn/.test(s) && i.naturalWidth >= 100)) pics.push(s); });
    root.querySelectorAll('video,video source').forEach(function (v) { var s = v.currentSrc || v.src || ''; if (/^https/.test(s) && !isBad(v) && !away(v)) vids.push(s); });
    root.querySelectorAll('*').forEach(function (e) { if (e.shadowRoot) { Array.prototype.forEach.call(e.shadowRoot.children, function (c) { if (c.tagName !== 'STYLE' && c.innerText) hidden.push(c.innerText); }); walk(e.shadowRoot); } });
  };
  var note = document.createElement('div'); note.textContent = 'Reading the whole page...'; note.style.cssText = 'position:fixed;left:50%;top:20px;transform:translateX(-50%);z-index:2147483647;background:#ffc83d;color:#14213d;font:700 18px sans-serif;padding:14px 22px;border-radius:8px';
  var read = function () {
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
    var o = new URL(APP).origin, w = null;
    window.addEventListener('message', function (e) { if (e.origin === o && e.data === 'pt-ready' && w && e.source === w) w.postMessage(d, o); });
    var go = function () { w = window.open(APP + '#/grab', '_blank'); return w; };
    if (!go()) { note.textContent = 'Click here to open the tester'; note.style.cursor = 'pointer'; note.onclick = function () { go(); note.remove(); }; document.body.append(note); }
  };
  var parts = ['#nav-specification', '#nav-description'].map(function (x) { return document.querySelector(x); }).filter(Boolean);
  if (ads || !parts.length) return read();
  var y = window.scrollY, wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }; document.body.append(note);
  parts.reduce(function (p, box) { return p.then(function () { box.scrollIntoView(); return wait(450); }).then(function () {
    var more = Array.prototype.find.call(box.querySelectorAll('button,a,span,div'), function (e) { return /^view more$/i.test((e.textContent || '').trim()) && !e.children.length; }); if (more) more.click(); return wait(550); }); }, Promise.resolve())
    .then(function () { return wait(600); }).catch(function () {}).then(function () { window.scrollTo(0, y); note.remove(); read(); });
}).replace(/\n\s*/g, ' ')})(${JSON.stringify(app)})`;
export const readGrab = (d) => { try { if (typeof d === 'string') d = JSON.parse(d); } catch { return null; }
  if (d?.type !== 'pt-grab' || typeof d.text !== 'string' || !/^https?:/.test(d.url || '')) return null; const l = (a) => (Array.isArray(a) ? [...new Set(a.filter((x) => typeof x === 'string'))].slice(0, 60) : []);
  return { what: d.what === 'ads' ? 'ads' : /^https:\/\/(www\.)?kalodata\.com\//.test(d.url) ? 'kalodata' : 'page', url: d.url, title: String(d.title || '').slice(0, 300), text: d.text.slice(0, 390000), images: l(d.images), videos: l(d.videos) }; };
