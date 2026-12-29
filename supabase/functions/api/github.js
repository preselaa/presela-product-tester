// Saves ONE product's own template file to the live theme repo. It can only create or update files with "-pt-" in
// the name (the tool's own pages), so no other page can ever be changed from here.
import { SUFFIX_RE } from './page.js';
let REPO = null, BRANCH = 'main';
export function useRepo(repo, branch) { REPO = /^[\w.-]+\/[\w.-]+$/.test(repo || '') ? repo : null; BRANCH = branch || 'main'; }
const api = (path = '') => { if (!REPO) throw new Error('Add your theme repo in Setup first.'); return `https://api.github.com/repos/${REPO}${path}`; };
const head = () => { const t = Deno.env.get('GITHUB_THEME_TOKEN'); if (!t) throw new Error('GitHub is not connected yet. See Setup.'); return { authorization: `Bearer ${t}`, accept: 'application/vnd.github+json', 'user-agent': 'presela-product-tester', 'x-github-api-version': '2022-11-28' }; };
export async function repoOk() { const r = await fetch(api(), { headers: head(), signal: AbortSignal.timeout(15000) }); const d = await r.json().catch(() => ({})); return r.ok && d.permissions?.push === true; }
export async function readTemplate(suffix) {
  if (!SUFFIX_RE.test(suffix)) throw new Error('Wrong template name.');
  const r = await fetch(api(`/contents/templates/product.${suffix}.json?ref=${encodeURIComponent(BRANCH)}`), { headers: head(), signal: AbortSignal.timeout(20000) });
  if (r.status === 404) return null; if (!r.ok) throw new Error('GitHub did not answer. Check the GitHub key in Setup.');
  const d = await r.json(); return { sha: d.sha, text: new TextDecoder().decode(Uint8Array.from(atob(d.content.replace(/\s/g, '')), (c) => c.charCodeAt(0))) };
}
export async function saveTemplate(suffix, text, title, sha) {
  if (!SUFFIX_RE.test(suffix)) throw new Error('Wrong template name.');
  let bin = ''; for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  const r = await fetch(api(`/contents/templates/product.${suffix}.json`), { method: 'PUT', headers: { ...head(), 'content-type': 'application/json' }, signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ message: `Product Tester: ${sha ? 'update' : 'add'} page for ${title.replace(/\s+/g, ' ').slice(0, 60)}`, content: btoa(bin), branch: BRANCH, ...(sha ? { sha } : {}) }) });
  if (!r.ok) throw new Error(r.status === 409 ? 'The page file changed while saving. Try again.' : 'GitHub would not save the page file. Check the GitHub key in Setup.');
  const d = await r.json(); return d.commit.sha;
}
