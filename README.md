# Presela Product Tester

Paste a supplier link, pick photos, check the page, and make a Shopify draft.

**Full explanation: [HOW-IT-WORKS.md](HOW-IT-WORKS.md)**

- **Screen:** `index.html` and `web/`, served by GitHub Pages.
- **Engine:** `supabase/functions/api`, one Supabase edge function. Every request must come from the signed-in owner.
- **Database:** `supabase/migrations`. Row level security is on for every table.
- **Tests:** `THEME=../presela-theme npm test`

## Rules the code enforces
- Photos from a competitor's site can't be picked until a "yes" from that site's owner is saved.
- A new product is always a draft on its own template, a full copy of the template you pick, with `-pt-` in the name. The tool can't write any other theme file.
- Publishing goes to Online Store, Facebook & Instagram and TikTok. The Shop channel is always turned off first.
- Every Claude call is checked against the daily and monthly cap before it runs.

## Secrets
Kept in Supabase > Edge Functions > Secrets, never in this repo: `ANTHROPIC_API_KEY`, `SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET`, `GITHUB_THEME_TOKEN`.
The key in `web/app.js` is Supabase's public key. It is meant to be seen and opens nothing without the owner's login.
