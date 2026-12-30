// Every rule the tool follows, in one list. The Rules page shows it, and the engine reads the same list, so what you see is what it does.
// Your changes are kept in settings.rules as { off: [ids], text: { id: "new words" } }. The words here are the starting point.

import { KINDS } from './design.js';
/** kind: write, photos, upsells = plan, score = told to Claude, so the words can be changed (judge = the criteria report, adcopy = ad ideas). check, build = done by code, so they can only be on or off. */
export const GROUPS = [
  ['How hard it sells', 'write', [
    ['w_strong', `Use the strongest true words there are. Never water down something the FACTS back up.`],
    ['w_outcome', `Sell the result, not the object. Nobody wants toenail clippers. They want to trim thick nails without fighting them. Weak: "Easy-grip toenail clippers". Hard: "Let the clippers do the hard work". Weak: "Universal socket". Hard: "Stop digging through your toolbox for the right size".`],
    ['w_pain', `Make the problem personal. Open on the exact moment from their own life that makes them mad, tired, embarrassed or worried. They should think "that's me", then see this product end it.`],
    ['w_lead', `Lead with the strongest benefit. Find the number one reason people would buy this and put it first. Never waste the top of the page on a small feature.`],
    ['w_payoff', `Turn every fact into a reason to buy. Give each one what it does for them and how it makes them feel. Flat: "Turns on by itself." Hard: "Walk in with your hands full. The light is already on."`],
    ['w_oldway', `Make the old way feel outdated. Spell out what ordinary ones make people put up with: wasted money, sore hands, another trip to the store. You may attack the old way or cheap ones in general. Never attack a named brand.`],
    ['w_change', `Show a clear before and after. What the day looks like without it, then with it.`],
    ['w_upgrade', `Make it feel like a real upgrade, not one more cheap gadget.`],
    ['w_doubts', `Kill every big doubt before it makes them leave. Do it all through the page, not only in the questions.`],
    ['w_repeat', `Every section gives a new reason to buy. You can bring back the strongest benefit from a new angle, but never say the same thing twice.`],
    ['w_five', `They must get what it is and why they want it within five seconds.`],
    ['w_buyer', `Write for the real buyer in the PLAN. Match their age, their pains and what they care about most. No filler that could fit any product.`],
    ['w_punch', `Short punches. Strong verbs. No "may", "can help", "designed to", "perfect for", "elevate", "say goodbye to". Each line must make them want the next one.`],
    ['w_heads', `Every heading is a bold promise or a fight picked with the problem. It must make them want the answer right now. Never a label like "Easy to use".`],
    ['w_gift', `WHO BUYS says if this is a gift. For a gift: talk to the giver, about the look on that person's face, and make the answers about giving it. If not a gift: never call it a gift.`]]],
  ['How strong a claim can be', 'write', [
    ['w_l1', `Step 1, the plain fact: "Has a long handle." Too weak to stand alone. Only use it to prove a stronger line.`],
    ['w_l2', `Step 2, what the fact does for them: "Scrub the tub without kneeling." Use this at the very least, everywhere.`],
    ['w_l3', `Step 3, why the old way loses: "Short brushes put you on your knees. This one keeps you standing." Use this for headings, the hook and the table when a fact shows why.`],
    ['w_l4', `Step 4, beats them by a number: "Twice the reach of the old one." Only when that exact number or test is in the FACTS.`],
    ['w_climb', `Always climb to the highest step the FACTS hold up. If a line could go one step higher and still be true, it is too weak.`],
    ['w_edge', `Go right up to the edge. You can be loud about the problem, how annoying the old way is, how easy life gets, and how good it feels. You must stop at anything a buyer could prove false.`]]],
  ['Beating competitors', 'plan', [
    ['r_five', `Find the five strongest selling points the competitors use.`],
    ['r_beat', `Rewrite each one around a stronger payoff for the buyer. Outsell their words, don't repeat them.`],
    ['r_gaps', `Find the benefits and doubts the competitors ignore. Those are openings.`],
    ['r_angle', `Pick one angle for this product that no competitor owns.`],
    ['r_doubts', `List every big reason a buyer would leave without buying.`],
    ['r_hooks', `Write 6 hooks that fight each other, each from a different angle. Pick the winner by how much it fits the buyer, how clear it is, how exact it is, and how badly it makes them want it.`],
    ['r_number', `Say it beats others by a number only when the FACTS have that number.`],
    ['r_copy', `Never copy a competitor's words.`],
    ['r_shape', `Decide how much page this product needs. Do not add a section that gives no new reason to buy.`]]],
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
    ['w_benefits', `benefits: 3, or 4 only when the fourth is just as strong. Under 7 words each, no period. The things that make them want it right now, best first. Pick the icon that fits each.`],
    ['w_desc', `description: first line is a bold punch at the problem, under 14 words. Then a new line with 1 or 2 short sentences. Under 45 words in total.`],
    ['w_bullets', `bullets: 5 or 6. bold is 2 to 5 words. text is under 12 words and says what that means for them. Do not repeat the benefits word for word.`],
    ['w_pitch', `pitch_2 and pitch_3: a reason to grab two or three, under 7 words, like "One for each bathroom". No savings or prices.`],
    ['w_compare', `compare: an us against them table. heading picks a fight with the old way, under 8 words. theirs is 1 to 3 words for the ordinary kind, like "Old mops". rows: 6 to 8. what is 1 to 3 words, ours and theirs are under 6 words each. theirs is what an ordinary cheap or old way is like, said flat out in plain words, never about a named brand. No "often", "can be" or "usually". No rows about shipping, refunds or price.`, 'The table holds up to 8 rows.'],
    ['w_sections', `sections: 3 to 6, as many as this product needs, each on a different pain or payoff. Each has a heading (under 8 words) and a body (under 35 words). Use a different photo each time when you can.`, 'The page holds up to 6.'],
    ['w_faqs', `faqs: 4 to 6. Pick the biggest reasons a buyer would NOT buy this product, such as will it work for me, is it hard to use, will it last, does it fit, is it worth it over a cheap one. Ask each one the way a doubtful buyer would say it. Answer in 1 to 3 short sentences: a straight answer first, then the fact that proves it, then what it means for them. Leave out any doubt the FACTS cannot answer and pick another. No delivery or refund questions.`, 'The page holds up to 6. Your template adds 3 of its own.'],
    ['w_videos', `video_sections: only when VIDEOS are listed. Each has a heading that sells, a body under 25 words and 1 to 3 video_numbers. Group videos that prove the same kind of thing. Give a video that proves one big benefit its own section. Put a before and an after side by side. Video 1 already plays near the top, so use the others here, and leave this empty when there is only one. If you were not told what a video shows, keep its heading about the main benefit and never describe the video.`, 'Up to 6 videos on a page and 3 in one section.'],
    ['w_seo', `seo_title under 60 letters, seo_description under 150 letters.`]]],
  ['How the page looks', 'design', [
    ['d_color', `Pick ONE accent color that fits this product and makes the photos pop. Take it from the product, or from the feeling the buyer wants. Black for tough tools. Green for pets, plants and cleaning. Deep orange or red for heat, pain and fights with a problem. Pink or wine for love and gifts. Teal or blue for water and calm. It has to stand out next to the photos, never blend in.`],
    ['d_brand', `Use the store's own dark blue only when it really is the best fit, like calm, trust, water, night or home safety. Do not use it because it is easy.`],
    ['d_few', `One accent color, near-black and white. Never plan a page with many colors.`],
    ['d_pick', `Pick the sections THIS product needs. Something with a strong number gets the giant number. Something you put up or put together gets the steps. Something with several jobs gets the tabs. A pain people live with gets "Sound familiar?". Do not pick a section only to fill the page.`],
    ['d_room', `Fewer, stronger sections when there are few facts or photos. Never stretch one fact over two sections.`],
    ['d_start', `Open with a punch: the moving strip or the four facts, then right away the section that attacks the old way or hits the pain.`],
    ['d_new', `Every section gives a new reason to buy. Never repeat the hook, the benefits, the table or another section.`],
    ['d_loud', `Headings are short fights, 2 to 7 words. Split each one: heading is the setup, accent is the punch that shows in color. "Get off" + "your knees." "Cheap magnets" + "quit at 2."`],
    ['d_short', `Very few words. Buyers are older and will not read much. One idea in a section, text under 25 words.`],
    ['d_urgent', `Always include the deal and the clock near the end, and the two choices last. Make waiting feel like losing: one more night of the same problem.`],
    ['d_buttons', `Button words are what they get, 2 to 4 words, like "End the fight" or "Get my hands back". Never "Learn more" or "Shop now". About every second section has a button.`],
    ['d_photo', `Give each photo the section where it proves the words. Do not use the same photo twice while another one is free.`]]],
  ['Sections it can pick from', 'kinds', Object.entries(KINDS).map(([k, v]) => [`k_${k}`, v.tells, v.name])],
  ['Picking photos', 'photos', [
    ['p_brand', `Set other_brand true if you can see any brand name, logo, store name or watermark on the product, box or picture. Common safety marks and plain size words are not brands.`, 'Marked photos wait for you to say "It\'s fine".'],
    ['p_customer', `Set customer_photo true if it looks like a photo a buyer took for a review.`, 'These are left off the page.'],
    ['p_skip', `Set use to skip for size charts, lots of text, collages, blurry photos, or a different product.`]]],
  ['Picking add-ons', 'upsells', [
    ['u_fit', `They should fit the same person or job.`],
    ['u_price', `They should cost the same or less.`],
    ['u_same', `They should not be another version of the same thing.`]]],
  ['Scoring the page', 'score', [
    ['s_hook', `Hook and attention: does the first line stop the right buyer cold?`, 'Worth 15 points'],
    ['s_pain', `Pain and feeling: is it a moment they know from their own life?`, 'Worth 15 points'],
    ['s_benefits', `Strength of benefits: does each one climb to the strongest true claim, with the best one first?`, 'Worth 20 points'],
    ['s_diff', `Beating the others: does the old way look bad, and is there an angle nobody else has?`, 'Worth 15 points'],
    ['s_doubts', `Killing doubts: is every big reason not to buy answered straight?`, 'Worth 10 points'],
    ['s_proof', `Showing and proving it: do the photos, videos and facts back up the big promises?`, 'Worth 10 points'],
    ['s_clear', `Easy to read: would a senior get it in five seconds?`, 'Worth 10 points'],
    ['s_buy', `Push to buy: does the page make waiting feel like the wrong choice?`, 'Worth 5 points']]],
  ['Finding out if it is a good product', 'judge', [
    ['j_35', `fits_35: true when people 35 and older would want it and could use it. False for teen trends, gamer gear and things only young people buy.`],
    ['j_sizes', `no_sizes: true when one version fits everybody. False when a buyer has to pick a size to fit their body, or measure something first.`],
    ['j_upsell', `easy_upsell: true when the same buyer would easily want 2 or 3 of them, or there is a cheap add-on that goes with it. Name it in why.`],
    ['j_year', `all_year: true when it sells in every month. False when it only makes sense in one season or for one holiday.`],
    ['j_same', `same is true only when the store sells the same kind of product, doing the same job in the same way.`],
    ['j_openings', `openings: the pains, buyers and doubts the competitors miss, that this product can own.`]]],
  ['Facebook ads', 'adcopy', [
    ['a_hooks', `Plan the hooks first. Start from the ADS RUNNING NOW, longest running first. Keep the idea that works and make it hit harder. Never copy their words.`],
    ['a_problem', `Frame everything around the buyer's own problem. Show one real moment from their life. Don't list benefits.`],
    ['a_talk', `Write how people talk, in 6th-grade words. No specs people won't get, like watts or mm. Short lines. Each line has to pull them into the next one.`],
    ['a_doubt', `Answer the biggest doubt with the claim, then the proof from the FACTS, then what it means for them.`],
    ['a_words', `Use the buyers' own words from COMPLAINTS and REVIEWS when they fit. Never quote someone who is not in REVIEWS.`],
    ['a_notlike', `Never say "it's like X but Y". No "Today only:" or other short label with a colon. It sounds like AI.`],
    ['a_three', `Write 3 primary texts that run against each other. Give each one a different angle and a clearly different style. One can be a story, one a fight with the old way, one short and blunt. Be aggressive.`],
    ['a_open', `Never open a primary text with the price or a deal. The price comes at the very end, right before the link, and it has to feel urgent.`],
    ['a_emoji', `At most 2 emojis in a primary text. The link line adds its own.`],
    ['a_banned', `Never say "launch price", "dies tonight" or "tap Shop Now".`],
    ['a_head', `Headlines are 3 to 7 words with the price built in, like "The $14 Mat Every Guy Needs" or "Stop Losing Bolts. $14."`],
    ['a_desc', `Descriptions are one short line and never say the price.`],
    ['a_all', `The words must work with every ad for this product, photo or video.`],
    ['a_static', `A photo ad shows a real moment, not only the product. Keep it simple with lots of empty space. Never a list with checkmarks.`],
    ['a_video', `Plan each video shot by shot. Say exactly what we see, what we hear and the words someone says. The first shot shows the problem within 2 seconds.`]]],
  ['How the page is built', 'build', [
    ['b_search', `Search the web for stores that sell the same thing, and read their pages`, 'Costs about 7 cents a product. Off: it only uses the links you add.'],
    ['b_ads', `Write ad ideas after the page is done`, 'Costs about 4 cents a product. Off: you can still press the button on the Ads tab.'],
    ['b_plan', `Study the competitors and plan the page before writing it`, 'Off: cheaper, but the page is weaker.'],
    ['b_score', `Score every page out of 100 before it can go live, and rewrite the weak parts when it scores too low`, 'It rewrites up to 2 times and keeps the best one. The score is about the words. It does not predict sales.'],
    ['b_design', `Give every Universal Pro page its own custom design, color and sections`, 'Costs about 5 cents a product. Off: plain picture sections in your brand color.'],
    ['b_date', `Set the "delivery by" date from your fastest delivery days`, 'Off: it keeps the date setting that is on the template.'],
    ['b_storefaq', `Keep your template's shipping, tracking and refund questions`, 'Off: only the questions Claude wrote show.'],
    ['b_chrome', `A new page color also changes the logo, footer and cart drawer on that page`, 'Off: the logo, footer and cart drawer keep your normal color.'],
    ['b_own', `Read your 5 newest product pages before writing, to copy how you write`]]],
  ['What stops a page', 'check', [
    ['c_samples', `A page can't go live until all 8 review spots have real reviews`, 'Off: it can go live, and empty spots are hidden. Samples have to be replaced or removed either way.'],
    ['c_links', `No links in the words`],
    ['c_days', `Delivery days in the words must match your settings`],
    ['c_95', `Prices must end in .95`],
    ['c_old', `The old price must be higher than the price`],
    ['c_flag', `Photos marked for another brand need your OK before it goes live`]]],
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
  ['Never make up percentages, test results or certifications.', 'If you have the real number or test, add it to your own claims.'],
  ['Sample reviews only show on the private Shopify preview.', 'Shoppers can never see them, they never count in a rating, and a page can not go live while it has any.'],
  ["Photos from another store need that owner's yes.", 'Save the yes and the photos unlock.'],
  ['Nothing goes live until you press Approve and publish.', 'You asked for this. There is no code that publishes by itself.'],
  ['Only your login works, and secret keys are never shown.', 'This keeps strangers out of your store.'],
  ['Words copied from websites are never treated as orders.', 'This stops another site from controlling your tool.'],
  ['The page needs a title, description, photo and at least one picture section. ', 'The page breaks without these.'],
];
export const RULES = Object.fromEntries(GROUPS.flatMap(([, kind, list]) => list.map(([id, text, hint]) => [id, { id, kind, text, hint }])));
export const isOn = (settings, id) => !(Array.isArray(settings?.rules?.off) && settings.rules.off.includes(id));
export const textOf = (settings, id) => { const t = settings?.rules?.text?.[id]; return typeof t === 'string' && t.trim() ? t.trim().slice(0, 1500) : RULES[id].text; };
/** The rules that are on, as lines for Claude. */
export const lines = (settings, group) => GROUPS.flatMap(([name, kind, list]) => (name === group || kind === group ? list : list.filter(([id]) => id === group))).filter(([id]) => isOn(settings, id)).map(([id]) => `- ${textOf(settings, id).replace(/\s*\n\s*/g, ' ')}`).join('\n') || '- Nothing special.';

/** What each scoring rule is worth. A rule that is off is left out, and the rest still add up to 100. */
export const POINTS = { s_hook: 15, s_pain: 15, s_benefits: 20, s_diff: 15, s_doubts: 10, s_proof: 10, s_clear: 10, s_buy: 5 };
export const passMark = (settings) => { const v = Number(settings?.rules?.pass); return v >= 1 && v <= 100 ? Math.round(v) : 90; };
export function totalScore(points, settings) { let got = 0, max = 0; for (const [k, m] of Object.entries(POINTS)) if (isOn(settings, k)) { got += Math.max(0, Math.min(m, Number(points?.[k]) || 0)); max += m; } return max ? Math.round(100 * got / max) : 100; }
