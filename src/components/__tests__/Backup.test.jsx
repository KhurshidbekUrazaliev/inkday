// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { Backup } from '../Backup.jsx';
import { MotionProvider } from '../Motion.jsx';
import { profileStore } from '../../hooks/useProfile.js';
import { progressStore } from '../../hooks/useProgress.js';
import { topikStore } from '../../hooks/useTopik.js';
import { BACKUP_KIND, createBackup } from '../../lib/backup.js';
import { emptyProgress, loadProgress, saveProgress } from '../../lib/progress.js';
import Welcome from '../../pages/Welcome.jsx';

vi.hoisted(() => {
  window.matchMedia = media => ({
    media, matches: media === '(prefers-reduced-motion: reduce)',
    addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
  });
  window.scrollTo = () => {};
});

const word = { box: 2, dueAt: '2026-12-02T09:00:00.000Z', seen: 3, correctCount: 2 };
const here = {
  profile: { name: 'Here', course: 'ar', goal: 10 },
  progress: { ...emptyProgress(), words: { 'ar-day01-01': word }, activity: ['2026-11-30'], daily: { '2026-11-30': 3 } },
  topik: { lessons: {}, tests: [], notebook: {}, plan: null },
};
const saved = {
  profile: { name: 'Mina', course: 'ko', goal: 30 },
  progress: { ...emptyProgress(), words: { 'day01-01': word, 'day01-02': word }, activity: ['2026-12-01'], daily: { '2026-12-01': 6 } },
  topik: {
    lessons: { 'lesson:topik1-reading-topic': { best: 5, total: 6, attempts: 1, doneAt: 1764580000000 } },
    tests: [{ id: 'diagnostic', at: 1764580000000, seconds: 900, answers: {}, selfScores: {}, result: { projected: 120, fullMax: 200, level: 1 } }],
    notebook: {},
    plan: null,
  },
};

// Refresh the shared stores the way another tab's change would.
function reloadStores() {
  for (const [store, key] of [[profileStore, 'kv.profile'], [topikStore, 'kv.topik']]) {
    const unsubscribe = store.subscribe(() => {});
    window.dispatchEvent(new StorageEvent('storage', { key }));
    unsubscribe();
  }
  progressStore.refresh();
}

function seed({ profile, progress, topik }) {
  localStorage.setItem('kv.profile', JSON.stringify(profile));
  localStorage.setItem('kv.topik', JSON.stringify(topik));
  saveProgress(progress, localStorage);
  reloadStores();
}

const backupFile = (data, name = 'inkday-backup-2026-12-01.json') =>
  new File([JSON.stringify(createBackup(data, new Date('2026-12-01T12:00:00Z')))], name, { type: 'application/json' });
const fileInput = (container) => container.querySelector('input[type="file"]');

beforeEach(() => {
  localStorage.clear();
  reloadStores();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('downloads everything saved on this device as one file', async () => {
  seed(saved);
  let blob;
  vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => { blob = b; return 'blob:backup'; });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
    expect(this.download).toMatch(/^inkday-backup-\d{4}-\d{2}-\d{2}\.json$/);
  });
  const user = userEvent.setup();
  render(<Backup />);

  await user.click(screen.getByRole('button', { name: 'Download backup' }));
  await screen.findByText(/^Downloaded inkday-backup-/);
  expect(click).toHaveBeenCalledOnce();
  const file = JSON.parse(await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsText(blob);
  }));
  expect(file).toMatchObject({ kind: BACKUP_KIND, version: 1, profile: saved.profile, topik: saved.topik });
  expect(file.progress.words).toEqual(saved.progress.words);
});

it('shows what a backup holds and replaces this browser’s progress only after confirmation', async () => {
  seed(here);
  const user = userEvent.setup();
  const { container } = render(<Backup />);

  await user.upload(fileInput(container), backupFile(saved));
  const heading = await screen.findByRole('heading', { name: 'Restore this backup?' });
  expect(document.activeElement).toBe(heading);
  const group = screen.getByRole('group', { name: 'Restore this backup?' });
  expect(group.textContent).toContain('Mina, learning Korean');
  expect(group.textContent).toContain('Korean2 words practised');
  expect(group.textContent).toContain('Arabic0 words practised');
  expect(group.textContent).toContain('1 lesson, 1 test');
  expect(group.textContent).toContain('including 1 word practised here');
  expect(profileStore.get().name).toBe('Here');

  await user.click(screen.getByRole('button', { name: 'Replace my progress' }));
  await screen.findByText('Restored your progress from 1 December 2026.');
  expect(profileStore.get()).toMatchObject(saved.profile);
  expect(topikStore.get().tests).toHaveLength(1);
  expect(loadProgress(localStorage).words).toEqual(saved.progress.words);
  expect(progressStore.get().words).toEqual(saved.progress.words);
  expect(screen.queryByRole('group')).toBeNull();
});

it('leaves everything as it was when the restore is cancelled', async () => {
  seed(here);
  const user = userEvent.setup();
  const { container } = render(<Backup />);

  await user.upload(fileInput(container), backupFile(saved));
  await user.click(await screen.findByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('group')).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Restore from a file' }));
  expect(profileStore.get().name).toBe('Here');
  expect(loadProgress(localStorage).words).toEqual(here.progress.words);
});

it('explains why a file cannot be restored', async () => {
  const user = userEvent.setup();
  const { container } = render(<Backup />);

  await user.upload(fileInput(container), new File(['{"hello":1}'], 'notes.json', { type: 'application/json' }));
  await screen.findByText('This file is not an Inkday backup.');
  expect(screen.queryByRole('group')).toBeNull();
});

it('lets a new install restore a backup from the sign-in screen and opens the course', async () => {
  const router = createMemoryRouter([
    { path: '/welcome', element: <MotionProvider><Welcome /></MotionProvider> },
    { path: '/', element: <p>Course home</p> },
  ], { initialEntries: ['/welcome'] });
  const user = userEvent.setup();
  const { container } = render(<RouterProvider router={router} />);

  expect(screen.queryByRole('button', { name: 'Download backup' })).toBeNull();
  await user.upload(fileInput(container), backupFile(saved));
  await user.click(await screen.findByRole('button', { name: 'Replace my progress' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  expect(profileStore.get().name).toBe('Mina');
});
