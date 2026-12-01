import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import exam from '../data/ko/topik/exam.json';
import { countChars } from '../lib/topik.js';
import { TopikPage } from './Shell.jsx';
import { WongojiGrid } from './Writing.jsx';

const SAMPLE = '20대와 30대 성인 1,000명을 대상으로 운동 습관에 대해 조사하였다. 그 결과 일주일에 3번 이상 운동한다고 응답한 사람은 2020년 25%에서 2025년 41%로 크게 증가하였다.\n이러한 변화의 원인으로는 건강에 대한 관심이 높아진 것을 들 수 있다.';

const RULES = [
  ['One character per cell', 'Every Hangul syllable, capital Latin letter or punctuation mark takes its own cell.'],
  ['Spaces count', 'A space between words takes a cell and counts toward the length. Q53 and Q54 limits include spaces.'],
  ['Indent each paragraph', 'Leave the first cell of every paragraph empty. Do not leave other cells empty at the start of a line.'],
  ['No space at the start of a line', 'If a space would fall in the first cell of a new line, leave it out and start with the next word.'],
  ['Two digits or two small letters per cell', 'Numbers go two digits to a cell: 2026 fills two cells as 20 and 26. Lowercase Latin letters pair up the same way, so cm fits in one cell, while capitals such as TV take a cell each.'],
  ['Space after ? and !', 'After a question mark or an exclamation mark, leave one cell empty before the next sentence. After a full stop or a comma, go straight on.'],
  ['Long marks take two cells', 'A dash (―) and an ellipsis (……) each fill two cells.'],
  ['Punctuation at the end of a line', 'A full stop or comma after a full line shares its last cell. If only one cell is left, move an opening bracket and the text it introduces to the next line.'],
];

export default function WongojiPage() {
  const id = useId();
  const [text, setText] = useState(SAMPLE);
  const [limits, setLimits] = useState([200, 300]);
  const length = countChars(text);
  return (
    <TopikPage
      eyebrow="TOPIK II writing"
      title="원고지 practice"
      titleKo="원고지 쓰기"
      lede="On the paper test, Q53 and Q54 are written on manuscript paper. Type an answer and see where every character, space and number lands, with the rules applied."
    >
      <div className="wg-tool">
        <div className="writing">
          <div className="field">
            <label htmlFor={id}>Your text <span className="muted">(new line = new paragraph)</span></label>
            <textarea id={id} lang="ko" rows={8} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className="wg-tool__bar">
            <span className="num"><b>{length}</b> characters with spaces</span>
            <div className="seg" role="group" aria-label="Length markers">
              <button type="button" aria-pressed={limits[0] === 200} onClick={() => setLimits([200, 300])}>Q53: 200–300</button>
              <button type="button" aria-pressed={limits[0] === 600} onClick={() => setLimits([600, 700])}>Q54: 600–700</button>
            </div>
            <button type="button" className="link-btn" onClick={() => setText('')}>Clear</button>
          </div>
        </div>
        <WongojiGrid text={text} marks={limits} />
        <p className="muted tsmall">20 cells per row, as on standard manuscript paper. The numbers at the right edge mark the minimum and maximum length. A shaded cell is a paragraph indent.</p>
      </div>

      <section className="tsection" aria-labelledby="rules-title">
        <h2 className="h2" id="rules-title">The rules</h2>
        <ol className="rules">
          {RULES.map(([t, d]) => <li key={t}><b>{t}.</b> {d}</li>)}
        </ol>
        <p className="muted tsmall">
          Writing outside the answer box earns no points. For every rule with examples, read the{' '}
          <a href={exam.sources.wongojiGuide} target="_blank" rel="noopener noreferrer">official 원고지 guide (PDF)</a> and{' '}
          <a href="https://wongoji.com/rules" target="_blank" rel="noopener noreferrer">wongoji.com</a>. Practise the tasks themselves in the{' '}
          <Link to="/topik/lesson/topik2-writing-53" className="link">Q53</Link> and <Link to="/topik/lesson/topik2-writing-54" className="link">Q54</Link> lessons.
        </p>
      </section>
    </TopikPage>
  );
}
