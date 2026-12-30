# Presela Product Tester: how everything works

This file explains the whole app to another AI or developer. It describes the real code as of December 29, 2026. No keys or passwords are in this file or in the repo.

## 1. What it is

A private web app that turns a supplier link into a finished Shopify product page. The owner sells physical products on shop.presela.com, tests many products a week with Facebook and TikTok ads, and can't code. Setting up one test page used to take 1 to 2 hours. A real run took about 80 seconds and $0.04 of Claude credit.

The normal flow:

1. Add a supplier link, and competitor or Kalodata links if you have them. Each link is added on its own with a category. Or click the Grab bookmark on the supplier's page.
2. The app reads the listing, finds competitors, fills in the criteria report, picks photos, sets prices, writes the page, finds add-ons and makes a hidden Shopify draft.
3. The owner checks it, changes anything, then clicks Approve. Nothing goes live without that click.

## 2. The parts

| Part | Where | What it does |
|---|---|---|
| Screen | `index.html`, `web/` on GitHub Pages | Plain JavaScript, no framework, no build step |
| Engine | `supabase/functions/api/`, one Supabase Edge Function (Deno) named `api` | All work that needs a secret key |
| Database, login, files | Supabase project `dwrytgdxxlnwnkvccphs` | Postgres, Auth, private bucket `files` |
| Writing and reading | Claude API | Haiku for simple jobs, Sonnet for writing pages |
| Store | Shopify Admin GraphQL API, version 2026-10 | Products, files, sales channels, reading the theme |
| Page files | GitHub repo `preselaa/presela-theme`, branch `main` | This repo is connected to the LIVE Shopify theme |

```
Browser (GitHub Pages)
  |-- reads and edits its own rows --> Supabase Postgres (row level security)
  |-- POST {action, ...} + login token --> Edge Function "api"
                                              |--> Claude API
                                              |--> Shopify Admin API
                                              |--> GitHub API --> theme repo --> live theme
                                              |--> supplier and competitor pages
                                              |--> Kalodata API (only if a key is set)
```

## 3. Files

**Screen**
- `web/app.js`: the whole interface, screens, saving, progress polling.
- `web/save.js`: autosave, retry, undo and merging. No screen code in it.
- `web/grab.js`: the Grab bookmark, and the check on what it sends back.
- `web/style.css`, `web/config.js` (project URL and public key), `web/supabase.js` (library copy).

**Engine** (`supabase/functions/api/`)
- `index.ts`: login check, all actions, background jobs, autopilot.
- `page.js`: page checks, page parts, colors, and the builder that copies a template. The screen uses this file too.
- `calc.js`: profit math, pass or fail, price suggestions, Ad Library and Kalodata parsing. The screen uses this file too.
- `prompts.js`: every instruction given to Claude.
- `claude.js`: the only place that calls Claude. Handles the spending cap.
- `shopify.js`: Shopify login and queries.
- `github.js`: saves template files to the theme repo.
- `fit.js`: makes any template fit the new product. See "Any template" below.
- `read.js`: opens web pages safely and pulls out text and photos.
- `compete.js`: competitor search, criteria report and ad ideas.
- `ads.js`: cleans up ad words and builds the photo ad prompts. Plain code.
- `calls.js`: Kalodata call, and the call that starts autopilot's next step.

**Other**
- `supabase/migrations/`: the database, in order.
- `tests/`: run with `THEME=../presela-theme npm test` (needs a copy of the theme repo).
- `NEW-STORE.md`: how to install it for another store.

## 4. Security

- Only one email can have an account. A database trigger blocks every other signup.
- Row level security is on for every table. The rule is `private.is_owner()`.
- The function has `verify_jwt` on, and it also checks the owner itself on every request. No login gets a 401.
- Some columns can only be written by the engine, such as `status`, `facts`, `shopify_product_id`, `template_suffix` and `approved_at`.
- `read.js` refuses private and local addresses.
- Text from web pages is wrapped in `<page>` tags, and Claude is told to treat it as data, never as instructions.
- Secrets live only in Supabase > Edge Functions > Secrets: `ANTHROPIC_API_KEY`, `SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET`, `GITHUB_THEME_TOKEN`, and optional `KALODATA_API_KEY`.
- The key in `web/config.js` is the public key. It opens nothing without the owner's login.

## 5. Database tables

| Table | Holds |
|---|---|
| `settings` | One row: spending caps, delivery days, fees, store address, theme repo, tags, channels, page rules, default color and parts |
| `products` | One row per product test: costs, prices, facts, the written page (`page` JSON), options, status, Shopify ids, autopilot state |
| `sources` | Links per product: `supplier`, `competitor` or `kalodata`, with the text and facts found |
| `assets` | Photos and videos: where each came from, picked or not, order, what it shows, brand flags, Shopify file id |
| `permissions` | Competitor sites whose owner said yes: who, what day, proof |
| `reviews` | Real reviews the owner typed in |
| `ads` | Competitor ads read from the Facebook Ad Library |
| `jobs` | Background jobs with step text, progress and errors |
| `ai_usage` | Cost of every Claude call |

Product status goes: `new` > `researching` > `building` > `ready` > `draft` > `live`, or `killed`.

Important `products` columns:
- `page`: title, hook, benefits, description, bullets, pitch_2, pitch_3, compare table, sections, faqs, SEO text, plus the claim check result.
- `page_options`: `{ "color": "green", "off": ["flash"] }`.
- `my_claims`: claims the owner says are true.
- `for_gift`, `free_gift`, `auto_draft`.
- `template_base`: which template to copy. `template_suffix`: this product's own template.

## 6. Engine actions

The screen sends `POST /functions/v1/api` with `{ "action": "...", ... }`.

| Action | What it does |
|---|---|
| `status` | Really tests each connection for the Setup page |
| `start_auto`, `resume_auto`, `stop_auto`, `auto_next` | Autopilot |
| `add_source` | Read a link, pasted text, screenshots or a Grab |
| `check_images` | Look at photos for brand logos, watermarks and customer photos |
| `write_page` | Write the whole page |
| `change_page` | Change the page from a typed request, like "make the hook meaner" |
| `rewrite_part` | Rewrite one part (hook, benefits, description, compare, section, faqs). Nothing else is touched |
| `check_page` | Compare every claim to the supplier's facts |
| `split_reviews` | Cut pasted reviews into single ones. Saves nothing |
| `research` | Fill in the criteria report again. `search: true` also looks for more competitors |
| `write_ads` | Write the ad ideas |
| `find_upsells` | Pick up to 3 add-ons from the store |
| `build_draft` | Make or update the Shopify draft. Needs `confirm: true` |
| `approve` | Publish. Needs `confirm: true` |
| `kill`, `revive` | Stop or bring back a product |
| `read_ads` | Read pasted or grabbed Ad Library text |

**Jobs.** Slow work runs in the background with `EdgeRuntime.waitUntil`. The screen checks the `jobs` table about every 2 seconds. A unique index allows only one running job per product. A job with no update for 3 minutes counts as dead.

**Autopilot.** Each step finishes, then calls the function again for the next one, so no single run is too long. Order: read links, find competitors, read their pages, criteria report, choose photos, set prices, write the page, score it, find add-ons, study buyers, plan ads, make the draft. It stops with a plain message if it needs the owner, and gives up after 40 steps. It never publishes.

## 7. How a page is written

1. Haiku lists facts from the supplier listing. Each fact needs an exact quote. If the quote isn't really on the page, the fact is thrown out.
2. Haiku looks at the photos and picks up to 7. It skips logos, watermarks, size charts and customer photos.
3. Sonnet writes the page. It gets: the facts, `my_claims`, the owner's page rules and notes, buyer problems from competitor pages, hooks from competitor ads, whether it's a gift, and the words from the store's 5 newest product pages so it matches their voice.
4. Haiku compares the page to the facts and lists anything not backed up. Lines that go too far are rewritten by `fixClaims`, so the owner is never asked if something is true. Anything left is a quiet note to read before publishing.

All rules live in `supabase/functions/api/rules.js`. The Rules page (`#/rules`) shows every one. The owner's changes are in `settings.rules` as `{off:[ids], text:{id:words}}` and the prompts, page checks and builder all read them. `FIXED` lists the ones with no off switch: no made-up claims, reviews or numbers, a rival owner's yes for their photos, publish only on a click, owner login.

Writing rules as they start out: aggressive, starts from the buyer's pain, 6th-grade words, no confusing specs. It must not make up facts, reviews, ratings or sales numbers.

**Money.** Before each call, `reserve_ai()` holds the highest possible cost and refuses if it would pass the daily cap ($3) or monthly cap. After the call the real cost replaces it.

## 8. How the Shopify page is built

This is `makeDraft` in `index.ts` and `buildTemplate` in `page.js`.

1. Copy the picked photos to Shopify files. Supplier links are never used on the page.
2. Read the chosen template from the live theme, such as `templates/product.universal-pro.json`.
3. Make a true copy and change only the product's own parts.
4. Save it to the theme repo as `templates/product.<look>-pt-<name>-<id>.json`. Shopify syncs it by itself.
5. Wait until Shopify has the file.
6. Create the product as DRAFT with that template and three real variants: Buy 1, Buy 2 and Buy 3, each with its own price.

**What is changed on the copy**
- Hook and icon benefits above the price, picture sections, us vs them table, the lines under Buy 2 and Buy 3, and the product questions.
- The "delivery by" date is always 5 days from today (`settings.delivery_min`).

**What stays exactly the same**
- Everything else: flash sale tag, "sold out 12 times", low stock, bought in the last hour number, Trustpilot picture, guarantee, shipping questions, video spot, sticky add to cart.
- A test compares the copy to the template line by line and fails if anything else changed.
- When a draft is updated, an hourly number typed in the Shopify editor is kept. Other edits made in Shopify are replaced.

**Reviews.** Two choices per page (`page_options.reviews`):
- `slots` (default): 3 short reviews at the top and 5 longer ones at the bottom. `pickReviews()` sorts real reviews by length: short 5-star ones go on top, long and medium ones are mixed below. The owner can pin a review to the top or bottom.
- `template`: keep the reviews that are on the template.

Reviews are real ones the owner pastes in or types. `split_reviews` cuts a big paste into single reviews word for word and throws out anything that isn't in the paste. AI never writes a review. Empty spots show "SAMPLE REVIEW" on the draft with no verified badge.

A page can't go live with samples. `approve` reads the real page file from Shopify and stops if one is left. A live page can't be updated with samples either. Reviews typed over a sample in the Shopify editor count, and are kept on the next update.

**Parts on or off.** Each page can turn off: hook, benefits, compare, flash, trust, quick, lowstock, soldout, hourly, video, sticky. They are all on by default.

**Colors.** Pick a preset or any color. `shiftBlue()` turns every shade of the brand blue into the same shade of the new color. Other colors, like the red warning, stay. It recolors the template text, and a small script on that page recolors the theme's styles while the page is open. That covers the logo, top bar, buttons, boxes, footer and cart drawer, on that one page only. Theme files aren't changed.

**Templates to choose from**
- `universal-pro`, `valentine` (copied from `valentine-hug`), and `store` (any theme's normal product page).
- `valentine` is shown as "Red gift template (Valentine's sale bar on top)". It sells gifts for any day: birthday, anniversary, just because. Only the top bar says Valentine's, and the theme adds it from the `valentines` tag. The page words never say Valentine's or February, and never use a countdown or a last day to order. The writer is told this (`YEAR_ROUND`), and `checkPage` stops the page if a word slips in. Pages with this style are always written for a gift giver.
- Any template named `universal-<word>` shows up by itself. `universal-pro-<something>` and `universal-health` are left out because they were made for one product.

**Theme support.** `-pt-` in the template name is the marker. A few lines in the theme look for it so the Buy boxes show each pack's own price. Those lines are in `snippets/presela-purchase.liquid`, `blocks/_product-media-gallery.liquid`, `snippets/product-media-gallery-content.liquid` and `layout/theme.liquid`.

## 9. Publishing

`approve` does this in order:
1. Runs the page checks again. Red problems stop it, and so do sample reviews.
2. While it's still a draft, turns every other channel off and turns on Online Store, Facebook & Instagram and TikTok.
3. Reads the channels back. If the Shop channel is still on, it stops.
4. Sets the product to ACTIVE last.

Reign checkout and add-ons are still added by hand. The checklist tracks them.

## 10. Profit math (`calc.js`)

- Income = price + shipping charged ($4.95) + protection ($2.95 x 66.7% of buyers).
- Fees = 5.5% of income + $0.20.
- Breakeven CPA = income - fees - product cost.
- Breakeven ROAS = income / breakeven CPA.
- Not counted: refunds and VIP plan money.

Pass needs all five: sells under $35, costs under $15 at the normal price, makes sense for buyers 35+, under 250 active ads (or the owner can undercut), and ads running 30+ days.

Suggested prices aim to leave about $13 for ads on Buy 1 and always end in .95. The crossed-out price on Buy 2 and Buy 3 is what that many would cost one at a time.

## 11. Grab

AliExpress, Temu and Kalodata block servers. Grab is a bookmark that reads the page the owner is already looking at: text, photos and videos. It opens the app in a new tab and hands the data over with `postMessage`. It skips the site's cart, menu, footer, reviews, related items and logos. On the Ad Library it sends the ads instead.

## 12. Rules another AI must follow

1. The theme repo's `main` branch is the LIVE store. Don't push to it without the owner's yes.
2. Never edit `universal-pro` or any template without `-pt-` in its name.
3. A copied template must stay a true copy. Don't drop or zero out anything.
4. Never publish, spend money or send anything without the owner clicking yes.
5. Never put a product on the Shop channel.
6. Competitor photos stay locked until a yes from that site's owner is saved.
7. Don't make up facts, reviews or numbers. Fake reviews are banned by the FTC, including AI-written ones.
8. This repo is public. No keys in any file, and never ask for a key in chat.
9. Keep words simple. The owner and many shoppers don't read tech talk.
10. Run the tests before every push. GitHub Pages updates about a minute after a push.

**Deploying the engine.** A push to GitHub does not update the engine. Deploy the `supabase/functions/api` folder as function `api` with `verify_jwt` on. In the live copy, `page.js` and `calc.js` are one-line files that load the same files from this repo, locked to one commit. If you change either file, push first, then deploy again with the new commit.

## 13. Not built yet

- More than one video per page.
- Colors and sizes. Every product is Buy 1, 2 or 3 of the same thing.
- Product finder from Kalodata.
- Competitor ads without the Grab click. Meta's official API leaves out normal US product ads, so this needs a paid service.
- Making the ad pictures and videos, Facebook campaigns and results reports. The app writes the plans and prompts only.
- Adding products to Reign checkouts.
- More than one user per install. To sell it, each customer needs their own copy today.

## Added Dec 29: planning, scoring, videos and the private preview

- **Plan first.** `PROMPTS.plan` reads the facts, competitor pages (`sources.raw_text`) and ad hooks. It returns the buyer, main reason, rival points and stronger lines, gaps, doubts, angle, 6 hooks and a winner. It is saved in `products.page.plan`.
- **Score.** `polishPage` scores the page out of 100 (`POINTS` in `rules.js`). Under the pass mark (90, `settings.rules.pass`) it rewrites the weak parts, up to 2 times, and keeps the best version. A change the owner asked for is scored but not rewritten. `approve` scores the page again if the words changed.
- **Limits.** 3 to 6 picture sections, up to 8 table rows, up to 6 questions, up to 6 videos and 3 in one section. Video sections are in `page.videos` as `{heading, body, ids}`. Videos are muted, loop, and load only when on screen.
- **Reviews.** Real reviews go in the theme's own review blocks. On a draft, empty spots are filled by one section named `Sample reviews (N, private preview only)`. Its code only draws on Shopify's private preview address (`shopifypreview.com`) while the product is unpublished, so shoppers can't see it even if the product is set to Active by hand. Samples live in `products.sample_reviews` with `sample: true`, name the product but never say how well it works, and never count in a rating. The database function `make_samples(title)` writes them, with order dates from the last 45 days, when a page is written. `approve` refuses while any are left. Never move samples into the real review blocks and never remove that lock.
- **Private preview.** The `preview` action gets the saved draft page from Shopify. The app shows it in a sandboxed frame (`preview.html`) that cannot reach the app or call out.

## Added Dec 29, later: buyer study, page styles, ad answer

- **Buyer study.** `research.js` reads competitor pages, ads and facts and gives each of the 8 review spots its own buying reason, a topic and 2 fair questions for real buyers. Saved in `products.review_guide`. It also marks which reasons the real reviews answer. It never writes a review, and samples do not come from it.
- **Page styles.** Any template in the live theme can be added (`templates`, `add_look`). It is tried first. Saved in `settings.extra_looks`. If it has the Universal Pro parts it gets the full copy. If not, it keeps that page and adds simple sections.
- **Should I run the same ad?** `adPlan` in `calc.js` groups ads that open with the same words and judges days running, copies, stores, active ads, Kalodata sales and breakeven CPA. Plain rules, no AI. The Ad Library and Kalodata are read with the Grab button, because both need the owner's own browser.
- **Popups** close with the X, Esc, or a click outside.

## Added Dec 29, evening: criteria report, competitor search and ad ideas

- **Add link box.** One link, one category, Add. Links show in a list and can be removed. The category is guessed from the site.
- **Criteria report.** `verdict(p, settings)` in `calc.js`. Must have: sells under $35, costs under $15 at the normal price, makes sense for 35+, under 250 active ads, ads running 30+ days. Bonus: no sizes, easy upsell, sells all year. Over 250 ads still passes when `undercut()` shows the store can go under the cheapest competitor and still break even at $10 or more a sale. Claude answers the judgment questions (`products.research.criteria`). The owner's own answer always wins. Ad numbers come from the Ad Library through Grab. A fail never stops the page from being built.
- **Competitor search.** `findRivals` uses Claude's web search (3 searches, about 6 cents with reading and the report). Links are only taken from the real search results. Up to 3 stores are saved as `sources` with `method: 'found'`, read, and dropped again if they block the tool or sell something else. Their photos are never saved. Buyer complaints are kept with their source.
- **Ads tab.** `adIdeas` writes 6 hooks first, then 3 primary texts, headlines, descriptions, 4 photo ads and 2 video shot lists, from the ads running now, the competitors and the facts. `finishAds` enforces the owner's ad rules in code: link line, emoji limit, price in every headline, no price in descriptions. Wrong prices and claims with no fact behind them are flagged. "Rated N stars" only goes on a photo ad when real reviews for that product average 4.5 or more.
- **Grab** goes straight to the right product when the page matches a link that was blocked, and waits if a step is running.
- New rule groups on the Rules page: "Finding out if it is a good product" and "Facebook ads". `b_search` and `b_ads` turn the automatic runs off.

## Added Dec 29, night: the new editor

- **Versions.** `products.rev` goes up by one when anything a shopper could see changes (trigger `private.track_page`, plus triggers on photos, reviews and store settings). `synced_rev` is the rev Shopify has confirmed. If they match, Shopify is up to date.
- **Real confirmation.** `buildTemplate` puts a hidden note like `<!--pt:12-abc-->` in the page. `makeDraft` waits until the theme file in Shopify has that exact note. The `preview` action does the same on the real page and returns the `rev` it saw. `approve` refuses when Shopify has an older version.
- **Saving.** `web/save.js` saves 0.7 seconds after a change. It only saves on top of the rev it knows. If something newer is there, both changes are merged and yours wins on the same spot. Failed saves retry and are kept in the browser until they work. Leaving with unsaved changes gives a warning.
- **Toolbar.** Save changes, Update Shopify draft, Save & Preview, phone and computer view, Undo, History. `pushShopify` tries 3 times and only says it worked after Shopify confirmed.
- **History.** `product_versions` keeps up to 60 copies per product. Every change leaves a copy. Only non-stop typing in the same spot is grouped, one copy every 2 minutes. A restore can bring back everything or only some parts, and `keep_version` saves the current page first.
- **Draft first.** `checkPage` has 3 levels. `stop`: Shopify can't make the page without it. `later`: the draft is made, but it can't be published until fixed. `warn`: a note. Autopilot makes the draft before it plans the ads.
- **Color.** Each page can also turn off coloring the logo, top bar, footer and cart (`page_options.chrome`). The color script never paints the same rule twice.
- **Review spots.** Samples now say what a real review in that spot should cover, made from the buyer study (`guideSamples`). They are never written as a customer. Real reviews that answer a buying reason go first (`pickReviews(reviews, guide)`).

## Any template, one link (Dec 30)

- **One press.** On an AliExpress page, Grab first scrolls to the specs and the description so they load, then opens the tool. Pick the template on that screen and press "Build the page". The rest runs by itself and ends in a hidden Shopify draft.
- **`fit.js`.** Only `universal-pro`, `valentine-hug` and the store's normal page have no other product's words in them. For every other template, `fitPage` (job `fit`, before the draft) does this:
  1. `readSection` reads the section files. A section with another product's words or photos written into its code can't be reused.
  2. `listParts` lists every part that is not ours. The store's own notices (Low Stock, sold out 12 times, flash sale, Trustpilot, review counts) are never touched. Another product's reviews and buyer photos always go.
  3. Claude answers keep, rewrite or remove for each part (`PROMPTS.fit`). New words must come from the facts, and go through the same claim check.
  4. `makeFit` saves the result in `page.fit`: `{ look, drop, texts, photos }`. `applyFit` puts it on a fresh copy every time the draft is built. If the template changed since, that part is left out, so old words never show.
  5. When the template's own story uses three or more photos, our picture sections are left out so nothing repeats.
  6. Another product's price on a button is cut off.
  The words can be edited on the Page tab under "Template words". The original template is never changed.
- **Facts from photos.** Suppliers print sizes, box contents and setup steps on photos. `checkPhotos` reads those as facts (`photo: true`). Photos are read before the criteria report.
- **Photo order.** After the first check, Claude sees the good photos side by side, drops repeats and puts photos with printed words last (`PROMPTS.order`).
- **One video** plays near the top only. It is not shown a second time.
- **Sold-out competitors** (`found.sold_out`) never set our price.
- **Hiccups.** `ask` in `claude.js` tries again by itself when Claude is busy, sends a broken answer, or runs out of room (with more room).
- **Same name twice.** A second product with the same name gets the first 4 letters of its id on its link.

## Custom design for every page (Dec 30)

- **What it does.** After the page is written, Claude looks at the photos and designs the part under the buy box for that one product (`designPage` in `index.ts`, `design.js`, `PROMPTS.design`). It costs about 6 to 7 cents. It runs by itself on every new Universal Pro page.
- **Color.** It picks one color for the product, or keeps the Presela blue when that fits best. Buttons, logo, top bar, footer and cart follow that color on this page only. A color you pick yourself always wins. "Let Claude pick" gives it back.
- **Heading style.** One of five: loud, tough, wide, clean or warm.
- **Sections.** It chooses 4 to 8 from 14 kinds: moving strip, fact row, old way fails, giant number, one-point photo, photo with words on it, steps, places to use it, tabs, tap checklist, two moments, what's in the box, offer with a clock, and the two-choices ending. More facts and photos means more sections. A section that is missing what it needs is left out. A giant number is only used when that number is in the product facts.
- **Clock.** The offer section counts down to midnight. That is the real cutoff for the delivery date shown.
- **Benefits.** 3 under the product name, or 4 when the fourth is just as strong. Never more than 4 show.
- **Changing it.** Page > Sections and design. Edit any word, swap photos, move or remove sections, type what to change, or make a whole new design. Undo and History cover it.
- **Rules.** "How the page looks" and "Sections it can pick from" on the Rules page. Turn a section kind off and it is never used.
- **Photos.** Printed supplier words are cropped off when the product still fits in the picture.
- **Where it lives in the template.** `pt_design_1`, `pt_design_2` and so on, plus `pt_design_js`. The styles (`px-look`) go in the first custom code block that is not the review spot, because the page removes that spot. Photos use `file_url` with `&width=`. The older `file_img_url` shows "No image" for .webp files.
