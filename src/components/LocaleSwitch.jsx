import { useLocation } from 'react-router-dom';
import { LOCALE_LIST, LOCALES, locale, localeHref, rememberLocale, t } from '../i18n/index.js';

// Each interface language has its own addresses (/uz/...), so switching is a real link to the
// same page in the other language, not a setting that changes the text in place.

/** The header link to the other language: "UZ" on English pages, "EN" on Uzbek ones. */
export function LocaleLink() {
  const { pathname, search, hash } = useLocation();
  const other = locale() === 'uz' ? LOCALES.en : LOCALES.uz;
  return (
    <a
      className="icon-btn icon-btn--plain locale-link"
      href={localeHref(pathname, other.id, { search, hash })}
      hrefLang={other.id}
      lang={other.id}
      // The spoken name starts with the visible letters, so voice control can say "click UZ".
      aria-label={`${other.id.toUpperCase()}, ${other.native}`}
      title={other.native}
      onClick={() => rememberLocale(other.id)}
    >
      <span aria-hidden="true">{other.id.toUpperCase()}</span>
    </a>
  );
}

/** Both languages by name, for the footer and the profile page. */
export function LocaleSwitch({ className = '' }) {
  const { pathname, search, hash } = useLocation();
  const current = locale();
  return (
    <ul className={`locale-switch ${className}`} aria-label={t('Interface language')}>
      {LOCALE_LIST.map((l) => (
        <li key={l.id}>
          {l.id === current ? (
            <span aria-current="true" lang={l.id}>{l.native}</span>
          ) : (
            <a href={localeHref(pathname, l.id, { search, hash })} hrefLang={l.id} lang={l.id} onClick={() => rememberLocale(l.id)}>
              {l.native}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
