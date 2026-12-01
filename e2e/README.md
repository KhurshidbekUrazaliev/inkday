# Accessibility checks

Build and scan the same static files that go to GitHub Pages.

```sh
npm ci
npx playwright install --with-deps chromium
npm run build
npm run test:a11y
```

The runner serves `dist` on loopback under `/inkday/`. It resolves extensionless routes to their generated HTML and serves the built 404 page with HTTP 404. Four fresh browser contexts cover light and dark appearance under reduced motion. Desktop checks use a mouse at 1280×900. Mobile checks use Chromium’s Pixel 5 profile at a 390×844 viewport and verify touch input, a coarse pointer and no hover. Before tapping Check in typing practice, the runner verifies that the entire submit button fits the visual viewport and receives the tap at its center. Failure details include the input, button and viewport geometry.

Before each scan, the runner waits for the React UI and fonts to settle. Chromium identifies the web font that actually drew a sample of visible Latin UI text and, where present, Korean display text. Each state report records the matching Pretendard Variable and Noto Serif KR faces. Failed font, stylesheet or script requests appear in the profile report. A transient network error, HTTP 429 or server error from a font service gets one retry in a fresh context. A persistent outage fails this audit because it would otherwise measure the app using its fallback fonts.

Each context opens both signed-out home pages and the sign-in form, submits an empty name to expose its validation message, and creates a device profile. It visits Course, Day 01, Letters, Today and Progress in both vocabulary courses. Switching from the Korean course index must open the Arabic index and select Arabic in the app bar. Opening the profile again must show the saved name and selected language.

For each course, the runner reads Day 01's words from the corresponding lesson file, flips and misses a flashcard, then verifies that the due review contains that word. It checks both directions of multiple choice, typing and its error feedback, listening, review feedback and results. Each Match board must show five words and their five meanings. The scan covers the initial board, selection, a wrong pair, and the disabled cards and live announcement after a correct pair. The Letters grid must contain the expected number of letters with the correct language and text direction. The last route verifies the built 404 page.

Each context also opens the ten TOPIK overview, track and tool pages, every lesson, and every timed test in the course catalog. It waits for the worked example and practice set before scanning each lesson. Separate scans cover answering a question, instant feedback, the timed question, the flagged answer sheet, a section break, writing, rubric scoring, test results and saved notebook questions. On narrow viewports the exam guide must allow keyboard scrolling of the test schedule. The runner derives the scan count from the course catalog and the expected states for each profile.

Each profile also scans the Uzbek interface at 30 addresses. The Korean and Arabic course checks cover Today, Course, Day 01, typing practice, Letters, Review and Progress. Other checks cover the profile, TOPIK overview, three skill tracks, a lesson and test, test list, guide, study plan, notebook, resources, manuscript paper, installation and both legal pages. Each check requires a visible Uzbek landmark in the React page and `lang="uz"` on the document. The day pages must display all ten Uzbek meanings in lesson order.

Before the browser scans, the runner checks the language declaration in every generated Uzbek HTML file and compares the production sitemap with the indexable HTML pages in `dist`. Every English and Uzbek URL must occur once. Both entries in each pair must carry the same three alternates for English, Uzbek and the English default. The pair count is recorded in `e2e/results/summary.json`.

Axe scans the whole document using its default rules. The gate compares each reported node with the reviewed combination of rule, axe selector, XPath, viewport, theme and state in `known-findings.json`. An unrecognized occurrence, a page error or an incomplete state sequence fails the run. Resolved findings appear under `unmatchedBaseline` in the summary. Remove their matching baseline entries with the UI fix. Review any new finding against the full report before changing the baseline.

To require zero violations, run:

```sh
A11Y_STRICT=1 npm run test:a11y
```

`e2e/results/summary.json` lists counts, unexpected findings, unmatched baseline entries and execution errors. The four `<viewport>-<theme>.json` files contain the complete axe violations and incomplete checks for each state, including selectors, diagnostic messages and help URLs. Incomplete checks need human review. These outputs are regenerated locally and uploaded in CI. [Current UI findings](FINDINGS.md)
