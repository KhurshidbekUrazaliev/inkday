import { NavLink } from 'react-router-dom';
import { dueEntries, useTopik } from '../hooks/useTopik.js';
import '../styles/topik.css';
import { t, tc, tx } from '../i18n/index.js';

const LINKS = [
  { to: '/topik', label: () => t('Overview'), end: true },
  { to: '/topik/listening', label: () => tc('skill', 'Listening') },
  { to: '/topik/reading', label: () => tc('skill', 'Reading') },
  { to: '/topik/writing', label: () => tc('skill', 'Writing') },
  { to: '/topik/tests', label: () => t('Mock tests') },
  { to: '/topik/notebook', label: () => t('Notebook'), due: true },
  { to: '/topik/plan', label: () => t('Study plan') },
  { to: '/topik/guide', label: () => t('Exam guide') },
  { to: '/topik/resources', label: () => t('Resources') },
];

/** The TOPIK section's own navigation, under the app bar. */
export function TopikNav() {
  const state = useTopik();
  const due = dueEntries(state).length;
  return (
    <nav className="tnav" aria-label="TOPIK">
      <div className="wrap tnav__inner">
        {LINKS.map(({ to, label, end, due: showDue }) => (
          <NavLink key={to} to={to} end={end} className="tnav__link">
            {label()}
            {showDue && due > 0 && <span className="count">{due}<span className="visually-hidden"> {t('due')}</span></span>}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

/** Page wrapper: sub-navigation, then a heading block and the page body. */
export function TopikPage({ eyebrow, title, titleKo, lede, children, aside, className = '' }) {
  return (
    <>
      <TopikNav />
      <div className={`wrap topik ${className}`}>
        <header className="tpage-head">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h1 className="tpage-head__title">
              {title}
              {titleKo && <span className="tpage-head__ko ko" lang="ko">{titleKo}</span>}
            </h1>
            {lede && <p className="lede">{lede}</p>}
          </div>
          {aside}
        </header>
        {children}
      </div>
    </>
  );
}

/** The honest label every practice page carries. */
export function OriginalNote() {
  return (
    <p className="original-note">
      {tx('Original practice in the TOPIK format, not official TOPIK questions. For real released papers, use the {archive}.', { archive: <a href="https://www.topik.go.kr/TWSTDY/TWSTDY0090.do" target="_blank" rel="noopener noreferrer">{t('official past-paper archive on topik.go.kr')}</a> })}
    </p>
  );
}

/** Horizontal score scale with the official level bands. */
export function LevelScale({ format, score }) {
  const { max, thresholds } = format;
  const bands = thresholds.map((band, i) => ({ ...band, end: thresholds[i + 1]?.min ?? max }));
  return (
    <div className="scale" role="img" aria-label={`${t('{exam} levels: {bands}, out of {max}', { exam: format.name, bands: bands.map((b) => t('Level {level} from {min}', b)).join(', '), max })}${score != null ? `. ${t('Your score: {n}', { n: score })}` : ''}`}>
      <div className="scale__track">
        <span className="scale__none" style={{ width: `${(bands[0].min / max) * 100}%` }} />
        {bands.map((b) => (
          <span key={b.level} className="scale__band" data-level={b.level} style={{ width: `${((b.end - b.min) / max) * 100}%` }}>
            <b>{b.level}</b>
          </span>
        ))}
        {score != null && <span className="scale__you" style={{ left: `${Math.min(100, (score / max) * 100)}%` }}><span>{score}</span></span>}
      </div>
      <div className="scale__ticks num" aria-hidden="true">
        <span>0</span>
        {bands.map((b) => <span key={b.level} style={{ left: `${(b.min / max) * 100}%` }}>{b.min}</span>)}
        <span>{max}</span>
      </div>
    </div>
  );
}
