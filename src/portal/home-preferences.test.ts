import { describe, expect, it } from 'vitest';
import { COURSES, SKILLS } from './catalog';
import { homePreferences } from './home-preferences';

function radioValues(html: string, kind: 'grade' | 'skill', checkedOnly = false) {
  return [...html.matchAll(/<input\b[^>]+>/g)]
    .map(([tag]) => tag)
    .filter((tag) => tag.includes('data-home-pref="' + kind + '"') && (!checkedOnly || / checked\b/.test(tag)))
    .map((tag) => tag.match(/value="([^"]*)"/)![1]);
}

describe('home preference tiles', () => {
  it('keeps every existing choice and one independent selection per group', () => {
    const html = homePreferences({ grade: '小4', skill: 'ROTATE' });
    expect(radioValues(html, 'grade')).toEqual(['', ...Object.keys(COURSES)]);
    expect(radioValues(html, 'skill')).toEqual(['', ...Object.keys(SKILLS)]);
    expect(radioValues(html, 'grade', true)).toEqual(['小4']);
    expect(radioValues(html, 'skill', true)).toEqual(['ROTATE']);
    expect(html).not.toContain('<select');
    expect(html).toContain('data-home-pref-save');
  });

  it('falls back to automatic recommendations for unknown or inherited keys', () => {
    for (const value of ['future-course', '__proto__', 'constructor', '"><script>bad()</script>']) {
      const html = homePreferences({ grade: value, skill: value });
      expect(radioValues(html, 'grade', true)).toEqual(['']);
      expect(radioValues(html, 'skill', true)).toEqual(['']);
      expect(html).not.toContain(value);
    }
  });
});
