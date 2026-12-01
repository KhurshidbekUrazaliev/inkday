// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom';
import { AppUpdate } from '../AppUpdate.jsx';

const NEXT = 'https://example.test/inkday/assets/index-new.js';

function mount(path, { check = async () => NEXT } = {}) {
  const reload = vi.fn(() => true);
  const page = <><Link to="/course">Course</Link><AppUpdate enabled check={check} reload={reload} /></>;
  const router = createMemoryRouter([
    { path: '/', element: page },
    { path: '/course', element: page },
    { path: '/topik/test/:slug', element: page },
  ], { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return { reload, router };
}

async function opened() {
  await act(async () => {
    vi.advanceTimersByTime(3000);
  });
}

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'Date'] }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('loads a newer release as soon as the app opens on a page with nothing in progress', async () => {
  const { reload } = mount('/');
  await opened();
  expect(reload).toHaveBeenCalledWith(NEXT);
  expect(screen.queryByText(/new version/)).toBeNull();
});

it('leaves a test running, offers the update and loads it with the next page change', async () => {
  const { reload, router } = mount('/topik/test/topik1-mock-a');
  await opened();
  expect(reload).not.toHaveBeenCalled();
  screen.getByText('A new version of Inkday is ready. It loads when you open another page.');

  fireEvent.click(screen.getByRole('button', { name: 'Load it now' }));
  expect(reload).toHaveBeenLastCalledWith(NEXT, { force: true });

  await act(async () => router.navigate('/course'));
  expect(reload).toHaveBeenLastCalledWith(NEXT);
});

it('stays quiet when the running release is the latest or the site cannot be reached', async () => {
  const latest = mount('/', { check: async () => null });
  await opened();
  expect(latest.reload).not.toHaveBeenCalled();
  cleanup();
  const offline = mount('/', { check: async () => { throw new TypeError('Failed to fetch'); } });
  await opened();
  expect(offline.reload).not.toHaveBeenCalled();
  expect(screen.queryByText(/new version/)).toBeNull();
});
