import { describe, expect, it } from 'vitest';
import { wongoji } from '../topik.js';

function cellTexts(text, columns) {
  return wongoji(text, columns).map((row) => row.map((cell) => cell.text));
}

describe('manuscript-paper layout', () => {
  it('returns no rows for an empty answer', () => {
    expect(wongoji(' \r\n ')).toEqual([]);
  });

  it('indents each paragraph and gives Hangul syllables and interior spaces one cell each', () => {
    const rows = wongoji('봄 비\r\n\r\n새싹');
    expect(rows).toEqual([
      [
        { text: '', kind: 'indent' }, { text: '봄', kind: 'char' },
        { text: '', kind: 'space' }, { text: '비', kind: 'char' },
      ],
      [{ text: '', kind: 'indent' }, { text: '새', kind: 'char' }, { text: '싹', kind: 'char' }],
    ]);
  });

  it('wraps at twenty cells by default and suppresses a space at the start of a continuation', () => {
    const rows = wongoji('가'.repeat(19) + ' 나');
    expect(rows.map((row) => row.length)).toEqual([20, 1]);
    expect(rows[1]).toEqual([{ text: '나', kind: 'char' }]);
  });

  it('groups digits from left to right, with a last unpaired digit in its own cell', () => {
    expect(cellTexts('12345년')).toEqual([['', '12', '34', '5', '년']]);
  });

  it('pairs adjacent lowercase Latin letters and gives each capital its own cell', () => {
    expect(cellTexts('ABC abcde')).toEqual([['', 'A', 'B', 'C', '', 'ab', 'cd', 'e']]);
  });

  it.each(['.', ','])('puts %s in its own cell when there is room, or with the last letter when full', (mark) => {
    expect(wongoji('가' + mark, 3)[0][2]).toEqual({ text: mark, kind: 'punct' });
    expect(wongoji('가나' + mark + '다', 3)).toEqual([
      [{ text: '', kind: 'indent' }, { text: '가', kind: 'char' }, { text: '나', kind: 'char', shared: mark }],
      [{ text: '다', kind: 'char' }],
    ]);
  });

  it('preserves a full stop followed by a closing quotation mark in the final cell', () => {
    const rows = wongoji('간다.”', 3);
    expect(rows).toHaveLength(1);
    expect(rows[0][2]).toMatchObject({ text: '다', shared: '.”' });
  });

  it.each([
    ['(', ')'], ['[', ']'], ['“', '”'], ['‘', '’'], ['「', '」'], ['《', '》'],
  ])('wraps %s after a full line and keeps %s with the final syllable', (open, close) => {
    expect(wongoji('가나' + open + '다라' + close, 3)).toEqual([
      [{ text: '', kind: 'indent' }, { text: '가', kind: 'char' }, { text: '나', kind: 'char' }],
      [{ text: open, kind: 'punct' }, { text: '다', kind: 'char' }, { text: '라', kind: 'char', shared: close }],
    ]);
  });

  it('keeps the opening bracket with its text when only one cell is left', () => {
    expect(cellTexts('가(나)', 3)).toEqual([['', '가'], ['(', '나', ')']]);
    expect(cellTexts('가(나)', 4)).toEqual([['', '가', '(', '나']]);
    expect(wongoji('가(나)', 4)[0][3].shared).toBe(')');
  });

  it.each(['―', '……'])('uses two cells for the manuscript punctuation %s', (mark) => {
    const [row] = wongoji('가' + mark + '나');
    expect(row).toHaveLength(5);
    expect(row[1].text).toBe('가');
    expect(row.slice(2, 4).map((cell) => cell.text).join('')).toContain(mark);
    expect(row[4].text).toBe('나');
  });

  it.each(['?', '!'])('leaves one space after %s whether or not the writer already typed it', (mark) => {
    const expected = [['', '왜', mark, '', '다', '음']];
    expect(cellTexts('왜' + mark + '다음')).toEqual(expected);
    expect(cellTexts('왜' + mark + ' 다음')).toEqual(expected);
  });

  it('does not move the space after a question mark to the start of the next line', () => {
    expect(cellTexts('왜?다음', 3)).toEqual([['', '왜', '?'], ['다', '음']]);
  });
});
