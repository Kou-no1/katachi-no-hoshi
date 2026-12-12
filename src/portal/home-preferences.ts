import { COURSES, SKILLS } from './catalog';
import { svgEscape } from '../geometry/diagram';
import { readingSegments } from '../shared/furigana';
import './home-preferences.css';

export type HomePreferences = { grade: string; skill: string };
type Preference = keyof HomePreferences;

const reading = (text: string) =>
  readingSegments(text).map((part) => part.reading ?? part.text).join('');

function selection(kind: Preference, value: string) {
  return Object.hasOwn(kind === 'grade' ? COURSES : SKILLS, value) ? value : '';
}

function choices(kind: Preference, selected: string) {
  const entries = kind === 'grade'
    ? Object.keys(COURSES).map((key) => [key, reading(key)])
    : Object.entries(SKILLS).map(([key, label]) => [key, reading(label)]);
  return [['', 'おまかせ'], ...entries].map(([value, label]) =>
    '<label class="home-pref-option"><input type="radio" name="katachi-home-' + kind +
    '" data-home-pref="' + kind + '" value="' + svgEscape(value) + '"' +
    (value === selected ? ' checked' : '') + '><span>' + svgEscape(label) + '</span></label>'
  ).join('');
}

/** Preferences affect recommendations only; selecting a tile does not navigate or write records. */
export function homePreferences(prefs: HomePreferences): string {
  const grade = selection('grade', prefs.grade);
  const skill = selection('skill', prefs.skill);
  const selected = [
    grade ? reading(grade) : 'がくねんは おまかせ',
    skill ? reading(SKILLS[skill as keyof typeof SKILLS]) : 'テーマは おまかせ',
  ].join(' ・ ');
  return '<details class="portal-list atlas-prefs home-preferences" data-home-preferences>' +
    '<summary>おすすめの設定<span class="home-pref-summary">' + svgEscape(selected) + '</span></summary>' +
    '<p class="home-pref-help">それぞれ ひとつ えらんで、さいごに「この設定を使う」を おしてね。</p>' +
    '<fieldset class="home-pref-field"><legend>学年・科目</legend>' +
    '<div class="home-pref-options">' + choices('grade', grade) + '</div></fieldset>' +
    '<fieldset class="home-pref-field"><legend>好きなテーマ</legend>' +
    '<div class="home-pref-options">' + choices('skill', skill) + '</div></fieldset>' +
    '<p class="home-pref-help">えらんだ おすすめを さきに だすよ。ほかの 教材も えらべるよ。</p>' +
    '<button type="button" class="button button-primary" data-home-pref-save>この設定を使う</button>' +
    '<p class="home-pref-status" data-home-pref-status role="status" aria-live="polite"></p>' +
    '</details>';
}

/** Delegation survives home rerenders. The caller owns the existing preference persistence. */
export function mountHomePreferences(
  host: HTMLElement,
  onSave: (prefs: HomePreferences) => void,
): () => void {
  const abort = new AbortController();
  host.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-home-pref-save]');
    const form = button?.closest<HTMLElement>('[data-home-preferences]');
    if (!form) return;
    const value = (kind: Preference) => selection(kind,
      form.querySelector<HTMLInputElement>('[data-home-pref="' + kind + '"]:checked')?.value ?? '');
    onSave({ grade: value('grade'), skill: value('skill') });
    // Applying can reorder cards. Keep the learner at the setting they just changed.
    const settings = host.querySelector<HTMLDetailsElement>('[data-home-preferences]');
    if (settings) {
      settings.open = true;
      const status = settings.querySelector<HTMLElement>('[data-home-pref-status]');
      if (status) status.textContent = 'おすすめを かえたよ。';
      settings.querySelector<HTMLElement>('summary')?.focus({ preventScroll: true });
    }
  }, { signal: abort.signal });
  return () => abort.abort();
}
