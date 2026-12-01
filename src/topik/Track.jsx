import { Link, useParams } from 'react-router-dom';
import { resources } from './content.js';
import { ArrowRight, Check } from '../components/Icons.jsx';
import { useTopik } from '../hooks/useTopik.js';
import NotFound from '../pages/NotFound.jsx';
import { LEVEL_NAME, SKILLS, lessonId, lessonsFor } from './data.js';
import { OriginalNote, TopikPage } from './Shell.jsx';
import { t } from '../i18n/index.js';

// How to practise each skill, from the owner's TOPIK research (2026-11-30).
const METHOD = () => ({
  listening: {
    title: t('The three-pass listening drill'),
    steps: [
      t('Answer under test conditions: no pausing, no script.'),
      t('Replay and write down exactly what you could not hear.'),
      t('Read the script, look up the words and grammar, then shadow the lines aloud at the same speed.'),
    ],
    tips: [
      t('Before each recording starts, read the four options and guess the topic.'),
      t('Label every miss: sound, unknown word, grammar, too much to remember, or a careless choice. The label tells you what to practise.'),
      t('Five to ten minutes of dictation (받아쓰기) a day on the hardest items builds ear and spelling together.'),
      t('At Levels 5–6 add radio, lectures and news, but keep TOPIK recordings in every week: real audio does not train the test’s pace and distractors.'),
    ],
  },
  reading: {
    title: t('Read for decisions, not translations'),
    steps: [
      t('Read the question first, so you know what you are looking for.'),
      t('Find the topic, then the connectors that show contrast, cause or a conclusion.'),
      t('Locate where the answer must be and check each option against that part only.'),
    ],
    tips: [
      t('TOPIK II reading gives about 1.4 minutes per question. Do not spend more than 2 minutes on any of Q1–30, and bank the time for Q40–50.'),
      t('Practise timed sets: 10 questions in 14 minutes, then full sections.'),
      t('Keep an error log by question type: headline, order, insertion, attitude, main idea.'),
    ],
    connectors: [
      ['그러나', t('however')], ['반면에', t('on the other hand')], ['따라서', t('therefore')], ['게다가', t('moreover')],
      ['즉', t('in other words')], ['오히려', t('rather, on the contrary')], ['그런데', t('but, by the way')], ['이처럼', t('like this')],
    ],
  },
  writing: {
    title: t('The writing cycle that raises scores'),
    steps: [
      t('Write under time: Q51–52 in about 8 minutes, Q53 in 10–12, Q54 in about 30 with a 3–5 minute plan.'),
      t('Score it against the official criteria, then get it corrected by a person.'),
      t('Rewrite the whole answer with the corrections, and note three phrases or grammar points to reuse.'),
      t('A few days later, write a new answer on the same structure.'),
    ],
    tips: [
      t('Write Q52–54 in the plain -다 style. -요 and -습니다 endings lose points.'),
      t('Q53 describes the data only: no title and no opinion.'),
      t('Never leave Q54 blank. A partial essay earns partial credit.'),
      t('Stay between 600 and 700 characters in Q54, spaces included, and answer every sub-question.'),
    ],
  },
});

function LessonRow({ lesson, record, index }) {
  return (
    <li>
      <Link to={`/topik/lesson/${lesson.slug}`} className="lrow card">
        <span className="lrow__n num" aria-hidden="true">{index}</span>
        <span className="lrow__main">
          <span className="lrow__title">
            <b>{lesson.title}</b> <span className="ko-ui muted" lang="ko">{lesson.titleKo}</span>
          </span>
          <span className="muted">{lesson.summary}</span>
        </span>
        <span className="lrow__side">
          <span className="chip">{lesson.types}</span>
          {record ? (
            <span className="lrow__done"><Check width={16} height={16} /> {t('Best {score}/{total}', { score: record.best, total: record.total })}</span>
          ) : (
            <span className="muted num">{t('{n} min', { n: lesson.minutes })}</span>
          )}
        </span>
        <ArrowRight className="trow__go" />
      </Link>
    </li>
  );
}

export default function Track() {
  const { skill } = useParams();
  const state = useTopik();
  const info = SKILLS.find((s) => s.id === skill);
  if (!info) return <NotFound />;
  const method = METHOD()[skill];
  const links = resources.items.filter((r) => r.skills.includes(skill)).slice(0, 6);
  return (
    <TopikPage eyebrow={t('TOPIK preparation')} title={info.title} titleKo={info.titleKo} lede={info.intro}>
      {['I', 'II'].map((level) => {
        const lessons = lessonsFor(skill, level);
        if (!lessons.length) return null;
        return (
          <section key={level} className="tsection" aria-labelledby={`lv-${level}`}>
            <h2 className="h2" id={`lv-${level}`}>{LEVEL_NAME[level]} <span className="muted">{level === 'I' ? t('Levels 1–2') : t('Levels 3–6')}</span></h2>
            <ol className="tlist" role="list">
              {lessons.map((l, i) => <LessonRow key={l.slug} lesson={l} index={i + 1} record={state.lessons[lessonId(l.slug)]} />)}
            </ol>
          </section>
        );
      })}

      <section className="tsection method card" aria-labelledby="method-title">
        <h2 className="h2" id="method-title">{method.title}</h2>
        <ol className="method__steps">{method.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <ul className="method__tips">{method.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
        {method.connectors && (
          <>
            <h3 className="h3">{t('Connectors that show the structure')}</h3>
            <dl className="phrases">
              {method.connectors.map(([ko, en]) => <div key={ko}><dt lang="ko">{ko}</dt><dd>{en}</dd></div>)}
            </dl>
          </>
        )}
      </section>

      <section className="tsection" aria-labelledby="more-title">
        <div className="section-head">
          <h2 className="h2" id="more-title">{t('Practise more outside this app')}</h2>
          <Link to="/topik/resources" className="link">{t('All resources')}</Link>
        </div>
        <ul className="res-mini">
          {links.map((r) => (
            <li key={r.id}>
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="card res-mini__card">
                <b>{r.name}</b>
                <span className="muted">{r.bestFor}</span>
                <span className="res-mini__meta">{r.official ? <span className="badge badge--good">{t('Official')}</span> : <span className="badge">{t('Unofficial')}</span>} <span className="muted">{r.cost}</span></span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <OriginalNote />
    </TopikPage>
  );
}
