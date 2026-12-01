import { useEffect, useId, useRef, useState } from 'react';
import { COURSE_LIST, COURSES } from '../data/index.js';
import { profileStore, useProfile } from '../hooks/useProfile.js';
import { progressStore, useProgress } from '../hooks/useProgress.js';
import { backupFileName, createBackup, MAX_BACKUP_BYTES, parseBackup, practisedWords } from '../lib/backup.js';
import { saveProgress } from '../lib/progress.js';
import { formatDate, t, tn } from '../i18n/index.js';

const TOPIK_KEY = 'kv.topik'; // owned by src/hooks/useTopik.js
const longDate = (iso) => formatDate(iso);
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// The TOPIK store ships with the TOPIK pages, so it is loaded only when a backup needs it.
// If it cannot load (offline, never opened), nothing holds a copy in memory and storage is used directly.
async function topikStore() {
  try {
    return (await import('../hooks/useTopik.js')).topikStore;
  } catch {
    return null;
  }
}

async function readTopik() {
  const store = await topikStore();
  if (store) return store.get();
  try {
    return JSON.parse(localStorage.getItem(TOPIK_KEY));
  } catch {
    return null;
  }
}

async function writeTopik(data) {
  const store = await topikStore();
  if (store) return store.replace(data);
  try {
    localStorage.setItem(TOPIK_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

// Blob.text() is missing from Safari before 14, so read through FileReader there.
const readText = (file) => (typeof file.text === 'function' ? file.text() : new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsText(file);
}));

/** iPhone and iPad web apps cannot download files, so they get the share sheet (Save to Files). */
async function saveFile(json, name) {
  const type = 'application/json';
  if (isIos() && typeof File === 'function' && navigator.canShare) {
    const file = new File([json], name, { type });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return 'shared';
      } catch (e) {
        if (e?.name === 'AbortError') return 'cancelled';
      }
    }
  }
  const url = URL.createObjectURL(new Blob([json], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}

/**
 * Download a backup file of everything saved on this device, or restore one.
 * `restoreOnly` shows just the restore button (for a new install on the sign-in screen).
 */
export function Backup({ restoreOnly = false, headingLevel = 3, onRestored }) {
  const Heading = `h${headingLevel}`;
  const progress = useProgress();
  const profile = useProfile();
  const [pending, setPending] = useState(null);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);
  const restoreButton = useRef(null);
  const confirmHeading = useRef(null);
  const statusLine = useRef(null);
  const confirmId = useId();

  useEffect(() => {
    if (pending) confirmHeading.current?.focus();
  }, [pending]);
  useEffect(() => {
    if (status?.focus) statusLine.current?.focus();
  }, [status]);

  async function download() {
    setBusy(true);
    setStatus(null);
    try {
      const name = backupFileName();
      const json = JSON.stringify(createBackup({ profile, progress, topik: await readTopik() }));
      const how = await saveFile(json, name);
      if (how === 'downloaded') setStatus({ tone: 'ok', text: t('Downloaded {file}. Keep it somewhere your other devices can reach, such as cloud storage or email.', { file: name }) });
      if (how === 'shared') setStatus({ tone: 'ok', text: t('Shared {file}.', { file: name }) });
    } catch {
      setStatus({ tone: 'error', text: t('The backup file could not be created. Try again.') });
    } finally {
      setBusy(false);
    }
  }

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatus(null);
    if (file.size > MAX_BACKUP_BYTES) {
      setStatus({ tone: 'error', text: t('This file is too large to be an Inkday backup.') });
      return;
    }
    let raw;
    try {
      raw = await readText(file);
    } catch {
      setStatus({ tone: 'error', text: t('This file could not be read.') });
      return;
    }
    const result = parseBackup(raw);
    if (result.ok) setPending({ backup: result.backup, fileName: file.name });
    else setStatus({ tone: 'error', text: result.error });
  }

  function cancel() {
    setPending(null);
    restoreButton.current?.focus();
  }

  async function restore() {
    const { backup } = pending;
    setBusy(true);
    const saved = [saveProgress(backup.progress)];
    progressStore.refresh();
    saved.push(await writeTopik(backup.topik));
    if (backup.profile) saved.push(profileStore.replace(backup.profile));
    setBusy(false);
    setPending(null);
    if (saved.every(Boolean)) {
      setStatus({ tone: 'ok', focus: true, text: backup.exportedAt ? t('Restored your progress from {date}.', { date: longDate(backup.exportedAt) }) : t('Restored your progress.') });
      onRestored?.(backup);
    } else {
      setStatus({ tone: 'error', focus: true, text: t('This browser would not save the whole backup. Its storage may be full or turned off, as in a private window.') });
    }
  }

  const here = practisedWords(progress, COURSE_LIST).reduce((sum, c) => sum + c.count, 0);
  const incoming = pending && pending.backup;

  return (
    <div className="backup">
      <div className="backup__actions">
        {!restoreOnly && (
          <button type="button" className="btn btn--accent" onClick={download} disabled={busy}>{t('Download backup')}</button>
        )}
        <button type="button" className="btn btn--ghost" ref={restoreButton} onClick={() => fileInput.current?.click()} disabled={busy}>
          {restoreOnly ? t('Restore from a backup file') : t('Restore from a file')}
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" className="visually-hidden" tabIndex={-1} aria-hidden="true" onChange={pick} />
      </div>

      {incoming && (
        <div className="backup__confirm" role="group" aria-labelledby={confirmId}>
          <Heading className="backup__title" id={confirmId} ref={confirmHeading} tabIndex={-1}>{t('Restore this backup?')}</Heading>
          <dl className="backup__summary">
            <div><dt>{t('File')}</dt><dd>{pending.fileName}</dd></div>
            {incoming.exportedAt && <div><dt>{t('Made on')}</dt><dd>{longDate(incoming.exportedAt)}</dd></div>}
            {incoming.profile && (
              <div><dt>{t('Profile')}</dt><dd>{t('{name}, learning {course}', { name: incoming.profile.name, course: COURSES[incoming.profile.course].name })}</dd></div>
            )}
            {practisedWords(incoming.progress, COURSE_LIST).map((c) => (
              <div key={c.id}><dt>{c.name}</dt><dd>{tn(c.count, '{n} word practised', '{n} words practised')}</dd></div>
            ))}
            <div>
              <dt>TOPIK</dt>
              <dd>{tn(Object.keys(incoming.topik.lessons).length, '{n} lesson', '{n} lessons')}, {tn(incoming.topik.tests.length, '{n} test', '{n} tests')}</dd>
            </div>
          </dl>
          <p className="backup__warn">
            {here > 0
              ? tn(here, 'Restoring replaces what is saved in this browser, including {n} word practised here.', 'Restoring replaces what is saved in this browser, including {n} words practised here.')
              : t('Restoring replaces what is saved in this browser.')}
          </p>
          <div className="backup__actions">
            <button type="button" className="btn btn--accent" onClick={restore} disabled={busy}>{t('Replace my progress')}</button>
            <button type="button" className="btn btn--ghost" onClick={cancel} disabled={busy}>{t('Cancel')}</button>
          </div>
        </div>
      )}

      <p className="backup__status" data-tone={status?.tone} role="status" ref={statusLine} tabIndex={-1}>{status?.text}</p>
    </div>
  );
}
