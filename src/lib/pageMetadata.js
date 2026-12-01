import { MODE_TITLES } from './stats.js';
import { BRAND } from '../data/brand.js';
import topikCatalog from '../data/ko/topik/catalog.json' with { type: 'json' };

export const SITE = 'https://khurshidbekurazaliev.github.io/inkday';
export const NAME = BRAND;
const website = { '@context': 'https://schema.org', '@type': 'WebSite', name: NAME, url: SITE + '/', inLanguage: 'en' };
const COURSE_NAMES = { ko: 'Korean', ar: 'Arabic' };
const pad = (n) => String(n).padStart(2, '0');

const words = (days) => days.reduce((n, day) => n + day.words.length, 0);

function courseLd(id, days, url) {
  const name = COURSE_NAMES[id];
  return {
    '@context': 'https://schema.org', '@type': 'Course', name: `${name} vocabulary: ten words a day`,
    description: `${words(days)} ${name} words in ${days.length} daily sets of 10, with audio, four practice modes and spaced review.`,
    url, inLanguage: 'en', teaches: `${name} vocabulary`, isAccessibleForFree: true,
    provider: { '@type': 'Organization', name: NAME, url: SITE + '/' },
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT10M' },
  };
}

/**
 * Title, description, canonical URL, preview image and structured data for a route.
 * `courses` is `{ ko: { days }, ar: { days } }`, so the static page builder can pass plain JSON.
 * Used by both the static page builder and React after client-side navigation.
 */
export function pageMetadata(pathname, courses, returning = false) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const lowerPath = path.toLowerCase();
  const id = lowerPath === '/ar' || lowerPath.startsWith('/ar/') ? 'ar' : 'ko';
  const base = id === 'ar' ? '/ar' : '';
  const rest = lowerPath.slice(base.length) || '/';
  const { days } = courses[id];
  const name = COURSE_NAMES[id];
  const route = (title, description, extras = {}) => ({
    title, description, url: SITE + lowerPath, image: SITE + '/og' + base + '/home.jpg', ...extras,
  });

  if (rest === '/') {
    if (returning) return route(`Today · ${name} | ${NAME}`, `Your ${name} lesson, review and streak for today.`, { url: SITE + (base || '/') });
    if (id === 'ar') {
      return route(`Learn Arabic words, ten a day | ${NAME}`, `${words(days)} Arabic words in ${days.length} daily sets of 10, with audio, flashcards, multiple choice, typing and listening practice, and spaced review of the words you miss.`, {
        jsonLd: [website, courseLd('ar', days, SITE + '/ar')],
      });
    }
    const both = words(courses.ko.days) + words(courses.ar.days);
    return route(`${NAME}: learn Korean and Arabic words, ten a day`, `${both} Korean and Arabic words in daily sets of 10, with audio, flashcards, multiple choice, typing and listening practice, and spaced review of the words you miss.`, {
      url: SITE + '/',
      jsonLd: [website, courseLd('ko', courses.ko.days, SITE + '/'), courseLd('ar', courses.ar.days, SITE + '/ar')],
    });
  }
  if (rest === '/course') return route(`${name} course: all ${days.length} days | ${NAME}`, `All ${days.length} days of the ${name} course, ${words(days)} words in themed sets of ten.`);

  const match = /^\/day\/([^/]+)(?:\/practice\/([^/]+))?$/.exec(rest);
  const day = match && days.find((d) => d.number === Number(match[1]));
  if (day && (!match[2] || Object.hasOwn(MODE_TITLES, match[2]))) {
    const number = pad(day.number);
    // Arabic sharing cards arrive with task B3; until then Arabic days use the site card.
    const image = `${SITE}/og${base}/day${number}.jpg`;
    const url = `${SITE}${base}/day/${day.number}`;
    if (match[2]) return route(`${MODE_TITLES[match[2]]}: Day ${number} ${day.title} · ${name} | ${NAME}`, `Practice the ${name} ${day.title} words.`, { image, noindex: true, url: `${url}/practice/${match[2]}` });
    const title = `Day ${number}: ${day.title} · ${name}`;
    const examples = day.words.slice(0, 4).map((w) => `${w.term} (${w.english.split(/[,;]/)[0]})`).join(', ');
    return route(`${title} | ${NAME}`, `Learn ${day.words.length} ${name} words about ${day.title.toLowerCase()}: ${examples} and more, with audio and four practice modes.`, {
      url, image, jsonLd: [website, {
        '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: title, url, inLanguage: [id, 'en'],
        hasDefinedTerm: day.words.map((w) => ({ '@type': 'DefinedTerm', name: w.term, alternateName: w.romanization, description: w.english, inLanguage: id })),
      }],
    });
  }
  switch (rest) {
    case '/review': return route(`${name} review | ${NAME}`, `Spaced review of the ${name} words you have practiced, scheduled so each one comes back just before you forget it.`);
    case '/letters': return route(id === 'ar' ? `The Arabic alphabet | ${NAME}` : `Hangul letters | ${NAME}`, id === 'ar'
      ? 'All 28 Arabic letters with their sounds, the forms they take inside a word, and the short vowel marks, with audio.'
      : 'The 24 basic Hangul letters with their sounds and how they stack into syllable blocks, with audio.');
    case '/progress': return route(`${name} progress | ${NAME}`, 'Your learning progress, stored in this browser.', { noindex: true });
    case '/welcome': return route(`Sign in | ${NAME}`, 'Choose a name, a language and a daily goal. Your profile stays on this device.', { noindex: true });
  }
  if (id === 'ko' && (rest === '/topik' || rest.startsWith('/topik/'))) return topikMetadata(rest, route);
  if (id === 'ko' && rest === '/install') {
    return route(`Install the app | ${NAME}`, `Install ${NAME} on your phone, tablet or computer. It opens in its own window and works offline for the pages you have opened.`);
  }
  if (id === 'ko') {
    switch (rest) {
      case '/privacy': return route(`Privacy | ${NAME}`, `What ${NAME} stores about you: only your profile and practice progress, kept in your own browser.`);
      case '/terms': return route(`Terms of use | ${NAME}`, `Terms for using ${NAME}, a free Korean and Arabic word practice site.`);
    }
  }
  return route(`Page not found | ${NAME}`, 'This page does not exist.', { noindex: true });
}

const TOPIK_LEVEL = { I: 'TOPIK I', II: 'TOPIK II' };
const TOPIK_SKILL = { listening: 'Listening', reading: 'Reading', writing: 'Writing' };
const TOPIK_PAGES = {
  '/topik': [`TOPIK preparation: lessons, mock tests and a study plan | ${NAME}`, 'Prepare for TOPIK I and II with a lesson for every listening, reading and writing question type, original practice questions with explanations, timed mock tests with an estimated level, and a study plan.'],
  '/topik/guide': [`TOPIK exam guide: format, scores, 2027 dates and fees | ${NAME}`, 'How TOPIK I and II are structured on paper and on computer, the official level cut-offs, how writing is scored, the 2027 test dates in Korea, fees, registration and which practice materials are real.'],
  '/topik/tests': [`TOPIK mock tests with scores and an estimated level | ${NAME}`, 'Timed TOPIK I and TOPIK II mock tests with an answer sheet and limited replays. Results are scaled to the official score with an estimated level and a breakdown by question type.'],
  '/topik/plan': [`TOPIK study plan from your level to your target | ${NAME}`, 'A TOPIK study plan for each step from Level 1 to Level 6: the main work, a daily routine, how often to test, and a countdown to your test date.'],
  '/topik/resources': [`TOPIK resources: past papers, free courses and practice sites | ${NAME}`, 'Where to find official TOPIK past papers, the IBT simulator, the writing guide, free King Sejong courses and the best unofficial practice sites, each labelled honestly.'],
  '/topik/wongoji': [`원고지 practice for TOPIK writing | ${NAME}`, 'Type a TOPIK Q53 or Q54 answer and see it on manuscript paper with the spacing rules applied, plus a character count with spaces.'],
};

/** Metadata for the TOPIK section (Korean course). */
function topikMetadata(rest, route) {
  const card = (page) => `${SITE}/og/topik/${page}.jpg`;
  const lesson = /^\/topik\/lesson\/([^/]+)$/.exec(rest);
  if (lesson) {
    const l = topikCatalog.lessons.find((x) => x.slug === lesson[1]);
    if (!l) return route(`Page not found | ${NAME}`, 'This page does not exist.', { noindex: true });
    const title = `${l.title}: ${TOPIK_LEVEL[l.level]} ${TOPIK_SKILL[l.skill].toLowerCase()} ${l.types}`;
    return route(`${title} | ${NAME}`, `${l.summary} The method, common traps, a worked example and original practice questions with explanations.`, {
      image: card(l.skill), jsonLd: [website, {
        '@context': 'https://schema.org', '@type': 'LearningResource', name: title, url: SITE + rest,
        description: l.summary, inLanguage: ['en', 'ko'], learningResourceType: 'Lesson', educationalLevel: TOPIK_LEVEL[l.level],
        teaches: `TOPIK ${TOPIK_SKILL[l.skill].toLowerCase()} ${l.types}`, isAccessibleForFree: true, timeRequired: `PT${l.minutes}M`,
      }],
    });
  }
  const test = /^\/topik\/test\/([^/]+)$/.exec(rest);
  if (test) {
    const t = topikCatalog.tests.find((x) => x.slug === test[1]);
    if (!t) return route(`Page not found | ${NAME}`, 'This page does not exist.', { noindex: true });
    return route(`${t.title} | ${NAME}`, t.summary, { noindex: true, image: card('tests') });
  }
  const skill = /^\/topik\/(listening|reading|writing)$/.exec(rest);
  if (skill) {
    const s = topikCatalog.skills.find((x) => x.id === skill[1]);
    return route(`TOPIK ${s.title.toLowerCase()} practice: lessons by question type | ${NAME}`, s.intro, { image: card(s.id) });
  }
  if (rest === '/topik/notebook') return route(`Wrong-answer notebook | ${NAME}`, 'TOPIK questions you missed, scheduled for re-tests.', { noindex: true, image: card('home') });
  const page = TOPIK_PAGES[rest];
  if (!page) return route(`Page not found | ${NAME}`, 'This page does not exist.', { noindex: true });
  const slug = rest.slice('/topik/'.length) || 'home';
  const extras = { image: card(slug === 'wongoji' ? 'writing' : slug) };
  if (rest === '/topik') {
    extras.jsonLd = [website, {
      '@context': 'https://schema.org', '@type': 'Course', name: 'TOPIK preparation', description: page[1], url: SITE + rest,
      inLanguage: 'en', teaches: 'TOPIK listening, reading and writing', isAccessibleForFree: true,
      provider: { '@type': 'Organization', name: NAME, url: SITE + '/' },
      hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT20M' },
    }];
  }
  return route(page[0], page[1], extras);
}

export function socialTags({ title, description, url, image }) {
  return {
    'og:type': 'website', 'og:site_name': NAME, 'og:title': title, 'og:description': description,
    'og:url': url, 'og:image': image, 'og:image:width': '1200', 'og:image:height': '630',
    'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': image,
  };
}
