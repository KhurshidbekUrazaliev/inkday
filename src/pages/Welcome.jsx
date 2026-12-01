import { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from '../components/Icons.jsx';
import { Backup } from '../components/Backup.jsx';
import { TLink } from '../components/Motion.jsx';
import { COURSES, COURSE_LIST } from '../data/index.js';
import { BRAND } from '../data/brand.js';
import { GOALS, profileStore, useProfile } from '../hooks/useProfile.js';
import { useCourse } from '../hooks/useCourse.js';
import Landing from './Landing.jsx';
import { t } from '../i18n/index.js';

const GOAL_LABEL = { 10: () => t('Casual'), 20: () => t('Regular'), 30: () => t('Serious') };
const SAMPLE = { ko: '안녕하세요', ar: 'مَرْحَبًا' };

/**
 * Sign-in: a name, a language and a daily goal, saved on this device. No server, no password.
 * New visitors see this at / and /ar. Signed-in learners reach it from their avatar to edit.
 * The language follows the URL (/ar/welcome is Arabic) or, at /welcome, the saved profile.
 */
export default function Welcome() {
  const profile = useProfile();
  const navigate = useNavigate();
  const routeCourse = useCourse();
  const [name, setName] = useState(profile?.name ?? '');
  const [courseId, setCourseId] = useState(routeCourse.id);
  useEffect(() => {
    setCourseId(routeCourse.id);
  }, [routeCourse.id]);
  const [goal, setGoal] = useState(profile?.goal ?? 20);
  const [error, setError] = useState('');
  const ids = { name: useId(), error: useId() };
  const course = COURSES[courseId];

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t('Enter a name so we know what to call you.'));
      document.getElementById(ids.name)?.focus();
      return;
    }
    profileStore.save({ name, course: courseId, goal });
    navigate(course.path('/'));
  };

  const copy = (
    <div className="hero__copy signin">
      <p className="eyebrow">{BRAND}</p>
      <h1 className="display signin__title">{profile ? t('Your profile.') : t('Ten words a day, in the language you choose.')}</h1>
      <form className="signin__form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor={ids.name}>{t('Your name')}</label>
          <input
            id={ids.name}
            name="name"
            type="text"
            autoComplete="given-name"
            maxLength={40}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? ids.error : undefined}
            required
          />
          {error && (
            <p className="field__error" id={ids.error} role="alert">
              {error}
            </p>
          )}
        </div>

        <fieldset className="choice-group">
          <legend>{t('I want to learn')}</legend>
          <div className="lang-cards">
            {COURSE_LIST.map((c) => (
              <label className="lang-card" key={c.id} data-checked={c.id === courseId}>
                <input type="radio" name="course" value={c.id} checked={c.id === courseId} onChange={() => setCourseId(c.id)} />
                <span className="lang-card__native ko" lang={c.lang} dir={c.dir}>{SAMPLE[c.id]}</span>
                <span className="lang-card__name">
                  {c.name} <span className="muted" lang={c.lang}>{c.nativeName}</span>
                </span>
                <span className="muted lang-card__meta">{t('{days} days · {words} words', { days: c.days.length, words: c.allWords.length })}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="choice-group">
          <legend>{t('Daily goal')}</legend>
          <div className="goal-pick">
            {GOALS.map((g) => (
              <label key={g} data-checked={g === goal}>
                <input type="radio" name="goal" value={g} checked={g === goal} onChange={() => setGoal(g)} />
                <b>{GOAL_LABEL[g]()}</b>
                <span>{t('{n} answers', { n: g })}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <button type="submit" className="btn btn--lg btn--accent signin__submit">
          {profile ? t('Save profile') : t('Start learning {course}', { course: course.name })} <ArrowRight />
        </button>
        <p className="muted signin__note">{t('No password and no email. Your profile and progress are saved on this device only.')}</p>
      </form>
      {profile ? (
        <p className="signin__restore">
          <TLink className="link" to={`${course.path('/progress')}#backup`}>{t('Back up or restore your progress')}</TLink>
        </p>
      ) : (
        <div className="signin__restore">
          <p className="muted">{t('Moving from another phone or browser? Restore the backup file you downloaded there.')}</p>
          <Backup restoreOnly headingLevel={2} onRestored={(backup) => navigate(COURSES[backup.profile?.course ?? courseId].path('/'))} />
        </div>
      )}
    </div>
  );

  return <Landing course={course} copy={copy} />;
}
