// The two outside calls that carry a key: Kalodata, and this engine starting its own next step.
export async function kalodata(pid) {
  const r = await fetch('https://www.kalodata.com/openapi/v1/tiktok/product/detail', { method: 'POST', headers: { 'secret-key': Deno.env.get('KALODATA_API_KEY'), 'content-type': 'application/json;charset=UTF-8' }, body: JSON.stringify({ region: 'US', language: 'en-US', currency: 'USD', date_range: 'last30Day', product_id: pid, need_image: 0 }), signal: AbortSignal.timeout(30000) });
  return r.json().catch(() => ({}));
}
export async function nextStep(jwt, product_id) {
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/api`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: Deno.env.get('SUPABASE_ANON_KEY'), authorization: `Bearer ${jwt}` }, body: JSON.stringify({ action: 'auto_next', product_id }), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('next step ' + r.status);
}
