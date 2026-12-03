import { describe, expect, it } from 'vitest';
import { SENIOR } from '../movies/senior';
import { SENIOR_TASKS } from '../senior/catalog';
import { readingSegments } from './furigana';

describe('高校図形のふりがな', () => {
  it('keeps mathematical compounds and their contextual readings intact', () => {
    const read = (text: string) => readingSegments(text, true).map(s => s.reading ?? s.text).join('');
    expect(read('角を比べ、辺の比を読む')).toBe('かくをくらべ、へんのひをよむ');
    expect(read('垂心・傍心・垂足')).toBe('すいしん・ぼうしん・すいそく');
    expect(read('内分点と外分点、単位円上の偏角')).toBe('ないぶんてんとがいぶんてん、たんいえんじょうのへんかく');
    expect(read('共役複素数の実部と虚部')).toBe('きょうやくふくそすうのじつぶときょぶ');
    expect(read('定積分、区分求積、極限')).toBe('ていせきぶん、くぶんきゅうせき、きょくげん');
    expect(readingSegments('角')[0].reading).toBe('かど');
  });

  it('covers the generated questions, explanations, proof examples and film scripts', () => {
    const authored = new Set<string>();
    for (const topic of SENIOR_TASKS) {
      authored.add(topic.title);
      authored.add(topic.topic);
      for (let seed = 0; seed < topic.variantCount; seed++) {
        const question = topic.make(seed);
        const answer = question.answer;
        for (const text of [question.given, question.ask, question.hint, question.reason]) authored.add(text);
        if (answer.kind === 'choice') answer.choices.forEach(text => authored.add(text));
        if (answer.kind === 'proof') authored.add(answer.reference);
      }
    }
    for (const film of Object.values(SENIOR)) {
      authored.add(film.title);
      film.script.forEach(text => authored.add(text));
    }
    const missing = new Set<string>();
    for (const text of authored) {
      for (const part of readingSegments(text, true)) {
        if (!part.reading && /[\p{Script=Han}々]/u.test(part.text)) missing.add(part.text);
      }
    }
    expect([...missing]).toEqual([]);
  });
});
