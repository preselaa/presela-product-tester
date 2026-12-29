# Set up Product Tester for a new store

Each store gets its **own copy**: its own Supabase project, its own keys and its own login. One store can never see another store's data or spend its credits.

About 30 minutes. The first part is for whoever installs it. The store owner does the second part inside the app.

## Part 1: Install the copy
1. **Copy the code** into a new GitHub repo.
2. **Make a Supabase project** at supabase.com.
3. **Make the tables.** Open the first file in `supabase/migrations` and change `OWNER_EMAIL_HERE` to the owner's email, in small letters. Then run every file in that folder, in order, in Supabase > SQL Editor.
4. **Put the engine online.** With the Supabase command line tool: `supabase functions deploy api --project-ref YOUR_PROJECT_ID`
5. **Point the screen at it.** In `web/config.js`, put the project's address and its *publishable* key. Never the secret key.
6. **Turn on the website.** GitHub > Settings > Pages > Deploy from a branch > `main` and `/ (root)`.
7. **Make the login.** Supabase > Authentication > Users > Add user > Create new user. Use the same email as step 3 and tick Auto Confirm User. No other email can be added.

## Part 2: Connect the store
Log in to the new site and open **Setup**. It walks through Claude, the Shopify app, the theme and the Grab button, and ticks off each one.

## Good to know
- **Page style:** other stores should use "Your store's normal page". Universal Pro and the red gift template only show up if the store's theme has them.
- **The theme must be connected to GitHub.** Shopify does not let most apps edit theme files directly.
- **Claude costs** are paid by the owner of the Claude key. The daily cap is in Settings.
