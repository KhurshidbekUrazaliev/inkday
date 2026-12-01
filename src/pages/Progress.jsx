import { useRef } from 'react';
import { TLink } from '../components/Motion.jsx';
import { ArrowRight } from '../components/Icons.jsx';
import { Backup } from '../components/Backup.jsx';
import { dayName, t, titleOf } from '../i18n/index.js';
import { useCourse } from '../hooks/useCourse.js';
import { useProgress } from '../hooks/useProgress.js';
import { getStreak } from '../lib/streak.js';
import { activityGrid, dayStatus, masteryBreakdown } from '../lib/stats.js';
import { INTERVAL_DAYS } from '../lib/srs.js';
import { gsap, useGSAP, reducedMotion } from '../lib/motion.js';
import '../styles/app.css';

const boxes = () => [t('Not started'), ...INTERVAL_DAYS.map((days, i) =>
  `${t('Box {n}', { n: i + 1 })} · ${days === 0 ? t('due now') : t('{n}-day interval', { n: days })}`,
)];

export default function Progress() {
  const ref = useRef(null);
  const progress = useProgress();
  const course = useCourse();
  const { days, allWords } = course;
  const started = allWords.some((w) => progress.words[w.id]);
  const streak = getStreak(progress);
  const learned = allWords.filter((w) => progress.words[w.id]?.correctCount > 0).length;
  const breakdown = masteryBreakdown(progress, allWords);
  const mastered = breakdown[4] + breakdown[5];
  const grid = activityGrid(progress, 52);
  const total = Object.values(progress.daily ?? {}).reduce((a, b) => a + b, 0);
  const level = (c) => (c === 0 ? 0 : c < 10 ? 1 : c < 20 ? 2 : c < 40 ? 3 : 4);

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.from('.stat__v', { textContent: 0, snap: { textContent: 1 }, duration: 1.2, stagger: 0.08 });
      gsap.from('.heat i', { scale: 0, duration: 0.5, stagger: { each: 0.004, from: 'end' } });
      gsap.from('.dist span', { scaleX: 0, transformOrigin: 'left', duration: 1, stagger: 0.06 });
    },
    { scope: ref, dependencies: [course.id] },
  );

  return (
    <div className="wrap progress-page" ref={ref}>
      <header className="page-head">
        <div>
          <p className="eyebrow">{t('{course} progress', { course: course.name })}</p>
          <h1 className="display">{started ? t('Your progress.') : t('Nothing here yet.')}</h1>
          {!started && <p className="lede" style={{ marginTop: 16 }}>{t('Finish one {course} practice round and your stats and review boxes show up here. Everything stays in this browser.', { course: course.name })}</p>}
        </div>
        {!started && <TLink className="btn btn--lg btn--accent" to={course.path('/day/1')} native={days[0].titleNative} en={dayName(1)}>{t('Start {day}', { day: dayName(1) })} <ArrowRight /></TLink>}
      </header>

      <ul className="stats">
        {[
          [learned, t('Words learned'), t('of {n}', { n: allWords.length })],
          [mastered, t('Words mastered'), t('box 4 or higher')],
          [streak.current, t('Day streak'), t('best {n}', { n: streak.best })],
          [total, t('Answers'), t('all courses, all time')],
        ].map(([v, label, sub]) => (
          <li className="stat card" key={label}>
            <span className="stat__l">{label}</span>
            <span className="stat__v num">{v}</span>
            <span className="muted">{sub}</span>
          </li>
        ))}
      </ul>

      <section className="card panel" aria-labelledby="activity-title">
        <div className="tile__head">
          <h2 className="h3" id="activity-title">{t('Activity')}</h2>
          <span className="muted">{t('Last 12 months, all courses')}</span>
        </div>
        <div className="heat" ref={(el) => el && (el.scrollLeft = el.scrollWidth)} role="img" aria-label={t('{n} active days', { n: progress.activity.length })}>
          {grid.map((c) => <i key={c.key} data-l={level(c.count)} data-future={c.future} title={t('{date}: {n} answers', { date: c.key, n: c.count })} />)}
        </div>
        <div className="heat__legend muted"><span>{t('Less')}</span>{[0, 1, 2, 3, 4].map((l) => <i key={l} data-l={l} />)}<span>{t('More')}</span></div>
      </section>

      <section className="card panel" aria-labelledby="mastery-title">
        <div className="tile__head">
          <h2 className="h3" id="mastery-title">{t('Review boxes')}</h2>
          <span className="muted">{t('Where all {n} words sit', { n: allWords.length })}</span>
        </div>
        <div className="dist" aria-hidden="true">
          {breakdown.map((n, b) => n > 0 && <span key={b} data-b={b} style={{ flexGrow: n }} />)}
        </div>
        <ul className="dist__legend">
          {breakdown.map((n, b) => (
            <li key={b}><i data-b={b} />{boxes()[b]}<b className="num">{n}</b></li>
          ))}
        </ul>
      </section>

      <section className="card panel" aria-labelledby="days-title">
        <div className="tile__head">
          <h2 className="h3" id="days-title">{t('By day')}</h2>
          <TLink className="link" to={course.path('/course')}>{t('Open course')}</TLink>
        </div>
        <ol className="daybars">
          {days.map((d) => {
            const s = dayStatus(progress, d);
            return (
              <li key={d.id} title={t('{day} {title}: {learned}/10 learned, {mastered} mastered', { day: dayName(d.number), title: titleOf(d), learned: s.learned, mastered: s.mastered })}>
                <TLink to={course.path(`/day/${d.number}`)} aria-label={t('Day {n}, {learned} of 10 learned', { n: d.number, learned: s.learned })}>
                  <span className="daybars__bar"><span style={{ height: `${s.learned * 10}%` }} /><span className="daybars__m" style={{ height: `${s.mastered * 10}%` }} /></span>
                  <span className="daybars__n num">{d.number % 5 === 0 || d.number === 1 ? d.number : ''}</span>
                </TLink>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="card panel" id="backup" aria-labelledby="backup-title">
        <div className="tile__head">
          <h2 className="h3" id="backup-title">{t('Back up your progress')}</h2>
          <span className="muted">{t('Both courses and TOPIK')}</span>
        </div>
        <p className="backup__intro">
          {t('Your progress is saved in this browser only. Download a backup file to keep a copy, or to move to another phone or browser and restore it there. The file holds your profile, the words you have practised and your TOPIK results, and it is never uploaded.')}
        </p>
        <Backup />
      </section>
    </div>
  );
}
