import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { TLink } from './Motion.jsx';
import { Logo, Moon, Sun, Today, Course, Repeat, Chart, Flame, Exam } from './Icons.jsx';
import { useProgress } from '../hooks/useProgress.js';
import { useCourse } from '../hooks/useCourse.js';
import { profileStore, useProfile } from '../hooks/useProfile.js';
import { getDueWords } from '../lib/srs.js';
import { getStreak } from '../lib/streak.js';
import { COURSE_LIST, switchPath } from '../data/index.js';
import { BRAND } from '../data/brand.js';
import { UZBEK_LIVE, t } from '../i18n/index.js';
import { LocaleLink } from './LocaleSwitch.jsx';

const TABS = [
  { to: '/', label: () => t('Today'), Icon: Today, end: true },
  { to: '/course', label: () => t('Course'), Icon: Course },
  { to: '/review', label: () => t('Review'), Icon: Repeat, due: true },
  { to: '/progress', label: () => t('Progress'), Icon: Chart },
  { to: '/topik', label: () => 'TOPIK', Icon: Exam, only: 'ko' },
];

/** Korean | Arabic switch. Moves to the same page in the other course and remembers the choice. */
export function LanguageSwitch({ className = '' }) {
  const course = useCourse();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label={t('Course language')}>
      {COURSE_LIST.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={c.id === course.id}
          onClick={() => {
            if (c.id === course.id) return;
            profileStore.setCourse(c.id);
            navigate(switchPath(pathname, c));
          }}
        >
          <span lang={c.lang}>{c.nativeName}</span>
          <span className="visually-hidden"> ({c.name})</span>
        </button>
      ))}
    </div>
  );
}

export function Header({ theme, onToggleTheme }) {
  const progress = useProgress();
  const course = useCourse();
  const profile = useProfile();
  const due = getDueWords(progress, course.allWords).length;
  const { current, practicedToday } = getStreak(progress);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const links = (cls) =>
    TABS.filter((t) => !t.only || t.only === course.id).map(({ to, label, Icon, end, due: showDue }) => (
      <NavLink key={to} to={course.path(to)} end={end}>
        {cls === 'tab' && <Icon />}
        <span>{label()}</span>
        {showDue && due > 0 && (
          <span className="count">
            {due > 99 ? '99+' : due}
            <span className="visually-hidden"> {t('due')}</span>
          </span>
        )}
      </NavLink>
    ));

  return (
    <>
      <header className="appbar" data-scrolled={scrolled}>
        <div className="wrap appbar__inner">
          <TLink to={course.path('/')} native={course.nativeName} en="Today" className="brand">
            <Logo className="brand__mark" />
            <span className="brand__name">
              {BRAND}
              <span className="brand__sub">{course.name}</span>
            </span>
          </TLink>
          <nav className="appnav" aria-label={t('Main')}>{links('nav')}</nav>
          <div className="appbar__end">
            <LanguageSwitch />
            {progress.activity.length > 0 && (
              <NavLink to={course.path('/progress')} className="streak" data-on={practicedToday} aria-label={t('{n}-day streak', { n: current })}>
                <Flame />
                <span className="num">{current}</span>
              </NavLink>
            )}
            {profile && (
              <TLink to={course.path('/welcome')} className="avatar" title={t('{name}: edit profile', { name: profile.name })}>
                <span aria-hidden="true">{[...profile.name.trim()][0]?.toUpperCase() ?? '?'}</span>
                <span className="visually-hidden">{t('Profile: {name}', { name: profile.name })}</span>
              </TLink>
            )}
            {UZBEK_LIVE && <LocaleLink />}
            <button
              type="button"
              className="icon-btn icon-btn--plain"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? t('Switch to light theme') : t('Switch to dark theme')}
            >
              {theme === 'dark' ? <Sun width={18} height={18} /> : <Moon width={18} height={18} />}
            </button>
          </div>
        </div>
      </header>
      <nav className="tabbar" aria-label={t('Main')}>{links('tab')}</nav>
    </>
  );
}
