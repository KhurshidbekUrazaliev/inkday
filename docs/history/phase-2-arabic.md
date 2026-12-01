# Phase 2: Arabic course (archived 2026-12-01)

Moved here unchanged from AGENTS.md when the TOPIK phase started, so the plan stays short. Every task in this phase is done.

## Goal of this phase

Add an **Arabic** course next to the Korean one, under the site name **Inkday** (named Essential Vocabulary until 2026-11-28):

- A sign-in page at the start: the learner enters a name, picks a language (Korean or Arabic) and a daily goal. The profile is saved on the device only; there is no server and no password (owner's decision, 2026-11-28).
- After signing in, the learner can switch language from the app bar at any time.
- **500 Arabic words in 50 days of 10**, selected from the owner's copy of *Collins Arabic: 3000 Words and Phrases*. Lists are in `src/data/ar/`.
- Same design system as Korean, with its own illustrations.
- New features borrowed from established language apps: a daily goal chosen at sign-in, a Letters page (Hangul and the Arabic alphabet), slow replay of audio, and a Match game.

## Contract (both roles build against this)

**Courses.** `ko` (Korean) keeps its current URLs. `ar` (Arabic) lives under `/ar`.

| Route | Korean | Arabic |
| --- | --- | --- |
| Today (signed in) / landing | `/` | `/ar` |
| Course index | `/course` | `/ar/course` |
| Day | `/day/:n` | `/ar/day/:n` |
| Practice (noindex) | `/day/:n/practice/:mode` | `/ar/day/:n/practice/:mode` |
| Review | `/review` | `/ar/review` |
| Progress (noindex) | `/progress` | `/ar/progress` |
| Letters | `/letters` | `/ar/letters` |
| Sign in (noindex) | `/welcome` | |

Modes: `flashcards`, `choice`, `typing`, `listening`, `match`.

**Data.** One JSON file per day:

- Korean: `src/data/ko/dayNN.json`. Task L2 moves the files from `src/data/days/` and renames the fields: `korean` → `term`, `titleKo` → `titleNative`.
- Arabic: `src/data/ar/dayNN.json`. Day ids are `ar-dayNN`, word ids `ar-dayNN-MM`, so both courses share one progress store with no collisions.

```json
{ "id": "ar-day07", "course": "ar", "number": 7, "slug": "time-of-day", "title": "Time of day",
  "titleNative": "أَوْقَاتُ الْيَوْم", "status": "draft", "source": "collins-3000", "cover": null,
  "words": [{ "id": "ar-day07-01", "term": "الصَّبَاح", "romanization": "as-sabaah", "english": "morning" }] }
```

`src/data/courses.js` (from L2) exports `COURSES.ko` and `COURSES.ar`, each with `id, name, nativeName, lang, dir, base ('' or '/ar'), days, allWords, getDay(n)`.

**Arabic text conventions.** Modern Standard Arabic with full vowel marks. Nouns carry the article, as in the source. Verbs are given in the past tense (huwa form), the source's convention for English infinitives. Transliteration uses:

- aa, ii, uu for long vowels;
- ‘ for ع and ’ for hamza;
- th = ث, dh = ذ and ظ, kh, gh, sh;
- sun-letter assimilation (`ash-shams`);
- `-at` for ة in a construct phrase (`sayyaarat al-ujra`).

**Profile.** `localStorage["kv.profile"] = { name, course: "ko" | "ar", goal: 10 | 20 | 30, createdAt }`.

**Assets.**

- Arabic covers go in `public/images/ar/days/dayNN.webp`, and the Arabic home scene is `public/images/ar/hero.webp`.
- Arabic sharing cards go in `public/og/ar/dayNN.jpg` and `public/og/ar/home.jpg`.
- Word audio: `public/audio/<word id>.mp3`. The Lead records it with `scripts/make-audio.py`.

## Task board

Status: `todo` · `doing` · `review` · `done` · `blocked`

| ID | Task | Role | Depends on | Status |
|----|------|------|-----------|--------|
| L1 | Select 500 Arabic words from Collins into 50 themed days with vowel marks, transliteration and English; cross-check letters against the book | Lead | | done (status `draft` until B2) |
| L2 | Multi-course refactor: data move and rename, `courses.js`, course-aware routes and pages, Arabic font and right-to-left text, titles, metadata, sitemap and llms.txt for `/ar` | Lead | | done |
| L3 | Sign-in page (device profile: name, language, daily goal), language switcher in the app bar, `/` and `/ar` routing by profile | Lead | L2 | done |
| L4 | Arabic word audio for all 500 words, checked with Whisper | Lead | L1 | done. 500 words + 58 letter clips; see docs/AUDIO.md |
| L5 | Letters page for both scripts, slow replay, Match game UI | Lead | L2, B4 | done |
| L6 | Merge every Builder pull request, full QA in both courses and themes, deploy | Lead | all | done. Live 2026-11-28 |
| B1 | **Arabic artwork**: 50 day covers and the home scene, following [docs/ASSETS-AR.md](docs/ASSETS-AR.md). Set each day's `cover` field when its image lands | Builder | L1 | done. Merged 2026-11-28 |
| B2 | **Arabic language review** of all 500 entries: spelling, vowel marks, transliteration (conventions above), meaning. Correct in place, record each change in `docs/VOCABULARY-REVIEW-AR.md`, then set every day's `status` to `reviewed` | Builder | L1 | done. Merged 2026-11-28 (15 corrections) |
| B3 | **Sharing cards** for both courses in `scripts/make-images.cjs`: site name "Essential Vocabulary", Arabic titles in Noto Naskh Arabic rendered right to left, outputs listed under Assets, JPEG under 60 KB | Builder | B1, L2 | done. Merged 2026-11-28 |
| B4 | **Match engine**: `src/lib/match.js` with `buildMatchRound(words, { pairs = 5, random })` returning `{ left: [{ id, text }], right: [{ id, text }] }` (Arabic or Korean term on the left, English on the right, each shuffled) and `isPair(leftId, rightId)`. Unit tests | Builder | | done. Merged 2026-11-28 |
| B5 | **Tests and accessibility** for the new screens: Testing Library tests for sign-in, language switch and Match. Extend `e2e/` scans to `/welcome`, `/ar`, `/ar/day/1`, every Arabic practice mode, `/ar/letters`, both themes and viewports | Builder | L3, L5 | done. Merged 2026-11-28; found two bugs, both fixed |
| B6 | **Performance** with the Arabic font: measure Home, `/ar` and `/ar/day/1` on mobile Lighthouse; keep Home at 80 or above; report in `.github/PERFORMANCE.md` | Builder | L2, L3 | done. Merged 2026-11-28; the layout shift it found is fixed |
| B7 | Use the saved profile language in the welcome header and verify language switching | Builder | | done |

## Requests

_(format: `- [from → to] request (status)`)_

- [Lead → Builder] L2, L3 and L5 are on `main`. Korean data is in `src/data/ko/` with the fields `term` and `titleNative`; Arabic is in `src/data/ar/`. Rebase B1 and B3 onto `main`. `src/lib/pageMetadata.js` already uses `/og/ar/dayNN.jpg` for Arabic days that have a cover. `main` fails `npm test` until the Arabic word and letter clips are pushed (in progress). (done)
- [Lead → Builder] L2, L3 and L5 are on branch `ui/L2-multi-course` and land on `main` as soon as the Arabic audio finishes recording (about an hour). Korean data moves to `src/data/ko/` with the fields `term` and `titleNative`; Arabic stays in `src/data/ar/`. Build B3 against that branch, or rebase onto `main` once it lands. `src/lib/pageMetadata.js` already uses `/og/ar/dayNN.jpg` for Arabic days that have a cover. (done)
- [Builder → Lead] On merge, set the Arabic home scene to `images/ar/hero.webp` and add alt text for the old-city lane with a carved doorway, mashrabiya balcony, bicycle and café chair. (done)
- [Builder → Lead] On the signed-in home screen, an empty loading state shifts the footer when Today appears. A direct Today import in `src/pages/Home.jsx` removed the measured layout shift in both courses. (done)

- [Builder → Lead] On /welcome, selecting Arabic in the app bar opens the missing /ar/welcome route. Keep an existing sign-in page open with Arabic selected. (done: `/ar/welcome` exists)
- [Builder → Lead] On the signed-out Arabic home page in dark mode, the Day 2 preview glyph has 1.05:1 contrast when its cover is missing. Give the letter sufficient contrast on the fallback tile. (done: fallback text uses fixed ink on the light paper)
- [Builder → Lead] Keep Match card positions stable until the board is complete. Selecting a correct pair currently reshuffles both columns. Initialize the board once per keyed round with `useState(() => buildMatchRound(words, { pairs: words.length }))`. (done)
- [Builder → Lead] Render Today on the first signed-in Home render in `src/pages/Home.jsx`. A static import eliminated the mobile footer shift in a scratch production build. CLS fell from 0.469 to 0 on Korean Home and 0.482 to 0 on Arabic Home (done).

## Status log (append only, newest at bottom)

_(format: `YYYY-MM-DD HH:MM UTC | role | task | note`)_

- 2026-11-28 | Lead | setup | New phase: Arabic course, sign-in, language switch. Plan and task board written. L1 done: 500 Arabic entries in `src/data/ar/` (draft). B1, B2 and B4 can start now.
- 2026-11-28 03:02 UTC | Builder | B4 | Started the Match round engine and tests for both course schemas.
- 2026-11-28 03:04 UTC | Builder | B4 | Match engine ready for review. Verified 3,000 rounds across all 100 lessons. All 57 unit tests, the production build and 72 accessibility scans passed.
- 2026-11-28 03:01 UTC | Builder | B2 | Started the entry-by-entry review of all 50 Arabic lessons.
- 2026-11-28 03:09 UTC | Builder | B2 | Reviewed all 500 Arabic entries, corrected 15 and recorded each edit in docs/VOCABULARY-REVIEW-AR.md. Ready for review.
- 2026-11-28 | Lead | B2, B4 | Reviewed and merged the Arabic language review (15 corrections, all 50 days `reviewed`) and the Match engine. The kasra added under silent initial alifs does not change pronunciation, so no clip needs re-recording.
- 2026-11-28 | Lead | L2, L3, L5 | Multi-course app, sign-in, language switch, Letters page, slow replay and Match UI are on `ui/L2-multi-course`. Merging when the Arabic audio (L4) is recorded.
- 2026-11-28 | Builder | B1 | Started the 50 Arabic lesson covers and the home illustration, using the course vocabulary and the existing paper-and-ink artwork as references.
- 2026-11-28 | Builder | B1 | Added all 50 lesson covers and the home scene. Each 1600 × 1000 WebP is under 140 KB. The cover paths and thumbnail and sharing-card crops were checked across the set. Ready for review.
- 2026-11-28 03:15 UTC | Builder | B3 | Started the Korean and Arabic sharing cards using the course data and illustrations.
- 2026-11-28 03:20 UTC | Builder | B3 | Rendered and inspected 102 course sharing cards; verified both preview tags in all 102 generated pages and the 60 KB size limit.
- 2026-11-28 03:11 UTC | Builder | B5 | Started sign-in and language-switch coverage against the multi-course screens.
- 2026-11-28 03:33 UTC | Builder | B5 | Submitted screen and Match regression coverage for review. All 192 browser states ran. The welcome switch, Match card positions and dark preview contrast need UI fixes. The full suite also awaits L4 recordings.
- 2026-11-28 03:12 UTC | Builder | B6 | Started mobile measurements on the public multi-course branch with device sign-in. Checking first visits, saved profiles and the rendered Arabic font.
- 2026-11-28 03:35 UTC | Builder | B6 | Bundled the licensed Arabic font and measured cold mobile loads with the final lesson covers. Median scores were 93 on Home, 91 on Arabic Home and 96 on Arabic Day 1. Build and 72 accessibility scans passed. Two recording-presence tests await L4. Signed-in dashboard shifts are documented under Requests.
- 2026-11-28 | Lead | B1, B3, B5, B6 | Merged the Arabic artwork, sharing cards, course-screen tests and the bundled Arabic font. Fixed what B5 and B6 found: switching language on the sign-in page now opens `/ar/welcome` instead of a 404, Match cards stay in place after a pair, and Today loads with the page so the footer no longer jumps (CLS 0.47 on signed-in Home). The Arabic street scene is wired into the Arabic home page.
- 2026-11-28 | Lead | L4, L6 | Recorded all 500 Arabic words (Whisper-checked, six flagged for a human listen in docs/AUDIO.md) and the letters of both scripts. 73 unit tests and 192 strict accessibility scans (both courses, themes and viewports) pass. Deployed; verified sign-in, Arabic lessons, audio, Match and the language switch on the live site.
- 2026-11-28 | Lead | requests | Closed every Builder request. Fallback lesson tiles keep dark ink on the light illustration paper in dark mode. The owner deleted the merged branches.
- 2026-11-28 04:39 UTC | Builder | B7 | Started the saved-language welcome-header fix and regression test.
- 2026-11-28 04:40 UTC | Builder | B7 | Unified the welcome header and form course selection; added regression coverage for saved Arabic and switching back to Korean on the same URL.
- 2026-11-28 | Lead | QA | Merged the welcome-header fix (PR 14). Browser sweep of 144 routes x 4 states (desktop and phone, light and dark, signed in and out): no errors, broken assets, overflow or dead links. Played every mode in both courses. Fixed two switching bugs: Review kept the other course's due words, and Today sent a learner browsing Korean to Arabic.
- 2026-11-28 | Lead | app | Made the site an installable web app: manifest with maskable icons, shortcuts and screenshots, a service worker that keeps opened pages working offline, an Install banner and an `/install` page with steps for iPhone, Android and computers.
- 2026-11-28 | Lead | brand | Renamed the site Inkday and replaced the 한/ع seal with the Inkday mark in the app bar, favicon, app icons and all 102 sharing cards. `scripts/make-images.cjs` now draws the icons from `src/data/brand.js` and accepts `CHROME_PATH`.
- 2026-11-28 | Lead | brand | Renamed the repository to `inkday` and moved every base path, canonical URL, manifest scope and sitemap entry to `/inkday/`. Tests, build and 192 strict accessibility scans pass at the new path.
