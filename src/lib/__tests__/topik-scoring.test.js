import { describe, expect, it } from 'vitest';
import { levelFor, nextLevelGap, scoreSection, scoreTest } from '../topik.js';

describe('TOPIK levels', () => {
  // Each row gives the published cut-off and the levels on either side.
  it.each([
    ['I-PBT', 80, 0, 1],
    ['I-PBT', 140, 1, 2],
    ['II-PBT', 120, 0, 3],
    ['II-PBT', 150, 3, 4],
    ['II-PBT', 190, 4, 5],
    ['II-PBT', 230, 5, 6],
    ['I-IBT', 121, 0, 1],
    ['I-IBT', 236, 1, 2],
    ['II-IBT', 191, 0, 3],
    ['II-IBT', 291, 3, 4],
    ['II-IBT', 361, 4, 5],
    ['II-IBT', 431, 5, 6],
  ])('%s awards the new level at %i points', (exam, cutoff, previousLevel, newLevel) => {
    expect(levelFor(cutoff - 1, exam)).toBe(previousLevel);
    expect(nextLevelGap(cutoff - 1, exam)).toEqual({ level: newLevel, points: 1 });
    expect(levelFor(cutoff, exam)).toBe(newLevel);
    expect(levelFor(cutoff + 1, exam)).toBe(newLevel);
  });

  it('shows the points remaining to the next level until the top level is reached', () => {
    expect(nextLevelGap(120, 'II-PBT')).toEqual({ level: 4, points: 30 });
    expect(nextLevelGap(230, 'II-PBT')).toBeNull();
  });
});

describe('scoreSection', () => {
  it('scales earned points, including partial writing credit, to each section maximum', () => {
    const items = [
      { id: 'first', type: 'choice', answer: 0 },
      { id: 'second', type: 'picture', answer: 3, points: 3 },
      { id: 'third', type: 'order', answer: 2, points: 3 },
      { id: 'writing', type: 'fill', points: 10 },
    ];
    const answers = { first: 0, second: 1 };
    const selfScores = { writing: 3 };
    const expected = { correct: 1, total: 3, points: 5, maxPoints: 18 };
    expect(scoreSection(items, answers, selfScores)).toEqual({ ...expected, scaled: 28 });
    expect(scoreSection(items, answers, selfScores, 200)).toEqual({ ...expected, scaled: 56 });
  });

  it('keeps each self-score within the rubric and gives no credit for missing scores', () => {
    const items = [
      { id: 'fill', type: 'fill', points: 10 },
      { id: 'essay', type: 'essay', points: 30 },
      { id: 'ungraded', type: 'essay', points: 50 },
    ];
    const selfScores = { fill: 18, essay: -2 };
    expect(scoreSection(items, {}, selfScores)).toEqual({
      correct: 0, total: 0, points: 10, maxPoints: 90, scaled: 11,
    });
  });

  it('returns a zero score for an empty section', () => {
    expect(scoreSection([])).toEqual({ correct: 0, total: 0, points: 0, maxPoints: 0, scaled: 0 });
  });
});

describe('scoreTest', () => {
  it('adds the three section scores and groups objectively scored responses by skill tag', () => {
    const test = {
      meta: { level: 'II' },
      sections: [
        { skill: 'listening', items: [{ id: 'listen', type: 'choice', answer: 0 }] },
        { skill: 'writing', items: [{ id: 'essay', type: 'essay', points: 50 }] },
        { skill: 'reading', items: [
          { id: 'notice', type: 'choice', skillTag: 'detail', answer: 1 },
          { id: 'article', type: 'choice', skillTag: 'detail', answer: 2 },
        ] },
      ],
    };
    const result = scoreTest(test, { listen: 0, notice: 1, article: 3 }, { essay: 20 });
    expect(result).toMatchObject({
      exam: 'II-PBT', total: 190, max: 300, projected: 190, fullMax: 300, level: 5,
      sections: [
        { skill: 'listening', scaled: 100 },
        { skill: 'writing', scaled: 40 },
        { skill: 'reading', scaled: 50 },
      ],
    });
    expect(result.byType).toEqual({
      listening: { skill: 'listening', correct: 1, total: 1 },
      detail: { skill: 'reading', correct: 1, total: 2 },
    });
  });

  it.each([
    ['I', 200, 100, 1],
    ['II', 300, 150, 4],
  ])('projects a reading-only TOPIK %s result before estimating the level', (level, fullMax, projected, estimate) => {
    const test = {
      meta: { level },
      sections: [{ skill: 'reading', items: [
        { id: 'first', type: 'choice', answer: 0 },
        { id: 'second', type: 'choice', answer: 2 },
      ] }],
    };
    expect(scoreTest(test, { first: 0 })).toMatchObject({
      total: 50, max: 100, projected, fullMax, level: estimate,
    });
  });
});
