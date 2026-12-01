// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Lesson from '../Lesson.jsx';
import Notebook from '../Notebook.jsx';
import TestRun from '../TestRun.jsx';
import { topikStore } from '../../hooks/useTopik.js';
import lesson from '../../data/ko/topik/lessons/topik1-reading-topic.json';
import sprint from '../../data/ko/topik/tests/topik2-reading-sprint.json';
import mock from '../../data/ko/topik/tests/topik1-mock-a.json';

vi.hoisted(() => {
  window.matchMedia = media => ({
    media, matches: media === '(prefers-reduced-motion: reduce)',
    addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
  });
});

const lessonSlug = 'topik1-reading-topic';
const sprintSlug = 'topik2-reading-sprint';
const saved = () => JSON.parse(localStorage.getItem('kv.topik'));
const option = index => new RegExp(`^Option ${index + 1}:`);

beforeEach(() => {
  localStorage.clear();
  const unsubscribe = topikStore.subscribe(() => {});
  window.dispatchEvent(new StorageEvent('storage', { key: 'kv.topik' }));
  unsubscribe();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function visit(path) {
  return render(<MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/topik/lesson/:slug" element={<Lesson />} />
      <Route path="/topik/test/:slug" element={<TestRun />} />
      <Route path="/topik/notebook" element={<Notebook />} />
    </Routes>
  </MemoryRouter>);
}

it('marks each lesson answer once, explains misses and saves the finished attempt', async () => {
  const user = userEvent.setup();
  const view = visit(`/topik/lesson/${lessonSlug}`);
  const practice = within(await screen.findByRole('region', { name: 'Practice', exact: true }));
  // jsdom has no layout or scroll target.
  screen.getByRole('region', { name: 'Practice', exact: true }).scrollIntoView = () => {};
  await user.click(practice.getByRole('button', { name: 'Start practice' }));
  for (const [index, item] of lesson.items.entries()) {
    const advance = practice.getByRole('button', { name: index === lesson.items.length - 1 ? 'See my result' : 'Next question' });
    expect(advance.disabled).toBe(true);
    const selected = index === 0 ? (item.answer + 1) % item.options.length : item.answer;
    await user.click(practice.getByRole('button', { name: option(selected) }));
    expect(practice.getByText(item.explain)).toBeTruthy();
    expect(practice.getByRole('button', { name: option(selected) }).disabled).toBe(true);
    if (index === 0) practice.getByText(/Not quite/);
    await user.click(advance);
  }
  const correct = lesson.items.length - 1;
  practice.getByRole('heading', { name: `${correct} / ${lesson.items.length} correct` });
  expect(saved().lessons[`lesson:${lessonSlug}`]).toMatchObject({ best: correct, total: lesson.items.length, attempts: 1 });
  expect(Object.keys(saved().notebook)).toEqual([lesson.items[0].id]);
  expect(saved().notebook[lesson.items[0].id].source).toEqual({ kind: 'lesson', slug: lessonSlug });

  view.unmount();
  visit(`/topik/lesson/${lessonSlug}`);
  await screen.findByText('Your best:');
  screen.getByText(`${correct}/${lesson.items.length}`);
});

it('retains answers and flags on the answer sheet, confirms early submission and records the result', async () => {
  const user = userEvent.setup();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  const items = sprint.sections[0].items;
  visit(`/topik/test/${sprintSlug}`);
  await user.click(await screen.findByRole('button', { name: 'Start the test' }));
  await user.click(screen.getByRole('button', { name: option(items[0].answer) }));
  await user.click(screen.getByRole('checkbox', { name: 'Flag to review' }));
  await user.click(screen.getByRole('button', { name: 'Next', exact: true }));
  await user.click(screen.getByRole('button', { name: 'Answer sheet' }));
  const sheet = within(screen.getByRole('complementary', { name: 'Answer sheet' }));
  await user.click(sheet.getByRole('button', { name: /^1\s*, answered, flagged/ }));
  expect(screen.getByRole('button', { name: option(items[0].answer), pressed: true })).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: 'Flag to review' }).checked).toBe(true);
  expect(screen.queryByText(items[0].explain)).toBeNull();

  await user.click(screen.getByRole('button', { name: 'Answer sheet' }));
  const finish = screen.getByRole('button', { name: 'Finish reading' });
  await user.click(finish);
  expect(confirm).toHaveBeenCalledWith(`${items.length - 1} questions are unanswered. Finish this section anyway?`);
  expect(screen.getByRole('timer')).toBeTruthy();
  await user.click(finish);
  // One right answer out of equally weighted questions, scaled to the 100-point section and the 300-point total.
  const scaled = Math.round(100 / items.length);
  expect(screen.getByRole('region', { name: 'By section' }).textContent).toContain(`${scaled} / 100`);
  expect(saved().tests).toHaveLength(1);
  expect(saved().tests[0]).toMatchObject({ id: sprintSlug, answers: { [items[0].id]: items[0].answer }, result: { total: scaled, projected: Math.round(scaled * 3) } });
  await user.click(screen.getByRole('link', { name: 'Open the notebook' }));
  const notes = within(await screen.findByRole('region', { name: 'Saved questions' }));
  expect(notes.getAllByRole('listitem')).toHaveLength(items.length - 1);
  expect(Object.keys(saved().notebook)).toEqual(items.slice(1).map(item => item.id));
});

it('ends timed sections at zero, pauses between them and saves one result on expiry', async () => {
  visit('/topik/test/topik1-mock-a');
  const start = await screen.findByRole('button', { name: 'Start the test' });
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  fireEvent.click(start);
  const [listening, reading] = mock.sections;
  expect(screen.getByRole('timer').textContent).toBe(`${listening.minutes}:00`);
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.getByRole('timer').textContent).toBe(`${listening.minutes - 1}:59`);
  // A sleeping device can resume after the deadline with just one timer callback.
  act(() => {
    vi.setSystemTime(Date.now() + (listening.minutes * 60 - 2) * 1000);
    vi.advanceTimersByTime(1000);
  });
  screen.getByRole('heading', { name: 'Next: Reading' });
  act(() => vi.advanceTimersByTime(60_000));
  expect(screen.queryByRole('timer')).toBeNull();
  expect(saved()?.tests ?? []).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Start reading' }));
  expect(screen.getByRole('timer').textContent).toBe(`${reading.minutes}:00`);
  act(() => vi.advanceTimersByTime(reading.minutes * 60_000));
  screen.getByRole('heading', { name: 'By section' });
  expect(saved().tests).toHaveLength(1);
  expect(saved().tests[0].result.total).toBe(0);
});

it('re-tests a due notebook question, reschedules a correct response and removes it on request', async () => {
  const user = userEvent.setup();
  const item = lesson.items[0];
  const source = { kind: 'lesson', slug: lessonSlug };
  const now = Date.UTC(2026, 10, 30);
  vi.spyOn(Date, 'now').mockReturnValue(now);
  topikStore.addMisses([item], source);
  const view = visit('/topik/notebook');
  await screen.findByRole('heading', { name: 'All caught up for today.' });
  expect(screen.queryByRole('button', { name: 'Start the re-test' })).toBeNull();
  view.unmount();
  const due = saved().notebook[item.id].dueAt;
  Date.now.mockReturnValue(due);
  visit('/topik/notebook');
  const start = screen.getByRole('button', { name: 'Start the re-test' });
  await waitFor(() => expect(start.disabled).toBe(false));
  await user.click(start);
  await user.click(screen.getByRole('button', { name: option(item.answer) }));
  await user.click(screen.getByRole('button', { name: 'Finish the re-test' }));
  screen.getByRole('heading', { name: '1 / 1 correct' });
  await user.click(screen.getByRole('button', { name: 'Back to the notebook' }));
  screen.getByText('In 7 days');
  expect(saved().notebook[item.id]).toMatchObject({ source, misses: 1, box: 1, dueAt: due + 7 * 86400000 });
  await user.click(screen.getByRole('button', { name: 'Remove' }));
  screen.getByRole('heading', { name: 'Your notebook is empty.' });
  expect(saved().notebook).toEqual({});
});
