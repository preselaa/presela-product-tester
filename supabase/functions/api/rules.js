// Every rule the tool follows, in one list. The Rules page shows it, and the engine reads the same list, so what you see is what it does.
// Your changes are kept in settings.rules as { off: [ids], text: { id: "new words" } }. The words here are the starting point.

/** kind: write, photos, upsells = told to Claude, so the words can be changed. check, build = done by code, so they can only be on or off. */
export const GROUPS = [
  ['How hard it sells', 'write', [
    ['w_pain', `Open on the buyer's pain. Name the exact moment at home it makes them mad, tired, embarrassed or worried. Make them feel it, then show this product ending it.`],
    ['w_payoff', `Turn every fact into the biggest payoff it honestly gives. Flat: "Turns on by itself." Hard: "Walk in with your hands full. The light is already on."`],
    ['w_oldway', `Call out what the old way costs them: wasted money, sore hands, another trip to the store. You may attack the old way or cheap ones in general. Never attack a named brand.`],
    ['w_punch', `Short punches. Strong verbs. No "may", "can help", "designed to", "perfect for", "elevate", "say goodbye to". Each line must make them want the next one.`],
    ['w_heads', `Every heading is a bold promise or a fight picked with the problem, never a label like "Easy to use".`],
    ['w_gift', `WHO BUYS says if this is a gift. For a gift: talk to the giver, about the look on that person's face, and make the answers about giving it. If not a gift: never call it a gift.`]]],
  ['How it sounds', 'write', [
    ['w_grade', `6th-grade words. Talk like a real person to one buyer. Seniors must get it right away.`],
    ['w_specs', `No specs people won't get (mm, mAh, RPM, lumens, watts, volts, ABS). Never print the number or the word. Say what it means for them, like "costs almost nothing to run" or "tough plastic".`],
    ['w_plain', `No links, no emojis, no colons like "Today only:", no "like X but Y", no dashes in the middle of sentences.`],
    ['w_voice', `STORE'S OWN PAGES show how this owner likes a page to sound. Match that voice and shape. Their facts are about other products, so never use them.`],
    ['w_price', `Never mention price, discounts, delivery times, shipping, refunds or guarantees. The store adds those itself.`],
    ['w_brands', `Never name another brand or store. IDEAS and RIVAL AD HOOKS show which pains sell. Hit the same pain harder in your own words.`]]],
  ['What goes in each part', 'write', [
    ['w_title', `title: 2 to 6 plain words.`],
    ['w_hook', `hook: one line above the price, 4 to 12 words. The pain, then the fix. Like "Get off your knees. Rip out years of grime standing up."`],
    ['w_benefits', `benefits: exactly 5, under 9 words each, no period. The five things that make them want it now. Pick the icon that fits each.`],
    ['w_desc', `description: first line is a bold punch at the problem, under 14 words. Then a new line with 1 or 2 short sentences. Under 40 words in total.`],
    ['w_bullets', `bullets: 5 or 6. bold is 2 to 5 words. text is under 12 words and says what that means for them. Do not repeat the benefits word for word.`],
    ['w_pitch', `pitch_2 and pitch_3: a reason to grab two or three, under 7 words, like "One for each bathroom". No savings or prices.`],
    ['w_compare', `compare: an us against them table. heading picks a fight with the old way, under 8 words. theirs is 1 to 3 words for the ordinary kind, like "Old mops". rows: 5 or 6. what is 1 to 3 words, ours and theirs are under 6 words each. theirs is what an ordinary cheap or old way is like, said flat out in plain words, never about a named brand. No "often", "can be" or "usually". No rows about shipping, refunds or price.`, 'The table holds up to 6 rows.'],
    ['w_sections', `sections: exactly 3, each on a different pain or payoff. Each has a heading (under 8 words) and a body (under 35 words). Use a different photo each time when you can.`, 'The page holds up to 6.'],
    ['w_faqs', `faqs: exactly 4. Pick the 4 biggest reasons a buyer would NOT buy this product, such as will it work for me, is it hard to use, will it last, does it fit, is it worth it over a cheap one. Ask each one the way a doubtful buyer would say it. Answer in 1 to 3 short sentences: a straight answer first, then the fact that proves it, then what it means for them. Leave out any doubt the FACTS cannot answer and pick another. No delivery or refund questions.`, 'The page holds up to 4, because your template adds 3 of its own.'],
    ['w_seo', `seo_title under 60 letters, seo_description under 150 letters.`]]],
  ['Picking photos', 'photos', [
    ['p_brand', `Set other_brand true if you can see any brand name, logo, store name or watermark on the product, box or picture. Common safety marks and plain size words are not brands.`, 'Marked photos wait for you to say "It\'s fine".'],
    ['p_customer', `Set customer_photo true if it looks like a photo a buyer took for a review.`, 'These are left off the page.'],
    ['p_skip', `Set use to skip for size charts, lots of text, collages, blurry photos, or a different product.`]]],
  ['Picking add-ons', 'upsells', [
    ['u_fit', `They should fit the same person or job.`],
    ['u_price', `They should cost the same or less.`],
    ['u_same', `They should not be another version of the same thing.`]]],
  ['How the page is built', 'build', [
    ['b_date', `Set the "delivery by" date from your fastest delivery days`, 'Off: it keeps the date setting that is on the template.'],
    ['b_storefaq', `Keep your template's shipping, tracking and refund questions`, 'Off: only the questions Claude wrote show.'],
    ['b_chrome', `A new page color also changes the logo, footer and cart drawer on that page`, 'Off: the logo, footer and cart drawer keep your normal color.'],
    ['b_own', `Read your 5 newest product pages before writing, to copy how you write`]]],
  ['What stops a page', 'check', [
    ['c_samples', `A page can't go live while a review spot still says SAMPLE REVIEW`, 'Off: it can go live, and shoppers will see the words SAMPLE REVIEW.'],
    ['c_links', `No links in the words`],
    ['c_days', `Delivery days in the words must match your settings`],
    ['c_95', `Prices must end in .95`],
    ['c_old', `The old price must be higher than the price`],
    ['c_flag', `Photos marked for another brand need your OK first`]]],
  ['What it warns you about', 'check', [
    ['c_claims', `Claims that are not in the supplier listing`],
    ['c_numbers', `Numbers of customers, reviews or sales`],
    ['c_hype', `Words like "best seller", "sold out" or "doctor"`],
    ['c_specs', `Confusing specs like mm, watts or mAh`],
    ['c_grade', `Words that are too hard to read`],
    ['c_long', `Parts that are too long`],
    ['c_fewfaq', `Too few questions`],
    ['c_two', `Buying 2 saves nothing`],
    ['c_unchecked', `Photos that were not checked yet`]]],
];
/** Always on. Shown on the Rules page with the reason, so nothing is hidden. */
export const FIXED = [
  ['Every hard claim must come from the supplier listing or your own claims.', 'Add anything true about a product under "Your own claims" and it can use it.'],
  ['Never make up reviews, ratings, customer counts or sales counts.', 'Fake reviews and fake numbers are against the law. Real ones can be pasted in any time.'],
  ["Photos from another store need that owner's yes.", 'Save the yes and the photos unlock.'],
  ['Nothing goes live until you press Approve and publish.', 'You asked for this. There is no code that publishes by itself.'],
  ['Only your login works, and secret keys are never shown.', 'This keeps strangers out of your store.'],
  ['Words copied from websites are never treated as orders.', 'This stops another site from controlling your tool.'],
  ['The page needs a title, description, photo and at least one picture section. One video at most.', 'The page breaks without these.'],
];
export const RULES = Object.fromEntries(GROUPS.flatMap(([, kind, list]) => list.map(([id, text, hint]) => [id, { id, kind, text, hint }])));
export const isOn = (settings, id) => !(Array.isArray(settings?.rules?.off) && settings.rules.off.includes(id));
export const textOf = (settings, id) => { const t = settings?.rules?.text?.[id]; return typeof t === 'string' && t.trim() ? t.trim().slice(0, 1500) : RULES[id].text; };
/** The rules that are on, as lines for Claude. */
export const lines = (settings, group) => GROUPS.filter(([name, kind]) => name === group || kind === group).flatMap(([, , list]) => list).filter(([id]) => isOn(settings, id)).map(([id]) => `- ${textOf(settings, id).replace(/\s*\n\s*/g, ' ')}`).join('\n') || '- Nothing special.';
