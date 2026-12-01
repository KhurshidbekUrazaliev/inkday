import { useSyncExternalStore } from 'react';
import { addMiss, nextReview, notebookDue } from '../lib/topik.js';

// TOPIK practice record, saved on this device like the rest of the progress.
// { lessons: { [id]: { best, total, attempts, doneAt } }, tests: [{ id, at, seconds, answers, selfScores, result }],
//   notebook: { [itemId]: { box, dueAt, misses, lastAt, cleared, source: { kind, slug } } }, plan: { current, target, examId } }
const KEY = 'kv.topik';
const EMPTY = { lessons: {}, tests: [], notebook: {}, plan: null };
const MAX_TESTS = 50;
const listeners = new Set();
let cached;

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && typeof data === 'object') return { ...EMPTY, ...data };
  } catch {
    /* No storage or a damaged entry: start fresh. */
  }
  return EMPTY;
}

function write(next) {
  cached = next;
  let saved = true;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    saved = false; /* Private mode or full storage: keep it for this visit. */
  }
  listeners.forEach((l) => l());
  return saved;
}

const get = () => (cached === undefined ? (cached = read()) : cached);

export const topikStore = {
  get,
  /** Save a finished lesson practice set. Keeps the best score. */
  finishLesson(id, score, total) {
    const s = get();
    const prev = s.lessons[id];
    write({
      ...s,
      lessons: {
        ...s.lessons,
        [id]: { best: Math.max(prev?.best ?? 0, score), total, attempts: (prev?.attempts ?? 0) + 1, doneAt: Date.now() },
      },
    });
  },
  /** Save a finished test, newest first. */
  saveTest(entry) {
    const s = get();
    write({ ...s, tests: [{ ...entry, at: Date.now() }, ...s.tests].slice(0, MAX_TESTS) });
  },
  /** Put missed items in the notebook (or back to its first step). */
  addMisses(items, source) {
    if (!items.length) return;
    const s = get();
    const notebook = { ...s.notebook };
    for (const item of items) notebook[item.id] = { ...addMiss(notebook[item.id]), source };
    write({ ...s, notebook });
  },
  /** Record a notebook re-test. */
  review(itemId, correct) {
    const s = get();
    const entry = s.notebook[itemId];
    if (!entry) return;
    write({ ...s, notebook: { ...s.notebook, [itemId]: { ...nextReview(entry, correct), source: entry.source } } });
  },
  remove(itemId) {
    const s = get();
    const { [itemId]: _gone, ...notebook } = s.notebook;
    write({ ...s, notebook });
  },
  /** Replace the whole record with one from a backup. Returns false if the browser would not store it. */
  replace(data) {
    return write({ ...EMPTY, ...data });
  },
  setPlan(plan) {
    const s = get();
    write({ ...s, plan: { ...s.plan, ...plan } });
  },
  subscribe(listener) {
    listeners.add(listener);
    const onStorage = (e) => {
      if (e.key === KEY) {
        cached = read();
        listeners.forEach((l) => l());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  },
};

export function useTopik() {
  return useSyncExternalStore(topikStore.subscribe, get, () => EMPTY);
}

/** Notebook entries that are due now, oldest first. */
export function dueEntries(state, now = Date.now()) {
  return Object.entries(state.notebook)
    .filter(([, e]) => notebookDue(e, now))
    .sort(([, a], [, b]) => a.dueAt - b.dueAt);
}
