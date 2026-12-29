// Talks to Shopify. Never deletes anything, and never touches the Shop channel except to take products OFF it.
const VERSION = '2026-10';
let SHOP = null, token = null, until = 0;
export function useStore(domain) { if (domain !== SHOP) { SHOP = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(domain || '') ? domain : null; token = null; } }
async function access() {
  if (!SHOP) throw new Error('Add your store address in Setup first.');
  if (token && Date.now() < until) return token;
  const id = Deno.env.get('SHOPIFY_CLIENT_ID'), secret = Deno.env.get('SHOPIFY_CLIENT_SECRET');
  if (!id || !secret) throw new Error('Shopify is not connected yet. See Setup.');
  const r = await fetch(`https://${SHOP}/admin/oauth/access_token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('Shopify did not accept the app keys. Check that the app is installed on your store.');
  const d = await r.json(); token = d.access_token; until = Date.now() + (d.expires_in - 600) * 1000; return token;
}
export async function gql(query, variables = {}) {
  const r = await fetch(`https://${SHOP}/admin/api/${VERSION}/graphql.json`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-shopify-access-token': await access() }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(60000) });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || d.errors) { console.error('shopify', r.status, JSON.stringify(d?.errors || '').slice(0, 800)); throw new Error(/ACCESS_DENIED|access/i.test(JSON.stringify(d?.errors || '')) ? 'Your Shopify app is missing a permission. Check the list in Setup.' : 'Shopify had a problem. Nothing else was changed. Try again.'); }
  for (const v of Object.values(d.data || {})) if (v?.userErrors?.length) throw new Error('Shopify said: ' + v.userErrors.map((e) => e.message).join(' '));
  return d.data;
}
export const Q = {
  scopes: `{ currentAppInstallation { accessScopes { handle } } shop { name } }`,
  theme: `query($files:[String!]!){ themes(first:1, roles:[MAIN]){ nodes{ id name files(filenames:$files, first:10){ nodes{ filename body{ ... on OnlineStoreThemeFileBodyText { content } ... on OnlineStoreThemeFileBodyBase64 { contentBase64 } } } } } } }`,
  names: `{ themes(first:1, roles:[MAIN]){ nodes{ files(filenames:["templates/product*"], first:100){ nodes{ filename } } } } }`,
  fileCreate: `mutation($files:[FileCreateInput!]!){ fileCreate(files:$files){ files{ id } userErrors{ field message } } }`,
  files: `query($ids:[ID!]!){ nodes(ids:$ids){ ... on MediaImage{ id fileStatus image{ url } } ... on Video{ id fileStatus } } }`,
  staged: `mutation($input:[StagedUploadInput!]!){ stagedUploadsCreate(input:$input){ stagedTargets{ url resourceUrl parameters{ name value } } userErrors{ field message } } }`,
  productSet: `mutation($input:ProductSetInput!,$identifier:ProductSetIdentifiers){ productSet(synchronous:true,input:$input,identifier:$identifier){ product{ id handle status templateSuffix onlineStorePreviewUrl } userErrors{ field message } } }`,
  byHandle: `query($q:String!){ products(first:1, query:$q){ nodes{ id handle } } }`,
  publications: `{ publications(first:30){ nodes{ id catalog{ title } } } }`,
  state: `query($id:ID!){ product(id:$id){ id status handle templateSuffix resourcePublicationsV2(first:30, onlyPublished:false){ nodes{ isPublished publication{ id } } } } }`,
  publish: `mutation($id:ID!,$input:[PublicationInput!]!){ publishablePublish(id:$id,input:$input){ userErrors{ field message } } }`,
  unpublish: `mutation($id:ID!,$input:[PublicationInput!]!){ publishableUnpublish(id:$id,input:$input){ userErrors{ field message } } }`,
  preview: `query($id:ID!){ product(id:$id){ onlineStorePreviewUrl onlineStoreUrl } shop{ myshopifyDomain primaryDomain{ url } } }`,
  catalog: `{ products(first:100, query:"status:active", sortKey:UPDATED_AT, reverse:true){ nodes{ id title handle featuredMedia{ preview{ image{ url } } } priceRangeV2{ minVariantPrice{ amount } } } } }`,
  status: `mutation($product:ProductUpdateInput!){ productUpdate(product:$product){ product{ id status } userErrors{ field message } } }`,
};
export async function themeFiles(names) {
  const d = await gql(Q.theme, { files: names }); const t = d.themes.nodes[0]; const out = {};
  for (const f of t?.files?.nodes || []) out[f.filename] = f.body?.content ?? (f.body?.contentBase64 ? new TextDecoder().decode(Uint8Array.from(atob(f.body.contentBase64), (c) => c.charCodeAt(0))) : null);
  return out;
}
export async function templateNames() {
  const d = await gql(Q.names); return (d.themes.nodes[0]?.files?.nodes || []).map((f) => f.filename);
}
export async function waitFiles(ids, onStep, tries = 40) {
  for (let i = 0; i < tries; i++) {
    const d = await gql(Q.files, { ids }); const bad = d.nodes.filter((x) => x?.fileStatus === 'FAILED');
    if (bad.length) { const e = new Error('Shopify could not copy one of the photos or videos.'); e.failed = bad.map((b) => b.id); throw e; }
    if (d.nodes.every((x) => x?.fileStatus === 'READY')) return d.nodes;
    await onStep?.(i); await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error('Shopify is still copying your files. Wait a minute and try again.');
}
export async function channels(WANT) {
  const d = await gql(Q.publications); const name = (p) => String(p.catalog?.title || '').replace(/^.*? for /, '');
  const all = d.publications.nodes.map((p) => ({ id: p.id, name: name(p) }));
  const want = WANT.map((w) => { const f = all.find((p) => p.name === w); if (!f) throw new Error(`Your store does not have the "${w}" sales channel. Add it in Shopify, or untick it in Setup.`); return f; });
  return { want, others: all.filter((p) => !WANT.includes(p.name)) };
}
