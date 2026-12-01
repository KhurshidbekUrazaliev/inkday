import { describe, expect, it } from 'vitest';
import { checkWriting } from '../topik.js';

const warningCodes = (answer, task) => checkWriting(answer, task).warnings.map(({ code }) => code);

describe('TOPIK writing feedback', () => {
  it('waits for text before showing feedback', () => {
    expect(checkWriting(' \r\n ', { kind: 'q54', limits: [600, 700] })).toEqual({
      length: 0,
      sentences: [],
      warnings: [],
    });
  });

  it('counts internal spaces and punctuation but ignores paragraph breaks', () => {
    expect(checkWriting('방문 수가\r\n늘었다.', { kind: 'q53' }).length).toBe(9);
  });

  it.each([
    ['q53', 200, 300],
    ['q54', 600, 700],
  ])('accepts both published length limits for %s', (kind, min, max) => {
    const task = { kind, limits: [min, max] };
    const answer = (length) => '가\n나\n' + '다'.repeat(length - 2);
    expect(warningCodes(answer(min - 1), task)).toEqual(['short']);
    expect(warningCodes(answer(min), task)).toEqual([]);
    expect(warningCodes(answer(max), task)).toEqual([]);
    expect(warningCodes(answer(max + 1), task)).toEqual(['long']);
  });

  it('accepts politeness in a message and an unfinished explanatory clause in a Q52 gap', () => {
    expect(warningCodes('연락해 주세요.', { kind: 'q51' })).toEqual([]);
    expect(warningCodes('시간이 줄어들 수 있으므로', { kind: 'q52' })).toEqual([]);
  });

  it.each([
    ['q52', '시간이 줄어듭니다.'],
    ['q53', '이용자가 늘었어요. 올해도 같은 경향을 보인다.'],
    ['q54', '참여가 중요하다.\n방법은 다양합니다.\n교육이 필요하다.'],
  ])('flags polite endings in %s, including sentences before the last', (kind, answer) => {
    expect(warningCodes(answer, { kind })).toContain('register');
  });

  it('distinguishes the plain negative copula from its polite form', () => {
    expect(warningCodes('단순한 유행이 아니다.', { kind: 'q53' })).toEqual([]);
    expect(warningCodes('단순한 유행이 아닙니다.', { kind: 'q53' })).toContain('register');
  });

  it('distinguishes colloquial intensifiers from unrelated words containing the same syllables', () => {
    expect(warningCodes('그 시기에는 일이 되게 많았다.', { kind: 'q53' })).toContain('spoken');
    expect(warningCodes('응답자들은 과거에 고되게 일한 경험을 떠올렸다.', { kind: 'q53' })).toEqual([]);
  });

  it('flags the writer’s opinion in Q53 and permits it in a developed Q54 essay', () => {
    const answer = '제 생각에는 대중교통을 개선해야 한다.\n접근성을 높이는 방법이 있다.\n지속적인 투자가 필요하다.';
    expect(warningCodes(answer, { kind: 'q53' })).toContain('opinion');
    expect(warningCodes(answer, { kind: 'q54' })).toEqual([]);
    expect(warningCodes('연간 최고는 12도였고 최저는 1도였다.', { kind: 'q53' })).toEqual([]);
  });

  it('counts nonempty paragraphs in Q54 and accepts a single paragraph in Q53', () => {
    const two = '통근 시간이 길어졌다.\n\n\n거리도 멀어졌다.';
    expect(warningCodes(two, { kind: 'q54' })).toContain('paragraphs');
    expect(warningCodes(two + '\n대중교통 개선이 필요하다.', { kind: 'q54' })).toEqual([]);
    expect(warningCodes('통근 시간이 길어졌다.', { kind: 'q53' })).toEqual([]);
  });

  it('recognizes a copied passage after original words even when its spacing changes', () => {
    const prompt = '다음 결과를 요약하시오. 도서관 이용자가 지난해보다 크게 증가하였다.';
    const task = { kind: 'q53', prompt };
    expect(warningCodes('특히 도서관 이용자가 지난해보다\n크게 증가하였다.', task)).toContain('copied');
    expect(warningCodes('도서관을 찾은 사람의 수가 전년에 비해 많아졌다.', task)).toEqual([]);
  });
});
