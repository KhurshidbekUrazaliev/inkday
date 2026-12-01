import { useParams } from 'react-router-dom';
import { Session } from '../components/Session.jsx';
import { useCourse } from '../hooks/useCourse.js';
import { MODE_ORDER, MODE_TITLES, modeTitle } from '../lib/stats.js';
import { dayName, t, titleOf } from '../i18n/index.js';
import NotFound from './NotFound.jsx';

export default function Practice() {
  const { n, mode } = useParams();
  const course = useCourse();
  const day = course.getDay(n);
  if (!day || !Object.hasOwn(MODE_TITLES, mode)) return <NotFound />;

  // After a round, suggest the next step of the lesson, then the next day.
  const step = MODE_ORDER.indexOf(mode);
  const nextDay = course.getDay(day.number + 1);
  const next =
    step >= 0 && step < MODE_ORDER.length - 1
      ? { to: course.path(`/day/${day.number}/practice/${MODE_ORDER[step + 1]}`), label: t('Next: {step}', { step: modeTitle(MODE_ORDER[step + 1]) }), native: day.titleNative }
      : nextDay
        ? { to: course.path(`/day/${nextDay.number}`), label: t('Next: {step}', { step: dayName(nextDay.number) }), native: nextDay.titleNative }
        : { to: course.path('/review'), label: t('Review due words'), native: course.reviewNative };

  return (
    <Session
      key={`${day.id}-${mode}`}
      words={day.words}
      mode={mode}
      dayId={day.id}
      title={`${dayName(day.number)} · ${titleOf(day)}`}
      exitTo={course.path(`/day/${day.number}`)}
      exitLabel={t('Back to {day}', { day: dayName(day.number) })}
      next={next}
    />
  );
}
