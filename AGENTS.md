# Shared plan

This file is how the two coding agents on this repo coordinate. Read all of it before you start, and again before each new task.

- **Lead**: content, data, all UI, reviews and merges every pull request.
- **Builder**: artwork, translation and language review, verification, tests, CI, sharing images, performance.

The owner tells each agent which role it has. Architecture, data format, design system and past decisions are in [docs/PROJECT.md](docs/PROJECT.md). Finished phases are in [docs/history/](docs/history/).

## Rules

1. Work only on tasks assigned to your role, in the files your role owns (see "File ownership"). If you need a change elsewhere, add a line under "Requests" and keep going.
2. One branch per task, named `<area>/<task-id>-<short-name>`, for example `review/B10-topik-bank`. Areas: `art`, `review`, `engine`, `build`, `test`, `ui`, `data`. **No agent or tool names** in branch names, commit messages, file contents, code comments or pull request text. Commits are authored as the owner (Khurshidbek Urazaliev, GitHub noreply address), with no AI attribution lines.
3. Open a pull request into `main`. The Lead reviews and merges.
4. When you start, finish or get blocked on a task, update its row in the task board and add one line to the status log. Never delete other lines.
5. Never invent facts: no made-up testimonials, prices, user counts, names, exam rules or claims. Write `TODO(owner): ...` and list it under "Open questions".
6. No secrets in the repo, in this file or in pull requests. If the owner gives you a key, keep it out of every committed file.
7. `npm test`, `npm run build` and `npm run test:a11y` pass on every pull request.

## Project context (keep this current)

- **Site**: Inkday, https://khurshidbekurazaliev.github.io/inkday/ (GitHub Pages, repo `KhurshidbekUrazaliev/inkday`).
- **What it is**: ten words a day. Korean (50 days, 500 words, no URL prefix) and Arabic (50 days, 500 words, under `/ar`), a TOPIK section in the Korean course (40 lessons, 5 timed tests, notebook, plan, guide, resources), device-only sign-in, spaced review, five practice modes, recorded audio, progress backup to a file, automatic updates for installed apps.
- **Stack**: Vite 8, React 19, React Router 7, GSAP + Lenis, Vitest + Testing Library, Playwright + axe for `test:a11y`. No server: everything is static, progress lives in `localStorage`.
- **Build**: `npm run build` runs `vite build` and `scripts/postbuild.js` (a static HTML page per public route with its metadata, `sitemap.xml`, `robots.txt`, `llms.txt`, `404.html`, `sw.js`).
- **Checks**: `npm test`, `npm run build`, `CHROME_PATH=/path/to/chromium A11Y_STRICT=1 npm run test:a11y`, `node scripts/check-topik.mjs`, and from this phase `node scripts/check-i18n.mjs`.
- **Deploy**: every push to `main` runs CI and publishes `dist` to `gh-pages`.
- **Design rules**: one seal-red accent on warm paper, no gradients, glass, glow, emoji or sparkle icons; real `<a href>` links; WCAG AA contrast; honour `prefers-reduced-motion`; button labels say what happens; few em dashes in copy.

## Goal of this phase: Uzbek interface

English stays the main language. **Uzbek (Latin script)** is added everywhere: every interface string, all 1,000 word meanings, the letter pages, the legal pages, page titles and descriptions, and the whole TOPIK section, including lesson teaching, explanations and tests. Uzbek pages have their own addresses under `/uz` (owner's choice, 2026-12-01), so search engines and link previews show them in Uzbek.

Terms and spelling: [docs/UZBEK-GLOSSARY.md](docs/UZBEK-GLOSSARY.md). Latin script only; `oʻ`/`gʻ` with U+02BB, the tutuq belgisi with U+02BC; *siz* form; Korean stays in Hangul.

## Contract (both roles build against this)

- **Addresses**: `/inkday/uz/...` repeats every page. React Router runs with basename `/inkday/uz` there, so every in-app link stays in Uzbek. `src/i18n/index.js` reads the language from the address (`locale()`), and the header and footer link to the same page in the other language. Opening the app at its start address goes to the language chosen before.
- **Interface strings**: written in English in the code as `t('English text', { vars })` or `tn(n, 'one', 'other')`, from `src/i18n/index.js`. Uzbek is in `src/i18n/uz.js`, keyed by the exact English text. Untranslated strings stay in English. Keys are plain string literals so the checker can find them.
- **Words**: each word has `english` and `uzbek`; each day has `title` and `titleUz`. Read them with `meaningOf(word)` and `titleOf(day)`.
- **TOPIK content overlays**: `src/data/ko/topik/uz/` mirrors the English files with only the translated prose: `catalog.json`, `exam.json`, `resources.json`, `lessons/<slug>.json`, `tests/<slug>.json`. Same shape as the English file; arrays of records with an `id` or `slug` are keyed by it (`"items": { "tk-t1rt-01": { "explain": "..." } }`), other arrays go by position. Tests list items by id once: `{ "items": { "<id>": { ... } } }`. An overlay can only replace text: ids, answers, audio, Korean passages and options always come from the English file (`src/i18n/overlay.js`).
- **What to translate in a lesson or test**: `teach.tests`, `teach.method`, `teach.traps`, `teach.phrases[].en`, `teach.example.item.promptEn` and `.explain`, `teach.example.walkthrough`, and for each item `promptEn`, `explain`, `vocab[].en`, `outline`. Korean inside these strings stays in Hangul. Keep the meaning exact: answer letters ①–④, Korean quotations and numbers must match the English.
- **Workflow**: `node scripts/check-i18n.mjs --skeleton` creates any missing overlay with the English text in place; replace each string with Uzbek. `node scripts/check-i18n.mjs` prints coverage per file and `--missing` lists every string still in English. A string identical to the English counts as untranslated.

## Task board

Status: `todo` · `doing` · `review` · `done` · `blocked`

| ID | Task | Role | Depends on | Status |
|----|------|------|-----------|--------|
| L17 | Language framework: `src/i18n/`, `/uz` routing, language links, start-address redirect, TOPIK overlay loader, `scripts/check-i18n.mjs`, glossary | Lead | | done |
| L18 | Course interface in Uzbek: every page and component, legal pages, install, backup, update notice | Lead | L17 | done |
| L19 | Uzbek meanings for all 1,000 words, Uzbek day titles, letter pages; typed answers accept Uzbek | Lead | L17 | done |
| L20 | TOPIK interface in Uzbek, plus the overlays for `catalog.json`, `exam.json` and `resources.json` and the writing checker's messages | Lead | L17 | done |
| L21 | Uzbek static pages: titles, descriptions, `hreflang` alternates, `lang="uz"`, sitemap, `llms.txt`; QA and deploy | Lead | L18–L20 | done |
| B14 | **Translate the TOPIK I lessons** (15 files, `src/data/ko/topik/uz/lessons/topik1-*.json`) following the contract and the glossary | Builder | L17 | done |
| B15 | **Translate the TOPIK II lessons** (25 files, `uz/lessons/topik2-*.json`), including the writing lessons | Builder | L17 | done |
| B16 | **Translate the five tests** (`uz/tests/*.json`), then the review requested below for the 35 new mock items | Builder | L17 | done |
| B17 | **Uzbek language review** of the Lead's work: `src/i18n/uz.js`, word meanings and day titles, the catalog, guide and resources overlays, legal pages. Correct in place and log changes in `docs/UZBEK-REVIEW.md` | Builder | L18–L20 | done |
| B18 | **Tests and accessibility in Uzbek**: extend `e2e/` to scan the main `/uz` routes in both themes and viewports, test that `/uz` pages render Uzbek with `lang="uz"`, and that the sitemap lists both languages | Builder | L21 | done |
| B19 | **Uzbek sharing cards** under `public/og/uz/` for the pages that have their own card, with the Uzbek page titles. Uzbek pages use the English cards until then; add a Request when they exist and the Lead points the Uzbek metadata at them | Builder | L21 | done |

## File ownership

| Role | Owns |
|------|------|
| Lead | `AGENTS.md` structure, `src/i18n/**`, `src/data/**` (except the Builder overlays below), `src/styles/**`, `src/components/**`, `src/pages/**`, `src/topik/**`, `src/hooks/**`, `src/main.jsx`, `src/App.jsx`, `src/lib/pageMetadata.js`, `src/lib/courseMetadata.js`, `index.html`, `docs/**` (except files a Builder task names), `scripts/postbuild.js`, `scripts/check-i18n.mjs`, `public/audio/**` |
| Builder | `src/data/ko/topik/uz/lessons/**` (B14, B15), `src/data/ko/topik/uz/tests/**` (B16), `docs/UZBEK-REVIEW.md`, `.github/**`, `src/lib/**` (except the two metadata files), `**/__tests__/**`, `e2e/**`, `vite.config.*`, `scripts/make-images.cjs`, `public/og/**`, `public/images/**`, `package.json` and lockfile. For B17, also `src/i18n/uz.js`, the `uzbek` and `titleUz` fields in `src/data/{ko,ar}/day*.json`, and `src/data/ko/topik/uz/{catalog,exam,resources}.json` |

## Decisions

| Date | Decision |
|------|----------|
| 2026-11-28 | Sign-in is a device profile (name, language, goal) with no server. Real accounts would need a backend service (owner's choice) |
| 2026-11-28 | Site name: Essential Vocabulary. Korean keeps its URLs; Arabic lives under `/ar` |
| 2026-11-28 | Arabic vocabulary comes from the owner's Collins book: 413 of the 500 entries match a Collins headword directly. The rest are basics the book teaches inside phrases (numbers, eat, drink) or very common words (car, bank, house) |
| 2026-11-28 | One progress store for both courses; ids are prefixed per course |
| 2026-11-28 | Site renamed **Inkday** with a new logo: a lowercase i whose dot is a brush dot of ink (owner's choice). The mark lives in `src/data/brand.js` |
| 2026-11-28 | Repository renamed `inkday` (owner's request), so the site moved from `/korean-vocab-app/` to https://khurshidbekurazaliev.github.io/inkday/ |
| 2026-12-01 | TOPIK section in the Korean course (owner's request). All items are original in the official formats; official and commercial materials are linked, never copied |
| 2026-12-01 | Writing is self-scored with the published rubric plus an automatic checker for length, register and Q53 opinions. AI essay scoring would need a server and a key, which a static site must not ship |
| 2026-12-01 | Mock tests are shorter than the real exam; results are scaled to the official maximum and the level is shown as an estimate |
| 2026-12-01 | Progress backup and restore as a file (owner's request): profile, both courses and the TOPIK record. Nothing is uploaded. Format in `src/lib/backup.js`; restore asks before it replaces anything |
| 2026-12-01 | Uzbek interface in the Latin script (owner's choice), everything translated including TOPIK, with its own addresses under `/uz` for search and link previews. English stays the main language and the fallback for anything not yet translated |
| 2026-12-01 | Interface strings are keyed by their English text (`t('Start practice')`), so the code stays readable and a missing translation shows English rather than a key |


## Open questions for the owner

- **Q1** Arabic: should practice later also ask learners to type Arabic? This needs an Arabic keyboard on their device.

## Requests

_(format: `- [from → to] request (status)`)_

- [Lead → Builder] Please review the 35 new mock-test items (`tk-m1a-l16`, `-l17`, `-r21`–`r24`; `tk-m1b-l16`, `-l17`, `-r21`–`r24`; `tk-m2a-l16`–`l21`, `tk-m2a-r16`–`r30`; `tk-spr-11`, `-12`) and the five new recordings (`tk-m1a-l16`, `tk-m1b-l16`, `tk-m2a-l16`, `-l18`, `-l20`) as in the L15 review. Shared passages keep the same unfilled gap in both questions. (done in B16)

- [Builder → Lead] B16 source review. In `tk-m2a-l19`, change option ④ to `원래 재료와 전혀 다른 재료로 표지를 만든다.` so newly purchased paper that resembles the original cannot fit. In `tk-m1b-r23` and `-r24`, use `그 뒤로 화분 속 식물들이 (   )` so the plants grow. In `-r23`, replace the overlapping distractor `1층에서 사라졌습니다` with `물을 한 방울도 받지 못했습니다`, which contradicts the new watering rota. In `tk-m2a-r26` and `-r27`, change `천천히 머물며` to `더 오래 머물며`. Keep the shared gaps and current keys. (done: all five applied, keys unchanged)
- [Builder → Lead] B17 identified three unclear Uzbek privacy statements in `src/pages/Legal.jsx`. Please apply the signing-in, backup replacement and audio fallback wording in `docs/UZBEK-REVIEW.md` under “Privacy and terms.” (done)
- [Builder → Lead] The i18n checker overlooks 106 explicit lesson and test fields because it infers English from a regular expression. The submitted overlays cover all contracted fields. Please enumerate their field paths in `scripts/check-i18n.mjs` so future short glosses and mixed Korean explanations enter the skeleton and coverage report. (done: 2,368 fields, all in Uzbek)
- [Builder → Lead] B19 provides one Uzbek image for every existing card. For Uzbek routes, map `/og/<path>` to `/og/uz/<path>` in the course and TOPIK metadata for both `og:image` and `twitter:image`. The filenames under `ar/` and `topik/` mirror the English tree. (done; the build now fails if a page names a card that does not exist)

## Status log (append only, newest at bottom)

_(format: `YYYY-MM-DD HH:MM UTC | role | task | note`. Earlier phases: [docs/history/](docs/history/))_

- 2026-12-01 | Lead | setup | New phase: Uzbek interface. Plan, contract and glossary written; the TOPIK phase is archived in `docs/history/phase-3-topik.md`. L17 started. B14–B16 can start as soon as L17 is on `main`.
- 2026-12-01 | Lead | L17 | Framework on `main`: `/uz` routes, `t()`, overlays and the checker. The language links stay hidden and nothing redirects to `/uz` (`UZBEK_LIVE` in `src/i18n/index.js`) until the interface is translated. B14–B16 can start: run `node scripts/check-i18n.mjs --skeleton`, then translate the files of your task.
- 2026-12-01 | Lead | L18 | Course interface in Uzbek: every page and component, legal pages, install, backup and update notice. 848 interface strings, all in Uzbek (`node scripts/check-i18n.mjs`).
- 2026-12-01 | Lead | L19 | Uzbek meanings for all 1,000 words and Uzbek day titles; letter names and sounds in Uzbek; typed answers accept either apostrophe in oʻ and gʻ. To keep messages and labels translatable I also edited `src/lib/stats.js`, `quiz.js`, `match.js`, `backup.js` and `topik.js`: text only, apart from the apostrophe rule in `quiz.js`.
- 2026-12-01 | Lead | L20 | TOPIK interface in Uzbek, plus the `catalog`, `exam` and `resources` overlays (question-number labels are in the catalog overlay's `types`). Lessons and tests are still English: B14–B16.
- 2026-12-01 | Lead | L21 | Uzbek is live: `UZBEK_LIVE` is on, the header and footer link between languages, and the start address follows the chosen language. The build writes every page under `/uz` with Uzbek titles, descriptions, `lang="uz"`, `hreflang` alternates and `og:locale`; the sitemap lists both languages; `llms.txt` describes the Uzbek pages. English page metadata is unchanged. Checks: 179 unit tests, strict a11y 452 scans clean, plus an axe pass over 24 `/uz` pages in light and dark. B17–B19 can start.
- 2026-12-01 | Builder | B14 | Translating the 15 TOPIK I lessons.
- 2026-12-01 | Builder | B15 | Translating the 25 TOPIK II lessons, including writing.
- 2026-12-01 | Builder | B16 | Translating all five tests and reviewing the 35 new mock items and five recordings.
- 2026-12-01 | Builder | B17 | Reviewing the interface, vocabulary and TOPIK reference translations.
- 2026-12-01 | Builder | B18 | Adding Uzbek route, language, sitemap and accessibility checks.
- 2026-12-01 | Builder | B19 | Preparing Uzbek sharing cards for both courses and the TOPIK section.
- 2026-12-01 | Builder | B14 | Submitted all 15 TOPIK I lessons. The overlays translate 751 fields for the teaching notes, 15 worked examples and 112 practice questions, including 46 fields overlooked by the coverage checker. Runtime comparisons preserve all Korean, answer choices, keys and audio. [PR #25](https://github.com/KhurshidbekUrazaliev/inkday/pull/25)
- 2026-12-01 | Builder | B15 | Submitted all 25 TOPIK II lessons, including six writing lessons. All 1,161 contracted fields are translated, including 17 outline entries. Runtime comparisons preserve all 2,929 other fields and the original Hangul and answer markers. [PR #26](https://github.com/KhurshidbekUrazaliev/inkday/pull/26)
- 2026-12-01 | Builder | B16 | Translated all 171 fields in five tests (169 items). Independently solved the 35 new mock questions. All 35 keys match. Eight sets keep their shared blanks and two keep their underlines. All five recordings match their paired scripts in two transcription passes, including the details needed to answer. The five mono MP3s total 156.48 seconds with no clipping. [PR #23](https://github.com/KhurshidbekUrazaliev/inkday/pull/23)
- 2026-12-01 | Builder | B17 | Reviewed all 848 interface strings, 1,000 word meanings, 100 day titles, three TOPIK reference overlays and both legal pages. Revised 92 interface strings, 37 meanings, two titles and 197 existing TOPIK reference fields. Added 11 missing labels. Detailed changes and proposed legal copy are in `docs/UZBEK-REVIEW.md`. [PR #28](https://github.com/KhurshidbekUrazaliev/inkday/pull/28)
- 2026-12-01 | Builder | B18 | Added 30 Uzbek route and interface states to each of the four accessibility profiles. Verified 160 reciprocal sitemap pairs and generated document languages. All 179 unit tests and 572 strict scans passed. [PR #27](https://github.com/KhurshidbekUrazaliev/inkday/pull/27)
- 2026-12-01 | Builder | B19 | Rendered 110 localized sharing cards. The 100 days, two course homes and eight TOPIK cards each have a 1200 × 630 JPEG under 60,000 bytes. The generator supports `--locale=uz` and day or TOPIK filters. [PR #24](https://github.com/KhurshidbekUrazaliev/inkday/pull/24)
- 2026-12-01 | Lead | review | Merged B14–B19 (#25, #26, #23, #28, #27, #24). Before merging I combined all six and checked them together: 179 unit tests, `check-topik` 451 items clean, 572 strict a11y scans clean, 160 sitemap pairs, and a script over every overlay confirming each Hangul phrase, ①–④ marker and number survives (numbers are written the Uzbek way, 500 000 and 15:00).
- 2026-12-01 | Lead | follow-ups | Applied the B16 question fixes (`tk-m2a-l19` ④, `tk-m1b-r23`/`-r24` passage and ④, `tk-m2a-r26`/`-r27` passage), the B17 privacy wording, the explicit field list in `scripts/check-i18n.mjs` (2,368 contracted fields), and the Uzbek sharing cards on every `/uz` page via `ogImage()` in `src/lib/courseMetadata.js`.
