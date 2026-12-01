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
- **Local checks**: `npm test`; `npm run build`; `CHROME_PATH=/path/to/chromium A11Y_STRICT=1 npm run test:a11y` (192 scans today, all clean).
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

**Data** in `src/data/ko/topik/`:

- `exam.json`: formats (PBT/IBT, TOPIK I/II, Speaking), sections, question counts, minutes, points, level thresholds, 2027 schedule, fees, validity. Each block has `source` URLs and `checked: "2026-11-30"`.
- `resources.json`: `{ id, name, url, kind, official, cost, skills[], levels, bestFor, note }`.
- `lessons/<slug>.json`: `{ meta: { id, slug, level: "I"|"II", skill, types: "Q34–39", title, titleKo, minutes, summary, order }, teach: { tests, method[], traps[], phrases[{ ko, en }], example: { itemId, walkthrough[] } }, items: [Item] }`.
- `tests/<slug>.json`: `{ meta: { id, slug, kind: "diagnostic"|"mock"|"section", level, title, minutes, plays }, sections: [{ skill, minutes, items: [Item] }] }`.
- **Item**: `{ id, type, prompt, points, passage?, passageKind?: "text"|"notice"|"dialogue"|"chart", audio?: { script: [{ who: "남"|"여"|"안내", text }] }, chart?: ChartSpec, options?: string[] | ImageOption[], answer?: number (0-based), accept?: string[][], model?: string, rubric?: string, limits?: [min, max], explain, skillTag }`. Types: `choice`, `picture`, `chart-choice`, `order`, `insert`, `fill` (Q51–52, two blanks), `essay` (Q53–54).
- Item ids are `tk-<lesson or test>-NN` and never change once published (progress and audio use them).

**Engine** `src/lib/topik.js` (pure functions, Lead writes v1 in L7, Builder owns tests):

- `THRESHOLDS`, `levelFor(score, exam)` where `exam` is `"I-PBT" | "II-PBT" | "I-IBT" | "II-IBT"`.
- `scoreSection(items, answers)` returns `{ correct, total, points, maxPoints, scaled }` (scaled to the section's official maximum).
- `scoreTest(test, answers, selfScores)` returns `{ sections, total, max, level, byType }`.
- `checkWriting(text, task)` returns warnings: length outside limits, `-요`/`-습니다` endings in Q53–54, opinion phrases in Q53, copied prompt, missing paragraphs.
- `wongoji(text, columns)` returns rows of cells using the 원고지 rules (paragraph indent, two digits or two Latin letters per cell, punctuation placement at line end).
- `notebookDue(entry, now)` and `nextReview(entry, correct, now)` with re-tests after 3, 7 and 21 days.

**Storage**: `localStorage["kv.topik"] = { lessons: { [id]: { best, attempts, doneAt } }, tests: [{ id, at, answers, result }], notebook: { [itemId]: { box, dueAt, misses, lastAt } }, plan: { current, target, examId } }`.

**Assets**: listening audio `public/audio/topik/<item id>.mp3` (Lead, `scripts/make-topik-audio.py`, two voices per dialogue). Picture-choice images `public/images/topik/<item id>-<1..4>.webp` (Lead). TOPIK sharing cards `public/og/topik/<page>.jpg` (Builder).

## Task board

Status: `todo` · `doing` · `review` · `done` · `blocked`

| ID | Task | Role | Depends on | Status |
|----|------|------|-----------|--------|
| L7 | TOPIK data schema, `exam.json`, `resources.json`, engine v1 `src/lib/topik.js`, store hook `useTopik` | Lead | | doing |
| L8 | Hub, exam guide, study plan, resources directory, 원고지 tool; nav entry for TOPIK in the Korean course | Lead | L7 | todo |
| L9 | Lesson player and question renderers: text, notice cards, dialogue audio with play limits, picture and chart choices, order and insertion, fill and essay with the writing checker | Lead | L7 | todo |
| L10 | TOPIK I listening and reading lessons (about 14 lessons, 100+ original items) | Lead | L9 | todo |
| L11 | TOPIK II listening and reading lessons (about 13 lessons, 80+ original items) | Lead | L9 | todo |
| L12 | Writing lessons: Q51, Q52, Q53 chart description, Q54 essay, written style (-다), 원고지 rules, with model answers and self-scoring by the published rubric | Lead | L9 | todo |
| L13 | Mock tests: diagnostic, TOPIK I mocks, TOPIK II mock with writing; runner with timer, answer sheet, flags; results with estimated level and type breakdown; wrong-answer notebook | Lead | L9 | todo |
| L14 | Listening audio for every item and picture sets for picture questions; static pages, sitemap, llms.txt; QA and deploy | Lead | L10–L13 | todo |
| B8 | **Verify the question-type map** before content lands: compare the lesson list in the "Lesson plan" below with released official papers on topik.go.kr (for example the 91st, 96th and 102nd) and the official TOPIK II writing guide. Record per question number what it tests in `docs/TOPIK-QUESTION-TYPES.md`, with the paper you checked. Add a Request for every mismatch. Do not copy question text into the repo | Builder | | review |
| B9 | **Engine tests** for `src/lib/topik.js`: every threshold boundary for the four formats, section scaling, `checkWriting` cases, each 원고지 rule, notebook scheduling | Builder | L7 | todo |
| B10 | **Korean and answer-key review** of every TOPIK item: natural Korean at the stated level, exactly one correct option, explanation matches the answer, script matches the recorded audio, model answers in plain written style. Correct in place, log each change in `docs/TOPIK-REVIEW.md` | Builder | L10–L13 | todo |
| B11 | **Tests and accessibility**: Testing Library tests for the lesson player, test runner (timer, submit, results) and notebook; extend `e2e/` scans to every TOPIK route, both themes and viewports | Builder | L9, L13 | todo |
| B12 | **Sharing cards** for `/topik`, the three skill tracks, guide, tests, plan and resources in `scripts/make-images.cjs`, JPEG under 60 KB | Builder | L8 | todo |
| B13 | **Performance**: TOPIK code and data load only on TOPIK pages; the main bundle must not grow by more than 5 KB gzip. Measure Home and `/topik` on mobile Lighthouse and report in `.github/PERFORMANCE.md` | Builder | L9 | todo |

### Lesson plan (L10–L12; B8 checks it)

- **TOPIK I listening**: answer the question (Q1–4), next line (Q5–6), where are they (Q7–10), what are they talking about (Q11–14), choose the picture (Q15–16), same content (Q17–21), the speaker's main thought (Q22–24), longer talks: purpose, reason and details (Q25–30).
- **TOPIK I reading**: what is it about (Q31–33), fill the blank (Q34–39), notices and ads: which is not true (Q40–42), same content (Q43–45), main idea (Q46–48), longer passages: blanks, order, insertion, purpose and details (Q49–70).
- **TOPIK II listening**: pictures and graphs (Q1–3), next line (Q4–8), next action (Q9–12), same content (Q13–16), central thought (Q17–20), paired items: interviews, lectures, debates, documentaries (Q21–50).
- **TOPIK II reading**: grammar in context and similar meaning (Q1–4), ads and notices (Q5–8), graphs and notices (Q9–12), sentence order (Q13–15), blanks (Q16–18, Q28–31), headlines (Q25–27), central idea (Q35–38), sentence insertion (Q39–41), long passages: attitude, purpose, details (Q42–50).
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

## Open questions for the owner

- **Q1** Arabic: should practice later also ask learners to type Arabic? This needs an Arabic keyboard on their device.

## Requests

_(format: `- [from → to] request (status)`)_

The [question-type map](docs/TOPIK-QUESTION-TYPES.md) gives the paper and question numbers behind these lesson requests.

- [Builder → Lead] L10 listening Q27 asks for the conversation topic. Include it alongside purpose at Q25, reason at Q29 and detail checks at Q26, Q28 and Q30. (open)
- [Builder → Lead] L10 reading Q52 asks for the topic of a shared passage. Include it in the Q49–70 lesson. (open)
- [Builder → Lead] L10 reading Q57 and Q58 each present a separate set of sentences to order. Give each its own text when building the longer reading set. (open)
- [Builder → Lead] L10 reading Q70 asks learners to draw a supported conclusion. Include inference alongside the stated-detail questions. (open)
- [Builder → Lead] L11 listening Q21–50 pairs two different tasks on one recording. Use the per-question map for speaker intention, role, attitude, prior context and manner of speaking as well as topic and detail. Allow the observed variants at Q44 and Q50. (open)
- [Builder → Lead] L11 reading Q5–8 asks what the material is about. Include campaign themes at Q7 and the function of practical instructions at Q8 alongside the advertised product and place at Q5–6. (open)
- [Builder → Lead] L11 reading Q11–12 matches claims against short prose passages. Use a notice for Q9 and a graph for Q10. (open)
- [Builder → Lead] L11 reading Q19–20 is missing. Add a shared passage with a linking-expression gap and a main-topic question. (open)
- [Builder → Lead] L11 reading Q21–22 is missing. Pair an idiom in context with a stated-detail question. (open)
- [Builder → Lead] L11 reading Q23–24 is missing. Pair a character's feelings with a stated-detail question. (open)
- [Builder → Lead] L11 reading Q32–34 is missing. Add passages that ask which statement agrees with the text. (open)
- [Builder → Lead] L11 reading Q42–43 asks about a character's feelings and a supported conclusion. Distinguish these from the author's attitude at Q46 and stated details at Q47 and Q50. (open)
- [Builder → Lead] L11 reading Q44 and Q49 require gap completion within a shared passage. Include those slots in the long-passage lesson. (open)
- [Builder → Lead] L11 reading Q45 asks for the main topic of the same passage as Q44. Include that skill in the long-passage lesson. (open)
- [Builder → Lead] L12 writing needs task-specific register guidance. For Q51, teach the level of politeness appropriate to the recipient. Model plain expository endings in Q53–54. (open)
- [Builder → Lead] L12 writing Q53 also accepts a qualitative diagram as source material in the official guide. Teach how to report relationships as well as numerical trends. (open)

## Status log (append only, newest at bottom)

_(format: `YYYY-MM-DD HH:MM UTC | role | task | note`. Earlier phases: [docs/history/](docs/history/))_

- 2026-12-01 | Lead | setup | New phase: TOPIK preparation in the Korean course. Plan, contract and lesson plan written; previous phase archived in `docs/history/phase-2-arabic.md`. B8 can start now; L7 started.
- 2026-12-01 01:59 UTC | Builder | B8 | Started checking the proposed lesson ranges against released PBT papers and the official writing guide.
- 2026-12-01 02:07 UTC | Builder | B8 | Mapped all five sections of the 91st, 96th and 102nd PBT forms, checked writing against the official guide and recorded the lesson changes above for review.
