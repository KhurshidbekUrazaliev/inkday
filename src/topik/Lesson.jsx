import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from '../components/Icons.jsx';
import { topikStore, useTopik } from '../hooks/useTopik.js';
import NotFound from '../pages/NotFound.jsx';
import { LEVEL_NAME, lessonId, lessonMeta, lessonsFor, loadLesson, nextLesson, skillName } from './data.js';
import { t } from '../i18n/index.js';
import { ItemView } from './Item.jsx';
import { PracticeRun, PracticeSummary } from './PracticeRun.jsx';
import { OriginalNote, TopikPage } from './Shell.jsx';


function Teach({ teach }) {
  return (
    <div className="teach">
      <section className="teach__block" aria-labelledby="t-tests">
        <h2 className="h3" id="t-tests">{t('What it tests')}</h2>
        <p>{teach.tests}</p>
      </section>
      <section className="teach__block" aria-labelledby="t-method">
        <h2 className="h3" id="t-method">{t('How to answer')}</h2>
        <ol className="method__steps">{teach.method.map((m) => <li key={m}>{m}</li>)}</ol>
      </section>
      {teach.traps?.length > 0 && (
        <section className="teach__block teach__traps" aria-labelledby="t-traps">
          <h2 className="h3" id="t-traps">{t('Traps in the wrong options')}</h2>
          <ul>{teach.traps.map((trap) => <li key={trap}>{trap}</li>)}</ul>
        </section>
      )}
      {teach.phrases?.length > 0 && (
        <section className="teach__block" aria-labelledby="t-phrases">
          <h2 className="h3" id="t-phrases">{t('Words and phrases to know')}</h2>
          <dl className="phrases">
            {teach.phrases.map((p) => <div key={p.ko}><dt lang="ko">{p.ko}</dt><dd>{p.en}</dd></div>)}
          </dl>
        </section>
      )}
    </div>
  );
}

function Example({ example }) {
  return (
    <section className="example card" aria-labelledby="t-example">
      <p className="eyebrow">{t('Worked example')}</p>
      <h2 className="h3" id="t-example">{t('Watch the method on one question')}</h2>
      <ItemView item={example.item} mode="example" answer={example.item.answer} writing={example.item.model ? { text: example.item.model, blanks: example.item.model, checked: true } : undefined} />
      <ol className="walk">
        {example.walkthrough.map((w, i) => <li key={i}>{w}</li>)}
      </ol>
    </section>
  );
}

export default function Lesson() {
  const { slug } = useParams();
  const meta = lessonMeta(slug);
  const state = useTopik();
  const [lesson, setLesson] = useState(null);
  const [run, setRun] = useState(0); // 0: not started; n: attempt number
  const [result, setResult] = useState(null);
  const practiceRef = useRef(null);

  useEffect(() => {
    let live = true;
    setLesson(null);
    setRun(0);
    setResult(null);
    loadLesson(slug).then((l) => live && setLesson(l));
    return () => { live = false; };
  }, [slug]);

  if (!meta) return <NotFound />;
  const record = state.lessons[lessonId(slug)];
  const next = nextLesson(slug);
  const track = lessonsFor(meta.skill);
  const prev = track[track.indexOf(meta) - 1];

  const start = () => {
    setResult(null);
    setRun((r) => r + 1);
    requestAnimationFrame(() => practiceRef.current?.scrollIntoView({ block: 'start' }));
  };
  const finish = (r) => {
    topikStore.finishLesson(lessonId(slug), r.score, r.total);
    topikStore.addMisses(r.missed, { kind: 'lesson', slug });
    setResult(r);
  };

  return (
    <TopikPage
      eyebrow={`${LEVEL_NAME[meta.level]} · ${skillName(meta.skill)} · ${meta.types}`}
      title={meta.title}
      titleKo={meta.titleKo}
      lede={meta.summary}
      aside={
        <div className="lesson-aside card">
          <span className="muted">{lesson ? t('{n} practice questions', { n: lesson.items.length }) : t('Loading…')} · {t('about {n} min', { n: meta.minutes })}</span>
          {record && <span>{t('Your best:')} <b className="num">{record.best}/{record.total}</b></span>}
          <button type="button" className="btn btn--accent" onClick={start} disabled={!lesson}>
            {record ? t('Practise again') : t('Start practice')} <ArrowRight />
          </button>
        </div>
      }
    >
      {!lesson ? (
        <p className="muted" role="status">{t('Loading the lesson…')}</p>
      ) : (
        <>
          <Teach teach={lesson.teach} />
          {lesson.teach.example && <Example example={lesson.teach.example} />}

          <section className="tsection practice-area" ref={practiceRef} aria-labelledby="practice-title">
            <div className="section-head">
              <h2 className="h2" id="practice-title">{t('Practice')}</h2>
              <span className="muted">{t('{n} questions, instant feedback', { n: lesson.items.length })}</span>
            </div>
            {run === 0 && (
              <div className="card practice-start">
                <p>{t('Answer each question, read the explanation, then move on. Missed questions go to your notebook.')}</p>
                <button type="button" className="btn btn--lg btn--accent" onClick={start}>{t('Start practice')} <ArrowRight /></button>
              </div>
            )}
            {run > 0 && !result && <PracticeRun key={run} items={lesson.items} onFinish={finish} />}
            {result && (
              <PracticeSummary result={result} items={lesson.items}>
                <button type="button" className="btn" onClick={start}>{t('Practise again')}</button>
                {next ? (
                  <Link className="btn btn--accent" to={`/topik/lesson/${next.slug}`}>{t('Next lesson: {title}', { title: next.title })} <ArrowRight /></Link>
                ) : (
                  <Link className="btn btn--accent" to="/topik/tests">{t('Take a mock test')} <ArrowRight /></Link>
                )}
              </PracticeSummary>
            )}
          </section>
        </>
      )}

      <nav className="lesson-nav" aria-label={t('Lessons in this track')}>
        {prev ? <Link to={`/topik/lesson/${prev.slug}`} className="link"><ArrowLeft /> {prev.title}</Link> : <span />}
        <Link to={`/topik/${meta.skill}`} className="link">{t('All {skill} lessons', { skill: skillName(meta.skill).toLocaleLowerCase() })}</Link>
        {next ? <Link to={`/topik/lesson/${next.slug}`} className="link">{next.title} <ArrowRight /></Link> : <span />}
      </nav>
      <OriginalNote />
    </TopikPage>
  );
}
