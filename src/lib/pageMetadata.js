import topikCatalog from '../data/ko/topik/catalog.json' with { type: 'json' };
import { courseMetadata, NAME, SITE, website } from './courseMetadata.js';
export { NAME, SITE, socialTags } from './courseMetadata.js';

// The static builder uses this for all paths. The browser loads it with the TOPIK routes.
export function pageMetadata(pathname, courses, returning = false) {
  return courseMetadata(pathname, courses, returning, topikMetadata);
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
