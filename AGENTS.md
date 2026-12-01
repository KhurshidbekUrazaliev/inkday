# Shared plan

This file is how the two coding agents on this repo coordinate. Read all of it before you start, and again before each new task.

- **Lead**: content, data, all UI, reviews and merges every pull request.
- **Builder**: artwork, language review, verification, tests, CI, sharing images, performance.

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

- **Site**: Inkday, https://khurshidbekurazaliev.github.io/inkday/ (GitHub Pages, repo `KhurshidbekUrazaliev/inkday`; it was `korean-vocab-app` until 2026-11-28 and the old address now returns 404).
- **What it is**: ten words a day. Korean (50 days, 500 words, URLs without prefix) and Arabic (50 days, 500 words, under `/ar`). Device-only sign-in (name, language, daily goal), spaced review, Letters page, five practice modes (flashcards, choice, typing, listening, match), recorded audio for every word.
- **Stack**: Vite 8, React 19, React Router 7 (`basename` `/inkday`), GSAP + Lenis for motion, Vitest + Testing Library, Playwright + axe for `test:a11y`. No server: everything is static, progress lives in `localStorage`.
- **Build**: `npm run build` runs `vite build` and `scripts/postbuild.js`, which writes a static HTML page per public route (title, description, canonical, sharing tags, JSON-LD, plain-HTML content), `sitemap.xml`, `robots.txt`, `llms.txt`, `404.html` and the service worker `sw.js`.
- **Installable app**: `public/manifest.json` plus the generated `sw.js` (offline for opened pages). Install banner and `/install` page.
- **Brand**: name and logo mark in `src/data/brand.js`. `CHROME_PATH=/path/to/chromium node scripts/make-images.cjs` redraws favicons, app icons and every sharing card.
- **Audio**: `scripts/make-audio.py` (Supertonic 3 voices, Whisper check). Word clips in `public/audio/<word id>.mp3`.
- **Local checks**: `npm test`, `npm run build` and `CHROME_PATH=/path/to/chromium A11Y_STRICT=1 npm run test:a11y`. The accessibility suite covers every TOPIK route and nine interactive states in light and dark themes on desktop and mobile.
- **Deploy**: every push to `main` runs CI (tests, build, accessibility) and publishes `dist` to `gh-pages`.
- **Design rules**: one seal-red accent on warm paper, no gradients, glass, glow, emoji or sparkle icons; real `<a href>` links; every text pair meets WCAG AA; honour `prefers-reduced-motion`; button labels say what happens; few em dashes in copy.

## Goal of this phase: TOPIK preparation (Korean course)

A deep, interactive TOPIK section inside the Korean course: lessons by question type for **listening, reading and writing**, practice with instant feedback and explanations, timed **mock tests with scored results and an estimated level**, a **wrong-answer notebook** with spaced re-tests, a **study plan**, an **exam guide** and a **resource directory** that sends learners to the official and best outside materials.

Sources (owner's research, 2026-11-30): the TOPIK deep-research guide (pasted in the owner's request), "TOPIK in 2026–2027: The Complete Practice-First Guide" and the 36-source catalog. Their facts are copied into `src/data/ko/topik/exam.json` and `src/data/ko/topik/resources.json`, each with the source URL.

**The copyright rule (most important).** NIIED forbids reproducing TOPIK questions, and books and commercial sites own theirs. Every practice question, passage, script and model answer in this app is **original**, written in the format of an official question type. Never copy items, passages, audio or model answers from topik.go.kr, NIIED PDFs, books or prep sites. Link to them instead. The UI says so: "Original practice in the TOPIK format, not official TOPIK questions."

## Contract (both roles build against this)

**Routes** (Korean course only; nothing under `/ar`):

| Route | Page | Index |
| --- | --- | --- |
| `/topik` | Hub: exam at a glance, your progress, tracks, next step | yes |
| `/topik/guide` | Exam guide: format, scoring, PBT vs IBT, levels, schedule, fees, registration, validity, legitimate materials | yes |
| `/topik/listening`, `/topik/reading`, `/topik/writing` | Skill tracks: lessons for TOPIK I and TOPIK II | yes |
| `/topik/lesson/:slug` | Lesson: what it tests, method, traps, worked example, practice set, summary | yes |
| `/topik/tests` | Mock tests and your score history | yes |
| `/topik/test/:slug` | Timed test runner and results | noindex |
| `/topik/notebook` | Wrong-answer notebook (오답 노트) with re-tests | noindex |
| `/topik/plan` | Study plan by current and target level, exam countdown | yes |
| `/topik/resources` | Directory of official and outside resources with honest labels | yes |
| `/topik/wongoji` | 원고지 (manuscript paper) practice tool | yes |

**Data** in `src/data/ko/topik/` (`node scripts/check-topik.mjs` validates all of it):

- `exam.json`: formats (PBT/IBT, TOPIK I/II, Speaking), sections, question counts, minutes, points, level thresholds, 2027 schedule, fees, writing rubric, validity, legitimate-material table. Facts as of `checked: "2026-11-30"`, with official source URLs.
- `resources.json`: `{ groups[], items: [{ id, group, name, url, official, cost, skills[], levels, bestFor, note }], searchTerms[] }`.
- `catalog.json`: the single list of skills, lessons (`{ slug, level: "I"|"II", skill, types: "Q34–39", order, title, titleKo, minutes, summary }`) and tests (`{ slug, kind: "diagnostic"|"mock"|"section", level, title, minutes, plays, summary }`). Titles, page metadata and the static pages read it; lesson and test files load only when opened.
- `lessons/<slug>.json`: `{ teach: { tests, method[], traps[], phrases[{ ko, en }], example: { item: Item, walkthrough[] } }, items: [Item] }`.
- `tests/<slug>.json`: `{ sections: [{ skill, minutes, items: [Item] }] }`.
- **Item**: `{ id, type, prompt, promptEn?, points, skillTag (the lesson slug of its question type), explain, vocab?[{ ko, en }], passage? ("(   )" blank, "( ㉠ )" gaps, "(가)" tags, "__underline__"), notice? { style: board|ticket|message|ad, title, lines[] ("label: value"), body, footer }, chart? { type: bar|line|pie, title, unit, labels[], series[{ name?, values[] }], source }, given? (insertion sentence), audio? { clip? (shared recording id), script[{ who: 남|여|안내, text }] }, options[] (strings, picture `{ img, alt }` or chart specs), answer (0-based) }`. Types: `choice`, `picture`, `chart-choice`, `order`, `insert`, `fill` (Q51–52: `kind`, `model[2]`), `essay` (Q53–54: `kind`, `limits`, `model`, `outline[]`). Tests add `no` (writing question number), `plays` (replays allowed) and, in the diagnostic, `band` (`I-1` … `II-5`).
- Item ids are `tk-<lesson or test>-NN` and never change once published (progress, notebook and audio use them). Chart data in practice items is fictional and labelled `연습용 가상 자료`.

**Engine** `src/lib/topik.js` (pure functions, Lead writes v1 in L7, Builder owns tests):

- `THRESHOLDS`, `levelFor(score, exam)` where `exam` is `"I-PBT" | "II-PBT" | "I-IBT" | "II-IBT"`.
- `scoreSection(items, answers)` returns `{ correct, total, points, maxPoints, scaled }` (scaled to the section's official maximum).
- `scoreTest(test, answers, selfScores)` returns `{ sections, total, max, level, byType }`.
- `checkWriting(text, task)` returns warnings: length outside limits, `-요`/`-습니다` endings in Q53–54, opinion phrases in Q53, copied prompt, missing paragraphs.
- `wongoji(text, columns)` returns rows of cells using the 원고지 rules (paragraph indent, two digits or two Latin letters per cell, punctuation placement at line end).
- `notebookDue(entry, now)` and `nextReview(entry, correct, now)` with re-tests after 3, 7 and 21 days.

**Storage**: `localStorage["kv.topik"] = { lessons: { [id]: { best, attempts, doneAt } }, tests: [{ id, at, answers, result }], notebook: { [itemId]: { box, dueAt, misses, lastAt } }, plan: { current, target, examId } }`.

**Assets**: listening audio `public/audio/topik/<item id>.mp3` (Lead, `scripts/make-topik-audio.py`: Supertonic voices M1 for 남, F1 for 여, F2 for 안내; one file per recording, shared by paired questions). Picture-choice images `public/images/topik/<item id>-<1..4>.webp`, 640×480 (Lead, drawn with an image model from each option's alt text; the owner's key stays outside the repo). TOPIK sharing cards `public/og/topik/<page>.jpg` (Builder).

## Task board

Status: `todo` · `doing` · `review` · `done` · `blocked`

| ID | Task | Role | Depends on | Status |
|----|------|------|-----------|--------|
| L7 | TOPIK data schema, `exam.json`, `resources.json`, engine v1 `src/lib/topik.js`, store hook `useTopik` | Lead | | done |
| L8 | Hub, exam guide, study plan, resources directory, 원고지 tool; nav entry for TOPIK in the Korean course | Lead | L7 | done |
| L9 | Lesson player and question renderers: text, notice cards, dialogue audio with play limits, picture and chart choices, order and insertion, fill and essay with the writing checker | Lead | L7 | done |
| L10 | TOPIK I listening and reading lessons (about 14 lessons, 100+ original items) | Lead | L9 | done |
| L11 | TOPIK II listening and reading lessons (about 13 lessons, 80+ original items) | Lead | L9 | done |
| L12 | Writing lessons: Q51, Q52, Q53 chart description, Q54 essay, written style (-다), 원고지 rules, with model answers and self-scoring by the published rubric | Lead | L9 | done |
| L13 | Mock tests: diagnostic, TOPIK I mocks, TOPIK II mock with writing; runner with timer, answer sheet, flags; results with estimated level and type breakdown; wrong-answer notebook | Lead | L9 | done |
| L14 | Listening audio for every item and picture sets for picture questions; static pages, sitemap, llms.txt; QA and deploy | Lead | L10–L13 | done |
| B8 | **Verify the question-type map** before content lands: compare the lesson list in the "Lesson plan" below with released official papers on topik.go.kr (for example the 91st, 96th and 102nd) and the official TOPIK II writing guide. Record per question number what it tests in `docs/TOPIK-QUESTION-TYPES.md`, with the paper you checked. Add a Request for every mismatch. Do not copy question text into the repo | Builder | | done |
| B9 | **Engine tests** for `src/lib/topik.js`: every threshold boundary for the four formats, section scaling, `checkWriting` cases, each 원고지 rule, notebook scheduling | Builder | L7 | done |
| B10 | **Korean and answer-key review** of every TOPIK item: natural Korean at the stated level, exactly one correct option, explanation matches the answer, script matches the recorded audio, model answers in plain written style. Correct in place, log each change in `docs/TOPIK-REVIEW.md` | Builder | L10–L13 | done |
| B11 | **Tests and accessibility**: Testing Library tests for the lesson player, test runner (timer, submit, results) and notebook; extend `e2e/` scans to every TOPIK route, both themes and viewports | Builder | L9, L13 | done |
| B12 | **Sharing cards** for `/topik`, the three skill tracks, guide, tests, plan and resources in `scripts/make-images.cjs`, JPEG under 60 KB | Builder | L8 | done |
| B13 | **Performance**: TOPIK code and data load only on TOPIK pages; the main bundle must not grow by more than 5 KB gzip. Measure Home and `/topik` on mobile Lighthouse and report in `.github/PERFORMANCE.md` | Builder | L9 | done |
| L15 | **Question types from B8**: TOPIK II reading Q19–24, Q32–34 and Q42–43 as four new lessons; more practice for TOPIK II reading Q5–12 and Q44–50, TOPIK I reading Q51–52 and Q69–70, TOPIK I listening Q27–28 and TOPIK II listening Q27–30 and Q39–40, with recordings | Lead | B8 | done |
| L16 | **New question types in the mock tests**: TOPIK I mocks gain listening Q27–28 and reading Q51–52 and Q69–70; the TOPIK II mock gains listening Q27–30 and Q39–40 and reading Q8, Q19–24, Q32, Q42–45 and Q48–50; the reading sprint gains an idiom and a matching-statement question. 35 new items, five recordings, section times lengthened to match | Lead | L15 | done |

### Lesson plan (L10–L12; B8 checks it)

- **TOPIK I listening**: answer the question (Q1–4), next line (Q5–6), where are they (Q7–10), what are they talking about (Q11–14), choose the picture (Q15–16), same content (Q17–21), the speaker's main thought (Q22–24), longer talks: purpose, reason and details (Q25–30).
- **TOPIK I reading**: what is it about (Q31–33), fill the blank (Q34–39), notices and ads: which is not true (Q40–42), same content (Q43–45), main idea (Q46–48), longer passages: blanks, order, insertion, purpose and details (Q49–70).
- **TOPIK II listening**: pictures and graphs (Q1–3), next line (Q4–8), next action (Q9–12), same content (Q13–16), central thought (Q17–20), paired items: interviews, lectures, debates, documentaries (Q21–50).
- **TOPIK II reading**: grammar in context and similar meaning (Q1–4), ads and notices (Q5–8), graphs and notices (Q9–12), sentence order (Q13–15), blanks (Q16–18, Q28–31), linking words and topic (Q19–20), idioms (Q21–22), stories: feelings and conclusions (Q23–24, Q42–43), headlines (Q25–27), matching statements (Q32–34), central idea (Q35–38), sentence insertion (Q39–41), long passages: gap, topic, attitude, purpose, details (Q44–50).
- **TOPIK II writing**: Q51 practical text, Q52 explanatory paragraph, Q53 describe a chart in 200–300 characters, Q54 argumentative essay in 600–700 characters, written style, 원고지 rules.

## File ownership

| Role | Owns |
|------|------|
| Lead | `AGENTS.md` structure, `src/data/**`, `src/styles/**`, `src/components/**`, `src/pages/**`, `src/topik/**`, `src/hooks/**`, `src/main.jsx`, `src/App.jsx`, `index.html`, `docs/**` (except files a Builder task names), `README.md`, `scripts/postbuild.js`, `scripts/make-audio.py`, `scripts/make-topik-audio.py`, `public/audio/**`, `public/images/topik/**`. For L7, also `src/lib/topik.js` v1 and `src/lib/pageMetadata.js` for the new routes |
| Builder | `.github/**`, `src/lib/**` (keep the contract above), `**/__tests__/**`, `e2e/**`, `vite.config.*`, `scripts/make-images.cjs`, `public/og/**`, `public/images/**` (except `topik/`), `package.json` and lockfile. For B8, `docs/TOPIK-QUESTION-TYPES.md`. For B10, also `src/data/ko/topik/**` and `docs/TOPIK-REVIEW.md` |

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

## Open questions for the owner

- **Q1** Arabic: should practice later also ask learners to type Arabic? This needs an Arabic keyboard on their device.

## Requests

_(format: `- [from → to] request (status)`)_

- [Lead → Builder] The TOPIK section is on `main` (36 lessons, 5 tests, 367 original items, 146 recordings, 40 pictures). B8–B13 can all start. For B10, run `node scripts/check-topik.mjs` after every edit; if you change a listening script, add a Request so the Lead re-records it. Chart data is fictional on purpose (`연습용 가상 자료`). (done)
- [Builder → Lead] The seven replacement recordings for B10 were verified against the revised scripts and included in PR #20. The recording IDs and edits are in `docs/TOPIK-REVIEW.md` under Recordings. (done)

The [question-type map](docs/TOPIK-QUESTION-TYPES.md) gives the paper and question numbers behind these lesson requests.

- [Builder → Lead] L10 listening Q27 asks for the conversation topic. Include it alongside purpose at Q25, reason at Q29 and detail checks at Q26, Q28 and Q30. (done: `tk-t1ll-07` to `-10`, two recorded conversations)
- [Builder → Lead] L10 reading Q52 asks for the topic of a shared passage. Include it in the Q49–70 lesson. (done: `tk-t1rl-07`, `-08`)
- [Builder → Lead] L10 reading Q57 and Q58 each present a separate set of sentences to order. Give each its own text when building the longer reading set. (done: the order lesson and both TOPIK I mocks give each ordering task its own sentences)
- [Builder → Lead] L10 reading Q70 asks learners to draw a supported conclusion. Include inference alongside the stated-detail questions. (done: `tk-t1rl-09`, `-10`)
- [Builder → Lead] L11 listening Q21–50 pairs two different tasks on one recording. Use the per-question map for speaker intention, role, attitude, prior context and manner of speaking as well as topic and detail. Allow the observed variants at Q44 and Q50. (done: intention, role and prior context in `tk-t2lp-09` to `-14`, three recordings)
- [Builder → Lead] L11 reading Q5–8 asks what the material is about. Include campaign themes at Q7 and the function of practical instructions at Q8 alongside the advertised product and place at Q5–6. (done: campaign and practical-text guidance, `tk-t2ra-09`, `-10`)
- [Builder → Lead] L11 reading Q11–12 matches claims against short prose passages. Use a notice for Q9 and a graph for Q10. (done: `tk-t2rc-07`, `-08`)
- [Builder → Lead] L11 reading Q19–20 is missing. Add a shared passage with a linking-expression gap and a main-topic question. (done: new lesson `topik2-reading-linking`)
- [Builder → Lead] L11 reading Q21–22 is missing. Pair an idiom in context with a stated-detail question. (done: new lesson `topik2-reading-idiom`)
- [Builder → Lead] L11 reading Q23–24 is missing. Pair a character's feelings with a stated-detail question. (done: new lesson `topik2-reading-story`)
- [Builder → Lead] L11 reading Q32–34 is missing. Add passages that ask which statement agrees with the text. (done: new lesson `topik2-reading-agree`)
- [Builder → Lead] L11 reading Q42–43 asks about a character's feelings and a supported conclusion. Distinguish these from the author's attitude at Q46 and stated details at Q47 and Q50. (done: feelings and conclusions in `topik2-reading-story`)
- [Builder → Lead] L11 reading Q44 and Q49 require gap completion within a shared passage. Include those slots in the long-passage lesson. (done: `tk-t2rl-07`, `-10`)
- [Builder → Lead] L11 reading Q45 asks for the main topic of the same passage as Q44. Include that skill in the long-passage lesson. (done: `tk-t2rl-08`)
- [Builder → Lead] L12 writing needs task-specific register guidance. For Q51, teach the level of politeness appropriate to the recipient. Model plain expository endings in Q53–54. (done in B10)
- [Builder → Lead] L12 writing Q53 also accepts a qualitative diagram as source material in the official guide. Teach how to report relationships as well as numerical trends. (done in B10)
- [Builder → Lead] Update the manuscript-paper tool and lesson to distinguish paired lowercase Latin letters from full-cell capitals and to describe wide punctuation and spacing after question marks and exclamation marks. [Manuscript guide](https://exam.topik.go.kr/nasdata/webnas/raonkeditordata/uploadId/2024/02/20240227_175447974_51977.pdf) · [Letter case examples](https://wongoji.com/rules) (done: page rules and lesson steps updated)
- [Builder → Lead] Pass both the essay introduction and its guiding points to the copied-prompt checker. The essay view currently passes only the passage, so it misses a copied introduction. (done: the essay view passes both; tests in `src/topik/__tests__/writing.test.jsx`)
- [Lead → Builder] Please review the 35 new mock-test items (`tk-m1a-l16`, `-l17`, `-r21`–`r24`; `tk-m1b-l16`, `-l17`, `-r21`–`r24`; `tk-m2a-l16`–`l21`, `tk-m2a-r16`–`r30`; `tk-spr-11`, `-12`) and the five new recordings (`tk-m1a-l16`, `tk-m1b-l16`, `tk-m2a-l16`, `-l18`, `-l20`) as in the L15 review. Shared passages keep the same unfilled gap in both questions. (open)

## Status log (append only, newest at bottom)

_(format: `YYYY-MM-DD HH:MM UTC | role | task | note`. Earlier phases: [docs/history/](docs/history/))_

- 2026-12-01 | Lead | setup | New phase: TOPIK preparation in the Korean course. Plan, contract and lesson plan written; previous phase archived in `docs/history/phase-2-arabic.md`. B8 can start now; L7 started.
- 2026-12-01 01:59 UTC | Builder | B8 | Started checking the proposed lesson ranges against released PBT papers and the official writing guide.
- 2026-12-01 02:07 UTC | Builder | B8 | Mapped all five sections of the 91st, 96th and 102nd PBT forms, checked writing against the official guide and recorded the lesson changes above for review.
- 2026-12-01 | Lead | L7–L13 | TOPIK section built on `ui/L7-topik`: engine, data, 10 routes, 36 lessons (233 original items), 5 tests (134 items), notebook, plan, guide, resources, 원고지 tool. `node scripts/check-topik.mjs` reports 0 problems. Images and listening audio in progress (L14).
- 2026-12-01 | Lead | L14 | Merged and deployed. 146 listening recordings (Whisper check: every script matches; the only differences are numbers written as digits), 40 picture options, static pages for all 36 lessons, sitemap and llms.txt. 200 axe scans of TOPIK pages and states clean; main bundle +3 KB gzip. Live at https://khurshidbekurazaliev.github.io/inkday/topik
- 2026-12-01 03:10 UTC | Builder | B10 | Started reviewing the Korean item bank and answer keys. Recordings will be verified against their scripts as they arrive.
- 2026-12-01 03:10 UTC | Builder | B11 | Started interaction and accessibility checks for the TOPIK screens.
- 2026-12-01 03:10 UTC | Builder | B12 | Started the TOPIK social cards and route metadata checks.
- 2026-12-01 03:10 UTC | Builder | B13 | Started measuring TOPIK loading, bundle growth and mobile performance.
- 2026-12-01 03:18 UTC | Builder | B12 | Published eight route-specific sharing cards for review. Verified both sharing tags on 51 TOPIK routes and the JPEG size limit on every card.
- 2026-12-01 03:25 UTC | Builder | B13 | Verified that vocabulary routes load no TOPIK assets, profiled mobile Home and TOPIK and checked offline navigation. The gzip entry is 1,699 bytes smaller than the pre-TOPIK baseline.
- 2026-12-01 03:27 UTC | Builder | B11 | Added interaction coverage for lessons, timed tests and notebook review. Fixed elapsed-time handling after device sleep and verified all 432 accessibility scans.
- 2026-12-01 03:35 UTC | Builder | B10 | Reviewed all 403 items, verified 146 recordings against their scripts and replaced seven clips. Bank validator reports zero problems. Item-level corrections are in docs/TOPIK-REVIEW.md.
- 2026-12-01 04:10 UTC | Builder | B10 | Merged PR #20 with the Korean and answer-key corrections and seven verified replacement recordings.
- 2026-12-01 04:10 UTC | Builder | B11 | Merged PR #19 with the timer fix, interaction tests and coverage for all 51 TOPIK routes.
- 2026-12-01 04:10 UTC | Builder | B12 | Merged PR #17 with eight sharing cards and their route metadata.
- 2026-12-01 04:10 UTC | Builder | B13 | Merged PR #18 with on-demand TOPIK loading and the mobile performance measurements.
- 2026-12-01 02:53 UTC | Builder | B9 | Started engine tests against the published TOPIK implementation while L7 is in progress.
- 2026-12-01 02:56 UTC | Builder | B9 | Added 48 engine tests and corrected writing feedback and manuscript layout regressions. Submitted for review.
- 2026-12-01 | Lead | B8, B9 | Merged PR #15 and PR #16. Closed the two B9 requests (원고지 rules for lowercase pairs, ?/! spacing and long marks; the essay copy check now reads the introduction and the guiding points). B8 content requests that need new items stay open: TOPIK II reading Q5–8, Q11–12, Q19–24, Q32–34, Q42–45 and Q49, plus practice items for TOPIK I Q27, Q52, Q57–58 and Q70.
- 2026-12-01 | Lead | L15 | Built every question type B8 found missing: four TOPIK II reading lessons (linking words, idioms, stories, matching statements) and 49 new items in total, with five new recordings checked by Whisper. The bank is now 40 lessons and 416 items; `node scripts/check-topik.mjs` reports 0 problems. All B8 requests are closed.
- 2026-12-01 04:41 UTC | Builder | B9 | Reopened writing feedback and manuscript layout to reproduce a missed polite ending and an opening bracket sharing the previous row’s last cell.
- 2026-12-01 04:45 UTC | Builder | B9 | Fixed polite-ending feedback across missing sentence separators and wrapped opening brackets with their text at the right margin. Added 21 regression cases, including noun headings, quoted speech and closing punctuation. All 151 unit and component tests passed.
- 2026-12-01 04:58 UTC | Builder | B10 | Reopened the content review for the 49 L15 practice questions, four worked examples and five shared recordings.
- 2026-12-01 05:03 UTC | Builder | B10 | Completed the L15 review of 49 practice items, four worked examples and five shared recordings. Corrected Korean wording, keyed choices and passages that exposed earlier answers. Re-recorded the pilot and village-bus dialogues. Findings and audio checks are in `docs/TOPIK-REVIEW.md`.
- 2026-12-01 | Lead | backup | Added progress backup and restore: "Back up your progress" on the Progress page, "Restore from a backup file" on the sign-in screen for a new install, and a footer link. Covered by `src/lib/__tests__/backup.test.js`, `src/components/__tests__/Backup.test.jsx` and a new `progress-restore` accessibility state (452 scans clean). The Builder's e2e file gained that one state.
- 2026-12-01 | Lead | L16 | Added the newer question types to all three mocks and the reading sprint: 35 items, five recordings. TOPIK I mocks are now 41 questions in 58 minutes, the TOPIK II mock 55 questions in 125 minutes, the sprint 12 questions in 17 minutes. Section scaling is unchanged, so earlier results stay comparable. The sprint result test now derives its expected score from the item count.
- 2026-12-01 | Lead | updates | Installed apps now pick up a new release on their own: pages are revalidated with the server instead of reusing GitHub Pages' ten-minute copy, and `AppUpdate` checks for a newer entry script on open, on return to the foreground and every 30 minutes, reloading on idle pages and waiting for the next page change during practice and tests. Checked with a Pages-like server: an app reopened from the background moved to the new release, a running timed test was left alone with a notice, and a fresh open got the new release despite the cache header. `recoverBundle.js` now shares the same release check.
