// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { entryFrom, isBusyRoute, newerEntry, reloadInto } from '../appUpdate.js';

const page = (entry) => `<!doctype html><html><head><script type="module" crossorigin src="${entry}"></script></head><body></body></html>`;
const site = 'https://example.test/inkday/';
const response = (html, ok = true) => ({ ok, url: site, text: async () => html });

describe('release checks', () => {
  it('reads the entry script from a page', () => {
    expect(entryFrom(page('/inkday/assets/index-new.js'), site)).toBe('https://example.test/inkday/assets/index-new.js');
    expect(entryFrom('<p>no script</p>', site)).toBeNull();
  });

  it('reports a newer release only when the deployed entry differs, bypassing the browser cache', async () => {
    const current = 'https://example.test/inkday/assets/index-old.js';
    const fetchImpl = vi.fn(async () => response(page('/inkday/assets/index-new.js')));
    expect(await newerEntry({ fetchImpl, base: '/inkday/', current })).toBe('https://example.test/inkday/assets/index-new.js');
    expect(fetchImpl).toHaveBeenCalledWith('/inkday/', { cache: 'no-store' });
    expect(await newerEntry({ fetchImpl: async () => response(page('/inkday/assets/index-old.js')), base: '/inkday/', current })).toBeNull();
    expect(await newerEntry({ fetchImpl: async () => response('', false), base: '/inkday/', current })).toBeNull();
  });

  it('reloads on its own at most once per release, but always when asked', () => {
    const storage = new Map();
    const store = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) };
    const reload = vi.fn();
    expect(reloadInto('v2', { storage: store, reload })).toBe(true);
    expect(reloadInto('v2', { storage: store, reload })).toBe(false);
    expect(reloadInto('v2', { storage: store, reload, force: true })).toBe(true);
    expect(reloadInto('v3', { storage: store, reload })).toBe(true);
    expect(reload).toHaveBeenCalledTimes(3);
  });

  it('treats sessions, tests and forms as work in progress', () => {
    for (const path of ['/day/3/practice/flash', '/ar/review', '/topik/test/topik1-mock-a', '/topik/lesson/topik1-reading-topic', '/topik/notebook', '/topik/wongoji', '/welcome']) {
      expect(isBusyRoute(path)).toBe(true);
    }
    for (const path of ['/', '/ar', '/course', '/progress', '/topik', '/topik/tests', '/topik/reading', '/day/3']) {
      expect(isBusyRoute(path)).toBe(false);
    }
  });
});
