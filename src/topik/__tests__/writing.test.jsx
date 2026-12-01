// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { WritingTask } from '../Writing.jsx';
import lesson from '../../data/ko/topik/lessons/topik2-writing-54.json';

afterEach(cleanup);

const essay = lesson.items.find((item) => item.kind === 'q54');
const copied = 'Part of the answer copies the question. Say it in your own words.';

it('flags an essay that copies the introduction of the question', () => {
  render(<WritingTask item={essay} value={{ text: `${essay.prompt.slice(0, 40)}\n${essay.model}` }} mode="practice" />);
  expect(screen.getByText(copied)).toBeTruthy();
});

it('flags an essay that copies a guiding point', () => {
  const point = essay.passage.split('\n').map((p) => p.replace(/^·\s*/, '')).sort((a, b) => b.length - a.length)[0];
  render(<WritingTask item={essay} value={{ text: `${point} ${essay.model}` }} mode="practice" />);
  expect(screen.getByText(copied)).toBeTruthy();
});

it('leaves the model answer unflagged', () => {
  render(<WritingTask item={essay} value={{ text: essay.model }} mode="practice" />);
  expect(screen.queryByText(copied)).toBeNull();
});
