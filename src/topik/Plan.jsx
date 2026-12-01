import { Link } from 'react-router-dom';
import exam from '../data/ko/topik/exam.json';
import { topikStore, useTopik } from '../hooks/useTopik.js';
import { lessonsFor } from './data.js';
import { daysUntil, formatDate, nextSittings, sittingName } from './dates.js';
import { TopikPage } from './Shell.jsx';

// From the owner's TOPIK research (2026-11-30). Time ranges are planning ranges, not guarantees.
const STAGES = [
  {
    to: 1, name: 'Zero to Level 1',
    work: 'Read Hangul without romanization, sound changes, basic particles and endings, survival vocabulary, short listening.',
    resources: 'King Sejong Institute courses, the NIKL learners’ dictionary and the free TOPIK Basic check.',
    milestone: 'You understand simple everyday exchanges and score safely above 80 on several TOPIK I papers.',
    day: [['Hangul and pronunciation', 20], ['Vocabulary and grammar', 30], ['Listening', 20], ['Simple reading', 20]],
    tests: 'TOPIK Basic or a short check every 2 weeks', weeks: [8, 16],
  },
  {
    to: 2, name: 'Level 1 to Level 2',
    work: 'High-frequency vocabulary, counters, tense, connectors, notices and charts, short narratives.',
    resources: 'King Sejong courses, official TOPIK I past papers and spaced repetition.',
    milestone: 'Timed scores of about 150–160 out of 200 again and again: a safety margin over the 140 cut-off.',
    day: [['Spaced repetition', 25], ['Grammar', 30], ['Listening', 30], ['Reading', 30], ['Error review', 15]],
    tests: 'One timed TOPIK I every 1–2 weeks', weeks: [8, 12],
  },
  {
    to: 3, name: 'Level 2 to Level 3',
    work: 'Move from conversation to informational texts; the formal written style; your first TOPIK II writing.',
    resources: 'Intermediate King Sejong material, official TOPIK II papers and the official writing guide.',
    milestone: '130–140 or more on timed TOPIK II mocks, with every writing item completed.',
    day: [['Spaced repetition', 30], ['Grammar', 30], ['Reading', 40], ['Listening', 30], ['Writing', 30]],
    tests: 'Section tests weekly; a full TOPIK II every 2 weeks at first', weeks: [12, 20],
  },
  {
    to: 4, name: 'Level 3 to Level 4',
    work: 'A larger vocabulary, newspaper-style passages, inference, paragraph structure, chart writing.',
    resources: 'Official papers, NIKL graded vocabulary and feedback on your writing.',
    milestone: 'Stable scores above about 160–170, not one lucky 150.',
    day: [['Vocabulary', 30], ['Reading', 45], ['Listening', 30], ['Writing', 40], ['Error log', 10]],
    tests: 'A full timed test every 1–2 weeks', weeks: [8, 16],
  },
  {
    to: 5, name: 'Level 4 to Level 5',
    work: 'Academic vocabulary, abstract topics, speed, cohesion and argumentative writing.',
    resources: 'Official papers, Korean news and essays, and a teacher or correction service.',
    milestone: 'Stable practice scores around 200 or more, with writing no longer pulling the total down.',
    day: [['Advanced vocabulary', 40], ['Difficult reading', 45], ['Listening', 30], ['Writing', 50]],
    tests: 'A full or half mock every week, plus one corrected essay', weeks: [12, 20],
  },
  {
    to: 6, name: 'Level 5 to Level 6',
    work: 'Precision and nuance, formal vocabulary and idioms, dense texts, fast listening, well-organised essays.',
    resources: 'The most recent released papers, difficult native material and repeated scored writing.',
    milestone: 'Practice results around 240–250 or more, a buffer over the 230 cut-off.',
    day: [['Spaced repetition', 30], ['Native reading', 50], ['Listening', 45], ['Writing and rewriting', 60]],
    tests: 'A full mock every week; keep one or two unseen official papers for the final weeks', weeks: [12, 16],
  },
];

const CURRENT = [
  [0, 'I am still learning to read Hangul'],
  [1, 'About Level 1'],
  [2, 'About Level 2'],
  [3, 'About Level 3'],
  [4, 'About Level 4'],
  [5, 'About Level 5'],
];

function Field({ label, children }) {
  return (
    <label className="plan__field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function Plan() {
  const state = useTopik();
  const plan = { current: 1, target: 2, examId: '', ...state.plan };
  const set = (patch) => topikStore.setPlan({ ...plan, ...patch });
  const stages = STAGES.filter((s) => s.to > plan.current && s.to <= plan.target);
  const now = stages[0];
  const sitting = exam.schedule.sittings.find((s) => s.id === plan.examId);
  const days = sitting ? daysUntil(sitting.date) : null;
  const weeks = days != null ? Math.floor(days / 7) : null;
  const need = stages.reduce((n, s) => n + s.weeks[0], 0);
  const upcoming = nextSittings(12);
  const lessonsNow = now && now.to <= 2 ? lessonsFor('listening', 'I').concat(lessonsFor('reading', 'I')) : lessonsFor('writing', 'II').concat(lessonsFor('reading', 'II')).slice(0, 6);

  return (
    <TopikPage
      eyebrow="TOPIK preparation"
      title="Study plan"
      titleKo="학습 계획"
      lede="Tell us where you are and where you want to be. The plan shows the work for each step, a daily routine, how often to test and whether your exam date leaves enough time."
    >
      <section className="plan__form card" aria-label="Your plan">
        <Field label="Where you are now">
          <select value={plan.current} onChange={(e) => set({ current: Number(e.target.value), target: Math.max(plan.target, Number(e.target.value) + 1) })}>
            {CURRENT.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select>
        </Field>
        <Field label="Level you need">
          <select value={plan.target} onChange={(e) => set({ target: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5, 6].filter((l) => l > plan.current).map((l) => <option key={l} value={l}>Level {l} ({l <= 2 ? 'TOPIK I' : 'TOPIK II'})</option>)}
          </select>
        </Field>
        <Field label="Your test (Korea dates)">
          <select value={plan.examId} onChange={(e) => set({ examId: e.target.value })}>
            <option value="">Not decided yet</option>
            {upcoming.filter((s) => s.test !== 'Speaking').map((s) => <option key={s.id} value={s.id}>{sittingName(s)}: {formatDate(s.date)}</option>)}
          </select>
        </Field>
      </section>

      {sitting && (
        <section className="countdown card" aria-label="Countdown">
          <div>
            <p className="eyebrow">{sittingName(sitting)}</p>
            <p className="countdown__big num">{days} days</p>
            <p className="muted">{formatDate(sitting.date)}. Korea registration {sitting.register}. Results {sitting.results}.</p>
          </div>
          <p className="countdown__verdict">
            {stages.length === 0
              ? 'You are already at your target. Keep a weekly mock test and writing practice going until test day.'
              : weeks >= need
                ? `About ${weeks} weeks: enough for the ${need}+ weeks this plan suggests at the low end. Keep the weekly tests honest.`
                : `About ${weeks} weeks, while this plan suggests ${need} weeks or more. Consider a later sitting, or aim for one level less this time.`}
          </p>
        </section>
      )}

      {stages.map((s, i) => (
        <section key={s.to} className="stage card" aria-labelledby={`stage-${s.to}`}>
          <header className="stage__head">
            <span className="stage__n num" aria-hidden="true">{i + 1}</span>
            <div>
              <h2 className="h3" id={`stage-${s.to}`}>{s.name}</h2>
              <span className="muted">Usually {s.weeks[0]}–{s.weeks[1]}+ weeks</span>
            </div>
          </header>
          <dl className="stage__facts">
            <div><dt>Main work</dt><dd>{s.work}</dd></div>
            <div><dt>Use</dt><dd>{s.resources}</dd></div>
            <div><dt>How you know you are ready</dt><dd>{s.milestone}</dd></div>
            <div><dt>Testing</dt><dd>{s.tests}</dd></div>
          </dl>
          <div className="day-plan" aria-label={`Daily routine: ${s.day.map(([n, m]) => `${n} ${m} minutes`).join(', ')}`}>
            {s.day.map(([name, min]) => (
              <span key={name} className="day-plan__block" style={{ flexGrow: min }}>
                <b>{name}</b><span className="num">{min} min</span>
              </span>
            ))}
          </div>
        </section>
      ))}

      {now && (
        <section className="tsection" aria-labelledby="start-lessons">
          <h2 className="h2" id="start-lessons">Lessons for your first step</h2>
          <ul className="tools">
            {lessonsNow.slice(0, 8).map((l) => (
              <li key={l.slug}><Link to={`/topik/lesson/${l.slug}`} className="tool card"><b>{l.title}</b><span className="muted">{l.types} · {l.minutes} min</span></Link></li>
            ))}
          </ul>
        </section>
      )}

      <section className="tsection" aria-labelledby="week-title">
        <h2 className="h2" id="week-title">Every week</h2>
        <div className="week-plan">
          {[
            ['Mon', 'Lessons and drills'], ['Tue', 'Lessons and drills'], ['Wed', 'Lessons and drills'], ['Thu', 'Lessons and drills'],
            ['Fri', 'Timed section or full mock'], ['Sat', 'Review every wrong answer; rewrite weak writing'], ['Sun', 'Rest or light input'],
          ].map(([d, t]) => (
            <div key={d} className="week-plan__day card" data-kind={t.startsWith('Timed') ? 'test' : t.startsWith('Review') ? 'review' : t.startsWith('Rest') ? 'rest' : 'work'}>
              <b>{d}</b><span>{t}</span>
            </div>
          ))}
        </div>
        <p className="muted tsmall">Full mocks measure you; most improvement happens between them, in the review.</p>
      </section>

      <section className="tsection teach" aria-label="Methods">
        <div className="teach__block">
          <h2 className="h3">Keep an error log</h2>
          <p>For every miss write down the test and date, section and question number, your answer and the right one, the kind of error, the word or grammar you did not know, why the wrong option fooled you, and what you will do about it. Re-test the same point after about 3 days, a week and 2–4 weeks. The notebook in this app does the re-testing for you.</p>
        </div>
        <div className="teach__block">
          <h2 className="h3">The last four weeks</h2>
          <p>Keep several unseen official papers for full simulations: start at the same time as your real test, no pausing, no dictionary, real breaks only, on paper or on screen to match the test you registered for. Do not use up every released paper early.</p>
        </div>
        <div className="teach__block">
          <h2 className="h3">Time on test day (TOPIK II paper)</h2>
          <p>Listening: use every pause to read the next options; if an item is gone, mark your best guess and move on. Writing: about 8 minutes for Q51–52, 10–12 for Q53 and 30 for Q54. Reading: about 1.4 minutes a question, never more than 2 on Q1–30. Fill in the answer sheet as you go: there is no extra time to transfer answers.</p>
        </div>
        <div className="teach__block">
          <h2 className="h3">Common mistakes</h2>
          <p>Writing Q53–54 with -요 or -습니다; adding opinions to Q53; going under 600 or over 700 characters in Q54; skipping one of Q54’s sub-questions; practising only reading and listening because they feel productive; using outdated computer-test bands; taking the computer test without practising Korean typing on the official simulator.</p>
        </div>
      </section>
      <p className="muted tsmall">The routines and ranges come from TOPIK preparation research collected on {exam.checked}. Progress speed varies a lot with prior study, exposure and weekly hours.</p>
    </TopikPage>
  );
}
