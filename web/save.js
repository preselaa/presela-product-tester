// Saving, undo and retry for one product at a time. Nothing in here knows about the screen.
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b), clone = (x) => (x === undefined ? undefined : structuredClone(x)), isObj = (x) => x && typeof x === 'object';
/** Puts two sets of changes together. base = what both started from. If both changed the same thing, mine wins. */
export function merge3(base, mine, theirs) {
  if (same(mine, base)) return clone(theirs); if (same(theirs, base) || same(mine, theirs)) return clone(mine);
  if (Array.isArray(mine) || Array.isArray(theirs) ? !(Array.isArray(mine) && Array.isArray(theirs) && Array.isArray(base) && mine.length === theirs.length && mine.length === base.length) : !(isObj(mine) && isObj(theirs) && isObj(base))) return clone(mine);
  if (Array.isArray(mine)) return mine.map((x, i) => merge3(base[i], x, theirs[i]));
  const out = {}; for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) { const v = merge3(base[k], mine[k], theirs[k]); if (v !== undefined) out[k] = v; } return out;
}
const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* no room or not allowed */ } } };
export const local = store;
/**
 * send(id, patch, rev) saves only if the product is still at that rev. It gives back the new rev, or null when something newer is there.
 * load(id) gets the product as it is now. onState tells the screen what is going on. onMerge says newer things were mixed in.
 */
export function makeSaver({ send, load, onState = () => {}, onMerge = () => {}, wait = 700, backoff = [2000, 4000, 8000, 15000, 30000], keep = store }) {
  const server = {}, shown = {}, pending = {}, undo = {}; let timer = null, busy = null, tries = 0, error = '';
  const key = (id) => `pt-unsaved-${id}`, tell = () => onState(api.state());
  async function push(id) {
    let patch = pending[id]; delete pending[id];
    try {
      for (let i = 0; i < 6; i++) {
        const rev = await send(id, patch, server[id].rev); if (rev) { Object.assign(server[id], clone(patch), { rev }); if (!pending[id]) keep.set(key(id), null); return; }
        const now = await load(id), before = server[id], mixed = {}; for (const k of Object.keys(patch)) mixed[k] = merge3(before[k], patch[k], now[k]);
        if (pending[id]) for (const k of Object.keys(pending[id])) pending[id][k] = merge3(before[k], pending[id][k], now[k]);
        server[id] = clone(now); patch = mixed; onMerge(id, { ...now, ...mixed, ...(pending[id] || {}) }); shown[id] = clone({ ...now, ...mixed, ...(pending[id] || {}) });
      } throw new Error('This product keeps changing somewhere else. Trying again.');
    } catch (x) { pending[id] = { ...patch, ...pending[id] }; const base = {}; for (const k of Object.keys(pending[id])) base[k] = server[id]?.[k]; keep.set(key(id), { patch: pending[id], base, at: Date.now() }); throw x; } // nothing you typed is ever dropped
  }
  const api = {
    state: () => ({ dirty: Object.keys(pending).length > 0, busy: !!busy, error, tries }),
    /** The product was loaded. Anything not saved yet goes back on top. Gives back what to show. */
    loaded(p) {
      const id = p.id, left = keep.get(key(id)), out = clone(p); let back = false;
      if (pending[id]) for (const k of Object.keys(pending[id])) pending[id][k] = out[k] = merge3(server[id]?.[k], pending[id][k], p[k]);
      else if (left?.patch && !busy) { const fresh = {}; for (const k of Object.keys(left.patch)) { const v = merge3(left.base?.[k], left.patch[k], p[k]); if (!same(v, p[k])) fresh[k] = v; } if (Object.keys(fresh).length) { pending[id] = fresh; Object.assign(out, clone(fresh)); back = true; } else keep.set(key(id), null); }
      server[id] = clone(p); shown[id] = clone(out); if (pending[id]) api.soon(); return { product: out, back };
    },
    /** Remember what was there, then save a moment later. what = the box being typed in, so one word is one undo step. */
    change(id, patch, { what = '', noUndo = false } = {}) {
      const was = {}; for (const k of Object.keys(patch)) was[k] = clone(shown[id]?.[k]); const list = (undo[id] ||= []), last = list.at(-1);
      if (!noUndo && !same(was, patch)) { if (what && last?.what === what && Date.now() - last.at < 1500) last.at = Date.now(); else { list.push({ was, what, at: Date.now() }); if (list.length > 60) list.shift(); } }
      shown[id] = { ...shown[id], ...clone(patch) }; pending[id] = { ...pending[id], ...clone(patch) }; const base = {}; for (const k of Object.keys(pending[id])) base[k] = server[id]?.[k]; keep.set(key(id), { patch: pending[id], base, at: Date.now() }); api.soon(); tell();
    },
    /** The page was changed by Claude or a restore. Lets Undo go back to before it. */
    replaced(id, was) { (undo[id] ||= []).push({ was: clone(was), what: '', at: 0 }); },
    canUndo: (id) => !!undo[id]?.length,
    undo(id) { const x = undo[id]?.pop(); if (!x) return null; api.change(id, x.was, { noUndo: true }); return x.was; },
    soon(ms = wait) { clearTimeout(timer); timer = setTimeout(() => api.flush().catch(() => {}), ms); timer.unref?.(); },
    /** Saves everything now. True only when the database said yes to all of it. */
    async flush() {
      clearTimeout(timer); while (busy) await busy.catch(() => {}); const ids = Object.keys(pending); if (!ids.length) return true;
      busy = (async () => { for (const id of ids) await push(id); })(); tell();
      try { await busy; tries = 0; error = ''; } catch (x) { error = x.message || 'Could not save.'; api.soon(backoff[Math.min(tries, backoff.length - 1)]); tries++; } finally { busy = null; }
      tell(); if (Object.keys(pending).length && !error) return api.flush(); return !Object.keys(pending).length;
    },
    rev: (id) => server[id]?.rev, setRev(id, rev) { if (server[id]) server[id].rev = rev; },
  }; return api;
}
