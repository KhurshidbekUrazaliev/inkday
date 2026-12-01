import { t, tn } from '../i18n/index.js';
// TOPIK practice engine: level thresholds, scoring, the writing checker, 원고지 layout
// and the wrong-answer notebook schedule. Pure functions; the UI and storage live elsewhere.
// Thresholds are the official ones (NIIED, as of 2026-11-30; see src/data/ko/topik/exam.json).

export const THRESHOLDS = {
  'I-PBT': { max: 200, sectionMax: 100, levels: [[1, 80], [2, 140]] },
  'II-PBT': { max: 300, sectionMax: 100, levels: [[3, 120], [4, 150], [5, 190], [6, 230]] },
  'I-IBT': { max: 400, sectionMax: 200, levels: [[1, 121], [2, 236]] },
  'II-IBT': { max: 600, sectionMax: 200, levels: [[3, 191], [4, 291], [5, 361], [6, 431]] },
};

/** The level a total score reaches, or 0 when it is below Level 1 (TOPIK I) or Level 3 (TOPIK II). */
export function levelFor(score, exam) {
  const table = THRESHOLDS[exam];
  if (!table) throw new Error(`Unknown TOPIK format: ${exam}`);
  let level = 0;
  for (const [l, min] of table.levels) if (score >= min) level = l;
  return level;
}

/** Points needed for the next level, or null at the top. */
export function nextLevelGap(score, exam) {
  const next = THRESHOLDS[exam].levels.find(([, min]) => score < min);
  return next ? { level: next[0], points: next[1] - score } : null;
}

const SELF_SCORED = new Set(['fill', 'essay']);
export const isSelfScored = (item) => SELF_SCORED.has(item.type);
export const pointsOf = (item) => item.points ?? 2;

/** Whether a chosen option is right. Self-scored items are never "right" here. */
export const isCorrect = (item, answer) => !isSelfScored(item) && answer != null && answer === item.answer;

/**
 * Score one section. `answers` maps item id to the chosen option index;
 * `selfScores` maps a writing item id to the points the learner gave it.
 * `scaled` is the section on its official scale (100 on paper).
 */
export function scoreSection(items, answers = {}, selfScores = {}, sectionMax = 100) {
  let correct = 0;
  let points = 0;
  let maxPoints = 0;
  for (const item of items) {
    const p = pointsOf(item);
    maxPoints += p;
    if (isSelfScored(item)) {
      points += Math.max(0, Math.min(p, Number(selfScores[item.id]) || 0));
    } else if (isCorrect(item, answers[item.id])) {
      correct += 1;
      points += p;
    }
  }
  const choiceTotal = items.filter((i) => !isSelfScored(i)).length;
  return { correct, total: choiceTotal, points, maxPoints, scaled: maxPoints ? Math.round((points / maxPoints) * sectionMax) : 0 };
}

/**
 * Score a test. Mocks are shorter than the real exam, so each section is scaled to its official
 * maximum. If a TOPIK II mock leaves out a section, the total is projected to the full 300.
 */
export function scoreTest(test, answers = {}, selfScores = {}) {
  const exam = `${test.meta.level}-PBT`;
  const { max: fullMax, sectionMax } = THRESHOLDS[exam];
  const sections = test.sections.map((s) => ({ skill: s.skill, ...scoreSection(s.items, answers, selfScores, sectionMax) }));
  const total = sections.reduce((n, s) => n + s.scaled, 0);
  const max = sections.length * sectionMax;
  const projected = max === fullMax ? total : Math.round((total / max) * fullMax);
  const byType = {};
  for (const s of test.sections) {
    for (const item of s.items) {
      if (isSelfScored(item)) continue;
      const key = item.skillTag || s.skill;
      byType[key] ??= { skill: s.skill, correct: 0, total: 0 };
      byType[key].total += 1;
      if (isCorrect(item, answers[item.id])) byType[key].correct += 1;
    }
  }
  return { exam, sections, total, max, projected, fullMax, level: levelFor(projected, exam), byType };
}

/** Characters as they would fill 원고지 cells: spaces count, line breaks do not. */
export const countChars = (text) => [...text.replace(/\r?\n/g, '')].length;

// The formal ending -ㅂ니다 has a final ㅂ (Hangul jongseong pieup) before 니다.
const FORMAL_POLITE_ENDING = '\u11B8' + '니다'.normalize('NFD');
// These nouns retain their final 요 in headings and other plain written phrases.
const YO_NOUN = /(?:수요|필요|주요|중요|개요|소요|강요|동요|민요|담요|풍요)$/u;
// Between words on the same line, only treat recognizable verb endings as a sentence break.
const INFERRED_YO_ENDING = /(?:[아어해세에예네군지까돼봐줘워져]요|거든요|는데요)$/u;
const OPINION = /(?<![\p{L}\p{M}\p{N}])(?:저는|제\s+생각|나는\s+[^.!?\n]*생각|생각한다|생각합니다|바람직하다|바람직합니다)/u;
const SPOKEN = /(?<![\p{L}\p{M}\p{N}])(?:근데|그치만|되게|진짜|엄청|너무너무|그래서요)/gu;

function isPoliteEnding(text) {
  if (text.endsWith('요')) return !YO_NOUN.test(text);
  return text.normalize('NFD').endsWith(FORMAL_POLITE_ENDING);
}

function writingSentences(text) {
  const sentences = [];
  let start = 0;
  // Skip quoted passages, so a cited speaker's register is not attributed to the learner.
  const tokens = /“[^“”]*”|‘[^‘’]*’|「[^「」]*」|『[^『』]*』|"[^"\n]*"|'[^'\n]*'|([.!?]+)|([가-힣]+)(\s*)/gu;
  for (const match of text.matchAll(tokens)) {
    const [, punctuation, word, gap] = match;
    if (!punctuation && !word) continue;
    const end = match.index + (punctuation ?? word).length;
    if (punctuation === '.' && /\d\.\d|[a-z]\.[a-z]/i.test(text.slice(match.index - 1, end + 1))) continue;
    if (word) {
      if (!gap || !isPoliteEnding(word)) continue;
      if (!/[\r\n]/.test(gap) && word.endsWith('요') && !INFERRED_YO_ENDING.test(word)) continue;
    }
    sentences.push(text.slice(start, end).trim());
    start = end;
  }
  const remainder = text.slice(start).trim();
  if (remainder) sentences.push(remainder);
  return sentences;
}

/**
 * Warnings for a writing answer. `task` is `{ kind: 'q51'|'q52'|'q53'|'q54', limits?: [min, max], prompt? }`.
 * Returns `{ length, sentences, warnings: [{ code, text }] }`. It checks form, not quality.
 */
export function checkWriting(text, task) {
  const value = text.trim();
  const length = countChars(value);
  const sentences = writingSentences(value);
  const warnings = [];
  const add = (code, message) => warnings.push({ code, text: message });
  if (!value) return { length, sentences, warnings };

  const [min, max] = task.limits ?? [];
  if (min && length < min) add('short', t('{n} characters. The answer needs at least {min}.', { n: length, min }));
  if (max && length > max) add('long', t('{n} characters. Keep it to {max} or fewer.', { n: length, max }));

  const written = task.kind === 'q52' || task.kind === 'q53' || task.kind === 'q54';
  if (written) {
    const polite = sentences.filter((sentence) => {
      const ending = sentence.replace(/[.!?]+$/, '');
      return isPoliteEnding(ending);
    });
    if (polite.length) add('register', tn(polite.length, '{n} sentence ends in -요 or -습니다. Use the plain written style (-다).', '{n} sentences end in -요 or -습니다. Use the plain written style (-다).'));
    const spoken = [...new Set(value.match(SPOKEN))];
    if (spoken.length) add('spoken', t('Spoken words in a written answer: {words}.', { words: spoken.join(', ') }));
  }
  if (task.kind === 'q53' && OPINION.test(value)) add('opinion', t('Q53 describes the data only. Leave out your own opinion.'));
  if (task.kind === 'q54') {
    const paragraphs = value.split(/\n\s*\n|\n/).filter((p) => p.trim()).length;
    if (paragraphs < 3) add('paragraphs', tn(paragraphs, '{n} paragraph. Use an introduction, a body and a conclusion.', '{n} paragraphs. Use an introduction, a body and a conclusion.'));
  }
  if (task.prompt) {
    const source = task.prompt.replace(/\s+/g, '');
    const plain = value.replace(/\s+/g, '');
    for (let i = 0; i + 20 <= plain.length; i++) {
      if (source.includes(plain.slice(i, i + 20))) {
        add('copied', t('Part of the answer copies the question. Say it in your own words.'));
        break;
      }
    }
  }
  return { length, sentences, warnings };
}

const OPENING_PUNCT = /[\p{Ps}\p{Pi}]/u;
const CLOSING_PUNCT = /[.,!?'"·:;\p{Pe}\p{Pf}]/u;

/**
 * Lay text out on 원고지 (manuscript paper), following the rules in the official guide and wongoji.com:
 * Each paragraph starts with one empty cell. A space between words takes one cell.
 * Pair digits and lowercase Latin letters within each run. Leave room for text after an
 * opening mark. Closing punctuation can share the final cell. A long dash or double ellipsis spans two cells.
 */
export function wongoji(text, columns = 20) {
  const rows = [];
  let row = [];
  const push = (cell, cellsNeeded = 1) => {
    if (row.length && columns - row.length < cellsNeeded) {
      rows.push(row);
      row = [];
    }
    row.push(cell);
  };
  const paragraphs = text.replace(/\r/g, '').split('\n').map((p) => p.trim()).filter(Boolean);
  for (const para of paragraphs) {
    if (row.length) {
      rows.push(row);
      row = [];
    }
    push({ text: '', kind: 'indent' });
    const chars = [...para];
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const next = chars[i + 1] ?? '';
      const pair = ch + next;
      if (ch === ' ') {
        if (row.length === columns) continue; // the next line would start with a space: drop it
        push({ text: '', kind: 'space' });
      } else if (/^(?:[0-9]{2}|[a-z]{2})$/.test(pair)) {
        push({ text: pair, kind: /[0-9]/.test(ch) ? 'digits' : 'char' });
        i += 1;
      } else if (ch === '―' || pair === '……') {
        push({ text: ch, kind: 'punct' });
        push({ text: ch === '―' ? '' : next, kind: 'punct' });
        if (pair === '……') i += 1;
      } else if (OPENING_PUNCT.test(ch)) {
        push({ text: ch, kind: 'punct' }, 2);
      } else if (CLOSING_PUNCT.test(ch)) {
        if (row.length === columns) {
          const last = row[columns - 1];
          last.shared = (last.shared ?? '') + ch;
        } else {
          push({ text: ch, kind: 'punct' });
        }
        if (/[!?]/.test(ch) && row.length < columns && next && next !== ' ' && !CLOSING_PUNCT.test(next)) {
          push({ text: '', kind: 'space' });
        }
      } else {
        push({ text: ch, kind: 'char' });
      }
    }
  }
  if (row.length) rows.push(row);
  return rows;
}

// Wrong-answer notebook: re-test a missed item after about 3 days, 1 week and 3 weeks.
const DAY = 24 * 60 * 60 * 1000;
export const NOTEBOOK_STEPS = [3, 7, 21];

/** A new or repeated miss: back to the first step. */
export function addMiss(entry, now = Date.now()) {
  return { box: 0, dueAt: now + NOTEBOOK_STEPS[0] * DAY, misses: (entry?.misses ?? 0) + 1, lastAt: now, cleared: false };
}

/** After a re-test: a right answer moves to the next step (cleared after the last), a wrong one starts again. */
export function nextReview(entry, correct, now = Date.now()) {
  if (!correct) return addMiss(entry, now);
  const box = entry.box + 1;
  if (box >= NOTEBOOK_STEPS.length) return { ...entry, box, cleared: true, lastAt: now, dueAt: null };
  return { ...entry, box, lastAt: now, dueAt: now + NOTEBOOK_STEPS[box] * DAY };
}

export const notebookDue = (entry, now = Date.now()) => !entry.cleared && entry.dueAt != null && entry.dueAt <= now;

/** "12:05" from seconds. */
export function clock(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
