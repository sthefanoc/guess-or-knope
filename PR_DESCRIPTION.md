<!-- Draft PR body for feat/guess-or-knope-game → staging. Title: "Feat add guess or knope game". Delete this file before merging. -->

## Feat add guess or knope game
### Description
- Recreates the *That's When She Said* daily quote game for *Parks and Recreation* as **Guess or Knope**. Same mechanics: one daily quote, up to 5 extra context lines, 3 season+episode attempts, a "who said it" bonus round, two streaks, a shareable report, a puzzle archive back to Jan 1, 2026, an installable PWA, and ~9 AM Web Push reminders.
- New dataset: 122 playable episodes across 7 seasons, 292 characters and 14,383 daily puzzle candidates. The two-part episodes *London*, *Moving Up* and *One Last Ride* come as one transcript each, so each is one playable entry under its canonical number range (for example **S6 Ep. 1–2**). Consecutive sentences from the same speaker are merged into one dialogue turn. Only recurring characters (40+ turns) can say the daily starting line.
- Pawnee reskin: forest-green and goldenrod palette, Zilla Slab headings, a pine-tree park emblem, and Parks wording throughout:
  - The daily puzzle is a **Binder**, the transcript is **Public Forum Minutes**, and speakers are shown as **Citizen A/B**.
  - The archive is **Leslie's Binder Shelf**.
  - The win banner reads **Treat Yo' Self** and the tip jar is the **JJ's Diner Waffle Fund**.
  - Bonus-round autocomplete accepts alter egos such as Duke Silver, Burt Macklin, Janet Snakehole and Johnny Karate.
- Files changed:
  - `AGENTS.md`: repository workflow instructions (base commit on `staging`/`production`).
  - `README.md`: Guess or Knope rules, dataset rebuild instructions, attribution.
  - `scripts/build-dataset.mjs`: rewritten for per-episode `Character,Line` CSVs plus an episode-credits CSV and an IMDb-ratings CSV. Merges two-parters, merges same-speaker turns, filters non-character labels, uses the premiere date as the shuffle seed.
  - `scripts/generate-pwa-icons.mjs`: new pine-tree park emblem artwork.
  - `public/data/*.json`, `src/data/*.json`: generated Parks dataset.
  - `public/favicon.svg`, `public/icons/*`, `public/og-image.jpg`: new branding.
  - `public/manifest.webmanifest`, `index.html`: name, description, theme color, fonts, OG tags.
  - `public/sw.js`, `worker/index.ts`, `src/lib/pwaAndNotifications.ts`: notification copy, tags, cache name, VAPID subject.
  - `src/types/game.ts`: optional `episodeEnd` for combined two-parters.
  - `src/lib/puzzleLoader.ts`: `formatEpisodeNumber` helper ("Ep. 1–2").
  - `src/lib/characters.ts`: Parks nickname/alter-ego aliases; subtitles skip aliases that repeat the name.
  - `src/lib/gameEngine.ts`: Citizen labels, share header, share URL.
  - `src/lib/storage.ts`: `gok.*` localStorage keys.
  - `src/lib/tipJar.ts`, `src/lib/dateUtils.ts`: copy.
  - `src/index.css`: palette, display font, park-sign stripe.
  - `src/App.tsx`, `src/components/*`: Pawnee copy and colors. `TranscriptMemo.tsx` is renamed to `ForumMinutes.tsx`.
  - `src/**/__tests__/*`, `worker/__tests__/*`: fixtures and expectations ported to Parks content.
  - `wrangler.jsonc`, `package.json`: project name and VAPID subject.

### Notes
- **Domain assumption:** `https://guessorknope.com/` is used for the share link, OG tags and the VAPID subject. Update `SHARE_APP_URL` (`src/lib/gameEngine.ts`), `index.html`, `wrangler.jsonc` and `worker/index.ts` if the real domain differs.
- **Ko-fi:** reuses `https://ko-fi.com/sthefanoc` (override with `VITE_KOFI_URL`).
- **Two-parters:** players can't guess S6E2, S6E22 or S7E13 separately. Those entries appear as one "Ep. N–N+1" option.
- **Dataset quality:** fan transcripts have some generic labels ("Ben", "Chris" in season 2 are minor characters, not Ben Wyatt or Chris Traeger). These can't be daily starting speakers because of the 40-turn rule, but they do appear in the autocomplete.
- No scene markers exist in this dataset, so the "Scene Cut" divider never shows.

### Tests
- [x] `pnpm typecheck`
- [x] Automated tests: `pnpm test` (9 files, 47 tests passing)
- [x] `pnpm build`
- [x] Manual tests (headless Chromium against `pnpm preview`)
    - [x] Desktop: reveal lines, 3 wrong guesses, bonus round, completed dossier, stats and share render correctly
    - [x] Mobile (390px) layout
    - [ ] Install the PWA and get a real 9 AM push on a deployed Cloudflare Worker (needs KV + VAPID secrets; not run)

### Related Tickets
- Based on: [sthefanoc/thats-when-she-said](https://github.com/sthefanoc/thats-when-she-said)

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01T8Z5rxBDTBTCRUv58ux6LB

---

<!-- Review comment to post separately on the PR (AGENTS.md step 8) -->

## Code review findings

| # | Type | Severity | Complexity | Description | Status |
|---|------|----------|------------|-------------|--------|
| 1 | gameplay | Medium | Low | The bonus round could pick a one-scene extra (e.g. "Zookeeper") as the starting speaker, which is effectively unguessable. | **Fixed** in `fix: limit daily starting lines to recurring characters` (40+ turns; 42 eligible speakers). |
| 2 | data | Low | Medium | Generic script labels ("Ben", "Chris", "Craig", "Bobby") are different minor characters from the main cast. Aliases that would collide with them were removed from `CHARACTER_ALIASES`. | Mitigated |
| 3 | config | Medium | Low | The production domain `guessorknope.com` is assumed in the share URL, OG tags and VAPID subject. | Follow-up: confirm the domain |
| 4 | UX | Low | Low | Combined two-part episodes can only be guessed as one option ("Ep. 1–2"). Expected given the source data. | Accepted |
| 5 | maintainability | Low | Low | The legacy epoch-shift migration in `storage.ts` came over from the original game. It's harmless with the new `gok.*` keys, but it's dead code for a fresh app. | Follow-up: remove later |
