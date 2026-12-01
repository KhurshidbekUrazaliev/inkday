import { useRef } from 'react';
import { TLink } from '../components/Motion.jsx';
import { Ring } from '../components/Meters.jsx';
import { ArrowRight } from '../components/Icons.jsx';
import { initialOf } from '../data/index.js';
import { dayName, t, titleOf } from '../i18n/index.js';
import { useCourse } from '../hooks/useCourse.js';
import { useProgress } from '../hooks/useProgress.js';
import { currentDay, dayStatus } from '../lib/stats.js';
import { gsap, useGSAP, reducedMotion } from '../lib/motion.js';
import '../styles/app.css';

const asset = (p) => `${import.meta.env.BASE_URL}${p}`;
const STATE_LABEL = { new: () => t('New'), active: () => t('In progress'), complete: () => t('Completed'), mastered: () => t('Mastered') };
const STATE_TONE = { new: '', active: 'badge--accent', complete: 'badge--ink', mastered: 'badge--good' };

export default function Course() {
  const ref = useRef(null);
  const progress = useProgress();
  const course = useCourse();
  const { days, allWords, lang, dir } = course;
  const started = Object.keys(progress.words).length > 0;
  const next = started ? currentDay(progress, days) : days[0];
  const learned = allWords.filter((w) => progress.words[w.id]?.correctCount > 0).length;
  const units = [];
  for (let k = 0; k < days.length; k += 10) units.push(days.slice(k, k + 10));

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.utils.toArray('.unit').forEach((u) =>
        gsap.from(u.querySelectorAll('.lesson'), { y: 24, opacity: 0, stagger: 0.035, duration: 0.8, scrollTrigger: { trigger: u, start: 'top 85%', once: true } }),
      );
    },
    { scope: ref, dependencies: [course.id] },
  );

  return (
    <div className="wrap course" ref={ref}>

      <header className="page-head">
        <div>
          <p className="eyebrow">
            {t('{course} course', { course: course.name })} · <span lang={lang} dir={dir}>{course.courseNative}</span>
          </p>
          <h1 className="display">{t('{days} days, {words} words.', { days: days.length, words: allWords.length })}</h1>
          <p className="lede" style={{ marginTop: 16 }}>{t('Five units of ten days. Each day is one theme and four short steps. Go in order or jump to the topic you need.')}</p>
        </div>
        <div className="course__overall card">
          <Ring value={learned / allWords.length} size={72} stroke={6} tone="ink" label={t('{n} of {total} words learned', { n: learned, total: allWords.length })}>
            <span className="num">{Math.round((learned / allWords.length) * 100)}%</span>
          </Ring>
          <div>
            <b className="num">{learned} / {allWords.length}</b>
            <span className="muted">{t('words learned')}</span>
          </div>
        </div>
      </header>

      {units.map((unit, u) => {
        const unitLearned = unit.reduce((a, d) => a + dayStatus(progress, d).learned, 0);
        const unitTotal = unit.length * 10;
        return (
          <section className="unit" key={u} aria-labelledby={`unit-${u}`}>
            <header className="unit__head">
              <div>
                <h2 className="h3" id={`unit-${u}`}>{t('Unit {n}', { n: u + 1 })}</h2>
                <span className="muted">{t('Days {from}–{to}', { from: unit[0].number, to: unit[unit.length - 1].number })}</span>
              </div>
              <div className="unit__meter" role="progressbar" aria-valuemin={0} aria-valuemax={unitTotal} aria-valuenow={unitLearned} aria-label={t('Unit words learned')}>
                <span style={{ width: `${(unitLearned / unitTotal) * 100}%` }} />
              </div>
              <span className="muted num">{unitLearned}/{unitTotal}</span>
            </header>
            <ol className="lessons">
              {unit.map((d) => {
                const s = dayStatus(progress, d);
                const isNext = d.id === next.id;
                return (
                  <li key={d.id}>
                    <TLink className="lesson" data-next={isNext} data-state={s.state} to={course.path(`/day/${d.number}`)} native={d.titleNative} en={dayName(d.number)}>
                      <span className="thumb thumb--lg">
                        {d.cover ? <img src={asset(d.cover)} alt="" loading="lazy" width="1600" height="1000" /> : <span className="ko" lang={lang}>{initialOf(d.titleNative)}</span>}
                      </span>
                      <span className="lesson__text">
                        <span className="lesson__n">
                          {dayName(d.number)}
                          {isNext && <span className="badge badge--accent">{t('Up next')}</span>}
                          {d.status === 'draft' && <span className="badge">{t('Draft')}</span>}
                        </span>
                        <span className="lesson__ko ko" lang={lang} dir={dir}>{d.titleNative}</span>
                        <span className="muted lesson__en">{titleOf(d)}</span>
                      </span>
                      <span className="lesson__end">
                        {s.state !== 'new' && <span className={`badge ${STATE_TONE[s.state]}`}>{STATE_LABEL[s.state]()}</span>}
                        <Ring value={s.mastery} size={36} stroke={3} tone={s.state === 'mastered' ? 'good' : 'accent'} label={t('{n} of 10 learned', { n: s.learned })}>
                          <span className="num">{s.learned}</span>
                        </Ring>
                        <ArrowRight className="lesson__go" />
                      </span>
                    </TLink>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
