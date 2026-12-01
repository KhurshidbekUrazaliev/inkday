import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { exam } from './content.js';
import { ArrowLeft, ArrowRight, Close } from '../components/Icons.jsx';
import { topikStore } from '../hooks/useTopik.js';
import { clock, isCorrect, isSelfScored, nextLevelGap, scoreTest } from '../lib/topik.js';
import NotFound from '../pages/NotFound.jsx';
import { LEVEL_NAME, lessonMeta, loadTest, skillName, testMeta } from './data.js';
import { t, tn } from '../i18n/index.js';
import { ItemView } from './Item.jsx';
import { LevelScale } from './Shell.jsx';
import '../styles/topik.css';

const SKILL_KO = { listening: '듣기', reading: '읽기', writing: '쓰기' };

const answeredItem = (item, answers, writing) =>
  isSelfScored(item) ? Boolean(writing[item.id]?.text?.trim() || writing[item.id]?.blanks?.some((b) => b.trim())) : answers[item.id] != null;

// Diagnostic: accuracy per band suggests where to start. A rule of thumb for this app, not an official placement.
function suggestion(test, answers) {
  const bands = {};
  for (const item of test.sections.flatMap((s) => s.items)) {
    const b = (bands[item.band] ??= { right: 0, total: 0 });
    b.total += 1;
    if (isCorrect(item, answers[item.id])) b.right += 1;
  }
  const ok = (band) => !bands[band] || bands[band].right / bands[band].total >= 0.6;
  if (!ok('I-1')) return { level: 'I', text: t('Start with the TOPIK I lessons from the first one, and keep the daily ten-word course going: most misses at this stage are vocabulary.') };
  if (!ok('I-2')) return { level: 'I', text: t('Work through the TOPIK I listening and reading lessons, then take TOPIK I mock test A.') };
  if (!ok('II-3')) return { level: 'I', text: t('Your TOPIK I base is solid. Finish the later TOPIK I lessons, then start the TOPIK II lessons and the written style.') };
  if (!ok('II-4')) return { level: 'II', text: t('Start the TOPIK II lessons, beginning with the writing style and Q51–52, and take TOPIK II mock test A.') };
  return { level: 'II', text: t('Go straight to TOPIK II: the long reading and listening lessons, Q53 and Q54 writing, and full mock tests under time.') };
}

function Bands({ test, answers }) {
  const names = { 'I-1': t('TOPIK I, Level 1 questions'), 'I-2': t('TOPIK I, Level 2 questions'), 'II-3': t('TOPIK II, Level 3 questions'), 'II-4': t('TOPIK II, Level 4 questions'), 'II-5': t('TOPIK II, Level 5–6 questions') };
  const rows = Object.keys(names).map((band) => {
    const items = test.sections.flatMap((s) => s.items).filter((i) => i.band === band);
    return { band, total: items.length, right: items.filter((i) => isCorrect(i, answers[i.id])).length };
  }).filter((r) => r.total);
  return (
    <ul className="bars" role="list">
      {rows.map((r) => (
        <li key={r.band} className="bars__row">
          <span>{names[r.band]}</span>
          <span className="bars__track" aria-hidden="true"><span style={{ width: `${(r.right / r.total) * 100}%` }} /></span>
          <span className="num">{r.right} / {r.total}</span>
        </li>
      ))}
    </ul>
  );
}

function Result({ test, answers, writing, seconds, result, onRetake }) {
  const [onlyMissed, setOnlyMissed] = useState(true);
  const format = exam.formats.find((f) => f.id === result.exam);
  const gap = nextLevelGap(result.projected, result.exam);
  const diagnostic = test.meta.kind === 'diagnostic';
  const tip = diagnostic ? suggestion(test, answers) : null;
  const top = useRef(null);
  useEffect(() => top.current?.focus(), []);
  const types = Object.entries(result.byType)
    .map(([key, v]) => ({ key, ...v, lesson: lessonMeta(key) }))
    .sort((a, b) => a.correct / a.total - b.correct / b.total);
  const all = test.sections.flatMap((s) => s.items.map((item) => ({ item, skill: s.skill })));
  const shown = onlyMissed ? all.filter(({ item }) => !isSelfScored(item) && !isCorrect(item, answers[item.id])) : all;
  const correct = result.sections.reduce((n, s) => n + s.correct, 0);
  const total = result.sections.reduce((n, s) => n + s.total, 0);

  return (
    <div className="wrap topik result">
      <header className="result__head" ref={top} tabIndex={-1}>
        <p className="eyebrow">{test.meta.title} · {t('result')}</p>
        {diagnostic ? (
          <>
            <h1 className="tpage-head__title"><span className="num">{correct} / {total}</span> {t('correct')}</h1>
            <p className="lede">{t('Suggested start:')} <b>{t('{level} lessons.', { level: LEVEL_NAME[tip.level] })}</b> {tip.text}</p>
            <p className="muted">{t('A practice check written for this app, not an official TOPIK placement.')}</p>
          </>
        ) : (
          <>
            <h1 className="tpage-head__title">
              <span className="num">{result.projected}</span><span className="muted num"> / {result.fullMax}</span>
            </h1>
            <p className="lede">
              {result.level ? <>{t('Estimated')} <b>{t('Level {n}', { n: result.level })}</b>. </> : <>{t('Below the first level of {exam}.', { exam: LEVEL_NAME[test.meta.level] })} </>}
              {gap && <>{t('{points} more points would reach Level {level}.', gap)}</>}
            </p>
            {result.max !== result.fullMax && <p className="muted">{t('Projected to {max} from the {n} sections in this test.', { max: result.fullMax, n: result.sections.length })}</p>}
          </>
        )}
      </header>

      {!diagnostic && (
        <section className="card result__card" aria-label={t('Where your score falls')}>
          <LevelScale format={format} score={result.projected} />
        </section>
      )}

      <div className="result__grid">
        <section className="card result__card" aria-labelledby="sec-title">
          <h2 className="h3" id="sec-title">{diagnostic ? t('By difficulty') : t('By section')}</h2>
          {diagnostic ? <Bands test={test} answers={answers} /> : (
            <ul className="bars" role="list">
              {result.sections.map((s) => (
                <li key={s.skill} className="bars__row">
                  <span>{skillName(s.skill)} <span className="ko-ui muted" lang="ko">{SKILL_KO[s.skill]}</span></span>
                  <span className="bars__track" aria-hidden="true"><span style={{ width: `${s.scaled}%` }} /></span>
                  <span className="num">{s.scaled} / 100</span>
                </li>
              ))}
            </ul>
          )}
          <p className="muted tsmall">{t('Time used: {time}', { time: clock(seconds) })}</p>
        </section>

        <section className="card result__card" aria-labelledby="type-title">
          <h2 className="h3" id="type-title">{t('By question type, weakest first')}</h2>
          <ul className="types" role="list">
            {types.map((row) => (
              <li key={row.key}>
                <span className="types__name">{row.lesson ? <Link to={`/topik/lesson/${row.key}`} className="link">{row.lesson.title}</Link> : skillName(row.skill)}</span>
                <span className="muted">{row.lesson?.types}</span>
                <span className="num types__score" data-low={row.correct / row.total < 0.6}>{row.correct}/{row.total}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="result__actions">
        <button type="button" className="btn btn--accent" onClick={onRetake}>{t('Take it again')}</button>
        <Link className="btn" to="/topik/notebook">{t('Open the notebook')}</Link>
        <Link className="link" to="/topik/tests">{t('All mock tests')}</Link>
      </div>

      <section className="tsection" aria-labelledby="review-title">
        <div className="section-head">
          <h2 className="h2" id="review-title">{t('Review')}</h2>
          <label className="toggle">
            <input type="checkbox" checked={onlyMissed} onChange={(e) => setOnlyMissed(e.target.checked)} /> {t('Only questions I missed')}
          </label>
        </div>
        {shown.length === 0 && <p className="muted">{t('No missed questions. Well done.')}</p>}
        <ol className="review-list" role="list">
          {shown.map(({ item }) => (
            <li key={item.id}>
              <ItemView item={item} number={all.findIndex((a) => a.item === item) + 1} mode="review" answer={answers[item.id]} writing={writing[item.id]} />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default function TestRun() {
  const { slug } = useParams();
  const meta = testMeta(slug);
  const [test, setTest] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState('intro'); // intro | run | break | score | result
  const [section, setSection] = useState(0);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [writing, setWriting] = useState({});
  const [flags, setFlags] = useState({});
  const [plays, setPlays] = useState({});
  const [left, setLeft] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [saved, setSaved] = useState(null);
  const started = useRef(0);
  const sectionDeadline = useRef(0);
  const focusRef = useRef(null);

  useEffect(() => {
    let live = true;
    loadTest(slug).then((loaded) => live && setTest(loaded));
    return () => { live = false; };
  }, [slug]);

  const items = test?.sections[section]?.items ?? [];
  const item = items[index];
  const offset = useMemo(() => {
    if (!test) return 0;
    return test.meta.level === 'I' ? test.sections.slice(0, section).reduce((n, s) => n + s.items.length, 0) : 0;
  }, [test, section]);

  const finish = useCallback(() => {
    const selfScores = Object.fromEntries(Object.entries(writing).map(([id, w]) => [id, w.score ?? 0]));
    const result = scoreTest(test, answers, selfScores);
    const seconds = Math.round((Date.now() - started.current) / 1000);
    const missed = test.sections.flatMap((s) => s.items).filter((i) => !isSelfScored(i) && !isCorrect(i, answers[i.id]));
    topikStore.saveTest({ id: slug, seconds, answers, selfScores, result });
    topikStore.addMisses(missed, { kind: 'test', slug });
    setSaved({ result, seconds });
    setPhase('result');
    window.scrollTo(0, 0);
  }, [test, answers, writing, slug]);

  const endSection = useCallback(() => {
    setSheet(false);
    if (section < test.sections.length - 1) {
      setPhase('break');
    } else if (test.sections.some((s) => s.items.some(isSelfScored))) {
      setPhase('score');
    } else {
      finish();
    }
    window.scrollTo(0, 0);
  }, [section, test, finish]);

  // Section timer.
  useEffect(() => {
    if (phase !== 'run') return undefined;
    const tick = () => setLeft(Math.max(0, Math.ceil((sectionDeadline.current - Date.now()) / 1000)));
    const id = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [phase]);
  useEffect(() => {
    if (phase === 'run' && left <= 0) endSection();
  }, [left, phase, endSection]);

  // Leaving mid-test loses the answers: ask first.
  useEffect(() => {
    if (phase !== 'run' && phase !== 'break') return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [phase]);

  useEffect(() => {
    if (phase === 'run') focusRef.current?.focus();
  }, [index, section, phase]);

  if (!meta) return <NotFound />;
  if (!test) return <div className="wrap topik"><p role="status" className="muted">{t('Loading the test…')}</p></div>;

  const startSection = (n) => {
    setSection(n);
    setIndex(0);
    const seconds = test.sections[n].minutes * 60;
    sectionDeadline.current = Date.now() + seconds * 1000;
    setLeft(seconds);
    setPhase('run');
  };
  const begin = () => {
    setAnswers({});
    setWriting({});
    setFlags({});
    setPlays({});
    setSaved(null);
    setAttempt((a) => a + 1);
    started.current = Date.now();
    startSection(0);
  };

  if (phase === 'intro') {
    const count = test.sections.reduce((n, s) => n + s.items.length, 0);
    return (
      <div className="wrap topik test-intro">
        <Link to="/topik/tests" className="link"><ArrowLeft /> {t('All mock tests')}</Link>
        <p className="eyebrow">{LEVEL_NAME[meta.level]} · {t('{n} questions', { n: count })} · {t('{n} minutes', { n: meta.minutes })}</p>
        <h1 className="tpage-head__title">{meta.title}</h1>
        <p className="lede">{meta.summary}</p>
        <ol className="intro-sections">
          {test.sections.map((s) => (
            <li key={s.skill} className="card">
              <b>{skillName(s.skill)} <span className="ko-ui muted" lang="ko">{SKILL_KO[s.skill]}</span></b>
              <span className="muted num">{t('{n} questions', { n: s.items.length })} · {t('{n} min', { n: s.minutes })}</span>
            </li>
          ))}
        </ol>
        <ul className="method__tips">
          <li>{t('Each section has its own timer. When it reaches zero, the next section starts.')}</li>
          {test.sections.some((s) => s.skill === 'listening') && <li>{(test.meta.plays ?? 2) === 1 ? t('Listening: most recordings play once, longer talks twice, in this mock. Read the options before you press play.') : t('Listening: each recording plays up to {n} times in this mock. Read the options before you press play.', { n: test.meta.plays ?? 2 })}</li>}
          <li>{t('You can move between questions and flag one to come back to. You cannot return to a finished section.')}</li>
          {test.sections.some((s) => s.skill === 'writing') && <li>{t('After the test you score your own writing with the model answers and the published rubric.')}</li>}
          <li>{t('Use headphones, and find {n} quiet minutes.', { n: meta.minutes })}</li>
        </ul>
        <button type="button" className="btn btn--lg btn--accent" onClick={begin}>{t('Start the test')} <ArrowRight /></button>
        <p className="original-note">{t('Original practice in the TOPIK format, not official TOPIK questions.')}</p>
      </div>
    );
  }

  if (phase === 'break') {
    const next = test.sections[section + 1];
    return (
      <div className="wrap topik test-intro">
        <p className="eyebrow">{t('{skill} finished', { skill: skillName(test.sections[section].skill) })}</p>
        <h1 className="tpage-head__title">{t('Next: {step}', { step: skillName(next.skill) })}</h1>
        <p className="lede">{t('{n} questions in {minutes} minutes. Take a breath; the timer starts when you continue.', { n: next.items.length, minutes: next.minutes })}</p>
        <button type="button" className="btn btn--lg btn--accent" onClick={() => startSection(section + 1)}>{t('Start {skill}', { skill: skillName(next.skill).toLocaleLowerCase() })} <ArrowRight /></button>
      </div>
    );
  }

  if (phase === 'score') {
    const tasks = test.sections.flatMap((s) => s.items.filter(isSelfScored));
    const done = tasks.every((task) => writing[task.id]?.score != null);
    return (
      <div className="wrap topik test-score">
        <p className="eyebrow">{t('One more step')}</p>
        <h1 className="tpage-head__title">{t('Score your writing')}</h1>
        <p className="lede">{t('Compare each answer with the model, then score it with the categories raters use. Be strict: language use is worth more than half of the points.')}</p>
        <ol className="review-list" role="list">
          {tasks.map((task) => (
            <li key={task.id}>
              <ItemView item={task} number={task.no} mode="score" headingLevel={2} writing={writing[task.id] ?? {}} onWriting={(v) => setWriting((w) => ({ ...w, [task.id]: v }))} />
            </li>
          ))}
        </ol>
        <div className="result__actions">
          <button type="button" className="btn btn--lg btn--accent" onClick={finish}>{t('See my result')} <ArrowRight /></button>
          {!done && <span className="muted">{t('Unscored answers count as 0.')}</span>}
        </div>
      </div>
    );
  }

  if (phase === 'result') {
    return <Result key={attempt} test={test} answers={answers} writing={writing} seconds={saved.seconds} result={saved.result} onRetake={() => setPhase('intro')} />;
  }

  const skill = test.sections[section].skill;
  const limit = item.plays ?? test.meta.plays ?? 2;
  const unanswered = items.filter((i) => !answeredItem(i, answers, writing)).length;
  const lastItem = index === items.length - 1;
  const confirmEnd = () => {
    if (!unanswered || window.confirm(tn(unanswered, '{n} question is unanswered. Finish this section anyway?', '{n} questions are unanswered. Finish this section anyway?'))) endSection();
  };

  return (
    <div className="exam">
      <header className="exam__bar">
        <div className="wrap exam__inner">
          <span className="exam__title">
            <h1 className="exam__h1">{meta.title}</h1>
            <span className="muted">{skillName(skill)} · {t('section {n} of {total}', { n: section + 1, total: test.sections.length })}</span>
          </span>
          <span className="exam__time num" data-low={left <= 300} role="timer" aria-label={t('Time left in this section: {time}', { time: clock(left) })}>{clock(left)}</span>
          <button type="button" className="btn btn--sm" onClick={() => setSheet((s) => !s)} aria-expanded={sheet} aria-controls="answer-sheet">
            {t('Answer sheet')}
          </button>
          <Link to="/topik/tests" className="icon-btn" aria-label={t('Leave the test')} onClick={(e) => { if (!window.confirm(t('Leave the test? Your answers will not be saved.'))) e.preventDefault(); }}>
            <Close />
          </Link>
        </div>
        <span className="visually-hidden" aria-live="polite">{left === 300 ? t('Five minutes left in this section.') : left === 60 ? t('One minute left.') : ''}</span>
      </header>

      {sheet && (
        <aside className="sheet" id="answer-sheet" aria-label={t('Answer sheet')}>
          <div className="wrap">
            <ol className="sheet__grid" role="list">
              {items.map((it, i) => (
                <li key={it.id}>
                  <button
                    type="button"
                    className="sheet__cell num"
                    data-answered={answeredItem(it, answers, writing)}
                    data-flag={Boolean(flags[it.id])}
                    aria-current={i === index ? 'step' : undefined}
                    onClick={() => { setIndex(i); setSheet(false); }}
                  >
                    {it.no ?? offset + i + 1}
                    <span className="visually-hidden">{answeredItem(it, answers, writing) ? t(', answered') : t(', not answered')}{flags[it.id] ? t(', flagged') : ''}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="muted tsmall">{t('{n} of {total} answered', { n: items.length - unanswered, total: items.length })}{Object.values(flags).some(Boolean) ? ` · ${t('flagged questions are outlined')}` : ''}.</p>
            <button type="button" className="btn btn--accent" onClick={confirmEnd}>{t('Finish {skill}', { skill: skillName(skill).toLocaleLowerCase() })}</button>
          </div>
        </aside>
      )}

      <div className="wrap exam__body" ref={focusRef} tabIndex={-1}>
        <ItemView
          key={`${attempt}-${item.id}`}
          item={item}
          number={item.no ?? offset + index + 1}
          mode="exam"
          headingLevel={2}
          answer={answers[item.id]}
          onAnswer={(i) => setAnswers((a) => ({ ...a, [item.id]: i }))}
          plays={plays[item.audio?.clip ?? item.id] ?? 0}
          playLimit={limit}
          onPlay={() => setPlays((p) => ({ ...p, [item.audio?.clip ?? item.id]: (p[item.audio?.clip ?? item.id] ?? 0) + 1 }))}
          writing={writing[item.id]}
          onWriting={(v) => setWriting((w) => ({ ...w, [item.id]: v }))}
        />
        <div className="exam__nav">
          <button type="button" className="btn" onClick={() => setIndex(index - 1)} disabled={index === 0}><ArrowLeft /> {t('Previous')}</button>
          <label className="toggle">
            <input type="checkbox" checked={Boolean(flags[item.id])} onChange={(e) => setFlags((f) => ({ ...f, [item.id]: e.target.checked }))} /> {t('Flag to review')}
          </label>
          {lastItem ? (
            <button type="button" className="btn btn--accent" onClick={confirmEnd}>{t('Finish {skill}', { skill: skillName(skill).toLocaleLowerCase() })} <ArrowRight /></button>
          ) : (
            <button type="button" className="btn btn--accent" onClick={() => setIndex(index + 1)}>{t('Next')} <ArrowRight /></button>
          )}
        </div>
      </div>
    </div>
  );
}
