import { describe, expect, it } from 'vitest';
import { addMiss, nextReview, notebookDue } from '../topik.js';

const day = 24 * 60 * 60 * 1000;
const start = Date.UTC(2026, 10, 30, 14, 30);

describe('wrong-answer notebook', () => {
  it('schedules a first miss for three days later and includes the instant it is due', () => {
    const entry = addMiss(undefined, start);
    expect(entry).toMatchObject({ box: 0, misses: 1, lastAt: start, dueAt: start + 3 * day, cleared: false });
    expect(notebookDue(entry, entry.dueAt - 1)).toBe(false);
    expect(notebookDue(entry, entry.dueAt)).toBe(true);
    expect(notebookDue(entry, entry.dueAt + day)).toBe(true);
  });

  it('schedules seven and twenty-one days from the actual reviews, then clears the item', () => {
    const initial = addMiss(undefined, start);
    const firstReview = start + 5 * day;
    const second = nextReview(initial, true, firstReview);
    expect(second).toMatchObject({ box: 1, misses: 1, lastAt: firstReview, dueAt: firstReview + 7 * day });

    const secondReview = second.dueAt + day;
    const third = nextReview(second, true, secondReview);
    expect(third).toMatchObject({ box: 2, misses: 1, lastAt: secondReview, dueAt: secondReview + 21 * day });

    const cleared = nextReview(third, true, third.dueAt);
    expect(cleared).toMatchObject({ misses: 1, lastAt: third.dueAt, cleared: true, dueAt: null });
    expect(notebookDue(cleared, third.dueAt + 365 * day)).toBe(false);
  });

  it('restarts a missed review at three days and counts the new miss', () => {
    const initial = addMiss(undefined, start);
    const advanced = nextReview(initial, true, initial.dueAt);
    const again = nextReview(advanced, false, advanced.dueAt);
    expect(again).toMatchObject({
      box: 0, misses: 2, lastAt: advanced.dueAt, dueAt: advanced.dueAt + 3 * day, cleared: false,
    });
    expect(notebookDue(again, advanced.dueAt)).toBe(false);
  });
});
