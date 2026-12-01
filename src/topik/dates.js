import { exam } from './content.js';
import { localeInfo, t } from '../i18n/index.js';

const DAY = 24 * 60 * 60 * 1000;
const TEST_NAME = { PBT: () => t('Paper TOPIK'), IBT: () => t('Computer TOPIK (IBT)'), Speaking: () => t('TOPIK Speaking') };

export const sittingName = (s) => `${TEST_NAME[s.test]()} ${s.round}`;

/** Whole days from today to a YYYY-MM-DD date (negative once it has passed). */
export function daysUntil(date, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = date.split('-').map(Number);
  return Math.round((new Date(y, m - 1, d) - today) / DAY);
}

/** The next sittings in Korea from today, optionally only one kind of test. */
export function nextSittings(count, test, now = new Date()) {
  return exam.schedule.sittings
    .filter((s) => daysUntil(s.date, now) >= 0 && (!test || s.test === test))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, count);
}

export const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString(localeInfo().tag, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
