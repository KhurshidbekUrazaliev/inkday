import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { TLink } from '../components/Motion.jsx';
import { RevealText, RevealGroup } from '../components/Reveal.jsx';
import { SpeakButton } from '../components/SpeakButton.jsx';
import { ArrowRight, Check, Speaker } from '../components/Icons.jsx';
import { COURSES, pad } from '../data/index.js';
import { shuffle } from '../lib/shuffle.js';
import { modeStep, modeTitle } from '../lib/stats.js';
import { dayName, meaningOf, t, titleOf, tx } from '../i18n/index.js';
import { gsap, ScrollTrigger, useGSAP, reducedMotion } from '../lib/motion.js';
import '../styles/landing.css';

// three.js is only needed for the hero, so it loads in its own chunk.
const WordField = lazy(() => import('../components/WordField.jsx').then((m) => ({ default: m.WordField })));
const FIELD_FONT = {
  ko: '"Noto Serif KR", "Nanum Myeongjo", AppleMyungjo, serif',
  ar: '"Noto Naskh Arabic", "Geeza Pro", "Traditional Arabic", serif',
};
const MARKS = /[\u064B-\u0652\u0670]/g;

/** The course this page presents. The sign-in page swaps it as the learner picks a language. */
const LandingCourse = createContext(COURSES.ko);
const useLandingCourse = () => useContext(LandingCourse);

const asset = (p) => `${import.meta.env.BASE_URL}${p}`;

/**
 * The course introduction. `hero` replaces the copy column of the hero (the sign-in page
 * puts its form there); the animated word stage stays.
 */
export default function Landing({ course = COURSES.ko, copy }) {
  return (
    <LandingCourse.Provider value={course}>
      <Hero copy={copy} />
      <Marquee />
      <Scene />
      <Path />
      <CoursePreview />
      <Review />
    </LandingCourse.Provider>
  );
}

/* ---------------- Hero ---------------- */

function Hero({ copy }) {
  const ref = useRef(null);
  const course = useLandingCourse();
  const { days, allWords, lang, dir } = course;
  // Short single words read best as particles: up to 3 Hangul syllables or 6 Arabic letters.
  const showcase = useMemo(
    () => shuffle(allWords.filter((w) => !w.term.includes(' ') && w.term.replace(MARKS, '').length <= (lang === 'ar' ? 6 : 3))).slice(0, 10),
    [allWords, lang],
  );
  const showcaseTerms = useMemo(() => showcase.map((w) => (lang === 'ar' ? w.term.replace(MARKS, '') : w.term)), [showcase, lang]);
  const [i, setI] = useState(0);
  const word = showcase[i] ?? showcase[0];
  useEffect(() => setI(0), [course.id]);
  const [useStillHero, setUseStillHero] = useState(reducedMotion);
  const showStillHero = useCallback(() => setUseStillHero(true), []);
  // Start the WebGL field once the page has painted, so it never delays the first view.
  const [fieldReady, setFieldReady] = useState(false);
  useEffect(() => {
    if (useStillHero) return;
    const start = () => setFieldReady(true);
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(start, { timeout: 2000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(start, 1200);
    return () => clearTimeout(id);
  }, [useStillHero]);

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap
        .timeline({ delay: 0.1 })
        .from('.hero__stage', { clipPath: 'inset(10% 10% 10% 10% round 24px)', duration: 1.5 })
        .from('.hero .eyebrow, .hero__ctas > *, .hero__facts > *', { y: 20, opacity: 0, stagger: 0.06 }, 0.45)
        .from('.hero .lede', { y: 20 }, 0.5) // stays visible: it is the first large text a visitor sees
        .from('.hero__chip', { y: 24, opacity: 0, stagger: 0.12, duration: 1.1 }, 0.9);
      gsap.to('.hero__stage', { yPercent: 6, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } });
    },
    { scope: ref },
  );
  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.fromTo('.hero__caption > *', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.05, duration: 0.8 });
    },
    { scope: ref, dependencies: [i, course.id] },
  );

  return (
    <section className="hero wrap" ref={ref}>
      {copy ?? (
        <div className="hero__copy">
          <p className="eyebrow">
            {t('{course} vocabulary', { course: course.name })} · <span lang={lang} dir={dir}>{course.motto}</span>
          </p>
          <RevealText as="h1" className="display" onScroll={false} delay={0.3}>
            {tx('Learn {course},{br}ten words a day.', { course: course.name, br: <br /> })}
          </RevealText>
          <p className="lede">
            {t('Hear each word in a {course} voice, flip it, type it, pick it out of a lineup. The ones you miss come back right before you forget them.', { course: course.name })}
          </p>
          <div className="hero__ctas">
            <TLink className="btn btn--lg btn--accent" to={course.path('/day/1')} native={days[0].titleNative} en={dayName(1)}>
              {t('Start {day}', { day: dayName(1) })} <ArrowRight />
            </TLink>
            <TLink className="btn btn--lg btn--ghost" to={course.path('/course')}>{t('Browse the course')}</TLink>
          </div>
          <ul className="hero__facts">
            <li>{tx('{n} days', { n: <b className="num">{days.length}</b> })}</li>
            <li>{tx('{n} words', { n: <b className="num">{allWords.length}</b> })}</li>
            <li>{tx('{n} ways to practice', { n: <b>4</b> })}</li>
            <li>{tx('{free}, no account', { free: <b>{t('Free')}</b> })}</li>
          </ul>
        </div>
      )}

      <div className="hero__stage">
        {useStillHero || !fieldReady ? (
          <div className="hero__still ko" lang={lang} dir={dir} aria-hidden="true">{word.term}</div>
        ) : (
          <Suspense fallback={<div className="hero__still ko" lang={lang} dir={dir} aria-hidden="true">{word.term}</div>}>
            <WordField key={course.id} className="hero__field" words={showcaseTerms} font={FIELD_FONT[course.id]} onWordChange={setI} onUnavailable={showStillHero} />
          </Suspense>
        )}
        <div className="hero__caption" aria-live="polite">
          <span className="ko" lang={lang} dir={dir}>{word.term}</span>
          <span className="hero__rom">{word.romanization}</span>
          <span className="hero__en">{meaningOf(word)}</span>
        </div>
        <div className="hero__chip hero__chip--a chip">
          <SpeakButton text={word.term} size={16} />
          <span>{t('Hear it')}</span>
        </div>
        <div className="hero__chip hero__chip--b chip">
          <span className="badge badge--accent">{dayName(word.dayNumber)}</span>
          <span>{titleOf(days[word.dayNumber - 1])}</span>
        </div>
        {!useStillHero && <p className="hero__hint" aria-hidden="true">{t('Move through the word')}</p>}
      </div>
    </section>
  );
}

/* ---------------- Marquee: a type specimen of the course ---------------- */

function Marquee() {
  const ref = useRef(null);
  const { allWords, lang, dir, id } = useLandingCourse();
  const rows = useMemo(() => {
    const words = shuffle(allWords);
    return [words.slice(0, 16), words.slice(16, 32)];
  }, [allWords]);

  useGSAP(
    () => {
      if (reducedMotion()) return;
      const tweens = gsap.utils.toArray('.marquee__track').map((track, r) =>
        gsap.fromTo(track, { xPercent: r ? -50 : 0 }, { xPercent: r ? 0 : -50, duration: 60, ease: 'none', repeat: -1 }),
      );
      ScrollTrigger.create({
        trigger: ref.current,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          const boost = gsap.utils.clamp(-5, 5, self.getVelocity() / 300);
          tweens.forEach((t) => gsap.to(t, { timeScale: 1 + Math.abs(boost), duration: 0.2, overwrite: true }));
          gsap.to(tweens, { timeScale: 1, duration: 1.2, delay: 0.2, overwrite: false });
        },
      });
    },
    { scope: ref, dependencies: [id] },
  );

  return (
    <section className="marquee" ref={ref} aria-label={t('Sample words from the course')}>
      {rows.map((row, r) => (
        <div className="marquee__row" key={r}>
          <div className="marquee__track">
            {[...row, ...row].map((w, k) => (
              <span className="marquee__item" key={k} aria-hidden={k >= row.length}>
                <span className="ko" lang={lang} dir={dir}>{w.term}</span>
                <small>{meaningOf(w)}</small>
              </span>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

/* ---------------- Scene ---------------- */

function Scene() {
  const ref = useRef(null);
  const { days, scene, id } = useLandingCourse();
  const withCovers = days.filter((d) => d.cover).length;
  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap
        .timeline({ scrollTrigger: { trigger: ref.current, start: 'top 85%', end: 'top 10%', scrub: 0.8 } })
        .fromTo('.scene__frame', { clipPath: 'inset(8% 6% 8% 6% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none' }, 0)
        .fromTo('.scene__frame img', { scale: 1.15 }, { scale: 1, ease: 'none' }, 0);
    },
    { scope: ref, dependencies: [id] },
  );
  if (!scene) return null;
  return (
    <section className="scene" ref={ref} aria-labelledby="scene-title">
      <div className="scene__frame">
        <img
          src={asset(scene.src)}
          alt={scene.alt}
          loading="lazy"
          width="1600"
          height="1000"
        />
      </div>
      <div className="scene__copy wrap">
        <p className="eyebrow">{t('Every day is a scene')}</p>
        <RevealText as="h2" className="h2" id="scene-title">{t('Words for the street you will actually walk down.')}</RevealText>
        <p className="lede">{t('Each day is drawn from a place in daily life: {places}. {n} of {total} days are illustrated.', { places: scene.places, n: withCovers, total: days.length })}</p>
      </div>
    </section>
  );
}

/* ---------------- Lesson path (pinned scene) ---------------- */

const STEPS = [
  { mode: 'flashcards', body: () => t('See the word, say it out loud, flip to check. Mark it known or not yet.') },
  { mode: 'choice', body: () => t('Pick the meaning out of four. Then flip direction, English to the new language.') },
  { mode: 'typing', body: () => t('Type the meaning from memory. Small slips are flagged, not failed.') },
  { mode: 'listening', body: () => t('Hear the word and choose what it means, without seeing it written.') },
];

function Path() {
  const ref = useRef(null);
  const { days, lang, dir, id } = useLandingCourse();
  const demo = days[0].words;
  const typed = meaningOf(demo[0]).split(',')[0];

  useGSAP(
    () => {
      if (reducedMotion()) return;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 960px)', () => {
        const panes = gsap.utils.toArray('.path__pane');
        const steps = gsap.utils.toArray('.path__step');
        gsap.set(panes.slice(1), { yPercent: 105, rotate: 3 });
        steps.forEach((el, i) => (el.dataset.active = i === 0));
        const unmark = () => steps.forEach((el) => delete el.dataset.active);
        const tl = gsap.timeline({
          defaults: { ease: 'power2.inOut', duration: 1 },
          scrollTrigger: { trigger: ref.current, start: 'top top', end: '+=280%', pin: true, scrub: 0.8 },
        });
        tl.to('.path__bar span', { scaleY: 1, ease: 'none', duration: 3.6 }, 0);
        tl.to('.flash-demo__card', { rotateY: 180, duration: 0.6 }, 0.15);
        panes.slice(1).forEach((pane, k) => {
          const at = k + 0.7;
          tl.to(pane, { yPercent: 0, rotate: 0 }, at)
            .to(panes[k], { scale: 0.9, opacity: 0, yPercent: -5 }, at)
            .call(() => steps.forEach((el, i) => (el.dataset.active = i === k)), null, at - 0.01)
            .call(() => steps.forEach((el, i) => (el.dataset.active = i === k + 1)), null, at + 0.01);
        });
        tl.to('.choice-demo__opt--right', { backgroundColor: 'var(--good-soft)', boxShadow: 'inset 0 0 0 2px var(--good)', duration: 0.3 }, 1.9);
        tl.fromTo('.typing-demo__typed', { width: '0ch' }, { width: `${typed.length}ch`, ease: `steps(${typed.length})`, duration: 0.6 }, 2.1);
        tl.from('.typing-demo__ok', { scale: 0, duration: 0.25 }, 2.7);
        return unmark;
      });
    },
    { scope: ref, dependencies: [id] },
  );

  return (
    <section className="path" ref={ref} aria-labelledby="path-title">
      <div className="wrap path__inner">
        <div>
          <p className="eyebrow">{t('How a day works')}</p>
          <h2 className="h2" id="path-title">{t('Four short steps, about ten minutes.')}</h2>
          <div className="path__list">
            <div className="path__bar" aria-hidden="true"><span /></div>
            <ol>
              {STEPS.map((s, k) => (
                <li className="path__step" key={s.mode}>
                  <span className="path__num num">{pad(k + 1)}</span>
                  <div>
                    <h3 className="h3">{modeStep(s.mode)} <span className="muted">· {modeTitle(s.mode)}</span></h3>
                    <p>{s.body()}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="path__stage" aria-hidden="true">
          {days[0].cover && <img className="path__art" src={asset(days[0].cover)} alt="" loading="lazy" />}
          <div className="path__pane">
            <div className="flash-demo">
              <div className="flash-demo__card">
                <div className="flash-demo__face"><span className="ko" lang={lang} dir={dir}>{demo[0].term}</span><small>{dayName(1)} · {t('{n} of {total}', { n: 1, total: 10 })}</small></div>
                <div className="flash-demo__face flash-demo__face--back"><span>{meaningOf(demo[0])}</span><small>{demo[0].romanization}</small></div>
              </div>
            </div>
          </div>
          <div className="path__pane">
            <div className="choice-demo">
              <p className="ko" lang={lang} dir={dir}>{demo[4].term}</p>
              <ul>
                {[demo[4], demo[2], demo[6], demo[8]].map(meaningOf).map((o, k) => (
                  <li key={o} className={`choice-demo__opt ${k === 0 ? 'choice-demo__opt--right' : ''}`}>
                    <kbd>{k + 1}</kbd>{o}{k === 0 && <Check />}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="path__pane">
            <div className="typing-demo">
              <p className="ko" lang={lang} dir={dir}>{demo[0].term}</p>
              <div className="typing-demo__field">
                <span className="typing-demo__typed">{typed}</span>
                <span className="typing-demo__ok"><Check /></span>
              </div>
              <small>{t('Type the meaning, press Enter')}</small>
            </div>
          </div>
          <div className="path__pane">
            <div className="listen-demo">
              <span className="listen-demo__play"><Speaker width={36} height={36} /></span>
              <div className="listen-demo__wave">{Array.from({ length: 24 }, (_, k) => <i key={k} style={{ animationDelay: `${(k % 8) * 0.09}s` }} />)}</div>
              <small>{t('What did you hear?')}</small>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Course preview ---------------- */

const RANGE = { ko: () => t('from dinner plans to job interviews'), ar: () => t('from greetings to celebrations') };

function CoursePreview() {
  const course = useLandingCourse();
  const { days, lang, dir } = course;
  const covered = days.filter((d) => d.cover);
  const picks = (covered.length >= 6 ? covered : days).slice(0, 6);
  return (
    <section className="preview wrap" aria-labelledby="preview-title">
      <div className="section-head">
        <div>
          <p className="eyebrow">{t('The course')}</p>
          <h2 className="h2" id="preview-title">{t('{n} themed days, {range}.', { n: days.length, range: RANGE[course.id]() })}</h2>
        </div>
        <TLink className="btn btn--ghost" to={course.path('/course')}>{t('See all {n} days', { n: days.length })} <ArrowRight /></TLink>
      </div>
      <RevealGroup as="ul" className="preview__grid" stagger={0.07}>
        {picks.map((d) => (
          <li key={d.id}>
            <TLink className="preview__card" to={course.path(`/day/${d.number}`)} native={d.titleNative} en={dayName(d.number)}>
              <span className="preview__img">
                {d.cover ? (
                  <img src={asset(d.cover)} alt="" loading="lazy" width="1600" height="1000" />
                ) : (
                  <span className="preview__glyph ko" lang={lang} dir={dir} aria-hidden="true">{d.titleNative}</span>
                )}
              </span>
              <span className="preview__meta">
                <span className="badge">{dayName(d.number)}</span>
                <span className="ko preview__ko" lang={lang} dir={dir}>{d.titleNative}</span>
                <span className="muted">{titleOf(d)}</span>
              </span>
            </TLink>
          </li>
        ))}
      </RevealGroup>
    </section>
  );
}

/* ---------------- Review explainer ---------------- */

function Review() {
  const course = useLandingCourse();
  return (
    <section className="review-band" aria-labelledby="review-title">
      <div className="wrap review-band__grid">
        <div>
          <p className="eyebrow eyebrow--light">
            {t('Spaced review')} · <span lang={course.lang} dir={course.dir}>{course.reviewNative}</span>
          </p>
          <RevealText as="h2" className="h2" id="review-title">{t('Missed words come back right before you forget them.')}</RevealText>
          <p className="lede">{t('A missed word is ready to review immediately. Each time you recall a word when it’s due, its next review moves farther out, up to 16 days. Practicing early keeps its review date.')}</p>
          <TLink className="btn btn--lg btn--accent" to={course.path('/day/1')} native={course.days[0].titleNative} en={dayName(1)}>{t('Start {day}', { day: dayName(1) })} <ArrowRight /></TLink>
        </div>
        <RevealGroup as="ol" className="boxes">
          {[
            [t('Missed'), t('now')],
            [t('First correct answer'), t('in 1 day')],
            [t('First successful review'), t('in 3 days')],
            [t('Second successful review'), t('in 7 days')],
            [t('Third successful review'), t('in 16 days')],
          ].map(([a, b], k) => (
            <li key={a}>
              <span className="boxes__n num">{k + 1}</span>
              <b>{a}</b>
              <span>{t('comes back {when}', { when: b })}</span>
            </li>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
