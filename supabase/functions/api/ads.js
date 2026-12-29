// Cleans up the ad words Claude wrote and builds the photo prompts. Plain code, so the same rules hold every time.
import { n } from './calc.js';
const usd = (v) => `$${Number(v).toFixed(2)}`, EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu;
const BANNED = [[/launch price/i, '"launch price"'], [/dies tonight/i, '"dies tonight"'], [/tap shop now/i, '"tap Shop Now"'], [/\b(?:only|just)\s+\d+\s+left\b/i, 'a made-up stock count'], [/\d[\d,]*\+?\s+(?:happy\s+)?(?:customers|buyers|people)\b/i, 'a number of customers']];
/** At most 2 emojis, no link typed by Claude, and the link line at the end. */
export function finishPrimary(text, link) {
  let k = 0; const body = String(text || '').replace(/\*\*/g, '').split('\n').filter((l) => !/^\s*👉|https?:\/\/|\[(?:your )?link\]/i.test(l)).join('\n').replace(EMOJI, (x) => (++k <= 2 ? x : '')).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return `${body}\n\n👉 ${link}`;
}
/** The prompt for one photo ad, in the owner's simple layout. A star rating only shows when real reviews back it up. */
export function staticPrompt({ headline, scene }, { name, price, old, stars, store }) {
  return `Make a square Facebook ad photo, 1080 by 1080. Real photo look, not a drawing.\nAt the very top, in big bold letters: "${headline}"\nUnder it, the photo: ${scene} The product is ${name}. Use the product photo I attach and keep its shape, color and parts exactly the same.\nNear the bottom: ${old ? `the old price ${usd(old)} crossed out, and right under it ` : ''}the price ${usd(price)}, big and bold.\nAt the very bottom, small: "${stars ? `Rated ${stars} stars` : store}"\nKeep it simple. Lots of empty space. No other words, no checkmark lists, no badges, no borders. Spell every word exactly as written.`;
}
export function finishAds(r, { p, settings, reviews, link }) {
  const price = n(p.price_1), old = n(p.compare_1), name = p.page?.title || p.name, clean = (x, m) => String(x || '').replace(/\*\*/g, '').trim().slice(0, m);
  const real = reviews.filter((x) => x.is_real && x.product_id === p.id), stars = real.length ? Math.round(real.reduce((a, x) => a + x.rating, 0) / real.length * 10) / 10 : null, ctx = { name, price, old: old > price ? old : null, stars: stars >= 4.5 ? stars : null, store: settings.store_name };
  const out = { hooks: r.hooks.slice(0, 6).map((h) => ({ hook: clean(h.hook, 200), from: clean(h.from, 160), why: clean(h.why, 240) })), primaries: r.primaries.slice(0, 3).map((x) => ({ style: clean(x.style, 60), text: finishPrimary(x.text, link).slice(0, 2500) })),
    headlines: r.headlines.slice(0, 5).map((x) => clean(x, 80)).map((x) => (/\$\s?\d/.test(x) ? x : `${x.replace(/[.!]*$/, '.')} ${usd(price)}`)), descriptions: r.descriptions.map((x) => clean(x, 90)).filter((x) => x && !/\$\s?\d/.test(x)).slice(0, 3),
    statics: r.statics.slice(0, 4).map((x) => ({ headline: clean(x.headline, 80), prompt: staticPrompt({ headline: clean(x.headline, 80), scene: clean(x.scene, 700) }, ctx) })),
    videos: r.videos.slice(0, 2).map((v) => ({ title: clean(v.title, 80), shots: v.shots.slice(0, 7).map((s) => ({ see: clean(s.see, 500), hear: clean(s.hear, 200), say: clean(s.say, 300) })) })) };
  const said = [...out.primaries.map((x, i) => [`Primary ${i + 1}`, x.text]), ...out.headlines.map((x, i) => [`Headline ${i + 1}`, x])], real$ = [1, 2, 3].flatMap((q) => [n(p['price_' + q]), n(p['compare_' + q])]).filter((x) => x !== null), problems = [];
  for (const [where, t] of said) { for (const [re, w] of BANNED) if (re.test(t)) problems.push(`${where} has ${w}. Take it out.`); for (const m of t.matchAll(/\$\s?(\d+(?:\.\d\d)?)/g)) if (!real$.some((v) => v === Number(m[1]) || (!m[1].includes('.') && Math.floor(v) === Number(m[1])))) problems.push(`${where} says $${m[1]}, which is not one of your prices.`); }
  for (const [i, x] of out.primaries.entries()) if (/\$\s?\d|today only/i.test(x.text.split('\n')[0])) problems.push(`Primary ${i + 1} opens with the price. Move it to the end.`);
  return { ...out, problems: [...new Set(problems)].slice(0, 12) };
}
export const adText = (a) => [...a.hooks.map((h) => h.hook), ...a.primaries.map((x) => x.text), ...a.headlines, ...a.descriptions, ...a.statics.map((x) => x.headline), ...a.videos.flatMap((v) => v.shots.map((s) => s.say))].filter(Boolean).join('\n');
