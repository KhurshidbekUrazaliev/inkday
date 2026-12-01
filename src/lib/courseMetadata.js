import { modeTitle, MODE_TITLES } from './stats.js';
import { BRAND } from '../data/brand.js';
import { dayName, LOCALE_LIST, localeInfo, localePath, meaningOf, t, tc, titleOf, UZBEK_LIVE } from '../i18n/index.js';

export const SITE = 'https://khurshidbekurazaliev.github.io/inkday';
export const NAME = BRAND;
/** A full address for an app path in the current interface language: '/topik' -> .../uz/topik. */
export const pageUrl = (path, id) => SITE + (localePath(path, id) === '/' ? '/' : localePath(path, id));
/** A sharing card: Uzbek pages use the Uzbek set under /og/uz, which mirrors the English one. */
export const ogImage = (file) => `${SITE}/og${localeInfo().id === 'uz' ? '/uz' : ''}/${file}`;
export const website = () => ({ '@context': 'https://schema.org', '@type': 'WebSite', name: NAME, url: pageUrl('/'), inLanguage: localeInfo().id });
const COURSE_NAMES = { ko: 'Korean', ar: 'Arabic' };
// "Korean" as a course name ("Koreys tili") and as an adjective ("koreyscha soʻzlar").
const course = (id) => t(COURSE_NAMES[id]);
const adjective = (id) => (id === 'ar' ? tc('adj', 'Arabic') : tc('adj', 'Korean'));

const words = (days) => days.reduce((n, day) => n + day.words.length, 0);

function courseLd(id, days, url) {
  return {
    '@context': 'https://schema.org', '@type': 'Course', name: t('{course} vocabulary: ten words a day', { course: course(id) }),
    description: t('{words} {lang} words in {days} daily sets of 10, with audio, four practice modes and spaced review.', { words: words(days), lang: adjective(id), days: days.length }),
    url, inLanguage: localeInfo().id, teaches: t('{course} vocabulary', { course: course(id) }), isAccessibleForFree: true,
    provider: { '@type': 'Organization', name: NAME, url: SITE + '/' },
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT10M' },
  };
}

/**
 * Title, description, canonical URL, preview image and structured data for a route.
 * `pathname` is the app path without the language prefix; the interface language is the current
 * one (see src/i18n). `courses` is `{ ko: { days }, ar: { days } }`, so the static page builder
 * can pass plain JSON. Used by both the static page builder and React after client-side navigation.
 */
export function courseMetadata(pathname, courses, returning = false, sectionMetadata) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const lowerPath = path.toLowerCase();
  const id = lowerPath === '/ar' || lowerPath.startsWith('/ar/') ? 'ar' : 'ko';
  const base = id === 'ar' ? '/ar' : '';
  const rest = lowerPath.slice(base.length) || '/';
  const { days } = courses[id];
  const name = course(id);
  const lang = adjective(id);
  const route = (title, description, extras = {}) => {
    const appPath = extras.path ?? lowerPath;
    return { title, description, path: appPath, url: pageUrl(appPath), image: ogImage(`${base.slice(1)}${base ? '/' : ''}home.jpg`), ...extras };
  };
  const notFound = () => route(`${t('Page not found')} | ${NAME}`, t('This page does not exist.'), { noindex: true });

  if (rest === '/') {
    if (returning) return route(`${t('Today · {course}', { course: name })} | ${NAME}`, t('Your {lang} lesson, review and streak for today.', { lang }), { path: base || '/' });
    if (id === 'ar') {
      return route(`${t('Learn Arabic words, ten a day')} | ${NAME}`, t('{words} Arabic words in {days} daily sets of 10, with audio, flashcards, multiple choice, typing and listening practice, and spaced review of the words you miss.', { words: words(days), days: days.length }), {
        jsonLd: [website(), courseLd('ar', days, pageUrl('/ar'))],
      });
    }
    const both = words(courses.ko.days) + words(courses.ar.days);
    return route(t('{site}: learn Korean and Arabic words, ten a day', { site: NAME }), t('{words} Korean and Arabic words in daily sets of 10, with audio, flashcards, multiple choice, typing and listening practice, and spaced review of the words you miss.', { words: both }), {
      path: '/',
      jsonLd: [website(), courseLd('ko', courses.ko.days, pageUrl('/')), courseLd('ar', courses.ar.days, pageUrl('/ar'))],
    });
  }
  if (rest === '/course') {
    return route(`${t('{course} course: all {n} days', { course: name, n: days.length })} | ${NAME}`, t('All {n} days of the {course} course, {words} words in themed sets of ten.', { n: days.length, course: name, words: words(days) }));
  }

  const match = /^\/day\/([^/]+)(?:\/practice\/([^/]+))?$/.exec(rest);
  const day = match && days.find((d) => d.number === Number(match[1]));
  if (day && (!match[2] || Object.hasOwn(MODE_TITLES, match[2]))) {
    const topic = titleOf(day);
    const image = ogImage(`${base.slice(1)}${base ? '/' : ''}day${String(day.number).padStart(2, '0')}.jpg`);
    const dayPath = `${base}/day/${day.number}`;
    if (match[2]) {
      return route(`${modeTitle(match[2])}: ${dayName(day.number)} ${topic} · ${name} | ${NAME}`, t('Practice the {lang} {topic} words.', { lang, topic }), { image, noindex: true, path: `${dayPath}/practice/${match[2]}` });
    }
    const title = `${dayName(day.number)}: ${topic} · ${name}`;
    const examples = day.words.slice(0, 4).map((w) => `${w.term} (${meaningOf(w).split(/[,;]/)[0]})`).join(', ');
    const url = pageUrl(dayPath);
    return route(`${title} | ${NAME}`, t('Learn {count} {lang} words about {topic}: {examples} and more, with audio and four practice modes.', { count: day.words.length, lang, topic: topic.toLowerCase(), title: topic, examples }), {
      path: dayPath, image, jsonLd: [website(), {
        '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: title, url, inLanguage: [id, localeInfo().id],
        hasDefinedTerm: day.words.map((w) => ({ '@type': 'DefinedTerm', name: w.term, alternateName: w.romanization, description: meaningOf(w), inLanguage: id })),
      }],
    });
  }
  switch (rest) {
    case '/review': return route(`${t('{course} review', { course: name })} | ${NAME}`, t('Spaced review of the {lang} words you have practiced, scheduled so each one comes back just before you forget it.', { lang }));
    case '/letters': return route(`${id === 'ar' ? t('The Arabic alphabet') : t('Hangul letters')} | ${NAME}`, id === 'ar'
      ? t('All 28 Arabic letters with their sounds, the forms they take inside a word, and the short vowel marks, with audio.')
      : t('The 24 basic Hangul letters with their sounds and how they stack into syllable blocks, with audio.'));
    case '/progress': return route(`${t('{course} progress', { course: name })} | ${NAME}`, t('Your learning progress, stored in this browser.'), { noindex: true });
    case '/welcome': return route(`${t('Sign in')} | ${NAME}`, t('Choose a name, a language and a daily goal. Your profile stays on this device.'), { noindex: true });
  }
  if (sectionMetadata && id === 'ko' && (rest === '/topik' || rest.startsWith('/topik/'))) return sectionMetadata(rest, route, notFound);
  if (id === 'ko') {
    switch (rest) {
      case '/install': return route(`${t('Install the app')} | ${NAME}`, t('Install {site} on your phone, tablet or computer. It opens in its own window and works offline for the pages you have opened.', { site: NAME }));
      case '/privacy': return route(`${t('Privacy')} | ${NAME}`, t('What {site} stores about you: only your profile and practice progress, kept in your own browser.', { site: NAME }));
      case '/terms': return route(`${t('Terms of use')} | ${NAME}`, t('Terms for using {site}, a free Korean and Arabic word practice site.', { site: NAME }));
    }
  }
  return notFound();
}

/** The same page in every interface language, for hreflang links. English is the default. */
export function alternates(info) {
  if (info.noindex || !UZBEK_LIVE) return [];
  return [...LOCALE_LIST.map((l) => [l.id, pageUrl(info.path, l.id)]), ['x-default', pageUrl(info.path, 'en')]];
}

export function socialTags({ title, description, url, image }) {
  const { og } = localeInfo();
  return {
    'og:type': 'website', 'og:site_name': NAME, 'og:locale': og,
    ...(UZBEK_LIVE && { 'og:locale:alternate': LOCALE_LIST.find((l) => l.og !== og).og }),
    'og:title': title, 'og:description': description,
    'og:url': url, 'og:image': image, 'og:image:width': '1200', 'og:image:height': '630',
    'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': image,
  };
}
