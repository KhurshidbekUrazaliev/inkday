import catalogEn from '../data/ko/topik/catalog.json' with { type: 'json' };
import catalogUz from '../data/ko/topik/uz/catalog.json' with { type: 'json' };
import { locale, localeInfo, t, tc } from '../i18n/index.js';
import { overlay } from '../i18n/overlay.js';
import { courseMetadata, NAME, ogImage, pageUrl, SITE, website } from './courseMetadata.js';
export { alternates, NAME, pageUrl, SITE, socialTags } from './courseMetadata.js';

// The static builder uses this for all paths. The browser loads it with the TOPIK routes.
export function pageMetadata(pathname, courses, returning = false) {
  return courseMetadata(pathname, courses, returning, topikMetadata);
}

// The static builder switches language between pages, so the catalog is picked per call.
const CATALOGS = { en: catalogEn, uz: overlay(catalogEn, catalogUz) };
const catalog = () => CATALOGS[locale()] ?? catalogEn;
const TOPIK_LEVEL = { I: 'TOPIK I', II: 'TOPIK II' };
const SKILL = { listening: 'Listening', reading: 'Reading', writing: 'Writing' };
const skillName = (id) => tc('skill', SKILL[id]).toLowerCase();
const TOPIK_PAGES = () => ({
  '/topik': [t('TOPIK preparation: lessons, mock tests and a study plan'), t('Prepare for TOPIK I and II with a lesson for every listening, reading and writing question type, original practice questions with explanations, timed mock tests with an estimated level, and a study plan.')],
  '/topik/guide': [t('TOPIK exam guide: format, scores, 2027 dates and fees'), t('How TOPIK I and II are structured on paper and on computer, the official level cut-offs, how writing is scored, the 2027 test dates in Korea, fees, registration and which practice materials are real.')],
  '/topik/tests': [t('TOPIK mock tests with scores and an estimated level'), t('Timed TOPIK I and TOPIK II mock tests with an answer sheet and limited replays. Results are scaled to the official score with an estimated level and a breakdown by question type.')],
  '/topik/plan': [t('TOPIK study plan from your level to your target'), t('A TOPIK study plan for each step from Level 1 to Level 6: the main work, a daily routine, how often to test, and a countdown to your test date.')],
  '/topik/resources': [t('TOPIK resources: past papers, free courses and practice sites'), t('Where to find official TOPIK past papers, the IBT simulator, the writing guide, free King Sejong courses and the best unofficial practice sites, each labelled honestly.')],
  '/topik/wongoji': [t('원고지 practice for TOPIK writing'), t('Type a TOPIK Q53 or Q54 answer and see it on manuscript paper with the spacing rules applied, plus a character count with spaces.')],
});

/** Metadata for the TOPIK section (Korean course). */
function topikMetadata(rest, route, notFound) {
  const card = (page) => ogImage(`topik/${page}.jpg`);
  const lesson = /^\/topik\/lesson\/([^/]+)$/.exec(rest);
  if (lesson) {
    const l = catalog().lessons.find((x) => x.slug === lesson[1]);
    if (!l) return notFound();
    const title = t('{lesson}: {level} {skill} {types}', { lesson: l.title, level: TOPIK_LEVEL[l.level], skill: skillName(l.skill), types: l.types });
    return route(`${title} | ${NAME}`, t('{summary} The method, common traps, a worked example and original practice questions with explanations.', { summary: l.summary }), {
      image: card(l.skill), jsonLd: [website(), {
        '@context': 'https://schema.org', '@type': 'LearningResource', name: title, url: pageUrl(rest),
        description: l.summary, inLanguage: [localeInfo().id, 'ko'], learningResourceType: 'Lesson', educationalLevel: TOPIK_LEVEL[l.level],
        teaches: t('TOPIK {skill} {types}', { skill: skillName(l.skill), types: l.types }), isAccessibleForFree: true, timeRequired: `PT${l.minutes}M`,
      }],
    });
  }
  const test = /^\/topik\/test\/([^/]+)$/.exec(rest);
  if (test) {
    const found = catalog().tests.find((x) => x.slug === test[1]);
    if (!found) return notFound();
    return route(`${found.title} | ${NAME}`, found.summary, { noindex: true, image: card('tests') });
  }
  const skill = /^\/topik\/(listening|reading|writing)$/.exec(rest);
  if (skill) {
    const s = catalog().skills.find((x) => x.id === skill[1]);
    return route(`${t('TOPIK {skill} practice: lessons by question type', { skill: s.title.toLowerCase() })} | ${NAME}`, s.intro, { image: card(s.id) });
  }
  if (rest === '/topik/notebook') return route(`${t('Wrong-answer notebook')} | ${NAME}`, t('TOPIK questions you missed, scheduled for re-tests.'), { noindex: true, image: card('home') });
  const page = TOPIK_PAGES()[rest];
  if (!page) return notFound();
  const slug = rest.slice('/topik/'.length) || 'home';
  const extras = { image: card(slug === 'wongoji' ? 'writing' : slug) };
  if (rest === '/topik') {
    extras.jsonLd = [website(), {
      '@context': 'https://schema.org', '@type': 'Course', name: t('TOPIK preparation'), description: page[1], url: pageUrl(rest),
      inLanguage: localeInfo().id, teaches: t('TOPIK listening, reading and writing'), isAccessibleForFree: true,
      provider: { '@type': 'Organization', name: NAME, url: SITE + '/' },
      hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT20M' },
    }];
  }
  return route(`${page[0]} | ${NAME}`, page[1], extras);
}
