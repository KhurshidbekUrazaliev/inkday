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

  it.each([
    ['q53', '이용자가 늘었어요.올해도 같은 경향을 보인다.'],
    ['q53', '참여율이 높습니다.2025년도 마찬가지였다.'],
    ['q53', '관심이 커요\n차이는 작다.'],
    ['q53', '학교에 가요\n다음 날은 쉰다.'],
    ['q53', '이용자가 늘어요.“증가”로 분류했다.'],
    ['q53', '이용자가 늘어요.A 집단에서 변화가 컸다.'],
    ['q54', '비용이 줄었어요\r\n조사 기간은 짧았다.\n추가 연구가 필요하다.'],
    ['q53', '참여율이 높습니다 지난해에도 같은 결과였다.'],
    ['q53', '이용자가 늘었어요 지난해에도 같은 경향을 보였다.'],
  ])('catches a polite ending across a missing separator in %s: %s', (kind, answer) => {
    expect(warningCodes(answer, { kind })).toEqual(['register']);
  });

  it('counts each polite ending once and returns one register warning', () => {
    const result = checkWriting('줄었어요.늘었습니다 다시 줄어요!', { kind: 'q53' });
    expect(result.sentences).toEqual(['줄었어요.', '늘었습니다', '다시 줄어요!']);
    expect(result.warnings).toEqual([{ code: 'register', text: expect.stringContaining('3 sentences') }]);
  });

  it('preserves decimal numbers and plain prose containing nouns ending in 요', () => {
    const answer = '주요 지표는 수요 증가와 필요 인력이다.수요\n증가율은 3.5%였다.';
    const result = checkWriting(answer, { kind: 'q53' });
    expect(result.warnings).toEqual([]);
    expect(result.sentences.some((sentence) => sentence.includes('3.5%'))).toBe(true);
  });

  it('distinguishes noun headings ending in 요 from a short polite verb', () => {
    expect(warningCodes('조사 항목: 전력 수요. 연구 개요. 추가 조사 필요.', { kind: 'q53' })).toEqual([]);
    expect(warningCodes('학교에 가요.', { kind: 'q53' })).toEqual(['register']);
  });

  it('judges the writer’s register independently of quoted speech', () => {
    expect(warningCodes('한 응답자는 “시간이 늘어요. 비용도 올라요.”라고 말했다.', { kind: 'q53' })).toEqual([]);
  });

  it('allows politely worded Q51 messages with missing separators', () => {
    expect(warningCodes('먼저 가세요.문은 닫아 주세요\n감사합니다.', { kind: 'q51' })).toEqual([]);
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
