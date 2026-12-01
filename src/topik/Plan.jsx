import { Link } from 'react-router-dom';
import { exam } from './content.js';
import { topikStore, useTopik } from '../hooks/useTopik.js';
import { lessonsFor } from './data.js';
import { daysUntil, formatDate, nextSittings, sittingName } from './dates.js';
import { TopikPage } from './Shell.jsx';
import { t, tc } from '../i18n/index.js';

// From the owner's TOPIK research (2026-11-30). Time ranges are planning ranges, not guarantees.
const STAGES = () => [
  {
    to: 1, name: t('Zero to Level 1'),
    work: t('Read Hangul without romanization, sound changes, basic particles and endings, survival vocabulary, short listening.'),
    resources: t('King Sejong Institute courses, the NIKL learners’ dictionary and the free TOPIK Basic check.'),
    milestone: t('You understand simple everyday exchanges and score safely above 80 on several TOPIK I papers.'),
    day: [[t('Hangul and pronunciation'), 20], [t('Vocabulary and grammar'), 30], [tc('skill', 'Listening'), 20], [t('Simple reading'), 20]],
    tests: t('TOPIK Basic or a short check every 2 weeks'), weeks: [8, 16],
  },
  {
    to: 2, name: t('Level 1 to Level 2'),
    work: t('High-frequency vocabulary, counters, tense, connectors, notices and charts, short narratives.'),
    resources: t('King Sejong courses, official TOPIK I past papers and spaced repetition.'),
    milestone: t('Timed scores of about 150–160 out of 200 again and again: a safety margin over the 140 cut-off.'),
    day: [[t('Spaced repetition'), 25], [t('Grammar'), 30], [tc('skill', 'Listening'), 30], [tc('skill', 'Reading'), 30], [t('Error review'), 15]],
    tests: t('One timed TOPIK I every 1–2 weeks'), weeks: [8, 12],
  },
  {
    to: 3, name: t('Level 2 to Level 3'),
    work: t('Move from conversation to informational texts; the formal written style; your first TOPIK II writing.'),
    resources: t('Intermediate King Sejong material, official TOPIK II papers and the official writing guide.'),
    milestone: t('130–140 or more on timed TOPIK II mocks, with every writing item completed.'),
    day: [[t('Spaced repetition'), 30], [t('Grammar'), 30], [tc('skill', 'Reading'), 40], [tc('skill', 'Listening'), 30], [tc('skill', 'Writing'), 30]],
    tests: t('Section tests weekly; a full TOPIK II every 2 weeks at first'), weeks: [12, 20],
  },
  {
    to: 4, name: t('Level 3 to Level 4'),
    work: t('A larger vocabulary, newspaper-style passages, inference, paragraph structure, chart writing.'),
    resources: t('Official papers, NIKL graded vocabulary and feedback on your writing.'),
    milestone: t('Stable scores above about 160–170, not one lucky 150.'),
    day: [[t('Vocabulary'), 30], [tc('skill', 'Reading'), 45], [tc('skill', 'Listening'), 30], [tc('skill', 'Writing'), 40], [t('Error log'), 10]],
    tests: t('A full timed test every 1–2 weeks'), weeks: [8, 16],
  },
  {
    to: 5, name: t('Level 4 to Level 5'),
    work: t('Academic vocabulary, abstract topics, speed, cohesion and argumentative writing.'),
    resources: t('Official papers, Korean news and essays, and a teacher or correction service.'),
    milestone: t('Stable practice scores around 200 or more, with writing no longer pulling the total down.'),
    day: [[t('Advanced vocabulary'), 40], [t('Difficult reading'), 45], [tc('skill', 'Listening'), 30], [tc('skill', 'Writing'), 50]],
    tests: t('A full or half mock every week, plus one corrected essay'), weeks: [12, 20],
  },
  {
    to: 6, name: t('Level 5 to Level 6'),
    work: t('Precision and nuance, formal vocabulary and idioms, dense texts, fast listening, well-organised essays.'),
    resources: t('The most recent released papers, difficult native material and repeated scored writing.'),
    milestone: t('Practice results around 240–250 or more, a buffer over the 230 cut-off.'),
    day: [[t('Spaced repetition'), 30], [t('Native reading'), 50], [tc('skill', 'Listening'), 45], [t('Writing and rewriting'), 60]],
    tests: t('A full mock every week; keep one or two unseen official papers for the final weeks'), weeks: [12, 16],
  },
];

const CURRENT = () => [
  [0, t('I am still learning to read Hangul')],
  [1, t('About Level 1')],
  [2, t('About Level 2')],
  [3, t('About Level 3')],
  [4, t('About Level 4')],
  [5, t('About Level 5')],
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
  const stages = STAGES().filter((s) => s.to > plan.current && s.to <= plan.target);
  const now = stages[0];
  const sitting = exam.schedule.sittings.find((s) => s.id === plan.examId);
  const days = sitting ? daysUntil(sitting.date) : null;
  const weeks = days != null ? Math.floor(days / 7) : null;
  const need = stages.reduce((n, s) => n + s.weeks[0], 0);
  const upcoming = nextSittings(12);
  const lessonsNow = now && now.to <= 2 ? lessonsFor('listening', 'I').concat(lessonsFor('reading', 'I')) : lessonsFor('writing', 'II').concat(lessonsFor('reading', 'II')).slice(0, 6);

  return (
    <TopikPage
      eyebrow={t('TOPIK preparation')}
      title={t('Study plan')}
      titleKo="학습 계획"
      lede={t('Tell us where you are and where you want to be. The plan shows the work for each step, a daily routine, how often to test and whether your exam date leaves enough time.')}
    >
      <section className="plan__form card" aria-label={t('Your plan')}>
        <Field label={t('Where you are now')}>
          <select value={plan.current} onChange={(e) => set({ current: Number(e.target.value), target: Math.max(plan.target, Number(e.target.value) + 1) })}>
            {CURRENT().map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select>
        </Field>
        <Field label={t('Level you need')}>
          <select value={plan.target} onChange={(e) => set({ target: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5, 6].filter((l) => l > plan.current).map((l) => <option key={l} value={l}>{t('Level {n}', { n: l })} ({l <= 2 ? 'TOPIK I' : 'TOPIK II'})</option>)}
          </select>
        </Field>
        <Field label={t('Your test (Korea dates)')}>
          <select value={plan.examId} onChange={(e) => set({ examId: e.target.value })}>
            <option value="">{t('Not decided yet')}</option>
            {upcoming.filter((s) => s.test !== 'Speaking').map((s) => <option key={s.id} value={s.id}>{sittingName(s)}: {formatDate(s.date)}</option>)}
          </select>
        </Field>
      </section>

      {sitting && (
        <section className="countdown card" aria-label={t('Countdown')}>
          <div>
            <p className="eyebrow">{sittingName(sitting)}</p>
            <p className="countdown__big num">{t('{n} days', { n: days })}</p>
            <p className="muted">{t('{date}. Korea registration {register}. Results {results}.', { date: formatDate(sitting.date), register: sitting.register, results: sitting.results })}</p>
          </div>
          <p className="countdown__verdict">
            {stages.length === 0
              ? t('You are already at your target. Keep a weekly mock test and writing practice going until test day.')
              : weeks >= need
                ? t('About {weeks} weeks: enough for the {need}+ weeks this plan suggests at the low end. Keep the weekly tests honest.', { weeks, need })
                : t('About {weeks} weeks, while this plan suggests {need} weeks or more. Consider a later sitting, or aim for one level less this time.', { weeks, need })}
          </p>
        </section>
      )}

      {stages.map((s, i) => (
        <section key={s.to} className="stage card" aria-labelledby={`stage-${s.to}`}>
          <header className="stage__head">
            <span className="stage__n num" aria-hidden="true">{i + 1}</span>
            <div>
              <h2 className="h3" id={`stage-${s.to}`}>{s.name}</h2>
              <span className="muted">{t('Usually {from}–{to}+ weeks', { from: s.weeks[0], to: s.weeks[1] })}</span>
            </div>
          </header>
          <dl className="stage__facts">
            <div><dt>{t('Main work')}</dt><dd>{s.work}</dd></div>
            <div><dt>{t('Use')}</dt><dd>{s.resources}</dd></div>
            <div><dt>{t('How you know you are ready')}</dt><dd>{s.milestone}</dd></div>
            <div><dt>{t('Testing')}</dt><dd>{s.tests}</dd></div>
          </dl>
          <div className="day-plan" aria-label={t('Daily routine: {list}', { list: s.day.map(([n, m]) => `${n} ${t('{n} minutes', { n: m })}`).join(', ') })}>
            {s.day.map(([name, min]) => (
              <span key={name} className="day-plan__block" style={{ flexGrow: min }}>
                <b>{name}</b><span className="num">{t('{n} min', { n: min })}</span>
              </span>
            ))}
          </div>
        </section>
      ))}

      {now && (
        <section className="tsection" aria-labelledby="start-lessons">
          <h2 className="h2" id="start-lessons">{t('Lessons for your first step')}</h2>
          <ul className="tools">
            {lessonsNow.slice(0, 8).map((l) => (
              <li key={l.slug}><Link to={`/topik/lesson/${l.slug}`} className="tool card"><b>{l.title}</b><span className="muted">{l.types} · {t('{n} min', { n: l.minutes })}</span></Link></li>
            ))}
          </ul>
        </section>
      )}

      <section className="tsection" aria-labelledby="week-title">
        <h2 className="h2" id="week-title">{t('Every week')}</h2>
        <div className="week-plan">
          {[
            [t('Mon'), 'work'], [t('Tue'), 'work'], [t('Wed'), 'work'], [t('Thu'), 'work'], [t('Fri'), 'test'], [t('Sat'), 'review'], [t('Sun'), 'rest'],
          ].map(([day, kind]) => (
            <div key={day} className="week-plan__day card" data-kind={kind}>
              <b>{day}</b><span>{{ work: t('Lessons and drills'), test: t('Timed section or full mock'), review: t('Review every wrong answer; rewrite weak writing'), rest: t('Rest or light input') }[kind]}</span>
            </div>
          ))}
        </div>
        <p className="muted tsmall">{t('Full mocks measure you; most improvement happens between them, in the review.')}</p>
      </section>

      <section className="tsection teach" aria-label={t('Methods')}>
        <div className="teach__block">
          <h2 className="h3">{t('Keep an error log')}</h2>
          <p>{t('For every miss write down the test and date, section and question number, your answer and the right one, the kind of error, the word or grammar you did not know, why the wrong option fooled you, and what you will do about it. Re-test the same point after about 3 days, a week and 2–4 weeks. The notebook in this app does the re-testing for you.')}</p>
        </div>
        <div className="teach__block">
          <h2 className="h3">{t('The last four weeks')}</h2>
          <p>{t('Keep several unseen official papers for full simulations: start at the same time as your real test, no pausing, no dictionary, real breaks only, on paper or on screen to match the test you registered for. Do not use up every released paper early.')}</p>
        </div>
        <div className="teach__block">
          <h2 className="h3">{t('Time on test day (TOPIK II paper)')}</h2>
          <p>{t('Listening: use every pause to read the next options; if an item is gone, mark your best guess and move on. Writing: about 8 minutes for Q51–52, 10–12 for Q53 and 30 for Q54. Reading: about 1.4 minutes a question, never more than 2 on Q1–30. Fill in the answer sheet as you go: there is no extra time to transfer answers.')}</p>
        </div>
        <div className="teach__block">
          <h2 className="h3">{t('Common mistakes')}</h2>
          <p>{t('Writing Q53–54 with -요 or -습니다; adding opinions to Q53; going under 600 or over 700 characters in Q54; skipping one of Q54’s sub-questions; practising only reading and listening because they feel productive; using outdated computer-test bands; taking the computer test without practising Korean typing on the official simulator.')}</p>
        </div>
      </section>
      <p className="muted tsmall">{t('The routines and ranges come from TOPIK preparation research collected on {date}. Progress speed varies a lot with prior study, exposure and weekly hours.', { date: formatDate(exam.checked) })}</p>
    </TopikPage>
  );
}
