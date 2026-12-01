import { Link } from 'react-router-dom';
import { exam } from './content.js';
import { ArrowRight } from '../components/Icons.jsx';
import { dueEntries, useTopik } from '../hooks/useTopik.js';
import { LESSONS, LEVEL_NAME, SKILLS, TESTS, lessonId, lessonsFor, skillName } from './data.js';
import { localeInfo, t, tn } from '../i18n/index.js';
import { LevelScale, OriginalNote, TopikPage } from './Shell.jsx';
import { daysUntil, formatDate, nextSittings, sittingName } from './dates.js';

const PAPER = exam.formats.filter((f) => f.mode === 'Paper');

function Progress({ state }) {
  const done = LESSONS.filter((l) => state.lessons[lessonId(l.slug)]).length;
  const best = state.tests.filter((x) => x.result?.level != null).sort((a, b) => b.result.projected - a.result.projected)[0];
  const due = dueEntries(state).length;
  const sitting = state.plan?.examId && exam.schedule.sittings.find((s) => s.id === state.plan.examId);
  const days = sitting ? daysUntil(sitting.date) : null;
  return (
    <section className="tstats" aria-label={t('Your TOPIK progress')}>
      <div className="tstat card">
        <span className="eyebrow">{t('Lessons')}</span>
        <b className="num">{done}<span className="muted"> / {LESSONS.length}</span></b>
        <span className="muted">{t('practised')}</span>
      </div>
      <div className="tstat card">
        <span className="eyebrow">{t('Best mock')}</span>
        {best ? (
          <>
            <b className="num">{best.result.projected}<span className="muted"> / {best.result.fullMax}</span></b>
            <span className="muted">{best.result.level ? t('About Level {n}', { n: best.result.level }) : t('Below Level 1')}</span>
          </>
        ) : (
          <><b>{t('None yet')}</b><Link to="/topik/tests" className="link">{t('Take a mock test')}</Link></>
        )}
      </div>
      <div className="tstat card">
        <span className="eyebrow">{t('Notebook')}</span>
        <b className="num">{due}</b>
        <span className="muted">{due === 1 ? t('question to re-test') : t('questions to re-test')}</span>
      </div>
      <div className="tstat card">
        <span className="eyebrow">{t('Your exam')}</span>
        {sitting && days >= 0 ? (
          <><b className="num">{days}<span className="muted"> {t('days')}</span></b><span className="muted">{t('to {exam}', { exam: sittingName(sitting) })}</span></>
        ) : (
          <><b>{t('Not set')}</b><Link to="/topik/plan" className="link">{t('Make a study plan')}</Link></>
        )}
      </div>
    </section>
  );
}

export default function Hub() {
  const state = useTopik();
  const tookCheck = state.tests.some((x) => x.id === 'diagnostic');
  const upcoming = nextSittings(3);
  return (
    <TopikPage
      eyebrow="TOPIK 한국어능력시험"
      title={t('Prepare for TOPIK, one question type at a time.')}
      lede={t('Lessons for every listening, reading and writing question type, practice with explanations, timed mock tests with an estimated level, and a notebook that brings back the questions you missed.')}
    >
      <Progress state={state} />

      <section className="start card" aria-labelledby="start-title">
        <div>
          <p className="eyebrow">{tookCheck ? t('Next step') : t('Start here')}</p>
          <h2 className="h2" id="start-title">{tookCheck ? t('Work on your weakest question type.') : t('Find your level in 20 questions.')}</h2>
          <p className="muted">
            {tookCheck
              ? t('Your results page lists each question type with your score and a link to its lesson. Re-test missed questions from the notebook every few days.')
              : t('A short mixed check from beginner to intermediate. It suggests whether to start with TOPIK I or TOPIK II lessons. It is a practice check written for this app, not an official placement.')}
          </p>
        </div>
        <Link className="btn btn--lg btn--accent" to={tookCheck ? '/topik/tests' : '/topik/test/diagnostic'}>
          {tookCheck ? t('See mock tests') : t('Take the level check')} <ArrowRight />
        </Link>
      </section>

      <section aria-labelledby="tracks-title" className="tsection">
        <h2 className="h2" id="tracks-title">{t('Practise by skill')}</h2>
        <div className="tracks">
          {SKILLS.map((s) => {
            const lessons = lessonsFor(s.id);
            const done = lessons.filter((l) => state.lessons[lessonId(l.slug)]).length;
            return (
              <Link key={s.id} to={`/topik/${s.id}`} className="track card">
                <span className="track__ko ko" lang="ko" aria-hidden="true">{s.titleKo}</span>
                <span className="track__title">{s.title}</span>
                <span className="muted track__intro">{s.intro}</span>
                <span className="track__meta">
                  {['I', 'II'].map((lv) => {
                    const n = lessonsFor(s.id, lv).length;
                    return n ? <span key={lv} className="chip">{LEVEL_NAME[lv]}: {tn(n, '{n} lesson', '{n} lessons')}</span> : null;
                  })}
                </span>
                <span className="track__bar" aria-label={t('{n} of {total} lessons practised', { n: done, total: lessons.length })}>
                  <span style={{ width: `${lessons.length ? (done / lessons.length) * 100 : 0}%` }} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="glance-title" className="tsection">
        <div className="section-head">
          <h2 className="h2" id="glance-title">{t('TOPIK at a glance')}</h2>
          <Link to="/topik/guide" className="link">{t('Full exam guide')}</Link>
        </div>
        <div className="glance">
          {PAPER.map((f) => (
            <article key={f.id} className="glance__card card">
              <header>
                <h3 className="h3">{f.name}</h3>
                <span className="muted">{f.levels} · {f.for}</span>
              </header>
              <table className="ttable">
                <caption className="visually-hidden">{t('{exam} paper test sections', { exam: f.name })}</caption>
                <thead><tr><th scope="col">{t('Section')}</th><th scope="col">{t('Questions')}</th><th scope="col">{t('Time')}</th><th scope="col">{t('Points')}</th></tr></thead>
                <tbody>
                  {f.sections.map((s) => (
                    <tr key={s.skill}><th scope="row">{skillName(s.skill)}</th><td className="num">{s.questions}</td><td className="num">{t('{n} min', { n: s.minutes })}</td><td className="num">{s.points}</td></tr>
                  ))}
                </tbody>
              </table>
              <p className="eyebrow glance__label">{t('Level from total score (out of {max})', { max: f.max })}</p>
              <LevelScale format={f} />
            </article>
          ))}
        </div>
        <p className="muted tsmall">{t('Paper test, official figures as of {date}. The computer test (IBT) has fewer questions and a different scale: see the guide.', { date: formatDate(exam.checked) })}</p>
      </section>

      <section aria-labelledby="tests-title" className="tsection">
        <div className="section-head">
          <h2 className="h2" id="tests-title">{t('Mock tests')}</h2>
          <Link to="/topik/tests" className="link">{t('All tests and your scores')}</Link>
        </div>
        <ul className="tlist">
          {TESTS.map((test) => (
            <li key={test.slug}>
              <Link to={`/topik/test/${test.slug}`} className="trow card">
                <span className="chip">{LEVEL_NAME[test.level]}</span>
                <span className="trow__main"><b>{test.title}</b><span className="muted">{test.summary}</span></span>
                <span className="muted num trow__side">{t('{n} min', { n: test.minutes })}</span>
                <ArrowRight className="trow__go" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="dates-title" className="tsection">
        <div className="section-head">
          <h2 className="h2" id="dates-title">{t('Next test dates in Korea')}</h2>
          <Link to="/topik/guide#schedule" className="link">{t('Full 2027 schedule')}</Link>
        </div>
        <ul className="dates">
          {upcoming.map((s) => (
            <li key={s.id} className="card date">
              <span className="eyebrow">{sittingName(s)}</span>
              <b className="num">{new Date(`${s.date}T00:00:00`).toLocaleDateString(localeInfo().tag, { day: 'numeric', month: 'long', year: 'numeric' })}</b>
              <span className="muted">{t('Register {register} · results {results}', s)}</span>
            </li>
          ))}
        </ul>
        <p className="muted tsmall">{exam.schedule.note}</p>
      </section>

      <section aria-labelledby="tools-title" className="tsection">
        <h2 className="h2" id="tools-title">{t('Tools and guides')}</h2>
        <ul className="tools">
          <li><Link to="/topik/plan" className="tool card"><b>{t('Study plan')}</b><span className="muted">{t('Daily and weekly work from your level to your target, with a countdown to your test.')}</span></Link></li>
          <li><Link to="/topik/wongoji" className="tool card"><b>{t('원고지 practice')}</b><span className="muted">{t('Type an answer and see it on manuscript paper, with the spacing rules applied.')}</span></Link></li>
          <li><Link to="/topik/notebook" className="tool card"><b>{t('Wrong-answer notebook')}</b><span className="muted">{t('Every missed question comes back after 3 days, a week and 3 weeks.')}</span></Link></li>
          <li><Link to="/topik/resources" className="tool card"><b>{t('Resources')}</b><span className="muted">{t('Official past papers, free courses and the best outside practice, labelled honestly.')}</span></Link></li>
        </ul>
      </section>

      <OriginalNote />
    </TopikPage>
  );
}
