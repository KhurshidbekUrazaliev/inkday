// Checks the TOPIK content: every lesson and test file parses, ids are unique,
// choice items have four options and a valid answer, and writing items have model answers.
// Prints the answer spread per file so a lesson does not lean on one option number.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = 'src/data/ko/topik';
const catalog = JSON.parse(readFileSync(join(root, 'catalog.json'), 'utf8'));
const seen = new Map();
let problems = 0;
const fail = (file, msg) => { problems += 1; console.log(`✗ ${file}: ${msg}`); };

function checkItem(file, item, { example = false } = {}) {
  if (!item.id) return fail(file, 'item without id');
  if (seen.has(item.id)) fail(file, `duplicate id ${item.id} (also in ${seen.get(item.id)})`);
  seen.set(item.id, file);
  if (!item.prompt) fail(file, `${item.id} has no prompt`);
  if (!example && !item.explain && item.type !== 'essay') fail(file, `${item.id} has no explanation`);
  if (['choice', 'picture', 'chart-choice', 'order', 'insert'].includes(item.type)) {
    if (item.options?.length !== 4) fail(file, `${item.id} needs 4 options`);
    if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer > 3) fail(file, `${item.id} answer out of range`);
    if (new Set(item.options.map((o) => JSON.stringify(o))).size !== 4) fail(file, `${item.id} has duplicate options`);
  } else if (item.type === 'fill') {
    if (item.model?.length !== 2) fail(file, `${item.id} needs two model answers`);
  } else if (item.type === 'essay') {
    if (!item.model || !item.limits) fail(file, `${item.id} needs a model answer and limits`);
    const n = [...item.model.replace(/\n/g, '')].length;
    if (n < item.limits[0] || n > item.limits[1]) fail(file, `${item.id} model answer is ${n} characters, outside ${item.limits}`);
  } else fail(file, `${item.id} unknown type ${item.type}`);
  if (item.audio && !item.audio.script?.length) fail(file, `${item.id} audio without script`);
  if (item.audio?.clip && !seen.has(item.audio.clip)) fail(file, `${item.id} uses clip ${item.audio.clip} before it is defined`);
}

const spread = (items) => [0, 1, 2, 3].map((n) => items.filter((i) => i.answer === n).length).join('/');
let count = 0;
for (const l of catalog.lessons) {
  const file = `lessons/${l.slug}.json`;
  let data;
  try { data = JSON.parse(readFileSync(join(root, file), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') fail(file, e.message); continue; }
  if (!data.teach?.method?.length) fail(file, 'teach.method missing');
  if (data.teach.example) checkItem(file, data.teach.example.item, { example: true });
  data.items.forEach((i) => checkItem(file, i));
  for (const i of data.items) if (i.skillTag && i.skillTag !== l.slug) fail(file, `${i.id} skillTag ${i.skillTag} should be ${l.slug}`);
  count += data.items.length;
  console.log(`  ${l.slug.padEnd(30)} ${String(data.items.length).padStart(2)} items  answers ①②③④ ${spread(data.items.filter((i) => i.answer != null))}`);
}
for (const t of catalog.tests) {
  const file = `tests/${t.slug}.json`;
  let data;
  try { data = JSON.parse(readFileSync(join(root, file), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') fail(file, e.message); continue; }
  const items = data.sections.flatMap((s) => s.items);
  items.forEach((i) => checkItem(file, i));
  for (const i of items) if (i.skillTag && !catalog.lessons.some((l) => l.slug === i.skillTag)) fail(file, `${i.id} skillTag ${i.skillTag} is not a lesson`);
  count += items.length;
  console.log(`  ${('test: ' + t.slug).padEnd(30)} ${String(items.length).padStart(2)} items  answers ①②③④ ${spread(items.filter((i) => i.answer != null))}`);
}
console.log(`${count} items, ${problems} problems`);
process.exitCode = problems ? 1 : 0;
