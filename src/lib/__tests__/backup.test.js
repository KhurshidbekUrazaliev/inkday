import { describe, expect, it } from 'vitest';
import { BACKUP_KIND, backupFileName, createBackup, parseBackup, practisedWords } from '../backup.js';
import { emptyProgress } from '../progress.js';

const word = { box: 2, dueAt: '2026-12-02T09:00:00.000Z', seen: 3, correctCount: 2 };
const progress = {
  ...emptyProgress(),
  words: { 'day01-01': word, 'ar:day01-01': { ...word, box: 1 } },
  days: { day01: { best: 90, modes: ['quiz'], lastAt: '2026-12-01T09:00:00.000Z' } },
  activity: ['2026-12-01'],
  daily: { '2026-12-01': 12 },
};
const topik = {
  lessons: { 'lesson:topik1-reading-topic': { best: 5, total: 6, attempts: 2, doneAt: 1764580000000 } },
  tests: [{ id: 'diagnostic', at: 1764580000000, seconds: 900, answers: { a: 1 }, selfScores: {}, result: { projected: 120, fullMax: 200, level: 1 } }],
  notebook: { 'tk-t1rt-01': { box: 0, dueAt: 1764839200000, misses: 1, lastAt: 1764580000000, cleared: false, source: { kind: 'lesson', slug: 'topik1-reading-topic' } } },
  plan: { current: 1, target: 3, examId: '' },
};
const profile = { name: 'Mina', course: 'ko', goal: 30, createdAt: '2026-11-28T10:00:00.000Z' };
const file = (data) => JSON.stringify(data);

describe('progress backups', () => {
  it('round-trips the profile, both courses and the TOPIK record', () => {
    const now = new Date('2026-12-01T12:00:00Z');
    const result = parseBackup(file(createBackup({ profile, progress, topik }, now)));
    expect(result.ok).toBe(true);
    expect(result.backup).toEqual({ exportedAt: now.toISOString(), profile, progress, topik });
  });

  it('names the file after the local date', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('inkday-backup-2026-01-05.json');
  });

  it('rejects files that are not backups, with a reason the learner can act on', () => {
    expect(parseBackup('not json').error).toMatch(/not an Inkday backup/);
    expect(parseBackup(file({ kind: 'something-else', version: 1, progress })).error).toMatch(/not an Inkday backup/);
    expect(parseBackup(file({ kind: BACKUP_KIND, version: 2, progress })).error).toMatch(/newer version/);
    expect(parseBackup(file({ kind: BACKUP_KIND, version: 1, progress: { version: 1 } })).error).toMatch(/damaged/);
  });

  it('keeps only entries the app can use', () => {
    const result = parseBackup(file({
      kind: BACKUP_KIND,
      version: 1,
      exportedAt: 'yesterday',
      profile: { name: '   ', course: 'ko' },
      progress: {
        ...progress,
        words: { ...progress.words, broken: { box: 9, dueAt: 'soon', seen: 1, correctCount: 4 } },
        activity: ['2026-12-01', 'not a date', '2026-12-01'],
        daily: { ...progress.daily, later: 3 },
      },
      topik: {
        lessons: { ...topik.lessons, bad: { best: 'all' } },
        tests: [...topik.tests, { id: 'x', at: 1, result: {} }, ...Array.from({ length: 60 }, () => topik.tests[0])],
        notebook: { ...topik.notebook, bad: { box: -1 } },
        plan: { current: 'one', target: 4, examId: 103 },
      },
    }));
    expect(result.ok).toBe(true);
    const { backup } = result;
    expect(backup.exportedAt).toBeNull();
    expect(backup.profile).toBeNull();
    expect(Object.keys(backup.progress.words)).toEqual(['day01-01', 'ar:day01-01']);
    expect(backup.progress.activity).toEqual(['2026-12-01']);
    expect(backup.progress.daily).toEqual({ '2026-12-01': 12 });
    expect(Object.keys(backup.topik.lessons)).toEqual(['lesson:topik1-reading-topic']);
    expect(backup.topik.tests).toHaveLength(50);
    expect(Object.keys(backup.topik.notebook)).toEqual(['tk-t1rt-01']);
    expect(backup.topik.plan).toEqual({ target: 4 });
  });

  it('fills a missing TOPIK record and a missing goal with the defaults', () => {
    const { backup } = parseBackup(file({ kind: BACKUP_KIND, version: 1, profile: { name: 'Sam', course: 'ar' }, progress }));
    expect(backup.profile).toEqual({ name: 'Sam', course: 'ar', goal: 20 });
    expect(backup.topik).toEqual({ lessons: {}, tests: [], notebook: {}, plan: null });
  });

  it('counts the words practised in each course', () => {
    const courses = [
      { id: 'ko', name: 'Korean', allWords: [{ id: 'day01-01' }, { id: 'day01-02' }] },
      { id: 'ar', name: 'Arabic', allWords: [{ id: 'ar:day01-01' }] },
    ];
    expect(practisedWords(progress, courses).map((c) => c.count)).toEqual([1, 1]);
  });
});
