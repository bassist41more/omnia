# Omnia

**Describe it. Omnia builds it.**

Omnia (Latin for "all things") is a personal app builder anyone can use:
describe a small web app in plain words, and Omnia writes the code, shows
it running in a live preview,
and lets you keep shaping it by chatting ("make the buttons bigger", "add a
total at the bottom"). Every app is saved to your account and can be
downloaded as a single `.html` file that opens in any browser.

Every build runs on the **user's own Google Gemini API key** — Google gives
the key away free, the starter tier covers a lot of building, and the
platform owner pays nothing for other people's builds.

## How the money works ($29 lifetime)

Describing and building apps is **free** — the describe box sits right on
the landing page. **Deploying** a finished app (downloading the file to
take it live) is the paid step: a **one-time $29** — no subscription. The
flow:

1. The landing page's **Buy** button is a **Stripe Payment Link**
   (`STRIPE_PAYMENT_LINK`). The button stays hidden until that variable is
   set, so the site never shows a dead buy button.
2. In Stripe, set the payment link's **confirmation page** to display the
   access code (see "Set up the $29 link" below).
3. The buyer registers here (free), builds free, then pastes the access
   code on the **Unlock** page and deploying turns on for good — for every
   app they build. The code is the single shared value in `ACCESS_CODE`.
4. If a code ever fails a real buyer, the owner can unlock that account by
   hand in `/admin`.

### The honest limit of access codes — read this

**One shared code can be shared.** Anyone who learns the code can unlock an
account without paying, and there is no automatic way to know who actually
paid. That is acceptable for a launch: the friction is low, the price is
low, and the owner can eyeball accounts in `/admin`. **The future upgrade
is a Stripe webhook**: point the payment link (or Checkout) at a webhook
endpoint that marks the buyer's account unlocked automatically at payment
time, per buyer, with no shared code at all. The accounts table already
carries the `unlocked` flag that webhook would set.

## What's inside

- **Landing page** — the pitch, how it works, the $29 lifetime offer, and
  **The Idea Wall**: ten build ideas framed as small businesses missing
  their first tool (Quote-in-a-Minute, The Flip Decider, One-Page
  Storefront, Shift-Swap Board, Side-Hustle Ledger, and more). Tapping a
  card loads its full brief into the prompt box.
- **Accounts** — register/login with bcrypt-hashed passwords and sessions.
  Anyone can register and build free; deploying is what's locked.
- **The Build bench** — describe an app, watch "Measuring twice, cutting
  once…", get a running app. The only gate is the user's own free Gemini
  key (builds run on it, so the owner pays nothing for other people's
  builds).
- **Projects** — every app saved with its chat thread. Follow-up messages
  rebuild the app with the change applied. Preview runs in a sandboxed
  frame; rename, delete included. Downloading the finished `.html` file —
  the deploy step — is gated by the $29 lifetime unlock.
- **Settings** — each user pastes their own Gemini API key and picks a
  model (`gemini-2.5-flash` default, `gemini-2.5-pro`,
  `gemini-2.0-flash`). **Keys are checked against Google's API before they
  are saved** — a bad key gets a plain-language error and is never stored.
- **Owner admin** (`/admin`) — every account, who is unlocked, who has a
  key saved, how many apps each built, and a one-click unlock/lock switch.

Stack: Node.js (≥ 22.5) + Express, SQLite via Node's built-in `node:sqlite`
(no native modules to build), server-rendered pages, no build step.

## Run it locally

```bash
npm install
cp .env.example .env   # set your own secrets + access code
npm start              # serves on http://localhost:3000 (or $PORT)
```

Register an account, add a free Gemini key in Settings (the page walks you
through getting one from Google AI Studio), and build something — free.
Unlock with your `ACCESS_CODE` only when you want to deploy (download) a
finished app.

**Demo admin password:** if `ADMIN_PASSWORD` is not set, the admin area at
`/admin/login` uses the demo password `admin123`. **Set a real
`ADMIN_PASSWORD` before deploying — this default is only for local testing.**

## Environment variables

| Variable | What it does |
| --- | --- |
| `PORT` | Port to listen on. Your host sets this automatically. Default `3000`. |
| `SESSION_SECRET` | Long random string used to sign login sessions. Required in production. |
| `ADMIN_PASSWORD` | Password for the owner admin area. Required in production (demo default above otherwise). |
| `STRIPE_PAYMENT_LINK` | The full URL of your $29 Stripe Payment Link. The landing page Buy button is hidden until this is set. |
| `ACCESS_CODE` | The single shared code buyers receive after paying; entering it unlocks an account. Code-unlocking is disabled until this is set. |
| `NODE_VERSION` | Set to `22` on hosts that don't default to a current Node (the app needs Node ≥ 22.5). |

## Set up the $29 link (Stripe)

Omnia is its own business, so it sells through **its own Stripe account —
a separate account named "Omnia"** (not any other business's account).
Create and activate that account first, in Omnia's name, then:

1. In the **Omnia** Stripe Dashboard: *Payment Links → New*. One product —
   **"Omnia"** — priced **$29.00**, one-time, with the **quantity locked
   at 1** (turn off "Let customers adjust quantity").
2. On the link's **confirmation page** settings, choose "Show a custom
   message" and use exactly this message — it's what buyers see after
   paying, and it carries their access code:
   *"Thanks for buying Omnia! Your access code is OMNIA29 — enter it in
   the app after you create your account to unlock deploying."*
   The code in the message must match `ACCESS_CODE` exactly, so set
   `ACCESS_CODE=OMNIA29` wherever this app is deployed.
3. Copy the payment link URL (`https://buy.stripe.com/…`) into
   `STRIPE_PAYMENT_LINK` and redeploy. The Buy button appears on the
   landing page.

## Deploy on Render (free tier)

1. **Put the code on GitHub.** Omnia has its own GitHub account too —
   under that account, create a new repository named **`omnia`** and push
   this folder to it. (`.env` is git-ignored — never commit it.)
2. **Create the service.** At [render.com](https://render.com): *New → Web
   Service*, connect the GitHub repo, and set:
   - Runtime: **Node**
   - Build command: `npm install`
   - Start command: `npm start`
   - Plan: **Free**
   - Add an environment variable `NODE_VERSION` = `22` (the app needs
     Node ≥ 22.5).
3. **Set environment variables** (Render dashboard → your service →
   *Environment*): `SESSION_SECRET` (a long random string),
   `ADMIN_PASSWORD` (your own strong password), `ACCESS_CODE` (the code
   from your Stripe confirmation message), and `STRIPE_PAYMENT_LINK` (your
   $29 link). Redeploy after setting them.
4. **Open your URL.** Register your own account, unlock it with the access
   code, add your Gemini key in Settings, and build a test app. Then log
   into `/admin` to confirm the account list works.

### Honest limits of the free tier

- Render's free services **sleep after ~15 minutes idle** and take up to a
  minute to wake on the next visit.
- The free filesystem is **temporary**: the SQLite database resets when the
  service redeploys or restarts — accounts, unlocks, and saved apps are
  lost. That's fine for launching and testing; when real buyers arrive,
  attach a **Render persistent disk** (paid, ~$0.25/GB/month) mounted at
  the project folder, or ask for the database to be moved to a hosted
  Postgres. Nothing else about the app changes.
- Builds run on each user's own Gemini key, so heavy builders cost the
  platform nothing — but they can hit Google's free-tier rate limits, which
  the app reports in plain language when it happens.

## Project layout

```
server.js            routes, auth, unlock gate, admin
lib/db.js            SQLite schema (users, projects, messages)
lib/gemini.js        Gemini generateContent calls + key validation
lib/ideas.js         The Idea Wall: the ten starter briefs
lib/views.js         server-rendered pages (drafting-table design)
public/css/          stylesheet
public/js/           Idea Wall + build-status helpers
data/                omnia.db (created on first boot)
```
