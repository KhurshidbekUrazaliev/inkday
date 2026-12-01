import { afterEach, expect, it } from 'vitest';
import { setLocale } from '../../i18n/index.js';
import { buildMultipleChoice, checkTyped } from '../quiz.js';
import { buildMatchRound } from '../match.js';

afterEach(() => setLocale('en'));

const garlic = { id: 'day01-03', term: '마늘', english: 'garlic', uzbek: 'sarimsoq' };
const dessert = { id: 'day01-05', term: '후식', english: 'dessert', uzbek: 'shirinlik (desert)' };
const word = { id: 'day03-03', term: '방법', english: 'method, way', uzbek: 'usul, yoʻl' };
const pool = [garlic, dessert, word, { id: 'x', term: '달콤하다', english: 'to be sweet', uzbek: 'shirin' }];

it('asks for the meaning in the interface language', () => {
  setLocale('uz');
  const q = buildMultipleChoice(garlic, pool);
  expect(q.prompt).toBe('마늘');
  expect(q.options.map((o) => o.label)).toContain('sarimsoq');
  expect(q.options.map((o) => o.label)).not.toContain('garlic');
  const reverse = buildMultipleChoice(garlic, pool, { direction: 'en-ko' });
  expect(reverse.prompt).toBe('sarimsoq');
  expect(buildMatchRound(pool, { pairs: 4 }).right.map((c) => c.text)).toContain('shirin');
});

it('accepts typed Uzbek meanings with any apostrophe, a part of the meaning, or without the note in brackets', () => {
  setLocale('uz');
  expect(checkTyped("yo'l", word, { direction: 'ko-en' }).correct).toBe(true);
  expect(checkTyped('yo‘l', word, { direction: 'ko-en' }).correct).toBe(true);
  expect(checkTyped('usul', word, { direction: 'ko-en' }).correct).toBe(true);
  expect(checkTyped('shirinlik', dessert, { direction: 'ko-en' }).correct).toBe(true);
  expect(checkTyped('garlic', garlic, { direction: 'ko-en' }).correct).toBe(false);
  setLocale('en');
  expect(checkTyped('garlic', garlic, { direction: 'ko-en' }).correct).toBe(true);
});
