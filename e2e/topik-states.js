import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const catalog = JSON.parse(await readFile(new URL('../src/data/ko/topik/catalog.json', import.meta.url)));
const pages = [
  ['topik', 'Prepare for TOPIK'],
  ['topik/guide', 'The TOPIK exam guide'],
  ...catalog.skills.map(({ id, title }) => [`topik/${id}`, title]),
  ['topik/tests', 'Mock tests'],
  ['topik/notebook', 'Wrong-answer notebook'],
  ['topik/plan', 'Study plan'],
  ['topik/resources', 'Resources'],
  ['topik/wongoji', '원고지 practice'],
];
const lessons = catalog.lessons.map(({ slug, title }) => [`topik/lesson/${slug}`, title]);
const tests = catalog.tests.map(({ slug, title }) => [`topik/test/${slug}`, title]);

export const topikStates = [
  ...[...pages, ...lessons, ...tests].map(([path]) => path),
  'topik/practising', 'topik/practice-feedback', 'topik/timed-question', 'topik/answer-sheet',
  'topik/test-result', 'topik/saved-questions',
  'topik/section-break', 'topik/writing-question', 'topik/writing-self-score',
];

export async function visitTopik(page, open, activate, scan) {
  for (const [path, title] of pages) {
    await open(path, '.topik h1');
    const heading = await page.getByRole('heading', { level: 1 }).innerText();
    assert.ok(heading.includes(title), `${path} displayed "${heading}"`);
    if (path === 'topik/guide') {
      const schedule = page.getByRole('region', { name: /test dates \(scrolls sideways\)/ });
      if (await schedule.evaluate(node => node.scrollWidth > node.clientWidth)) {
        await schedule.focus();
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(() => document.activeElement.scrollLeft > 0);
      }
    }
    await scan(path);
    const skill = catalog.skills.find(({ id }) => path === `topik/${id}`);
    const linkedPages = skill ? catalog.lessons.filter(lesson => lesson.skill === skill.id) :
      path === 'topik/tests' ? catalog.tests : [];
    for (const linked of linkedPages) {
      const detailPath = `topik/${skill ? 'lesson' : 'test'}/${linked.slug}`;
      const link = page.locator(`main a[href$="/${detailPath}"]`).first();
      // Check the static deep link and exercise the learner's normal navigation path.
      const url = new URL(await link.getAttribute('href'), page.url()).href;
      const response = await page.request.get(url);
      assert.equal(response.status(), 200, url);
      await response.dispose();
      await activate(link);
      await page.waitForURL(url);
      await page.locator(skill ? 'main .practice-start' : 'main .test-intro').waitFor();
      assert.ok((await page.getByRole('heading', { level: 1 }).innerText()).includes(linked.title), detailPath);
      await scan(detailPath);
      await activate(page.getByRole('link', { name: skill ? `All ${skill.id} lessons` : 'All mock tests', exact: true }));
    }
  }

  await open('topik/lesson/topik1-reading-topic', '.practice-start');
  const practice = page.getByRole('region', { name: 'Practice', exact: true });
  await activate(practice.getByRole('button', { name: 'Start practice' }));
  const firstOption = practice.getByRole('button', { name: /^Option 1:/ });
  await firstOption.waitFor();
  await scan('topik/practising');
  await activate(firstOption);
  await practice.locator('.explain').waitFor();
  await scan('topik/practice-feedback');

  await open('topik/test/topik2-reading-sprint', '.test-intro');
  await activate(page.getByRole('button', { name: 'Start the test' }));
  await page.getByRole('timer').waitFor();
  await scan('topik/timed-question');
  await activate(page.getByRole('checkbox', { name: 'Flag to review' }));
  await activate(page.getByRole('button', { name: 'Answer sheet' }));
  const sheet = page.getByRole('complementary', { name: 'Answer sheet' });
  await sheet.getByRole('button', { name: /not answered, flagged/ }).waitFor();
  await scan('topik/answer-sheet');
  page.once('dialog', dialog => dialog.accept());
  await activate(sheet.getByRole('button', { name: 'Finish reading' }));
  await page.getByRole('heading', { name: 'By section' }).waitFor();
  await scan('topik/test-result');
  await activate(page.getByRole('link', { name: 'Open the notebook' }));
  await page.getByRole('heading', { name: 'Saved questions' }).waitFor();
  await page.getByText('Loading…', { exact: true }).first().waitFor({ state: 'hidden' });
  await scan('topik/saved-questions');

  await open('topik/test/topik2-mock-a', '.test-intro');
  await activate(page.getByRole('button', { name: 'Start the test' }));
  async function finishSection(skill) {
    await activate(page.getByRole('button', { name: 'Answer sheet' }));
    page.once('dialog', dialog => dialog.accept());
    await activate(page.getByRole('complementary', { name: 'Answer sheet' })
      .getByRole('button', { name: `Finish ${skill}` }));
  }
  await finishSection('listening');
  await page.getByRole('heading', { name: 'Next: Writing' }).waitFor();
  await scan('topik/section-break');
  await activate(page.getByRole('button', { name: 'Start writing' }));
  await page.getByRole('textbox').first().fill('참석할 수 있습니다.');
  await scan('topik/writing-question');
  await finishSection('writing');
  await activate(page.getByRole('button', { name: 'Start reading' }));
  await finishSection('reading');
  await page.getByRole('heading', { name: 'Score your writing' }).waitFor();
  await scan('topik/writing-self-score');
}
