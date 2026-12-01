import { useMemo, useState } from 'react';
import { Session } from '../components/Session.jsx';
import '../styles/practice.css';
import { TLink } from '../components/Motion.jsx';
import { ArrowRight } from '../components/Icons.jsx';
import { dayName, localeInfo, t, tn } from '../i18n/index.js';
import { useCourse } from '../hooks/useCourse.js';
import { useProgress } from '../hooks/useProgress.js';
import { getDueWords } from '../lib/srs.js';

export default function Review() {
  const progress = useProgress();
  const course = useCourse();
  const { allWords, lang, dir } = course;
  // Freeze the due list when the page opens so answering doesn't reshuffle the round.
  const [due] = useState(() => getDueWords(progress, allWords).slice(0, 20));
  const [mode, setMode] = useState(null);
  const next = useMemo(() => {
    const times = allWords.map((w) => progress.words[w.id]).filter(Boolean).map((s) => new Date(s.dueAt)).filter((d) => d > new Date());
    return times.length ? new Date(Math.min(...times)) : null;
  }, [progress, allWords]);
  const started = allWords.some((w) => progress.words[w.id]);

  if (mode) {
    return (
      <div className="review-session">

        <Session words={due} pool={allWords} mode={mode} title={t('{course} review', { course: course.name })} exitTo={course.path('/')} exitLabel={t('Back to Today')} next={{ to: course.path('/progress'), label: t('See your progress') }} />
      </div>
    );
  }

  return (
    <section className="prose-page wrap review-page">

      <p className="eyebrow">
        {t('{course} review', { course: course.name })} · <span lang={lang} dir={dir}>{course.reviewNative}</span>
      </p>
      <h1 className="display">{due.length ? tn(due.length, '{n} word is due.', '{n} words are due.') : t('Nothing due right now.')}</h1>
      {due.length ? (
        <>
          <p className="lede">{t('These are words from any day that are scheduled to come back today. Pick how you want to go through them.')}</p>
          <ul className="review-page__words">
            {due.map((w) => (
              <li key={w.id}><span className="ko" lang={lang} dir={dir}>{w.term}</span><small>{dayName(w.dayNumber)}</small></li>
            ))}
          </ul>
          <div className="hero__ctas">
            <button type="button" className="btn btn--lg btn--accent" onClick={() => setMode('choice')}>{t('Review with multiple choice')} <ArrowRight /></button>
            <button type="button" className="btn btn--lg btn--ghost" onClick={() => setMode('flashcards')}>{t('Review with flashcards')}</button>
          </div>
        </>
      ) : (
        <>
          <p className="lede">
            {started
              ? (next ? t('Your next word comes back {when}.', { when: next.toLocaleString(localeInfo().tag, { weekday: 'long', hour: 'numeric', minute: '2-digit' }) }) : t('Your next word comes back soon.'))
              : t('Practice a lesson to start your review list. Missed words are due immediately. A new word you answer correctly comes back in one day.')}
          </p>
          <div className="hero__ctas">
            <TLink className="btn btn--lg btn--accent" to={course.path('/course')}>{t('Open the course')} <ArrowRight /></TLink>
            <TLink className="btn btn--lg btn--ghost" to={course.path('/progress')}>{t('See progress')}</TLink>
          </div>
        </>
      )}
    </section>
  );
}
