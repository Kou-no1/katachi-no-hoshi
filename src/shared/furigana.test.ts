import { describe, expect, it } from 'vitest';
import { readingSegments } from './furigana';

const pronounce = (value: string) => readingSegments(value).map(s => s.reading ?? s.text).join('');
describe('authored geometry readings', () => {
  it('reads theorem names, diagram operations and correspondence as words', () => {
    expect(pronounce('補助線・錯角・同位角・三平方の定理')).toBe('ほじょせん・さっかく・どういかく・さんへいほうのていり');
    expect(pronounce('角の二等分線と垂直二等分線')).toBe('かくのにとうぶんせんとすいちょくにとうぶんせん');
    expect(pronounce('立体内部の三角形を取り出す')).toBe('りったいないぶのさんかくけいをとりだす');
    expect(pronounce('三組の辺の比を比べる')).toBe('さんくみのへんのひをくらべる');
  });
  it('distinguishes fractions, minutes and counted rounds', () => {
    expect(pronounce('2分の1')).toBe('2ぶんの1');
    expect(pronounce('3分と5分')).toBe('3ぷんと5ふん');
    expect(pronounce('3回')).toBe('3かい');
    expect(pronounce('角Aと辺AB上')).toBe('かくAとへんABじょう');
  });
});
