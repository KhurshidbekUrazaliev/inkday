import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from '../components/Icons.jsx';
import { isCorrect, isSelfScored } from '../lib/topik.js';
import { t } from '../i18n/index.js';
import { ItemView, MARKS } from './Item.jsx';

/**
 * Practice one question at a time with instant feedback. Calls `onFinish({ answers, writing,
 * score, total, missed })` after the last question; `score` and `total` count the choice questions.
 */
export function PracticeRun({ items, onFinish, finishLabel = t('See my result') }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [writing, setWriting] = useState({});
  const head = useRef(null);
  const item = items[index];
  const last = index === items.length - 1;
  const answered = isSelfScored(item) ? Boolean(writing[item.id]?.checked) : answers[item.id] != null;

  useEffect(() => {
    if (index > 0) head.current?.focus();
  }, [index]);

  const next = () => {
    if (!last) return setIndex(index + 1);
    const choice = items.filter((i) => !isSelfScored(i));
    const missed = choice.filter((i) => !isCorrect(i, answers[i.id]));
    onFinish({ answers, writing, score: choice.length - missed.length, total: choice.length, missed });
  };

  return (
    <div className="prun">
      <div className="prun__top" ref={head} tabIndex={-1}>
        <span className="num">{t('Question {n} of {total}', { n: index + 1, total: items.length })}</span>
        <span className="prun__bar" aria-hidden="true"><span style={{ width: `${((index + (answered ? 1 : 0)) / items.length) * 100}%` }} /></span>
      </div>
      <ItemView
        key={item.id}
        item={item}
        number={index + 1}
        mode="practice"
        answer={answers[item.id]}
        onAnswer={(i) => setAnswers((a) => ({ ...a, [item.id]: i }))}
        writing={writing[item.id]}
        onWriting={(v) => setWriting((w) => ({ ...w, [item.id]: v }))}
      />
      <div className="prun__actions">
        <button type="button" className="btn btn--lg btn--accent" onClick={next} disabled={!answered}>
          {last ? finishLabel : t('Next question')} <ArrowRight />
        </button>
        {!answered && <span className="muted">{isSelfScored(item) ? t('Write your answer, then compare it with the model.') : t('Choose an answer to continue.')}</span>}
      </div>
    </div>
  );
}

/** The end of a practice set: score, what was missed and the next steps. */
export function PracticeSummary({ result, items, children }) {
  const box = useRef(null);
  useEffect(() => box.current?.focus(), []);
  const pct = result.total ? Math.round((result.score / result.total) * 100) : 0;
  const verdict = pct >= 90 ? t('Ready for test conditions.') : pct >= 70 ? t('Solid. Review the misses, then try a mock test.') : pct >= 50 ? t('Getting there. Re-read the method and practise again.') : t('Start with the worked example and the method, then try again.');
  return (
    <section className="psum card" aria-labelledby="psum-title" tabIndex={-1} ref={box}>
      <p className="eyebrow">{t('Practice result')}</p>
      <h2 className="h2" id="psum-title"><span className="num">{result.score} / {result.total}</span> {t('correct')}</h2>
      <p className="muted">{verdict}</p>
      {result.missed.length > 0 && (
        <>
          <h3 className="h3">{t('Missed questions')}</h3>
          <p className="muted">{t('They are saved in your notebook and come back for a re-test in 3 days.')}</p>
          <ol className="psum__missed">
            {result.missed.map((m) => (
              <li key={m.id}>
                <span lang="ko">{m.prompt}</span>
                <span className="muted"> {t('Answer:')} {MARKS[m.answer]} <span lang="ko">{typeof m.options[m.answer] === 'string' ? m.options[m.answer] : m.options[m.answer]?.alt}</span></span>
              </li>
            ))}
          </ol>
        </>
      )}
      {items.some(isSelfScored) && <p className="muted">{t('Writing answers are compared with the model answers and not counted in this score.')}</p>}
      <div className="psum__actions">{children}</div>
    </section>
  );
}
