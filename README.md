# Guess or Knope

A daily *Parks and Recreation* dialogue guessing game inspired by Wordle, styled after the Pawnee Parks & Recreation Department's public forum minutes (and Leslie Knope's beloved binders).

## Gameplay Rules

- **One Daily Binder:** Everyone gets the same daily quote from across all 7 seasons of *Parks and Recreation* (122 playable episodes — the two-part episodes *London*, *Moving Up* and *One Last Ride* each count as one, e.g. **S6 Ep. 1–2**).
- **Expand Surrounding Context:** Stuck on one line? Reveal the **previous line** or **next line** from the episode transcript — up to **5 extra lines** (6 lines total).
- **Redacted Citizens:** While guessing, characters appear as `CITIZEN A`, `CITIZEN B`, etc. so character names don't immediately give away the season.
- **3 Attempts:** On each attempt, pick both the **Season** and **Episode**. Every attempt logs how many lines you used and checks whether you got the **correct season** and **correct episode**.
- **Bonus Round ("Guess who said that line"):** After solving the episode or using all 3 attempts, guess who spoke the first line displayed with a searchable autocomplete covering ~290 Pawnee residents (and Eagletonians). Alter egos work too — try *Duke Silver*, *Burt Macklin* or *Janet Snakehole*.
- **Complete Episode Binder, Dual Streaks & Shareable Report:** Once the bonus round is completed, real character names, episode credits (title, air date, director, writers, IMDb rating), separate **Episode Streak** and **Character Streak** trackers, and a Wordle-style shareable report are unlocked.
- **Puzzle Archive (Jan 1, 2026 – Present):** Browse Leslie's Binder Shelf or step day-by-day to solve any previous puzzle starting from Binder `#001` (`2026-01-01`) with independent per-date progress persistence.
- **Installable PWA & ~9:00 AM Daily Reminders:** Install *Guess or Knope* to your home screen and opt into a ~9:00 AM local-timezone Web Push notification when each day's binder is ready.

## Tech Stack

- **React 19 + TypeScript + Vite**
- **Tailwind CSS v4**
- **Cloudflare Workers (Web Push RFC 8291/8292 + Cron Triggers + KV)**
- **Vitest + React Testing Library**
- Lazy-loaded per-season transcript bundles (`public/data/season-1.json` – `season-7.json`) with 14,383 filtered daily puzzle candidates (~39 years of dailies)

## Local Development

```bash
pnpm install
pnpm dev
```

## Scripts

- `pnpm dev` — Start local Vite dev server
- `pnpm test` — Run automated unit & UI integration tests
- `pnpm typecheck` — Run TypeScript type checking
- `pnpm build` — Typecheck and create production static bundle in `dist/`
- `pnpm icons:generate` — Regenerate PWA & notification PNG icons in `public/icons/`
- `pnpm push:generate-vapid` — Generate a P-256 VAPID keypair for Cloudflare Web Push

## Rebuilding the Dataset

```bash
node scripts/build-dataset.mjs <scripts-dir> <parks_and_rec_episodes.csv> <parks_and_rec_ep_ratings.csv>
```

- `<scripts-dir>` holds per-episode transcript CSVs named `s{season}e{NN}.csv` with `Character,Line` columns.
- Consecutive sentences from the same speaker are merged into a single dialogue turn; non-character labels (`Extra`, `All`, `Music`, …) are anonymized as `Unknown`; only recurring characters (40+ dialogue turns) can speak the daily starting line, so the bonus round stays fair.
- The daily schedule is a deterministic shuffle seeded with the series premiere date (`2009-04-09`).

## Cloudflare Web Push Setup (~9:00 AM Daily Reminders)

1. Generate VAPID keys:
   ```bash
   pnpm push:generate-vapid
   ```
2. Create a Cloudflare KV namespace for push subscriptions and add its ID to `wrangler.jsonc` under `kv_namespaces` (`binding: "PUSH_SUBSCRIPTIONS"`).
3. Store the VAPID secrets on your Cloudflare Worker:
   ```bash
   npx wrangler secret put VAPID_PUBLIC_KEY
   npx wrangler secret put VAPID_PRIVATE_KEY
   ```
4. Deploy the static bundle and scheduled Worker (`*/30 * * * *` cron evaluates each subscriber's IANA timezone and dispatches once per day during their 9:00 AM local hour):
   ```bash
   pnpm build && npx wrangler deploy
   ```

## Dataset Attribution

- Episode dialogue transcripts from the fan-transcribed "Parks and Recreation Scripts" dataset (per-episode CSVs, as mirrored in [`zooeyn/ucla`](https://github.com/zooeyn/ucla/tree/main/stats-20/scripts)).
- Episode titles, credits and air dates from [`rocky-mtn-high/CSCI403-final`](https://github.com/rocky-mtn-high/CSCI403-final/blob/main/data/parks_and_rec_episodes.csv); IMDb ratings from [`cavandonohoe/cavandonohoe.github.io`](https://github.com/cavandonohoe/cavandonohoe.github.io/blob/main/data/parks_and_rec_ep_ratings.csv).

*Guess or Knope* is an unofficial fan project and is not affiliated with NBC, Universal Television, or the City of Pawnee.
