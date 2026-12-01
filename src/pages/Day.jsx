import { useRef } from 'react';
import { useParams } from 'react-router-dom';
import { TLink } from '../components/Motion.jsx';
import { SpeakButton } from '../components/SpeakButton.jsx';
import { RevealGroup } from '../components/Reveal.jsx';
import { Mastery } from '../components/Meters.jsx';
import { ArrowLeft, ArrowRight, Check } from '../components/Icons.jsx';
import { pad, PLANNED_DAYS } from '../data/index.js';
import { useCourse } from '../hooks/useCourse.js';
import { useProgress } from '../hooks/useProgress.js';
import { MODE_ORDER, dayStatus, modeStep, modeTitle, wordLevel } from '../lib/stats.js';
import { dayName, meaningOf, t, titleOf } from '../i18n/index.js';
import { gsap, SplitText, useGSAP, reducedMotion } from '../lib/motion.js';
import NotFound from './NotFound.jsx';
import '../styles/day.css';

const asset = (p) => `${import.meta.env.BASE_URL}${p}`;

const MODE_INFO = {
  flashcards: () => t('See it, say it, flip it.'),
  choice: () => t('Pick the meaning from four.'),
  typing: () => t('Type the meaning from memory.'),
  listening: () => t('Hear it, choose the meaning.'),
};

export default function Day() {
  const { n } = useParams();
  const course = useCourse();
  const { lang, dir } = course;
  const day = course.getDay(n);
  const progress = useProgress();
  const ref = useRef(null);

  useGSAP(
    () => {
      if (!day || reducedMotion()) return;
      // Arabic letters join, so Arabic titles animate word by word, never letter by letter.
      const split = SplitText.create('.day-hero__ko', { type: lang === 'ar' ? 'words' : 'words,chars', wordsClass: 'split-word', aria: 'none' });
      gsap
        .timeline({ delay: 0.1 })
        .from(lang === 'ar' ? split.words : split.chars, { yPercent: 60, opacity: 0, stagger: lang === 'ar' ? 0.12 : 0.07, duration: 1.2 })
        .from('.day-hero__meta > *:not(h1)', { y: 18, opacity: 0, stagger: 0.05 }, 0.2)
        .from('.day-hero__en', { y: 18, opacity: 0 }, 0.3)
        .from('.day-hero__cover', { clipPath: 'inset(100% 0% 0% 0% round 24px)', duration: 1.3 }, 0.15)
        .from('.day-hero__cover img', { scale: 1.2, duration: 1.7 }, 0.15)
        .from('.lesson-path', { y: 30, opacity: 0, duration: 1 }, 0.5);
      return () => split.revert();
    },
    { scope: ref, dependencies: [n, course.id] },
  );

  if (!day) return <NotFound />;
  const s = dayStatus(progress, day);
  const prev = course.getDay(day.number - 1);
  const next = course.getDay(day.number + 1);
  const unit = Math.ceil(day.number / 10);
  const primary = s.nextMode ?? 'choice';
  const primaryLabel = !s.nextMode ? t('Practice again') : s.modes.length ? t('Continue: {mode}', { mode: modeTitle(primary) }) : t('Start the lesson');

  return (
    <div ref={ref} key={day.id}>
      <section className={`day-hero wrap ${day.cover ? '' : 'day-hero--plain'}`}>
        <div className="day-hero__meta">
          <p className="day-hero__crumbs">
            <TLink to={course.path('/course')}>{course.name}</TLink>
            <span aria-hidden="true">/</span>
            <span>{t('Unit {n}', { n: unit })}</span>
            <span aria-hidden="true">/</span>
            <span>{t('{day} of {total}', { day: dayName(day.number), total: PLANNED_DAYS })}</span>
            {day.status === 'draft' && <span className="badge">{t('Draft list')}</span>}
            {day.status === 'reviewed' && <span className="badge">{t('Dictionary-reviewed')}</span>}
          </p>
          <h1 className="day-hero__title">
            {/* The split letters are for show; screen readers get the title once, as plain text. */}
            <span className="day-hero__ko ko" lang={lang} dir={dir} aria-hidden="true" data-long={day.titleNative.replace(/[\s\u064B-\u0652]/g, '').length > (lang === 'ar' ? 8 : 4)}>
              {day.titleNative}
            </span>
            <span className="visually-hidden" lang={lang}>{day.titleNative}</span>
            <span className="day-hero__en">{titleOf(day)}</span>
          </h1>
          <dl className="day-hero__stats">
            <div><dt>{t('Words')}</dt><dd className="num">{day.words.length}</dd></div>
            <div><dt>{t('Learned')}</dt><dd className="num">{s.learned}<span>/{day.words.length}</span></dd></div>
            <div><dt>{t('Mastered')}</dt><dd className="num">{s.mastered}</dd></div>
            <div><dt>{t('Best')}</dt><dd className="num">{s.best != null ? `${s.best}%` : '–'}</dd></div>
          </dl>
        </div>
        {day.cover && (
          <figure className="day-hero__cover">
            <img src={asset(day.cover)} alt="" width="1600" height="1000" fetchPriority="high" />
          </figure>
        )}

        <nav className="lesson-path card" aria-label={t('Lesson steps')}>
          <ol>
            {MODE_ORDER.map((m, k) => {
              const done = s.modes.includes(m);
              const current = m === s.nextMode;
              return (
                <li key={m}>
                  <TLink className="lp-step" data-done={done} data-current={current} to={course.path(`/day/${day.number}/practice/${m}`)} native={day.titleNative} en={modeTitle(m)}>
                    <span className="lp-step__dot">{done ? <Check width={14} height={14} /> : k + 1}</span>
                    <span className="lp-step__text">
                      <b>{modeStep(m)}</b>
                      <span>{modeTitle(m)} · {MODE_INFO[m]()}</span>
                    </span>
                  </TLink>
                </li>
              );
            })}
          </ol>
          <TLink className="btn btn--lg btn--accent lesson-path__cta" to={course.path(`/day/${day.number}/practice/${primary}`)} native={day.titleNative} en={modeTitle(primary)}>
            {primaryLabel} <ArrowRight />
          </TLink>
        </nav>
      </section>

      <section className="words wrap" aria-labelledby="words-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">
              {t('Vocabulary')} · <span lang={lang} dir={dir}>{course.vocabularyNative}</span>
            </p>
            <h2 className="h2" id="words-title">{t('The {n} words', { n: day.words.length })}</h2>
          </div>
          <div className="words__aside">
            <p className="lede">{t('Tap the speaker, then say each word after the voice. Tap again to hear it slowly. The bars show how well you know it.')}</p>
            <TLink className="btn btn--ghost" to={course.path(`/day/${day.number}/practice/match`)} native={day.titleNative} en="Match">
              {t('Play Match')} <ArrowRight />
            </TLink>
          </div>
        </div>
        {day.status === 'draft' && (
          <p className="draft-note">
            {course.id === 'ar'
              ? t('This list is waiting for its language review. If a word looks wrong, please report it.')
              : t('This is a new list that hasn’t been checked against class notes yet. If a word looks wrong, please report it.')}
          </p>
        )}
        <RevealGroup as="ol" className="words__list" stagger={0.04}>
          {day.words.map((w, k) => (
            <li className="word-row" key={w.id}>
              <span className="word-row__i num">{pad(k + 1)}</span>
              <span className="word-row__ko ko" lang={lang} dir={dir}>{w.term}</span>
              <span className="word-row__rom">{w.romanization}</span>
              <span className="word-row__en">{meaningOf(w)}</span>
              <Mastery level={wordLevel(progress, w)} />
              <SpeakButton text={w.term} />
            </li>
          ))}
        </RevealGroup>
      </section>

      <nav className="day-pager wrap" aria-label={t('Other days')}>
        {prev ? (
          <TLink className="day-pager__link" to={course.path(`/day/${prev.number}`)} native={prev.titleNative} en={dayName(prev.number)}>
            <ArrowLeft />
            <span><small>{t('Previous')} · {dayName(prev.number)}</small><span className="ko" lang={lang} dir={dir}>{prev.titleNative}</span></span>
          </TLink>
        ) : <span />}
        {next ? (
          <TLink className="day-pager__link day-pager__link--next" to={course.path(`/day/${next.number}`)} native={next.titleNative} en={dayName(next.number)}>
            <span><small>{t('Next')} · {dayName(next.number)}</small><span className="ko" lang={lang} dir={dir}>{next.titleNative}</span></span>
            <ArrowRight />
          </TLink>
        ) : (
          <TLink className="day-pager__link day-pager__link--next" to={course.path('/review')} native={course.reviewNative} en="Review">
            <span><small>{t('Last day')}</small>{t('Review your due words')}</span>
            <ArrowRight />
          </TLink>
        )}
      </nav>
    </div>
  );
}
