import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '../components/Icons.jsx';
import { dueEntries, topikStore, useTopik } from '../hooks/useTopik.js';
import { NOTEBOOK_STEPS, isCorrect } from '../lib/topik.js';
import { lessonMeta, loadItem, testMeta } from './data.js';
import { MARKS } from './Item.jsx';
import { PracticeRun, PracticeSummary } from './PracticeRun.jsx';
import { TopikPage } from './Shell.jsx';
import { t, tn } from '../i18n/index.js';

const sourceName = (s) => (s.kind === 'test' ? testMeta(s.slug)?.title : lessonMeta(s.slug)?.title) ?? t('Practice');

/** Load the questions for notebook entries, one file per source. */
function useItems(entries) {
  const [items, setItems] = useState({});
  const key = entries.map(([id]) => id).join(',');
  useEffect(() => {
    let live = true;
    Promise.all(entries.map(([id, e]) => loadItem(e.source, id).then((item) => [id, item]))).then((pairs) => {
      if (live) setItems(Object.fromEntries(pairs.filter(([, i]) => i)));
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return items;
}

const when = (ts) => {
  const days = Math.ceil((ts - Date.now()) / 86400000);
  return days <= 0 ? t('Due now') : days === 1 ? t('Tomorrow') : t('In {n} days', { n: days });
};

export default function Notebook() {
  const state = useTopik();
  const due = dueEntries(state);
  const open = Object.entries(state.notebook).filter(([, e]) => !e.cleared).sort(([, a], [, b]) => a.dueAt - b.dueAt);
  const cleared = Object.values(state.notebook).filter((e) => e.cleared).length;
  const items = useItems(open);
  const [run, setRun] = useState(null); // the due items being re-tested
  const [result, setResult] = useState(null);

  const start = () => {
    setResult(null);
    setRun(due.map(([id]) => items[id]).filter(Boolean));
  };
  const finish = (r) => {
    for (const item of run) topikStore.review(item.id, isCorrect(item, r.answers[item.id]));
    setResult(r);
  };

  return (
    <TopikPage
      eyebrow={t('TOPIK preparation')}
      title={t('Wrong-answer notebook')}
      titleKo="오답 노트"
      lede={t('Every question you miss is saved here. It comes back after {a} days, then {b} days, then {c} days. Get it right three times in a row and it is cleared.', { a: NOTEBOOK_STEPS[0], b: NOTEBOOK_STEPS[1], c: NOTEBOOK_STEPS[2] })}
    >
      {run && !result && (
        <section className="tsection" aria-label={t('Re-test')}>
          <PracticeRun items={run} onFinish={finish} finishLabel={t('Finish the re-test')} />
        </section>
      )}
      {result && (
        <PracticeSummary result={{ ...result, missed: result.missed }} items={run}>
          <button type="button" className="btn" onClick={() => { setRun(null); setResult(null); }}>{t('Back to the notebook')}</button>
        </PracticeSummary>
      )}

      {!run && (
        <>
          <section className="start card" aria-labelledby="due-title">
            <div>
              <p className="eyebrow">{due.length ? t('Due now') : t('Nothing due')}</p>
              <h2 className="h2" id="due-title">
                {due.length ? tn(due.length, '{n} question to re-test', '{n} questions to re-test') : open.length ? t('All caught up for today.') : t('Your notebook is empty.')}
              </h2>
              <p className="muted">
                {open.length
                  ? (cleared ? t('{n} saved in total, {cleared} cleared so far.', { n: open.length, cleared }) : t('{n} saved in total.', { n: open.length }))
                  : t('Practise a lesson or take a mock test. Questions you miss will appear here.')}
              </p>
            </div>
            {due.length > 0 ? (
              <button type="button" className="btn btn--lg btn--accent" onClick={start} disabled={due.some(([id]) => !items[id])}>
                {t('Start the re-test')} <ArrowRight />
              </button>
            ) : (
              <Link to="/topik/listening" className="btn btn--lg btn--accent">{t('Practise a lesson')} <ArrowRight /></Link>
            )}
          </section>

          {open.length > 0 && (
            <section className="tsection" aria-labelledby="saved-title">
              <h2 className="h2" id="saved-title">{t('Saved questions')}</h2>
              <ul className="notes" role="list">
                {open.map(([id, e]) => {
                  const item = items[id];
                  return (
                    <li key={id} className="note card">
                      <div className="note__main">
                        <span className="muted tsmall">{sourceName(e.source)} · {tn(e.misses, 'missed {n} time', 'missed {n} times')}</span>
                        <b lang="ko">{item?.prompt ?? t('Loading…')}</b>
                        {item && typeof item.options?.[item.answer] === 'string' && (
                          <span className="muted">{t('Answer:')} {MARKS[item.answer]} <span lang="ko">{item.options[item.answer]}</span></span>
                        )}
                      </div>
                      <div className="note__side">
                        <span className="chip" data-due={e.dueAt <= Date.now()}>{when(e.dueAt)}</span>
                        <span className="muted tsmall">{t('Step {n} of {total}', { n: e.box + 1, total: NOTEBOOK_STEPS.length })}</span>
                        <button type="button" className="link-btn" onClick={() => topikStore.remove(id)}>{t('Remove')}</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </TopikPage>
  );
}
