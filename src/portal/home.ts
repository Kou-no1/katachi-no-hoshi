import { rotationChart } from './star-chart';
import { researchLinks, researchUnit } from './research';
import { stampLevel } from '../progress/evidence';
import { LEARNING_LABS, labCompletedCount } from '../curriculum';
import { SILHOUETTES, WORDS } from '../hirosa/catalog';
import { pictureThumbnail } from '../hirosa/thumbnail';
import { portalProgress, SKILL_STATE_LABELS } from '../progress';
import { dueFigures } from '../progress/evidence';
import {
  COURSES,
  ELEMENTARY_UNITS,
  LESSON_THEMES,
  SKILLS,
  TASK_BY_ID,
  TASKS,
  inTheme,
  taskHref,
  type PortalTask,
} from './catalog';
import { diagram } from './art';
import { suggestedPractice } from './mistakes';
import { readingSegments } from '../shared/furigana';
import { SUBSKILL_LABELS, SUBSKILL_TASKS, type Subskill } from './subskills';
import { resumeActivity, resumeSeed } from './resume';
import { stepHref } from '../daily/planner';
import { movieCards, movieLibrary, moviesForUnit } from './movies';
import { MOVIES } from '../movies/catalog';
import { readProgress } from '../storage';

export const sections: Record<string, string> = {
  home: 'ホーム',
  courses: '学年・科目',
  skills: '図形の力',
  lessons: '動く図形図鑑',
  problems: '問題集',
  labs: '自由実験室',
  records: '学習記録',
};
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  );
const ids = TASKS.map((t) => t.id);
const groups = (items: PortalTask[]) => [...new Set(items.map((t) => t.unitTitle))];
const link = (t: PortalTask) =>
  '<a class="portal-item" href="' +
  taskHref(t.id) +
  (t.lab === 'lesson' ? '?view=check' : '') +
  '"><span>' +
  (t.lab === 'lesson' || t.lab === 'preschool' ? Number(t.id.split('-').at(-1)) + '　' : '') +
  esc(t.title) +
  '</span><span aria-hidden="true">↗</span></a>';
function taskList(items: PortalTask[], expanded = false) {
  return groups(items)
    .map((group) => {
      const entries = items.filter((t) => t.unitTitle === group);
      return (
        '<details class="portal-list" ' +
        (expanded ? 'open' : '') +
        '><summary>' +
        esc(group) +
        ' <small>' +
        entries.length +
        '問</small></summary>' +
        entries.map(link).join('') +
        '</details>'
      );
    })
    .join('');
}
function themeCard(id: string) {
  const theme = LESSON_THEMES.find((t) => t.id === id)!;
  return (
    '<a class="portal-theme" href="#unit/' +
    id +
    '"><span class="portal-figure">' +
    diagram(id) +
    '</span><strong>' +
    esc(theme.title) +
    '</strong><span>' +
    inTheme(id).length +
    '問　→</span></a>'
  );
}
const studio = () =>
  '<a class="seed-link" href="#unit/hirosa"><div><small>面積の実験室</small><h3>ひろさのたね</h3><p>タイルをならべて、どうぶつの形をうめよう。</p></div>' +
  diagram('hirosa') +
  '<b aria-hidden="true">↗</b></a>';
type Preferences = { grade: string; skill: string };
const PREF = 'katachi-planet:portal-preferences:v1';
let prefs: Preferences = { grade: '', skill: '' };
try {
  const saved = JSON.parse(localStorage.getItem(PREF) ?? 'null');
  if (saved)
    prefs = {
      grade: Object.hasOwn(COURSES, saved.grade) ? saved.grade : '',
      skill: Object.hasOwn(SKILLS, saved.skill) ? saved.skill : '',
    };
} catch {
  /* settings are optional */
}
function home() {
  const last = TASK_BY_ID.get(resumeActivity() ?? portalProgress.lastTaskId() ?? '');
  const matching = TASKS.filter(
    (t) =>
      (!prefs.grade || t.grades.includes(prefs.grade)) &&
      (!prefs.skill || t.skills.includes(prefs.skill))
  );
  const candidates = [
    ...matching.filter((t) => t.lab === 'lesson'),
    ...matching.filter((t) => t.lab !== 'lesson'),
  ];
  const suggested = portalProgress.recommend(candidates.map((t) => t.id));
  const next = last ?? TASK_BY_ID.get(suggested ?? '') ?? inTheme('P08')[0];
  const review = dueFigures(portalProgress.history(), Date.now(), ids).slice(0, 2);
  const staticItem = next.lab === 'senior' ? next :
    inTheme(next.unit).find((t) => t.level === 'transfer') ??
    TASKS.find((t) => t.lab === 'lesson' && t.level === 'transfer');
  const suggestedTask = suggested ? TASK_BY_ID.get(suggested) : undefined;
  const previousTheme = LESSON_THEMES.find((t) => t.id === last?.unit);
  const supportTheme =
    previousTheme && portalProgress.needsPrerequisite(inTheme(previousTheme.id).map((t) => t.id))
      ? previousTheme.prerequisiteIds[0]
      : undefined;
  const practice = suggestedPractice(portalProgress);
  const suggestions =
    (practice
      ? '<a class="portal-item" href="#unit/' +
        practice.unit +
        '"><span>' +
        esc(practice.label) +
        '</span><span>→</span></a>'
      : '') +
    (candidates.length ? '' : '<p>この設定の教材は準備中です。ほかの単元からもはじめられます。</p>') +
    (last && suggestedTask && suggestedTask.id !== last.id
      ? '<p>つぎのおすすめ</p>' + link(suggestedTask)
      : '') +
    (supportTheme
      ? '<a class="portal-item" href="#unit/' +
        supportTheme +
        '"><span>ひとつ前の考え方をためす</span><span>→</span></a>'
      : '');
  const options = (obj: Record<string, string>, v: string, labels: boolean) =>
    '<option value="">おまかせ</option>' +
    Object.entries(obj)
      .map(
        ([k, s]) =>
          '<option value="' +
          k +
          '" ' +
          (v === k ? 'selected' : '') +
          '>' +
          esc(
            readingSegments(labels ? s : k)
              .map((part) => part.reading ?? part.text)
              .join('')
          ) +
          '</option>'
      )
      .join('');
  return (
    '<section class="sky-cover"><div><h1>星図の観測台</h1><p>かたちを まわして、てんせんの おてほんに かさねよう。</p><a class="sky-primary" href="#observatory">もんだいを ひらく</a></div>' + rotationChart() + '</section>' +
    (last
      ? '<a class="portal-item" href="' +
        (['elementary', 'auxiliary', 'junior','senior'].includes(last.lab)
          ? stepHref(
              { id: last.id, seed: resumeSeed(last.id) ?? '0', role: 'retry', status: 'ready' },
              false
            )
          : taskHref(last.id)) +
        '">つづきから　' +
        esc(last.title) +
        '　→</a>'
      : '') +
    '<a class="portal-item" href="#daily"><span>今日の学習</span><span>5〜10分　→</span></a>' +
    researchLinks +
    '<div class="home-features"><a class="film-link" href="#lessons"><div><small>動く図形図鑑</small><h3>図形の動画</h3><p>予想して、動きを見てみよう。</p></div><img width="144" height="81" loading="lazy" alt="" src="' +
    import.meta.env.BASE_URL +
    'movie-thumbs/cube-net.png"></a>' +
    studio() +
    '</div>' +
    '<div class="portal-home-grid"><section><h2>自分でえらぶ</h2><div class="portal-indices"><a href="#routes">図形の学習星図 →</a><a href="#mixed">総合問題・実力チェック →</a>' +
    Object.entries(sections)
      .filter(([k]) => k !== 'home' && k !== 'records')
      .map(([k, s]) => '<a href="#' + k + '"><span>' + s + '</span><span>→</span></a>')
      .join('') +
    '</div></section><section><h2>思い出してみよう</h2>' +
    (review.length
      ? review
          .map(({ taskId, seed }) => {
            const t = TASK_BY_ID.get(taskId)!;
            return ['elementary', 'auxiliary', 'junior','senior'].includes(t.lab)
              ? '<a class="portal-item" href="' +
                  stepHref({ id: taskId, seed, role: 'retry', status: 'ready' }, false) +
                  '"><span>' +
                  esc(t.title) +
                  '</span><span>↗</span></a>'
              : link(t);
          })
          .join('')
      : '<p>問題をたしかめると、あとでここに復習が出るよ。</p>') +
    (staticItem
      ? '<a class="portal-item" href="' +
        taskHref(staticItem.id) +
        (staticItem.lab === 'senior' ? '?view=check&seed=' + ((Number(resumeSeed(staticItem.id) ?? 0) + 1) % 8) : staticItem.lab === 'lesson' ? '?view=check' : '') +
        '"><span>別の図でたしかめる</span><span>→</span></a>'
      : '') +
    suggestions +
    '<a class="portal-item" href="#check"><span>８つの力をためす</span><span>→</span></a></section></div>' +
    '<details class="portal-list"><summary>おすすめの設定</summary><div class="portal-filters"><label>学年・科目 <select data-pref="grade">' +
    options(COURSES, prefs.grade, false) +
    '</select></label><label>好きなテーマ <select data-pref="skill">' +
    options(SKILLS, prefs.skill, true) +
    '</select></label><button class="button" data-pref-save>設定を使う</button></div></details>'
  );
}
function animalIndex() {
  const levels = WORDS.levelNames.map((name, index) => {
    const cards = SILHOUETTES.filter((picture) => picture.level === index + 1).map(
      (picture) =>
        '<a class="portal-animal" href="' +
        taskHref('hirosa-' + picture.id) +
        '">' +
        pictureThumbnail(picture) +
        '<span>' +
        esc(picture.name) +
        '</span></a>'
    );
    return (
      '<section><h2>' +
      esc(name) +
      '</h2><div class="portal-animals">' +
      cards.join('') +
      '</div></section>'
    );
  });
  return (
    '<h1>ひろさのたね</h1><p>タイルで形をうめよう。すきなどうぶつをえらんでね。</p>' +
    levels.join('') +
    '<a class="portal-item" href="#unit/E12"><span>面積の学習へ</span><span>→</span></a>'
  );
}
function unit(id: string) {
  if (id === 'hirosa') return animalIndex();
  const senior = TASKS.filter(t => t.lab === 'senior' && t.unit === id);
  if (senior.length) return '<h1>'+esc(senior[0].grades[0])+'</h1>'+taskList(senior,true)+'<h2>動画で見る</h2>'+movieCards(moviesForUnit(id));
  if (/^(j[1-3]|aux-(?:[1-9]|10))$/.test(id)) return researchUnit(id, TASKS);
  const theme = LESSON_THEMES.find((u) => u.id === id);
  const school = TASKS.filter((t) => t.lab === 'elementary' && t.unit === id);
  const films = moviesForUnit(id);
  const extra =
    (films.length ? '<h2>動画で見る</h2>' + movieCards(films) : '') +
    (school.length ? '<h2>図を変えてとく問題</h2>' + taskList(school, true) : '') +
    (id === 'E11' ? '<a class="portal-item" href="#net-atlas">箱になる11の展開図をしらべる　→</a>' : '');
  if (!theme)
    return school.length
      ? '<h1>' + esc(ELEMENTARY_UNITS[id]) + '</h1>' + extra
      : '<p>この単元は見つかりません。</p>';
  const items = inTheme(id);
  const related = (keys: readonly string[]) =>
    keys
      .map((key) => {
        const u = LESSON_THEMES.find((t) => t.id === key);
        return u ? '<a class="button" href="#unit/' + key + '">' + esc(u.title) + '</a>' : '';
      })
      .join('');
  const before = related(theme.prerequisiteIds),
    after = related(
      LESSON_THEMES.filter((t) => (t.prerequisiteIds as readonly string[]).includes(id)).map((t) => t.id)
    );
  return (
    '<h1>' +
    esc(theme.title) +
    '</h1><div class="unit-cover">' +
    diagram(id) +
    '<div><p>' +
    esc(theme.grade) +
    ' ・ ' +
    esc(SKILLS[theme.skill as keyof typeof SKILLS] ?? theme.skill) +
    '</p><a class="button button-primary" href="' +
    taskHref(items[0].id) +
    '">解説からはじめる　→</a></div></div>' +
    (before ? '<p class="portal-related">先にためす　' + before + '</p>' : '') +
    (after ? '<p class="portal-related">つぎにつながる単元　' + after + '</p>' : '') +
    '<h2>問題をえらぶ</h2>' +
    taskList(items, true) +
    extra +
    (id === 'E12' ? studio() : '')
  );
}
function records() {
  const s = portalProgress.summary(ids);
  const stars = readProgress().completed;
  const history = portalProgress.history();
  const finished = [
    ...new Set(
      history
        .filter((e) => e.correct || e.practiceFinished || e.source === 'completion')
        .map((e) => e.taskId)
    ),
  ];
  return (
    '<h1>学習記録</h1><a class="button" href="#dashboard">くわしい記録とバックアップ</a><p>このブラウザでたしかめた問題</p><div class="portal-metrics">' +
    [
      ['見た問題', s.seen],
      ['初回に独力で正解', s.independent],
      ['支援付きで正解', s.supported],
      ['復習で正解', s.reviewed],
    ]
      .map(([k, v]) => '<div><strong>' + v + '</strong><span>' + k + '</span></div>')
      .join('') +
    '</div>' +
    '<details class="portal-list"><summary>れんしゅうスタンプ</summary>' +
    (finished
      .map(
        (id) =>
          '<a class="portal-item" href="' +
          (id === 'obs-quarter' ? '#observatory' : taskHref(id)) +
          '">' +
          esc(id === 'obs-quarter' ? '星図の観測台' : (TASK_BY_ID.get(id)?.title ?? id)) +
          '　' +
          stampLevel(history, id) +
          '／3かい</a>'
      )
      .join('') || '<p>問題ができると、ここにスタンプがつくよ。</p>') +
    '</details>' +
    '<h2>図形の力ごとの記録</h2>' +
    Object.entries(SKILLS)
      .map(([skill, label]) => {
        const keys = TASKS.filter((t) => t.skills.includes(skill)).map((t) => t.id);
        const info = portalProgress.summary(keys);
        return (
          '<p class="portal-item"><span>' +
          label +
          '</span><span>' +
          SKILL_STATE_LABELS[portalProgress.skillState(keys)] +
          ' ・ ' +
          info.completed +
          '問 完成／' +
          info.attempts +
          '回 確認</span></p>'
        );
      })
      .join('') +
    '<details class="portal-list"><summary>くわしい技能の記録</summary>' +
    Array.from(SUBSKILL_TASKS, ([tag, taskIds]) => {
      const detail = portalProgress.summary(taskIds);
      return (
        '<a class="portal-item" href="#problems/' +
        tag +
        '"><span>' +
        SUBSKILL_LABELS[tag] +
        '</span><span>' +
        SKILL_STATE_LABELS[portalProgress.skillState(taskIds)] +
        ' ・ ' +
        detail.completed +
        '問 完成</span></a>'
      );
    }).join('') +
    '</details>' +
    '<details class="portal-list"><summary>ラボで集めた星</summary>' +
    LEARNING_LABS.map(
      (l) =>
        '<p class="portal-item"><span>' +
        l.name +
        '</span><span>' +
        labCompletedCount(l.id, stars) +
        ' / ' +
        l.goal +
        '</span></p>'
    ).join('') +
    '</details>' +
    (portalProgress.persistent
      ? ''
      : '<p role="status">この端末に記録できません。ページを閉じる前にファイルに保存できます。</p>') +
    '<h2>記録の持ち出し</h2><p>ポータルの学習記録をファイルに保存し、ほかの端末で合わせて読みこめます。作品と基地は元の端末に残ります。</p><div class="button-row"><button class="button" data-export>記録を保存</button><label class="button portal-file">記録を読みこむ<input type="file" accept=".json,application/json" data-import></label></div><p role="status" data-file-status></p>'
  );
}
function lessons(filter: string) {
  return (
    movieLibrary(filter) +
    '<h2>動かして学ぶ９テーマ</h2><div class="portal-themes">' +
    LESSON_THEMES.map((t) => themeCard(t.id)).join('') +
    '</div>'
  );
}
function labs() {
  return (
    '<h1>自由実験室</h1><a class="portal-item" href="#net-atlas">箱になる11の展開図をしらべる　→</a>' +
    researchLinks +
    '<a class="portal-item" href="#observatory">星図の観測台　→</a>' +
    studio() +
    '<nav class="lab-nav">' +
    LEARNING_LABS.map(
      (l) =>
        '<a class="lab-card" href="#' +
        l.id +
        '"><span class="lab-icon"><svg viewBox="0 0 64 64" aria-hidden="true">' +
        l.icon +
        '</svg></span><span><strong>' +
        l.name +
        '</strong><span class="lab-caption">' +
        l.caption +
        '</span></span></a>'
    ).join('') +
    '</nav>'
  );
}
function check() {
  return (
    '<h1>どこからはじめる？</h1><p>気になる力の問題を１つえらぼう。いつでもここにもどれるよ。</p>' +
    Object.entries(SKILLS)
      .map(([key, label]) => {
        const candidates = TASKS.filter((t) => t.skills.includes(key));
        const list = [...candidates.filter((t) => t.level === 'basic'), ...candidates];
        const two = [...new Map(list.map((t) => [t.id, t])).values()].slice(0, 2);
        return (
          '<details class="portal-list"><summary>' +
          label +
          '</summary>' +
          two.map(link).join('') +
          '</details>'
        );
      })
      .join('')
  );
}
export function mountIndex(host: HTMLElement, section: string, filter: string) {
  const abort = new AbortController();
  function render() {
    let html: string;
    if (section === 'home') html = home();
    else if (section === 'unit') html = unit(filter);
    else if (section === 'lessons') html = lessons(filter);
    else if (section === 'labs') html = labs();
    else if (section === 'records') html = records();
    else if (section === 'check') html = check();
    else if (section === 'problems') {
      const tag = filter as Subskill;
      const tagged = SUBSKILL_TASKS.get(tag);
      html =
        '<h1>図形の問題集</h1><p>基準課題　' + TASKS.length + '系統</p><a class="portal-item" href="#mixed">総合問題・実力チェック →</a>' +
        (tagged
          ? '<h2>' +
            SUBSKILL_LABELS[tag] +
            '</h2>' +
            taskList(
              tagged.map((id) => TASK_BY_ID.get(id)!),
              true
            ) +
            '<a href="#problems">すべての問題へ</a>'
          : '<label class="portal-search">問題や単元を探す<input type="search" placeholder="例　面積" data-search></label><div data-results>' +
            taskList(TASKS) +
            '</div>');
    } else {
      const byGrade = section === 'courses';
      const map: Record<string, string> = byGrade ? COURSES : SKILLS;
      const selected = Object.hasOwn(map, filter) ? filter : '';
      const filtered = TASKS.filter((t) => (byGrade ? t.grades : t.skills).includes(selected));
      html =
        '<h1>' +
        sections[section] +
        '</h1><nav class="portal-chips">' +
        Object.entries(map)
          .map(
            ([k, v]) =>
              '<a href="#' +
              section +
              '/' +
              encodeURIComponent(k) +
              '" ' +
              (selected === k ? 'aria-current="page"' : '') +
              '>' +
              esc(byGrade ? k : v) +
              '</a>'
          )
          .join('') +
        '</nav>' +
        (byGrade && MOVIES.some((m) => m.grade === selected)
          ? '<a class="portal-item" href="#lessons/' +
            encodeURIComponent(selected) +
            '">この学年の動画へ　→</a>'
          : '') +
        (selected
          ? '<h2>' +
            esc(map[selected]) +
            '</h2>' +
            (filtered.length ? taskList(filtered) : '<p>この科目の教材は準備中です。</p>')
          : '<p>' +
            (byGrade ? '学年や科目' : 'ためしたい力') +
            'をえらぶと、つながる教材が見つかります。</p>');
    }
    host.innerHTML = '<div class="portal-page">' + html + '</div>';
  }
  render();
  host.addEventListener(
    'input',
    (event) => {
      const input = event.target as HTMLInputElement;
      if (!input.matches('[data-search]')) return;
      const q = input.value.trim();
      const results = TASKS.filter((t) => (t.title + t.unitTitle + t.grades.join('')).includes(q));
      host.querySelector('[data-results]')!.innerHTML = results.length
        ? taskList(results, !!q)
        : '<p>見つかりませんでした。</p>';
    },
    { signal: abort.signal }
  );
  host.addEventListener(
    'click',
    (event) => {
      const button = (event.target as Element).closest('button');
      if (button?.hasAttribute('data-pref-save')) {
        prefs = {
          grade: host.querySelector<HTMLSelectElement>('[data-pref=grade]')!.value,
          skill: host.querySelector<HTMLSelectElement>('[data-pref=skill]')!.value,
        };
        try {
          localStorage.setItem(PREF, JSON.stringify(prefs));
        } catch {
          /* retain the session preference */
        }
        render();
      }
      if (button?.hasAttribute('data-export')) {
        const url = URL.createObjectURL(
          new Blob([portalProgress.exportJSON()], { type: 'application/json' })
        );
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = 'katachi-learning.json';
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    },
    { signal: abort.signal }
  );
  host.addEventListener(
    'change',
    async (event) => {
      const input = event.target as HTMLInputElement;
      if (!input.matches('[data-import]') || !input.files?.length) return;
      try {
        const file = input.files[0];
        const data = await file.text();
        if (abort.signal.aborted) return;
        portalProgress.importJSON(data);
        render();
        host.querySelector('[data-file-status]')!.textContent = '記録を合わせました。';
      } catch {
        if (abort.signal.aborted) return;
        host.querySelector('[data-file-status]')!.textContent = 'このファイルは読みこめませんでした。';
      }
    },
    { signal: abort.signal }
  );
  return () => abort.abort();
}
