// A progress backup is one JSON file: the profile, word progress for both courses and the
// TOPIK record. It is made and read in the browser; nothing is uploaded.
import { normalizeProgress } from './progress.js';
import { t } from '../i18n/index.js';

export const BACKUP_KIND = 'inkday-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const GOALS = [10, 20, 30];
const COURSES = ['ko', 'ar'];
const MAX_TESTS = 50;

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const finite = Number.isFinite;
const count = (value) => Number.isSafeInteger(value) && value >= 0;
const text = (value, max = 200) => typeof value === 'string' && value.length <= max;

export function backupFileName(now = new Date()) {
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  return `inkday-backup-${day}.json`;
}

export function createBackup({ profile, progress, topik }, now = new Date()) {
  return {
    kind: BACKUP_KIND,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    profile: profile ?? null,
    progress,
    topik: topik ?? null,
  };
}

function normalizeProfile(value) {
  if (!isRecord(value) || typeof value.name !== 'string' || !COURSES.includes(value.course)) return null;
  const name = value.name.trim().slice(0, 40);
  if (!name) return null;
  const profile = { name, course: value.course, goal: GOALS.includes(value.goal) ? value.goal : 20 };
  if (text(value.createdAt, 40) && finite(Date.parse(value.createdAt))) profile.createdAt = value.createdAt;
  return profile;
}

function normalizeTopik(value) {
  const data = isRecord(value) ? value : {};
  const lessons = {};
  for (const [id, l] of Object.entries(isRecord(data.lessons) ? data.lessons : {})) {
    if (text(id, 80) && isRecord(l) && finite(l.best) && finite(l.total) && count(l.attempts) && finite(l.doneAt)) {
      lessons[id] = { best: l.best, total: l.total, attempts: l.attempts, doneAt: l.doneAt };
    }
  }
  const tests = (Array.isArray(data.tests) ? data.tests : [])
    .filter((t) => isRecord(t) && text(t.id, 80) && finite(t.at) && isRecord(t.result)
      && finite(t.result.projected) && finite(t.result.fullMax) && (t.result.level == null || Number.isInteger(t.result.level)))
    .map((t) => ({ ...t, answers: isRecord(t.answers) ? t.answers : {}, selfScores: isRecord(t.selfScores) ? t.selfScores : {} }))
    .slice(0, MAX_TESTS);
  const notebook = {};
  for (const [id, e] of Object.entries(isRecord(data.notebook) ? data.notebook : {})) {
    if (text(id, 80) && isRecord(e) && count(e.box) && (e.dueAt === null || finite(e.dueAt)) && count(e.misses)
      && finite(e.lastAt) && typeof e.cleared === 'boolean') {
      const entry = { box: e.box, dueAt: e.dueAt, misses: e.misses, lastAt: e.lastAt, cleared: e.cleared };
      if (isRecord(e.source) && text(e.source.kind, 40) && text(e.source.slug, 80)) entry.source = { kind: e.source.kind, slug: e.source.slug };
      notebook[id] = entry;
    }
  }
  let plan = null;
  if (isRecord(data.plan)) {
    plan = {};
    if (count(data.plan.current)) plan.current = data.plan.current;
    if (count(data.plan.target)) plan.target = data.plan.target;
    if (text(data.plan.examId, 80)) plan.examId = data.plan.examId;
  }
  return { lessons, tests, notebook, plan };
}

/**
 * Read a backup file's text. Returns `{ ok: true, backup }` with only the entries the app can use,
 * or `{ ok: false, error }` with a message for the learner.
 */
export function parseBackup(raw) {
  const notBackup = { ok: false, error: t('This file is not an Inkday backup.') };
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return notBackup;
  }
  if (!isRecord(data) || data.kind !== BACKUP_KIND || !Number.isInteger(data.version)) return notBackup;
  if (data.version > BACKUP_VERSION) {
    return { ok: false, error: t('This backup was made by a newer version of Inkday. Update the app, then restore it again.') };
  }
  const progress = normalizeProgress(data.progress);
  if (!progress) return { ok: false, error: t('This backup is damaged: its word progress cannot be read.') };
  return {
    ok: true,
    backup: {
      exportedAt: text(data.exportedAt, 40) && finite(Date.parse(data.exportedAt)) ? data.exportedAt : null,
      profile: normalizeProfile(data.profile),
      progress,
      topik: normalizeTopik(data.topik),
    },
  };
}

/** Words practised at least once, per course, for the restore summary. */
export function practisedWords(progress, courses) {
  return courses.map((course) => ({
    id: course.id,
    name: course.name,
    count: course.allWords.filter((w) => progress.words[w.id]?.seen > 0).length,
  }));
}
