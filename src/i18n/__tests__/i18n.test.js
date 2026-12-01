import { afterEach, describe, expect, it } from 'vitest';
import {
  localeFromPath, localeHref, localePath, meaningOf, preferredLocaleRedirect, setLocale, t, titleOf, tn,
} from '../index.js';
import { overlay, overlayTest } from '../overlay.js';

afterEach(() => setLocale('en'));

// The site lives under /inkday/ in production; tests run with the base Vite gives them.
const B = import.meta.env.BASE_URL;

describe('interface language', () => {
  it('reads the language from the address', () => {
    expect(localeFromPath(`${B}uz`)).toBe('uz');
    expect(localeFromPath(`${B}uz/topik/tests`)).toBe('uz');
    expect(localeFromPath(B)).toBe('en');
    expect(localeFromPath(`${B}ar/day/3`)).toBe('en');
    expect(localeFromPath(`${B}uzbek-words`)).toBe('en');
  });

  it('translates known strings, fills placeholders and falls back to English', () => {
    setLocale('uz');
    expect(t('Interface language')).toBe('Interfeys tili');
    expect(t('A sentence nobody translated, {n}', { n: 3 })).toBe('A sentence nobody translated, 3');
    setLocale('en');
    expect(t('Interface language')).toBe('Interface language');
    expect(tn(1, '{n} word', '{n} words')).toBe('1 word');
    expect(tn(4, '{n} word', '{n} words')).toBe('4 words');
  });

  it('shows Uzbek meanings and titles only on Uzbek pages, with English as the fallback', () => {
    const word = { english: 'dining out', uzbek: 'tashqarida ovqatlanish' };
    expect(meaningOf(word)).toBe('dining out');
    setLocale('uz');
    expect(meaningOf(word)).toBe('tashqarida ovqatlanish');
    expect(meaningOf({ english: 'river' })).toBe('river');
    expect(titleOf({ title: 'Food', titleUz: 'Taomlar' })).toBe('Taomlar');
  });

  it('builds the same page in the other language', () => {
    expect(localePath('/topik', 'uz')).toBe('/uz/topik');
    expect(localePath('/', 'uz')).toBe('/uz');
    expect(localePath('/ar/day/3', 'en')).toBe('/ar/day/3');
    expect(localeHref('/', 'uz')).toBe(`${B}uz`);
    expect(localeHref('/', 'en')).toBe(B);
    expect(localeHref('/progress', 'uz', { hash: '#backup' })).toBe(`${B}uz/progress#backup`);
  });

  it('opens the start address in the language chosen before, or the device language on a first visit', () => {
    const storage = (value) => ({ getItem: () => value });
    expect(preferredLocaleRedirect(B, { storage: storage('uz'), languages: ['en-US'] })).toBe(`${B}uz`);
    expect(preferredLocaleRedirect(B, { storage: storage('en'), languages: ['uz-UZ'] })).toBeNull();
    expect(preferredLocaleRedirect(B, { storage: storage(null), languages: ['uz-Latn-UZ', 'ru'] })).toBe(`${B}uz`);
    expect(preferredLocaleRedirect(B, { storage: storage(null), languages: ['ru', 'en'] })).toBeNull();
    expect(preferredLocaleRedirect(`${B}topik`, { storage: storage('uz'), languages: [] })).toBeNull();
  });
});

describe('translation overlays', () => {
  const lesson = {
    teach: { tests: 'What it tests', method: ['One', 'Two'], phrases: [{ ko: '심정', en: 'feelings' }] },
    items: [
      { id: 'a', prompt: '한국어', promptEn: 'Choose', options: ['①', '②'], answer: 1, explain: 'Because' },
      { id: 'b', prompt: '한국어', explain: 'Also because' },
    ],
  };

  it('replaces text by id and position and leaves everything else to the English file', () => {
    const uz = overlay(lesson, {
      teach: { tests: 'Nimani tekshiradi', method: ['Bir'], phrases: [{ en: 'his-tuygʻu', ko: 'changed' }] },
      items: { a: { explain: 'Chunki', answer: 3, options: ['x'], extra: 'ignored' } },
    });
    expect(uz.teach.tests).toBe('Nimani tekshiradi');
    expect(uz.teach.method).toEqual(['Bir', 'Two']);
    expect(uz.teach.phrases[0]).toEqual({ ko: 'changed', en: 'his-tuygʻu' });
    expect(uz.items[0]).toMatchObject({ explain: 'Chunki', answer: 1, prompt: '한국어', options: ['x', '②'] });
    expect(uz.items[0].extra).toBeUndefined();
    expect(uz.items[1].explain).toBe('Also because');
    expect(overlay(lesson, null)).toBe(lesson);
  });

  it('ignores empty strings and keeps numbers from the English file', () => {
    expect(overlay({ a: 'English', n: 3 }, { a: '  ', n: 9 })).toEqual({ a: 'English', n: 3 });
  });

  it('applies a test overlay to the items of every section', () => {
    const test = { sections: [{ skill: 'listening', items: [{ id: 'l1', explain: 'L' }] }, { skill: 'reading', items: [{ id: 'r1', explain: 'R' }] }] };
    const uz = overlayTest(test, { items: { r1: { explain: 'Oʻqish' } } });
    expect(uz.sections[0].items[0].explain).toBe('L');
    expect(uz.sections[1].items[0].explain).toBe('Oʻqish');
    expect(overlayTest(test, null)).toBe(test);
  });
});
