import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COURSES } from '../../data/index.js';
import catalog from '../../data/ko/topik/catalog.json';
import { pageMetadata, SITE, socialTags } from '../pageMetadata.js';

function expectCard(route, file) {
  const tags = socialTags(pageMetadata(route, COURSES));
  expect(tags['og:image'], route).toBe(SITE + file);
  expect(tags['twitter:image'], route).toBe(tags['og:image']);
  const { size } = statSync(new URL('../../../public' + file, import.meta.url));
  expect(size, file).toBeGreaterThan(0);
  expect(size, file).toBeLessThan(60000);
}

describe.each(Object.values(COURSES))('$name sharing cards', course => {
  it('points both social previews at the published home and lesson images', () => {
    const prefix = '/og' + course.base;
    const pages = [
      [course.path('/'), prefix + '/home.jpg'],
      ...course.days.map(day => [course.path('/day/' + day.number),
        prefix + '/day' + String(day.number).padStart(2, '0') + '.jpg']),
    ];
    for (const [route, file] of pages) expectCard(route, file);
  });
});

it('serves a TOPIK preview for every track, lesson, mock and study tool', () => {
  expectCard('/topik', '/og/topik/home.jpg');
  for (const slug of ['listening', 'reading', 'writing', 'guide', 'tests', 'plan', 'resources']) {
    expectCard('/topik/' + slug, '/og/topik/' + slug + '.jpg');
  }
  for (const lesson of catalog.lessons) {
    expectCard('/topik/lesson/' + lesson.slug, '/og/topik/' + lesson.skill + '.jpg');
  }
  for (const test of catalog.tests) expectCard('/topik/test/' + test.slug, '/og/topik/tests.jpg');
  expectCard('/topik/wongoji', '/og/topik/writing.jpg');
  expectCard('/topik/notebook', '/og/topik/home.jpg');
});
