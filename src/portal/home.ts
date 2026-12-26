import { mountCutPlay } from './cut-play';
import { cardHome, cardIndex } from './home-cards';
import { mountHomePreferences } from './home-preferences';
import { guideEntry, guidePage, GUIDE_UNIT_TOPICS } from './r01-guide';
import './r01-guide.css';
import './home-design.css';
import { mountHomeHero } from './home-hero';
import { mountMiniLab } from './r01-mini-lab';
import { mountMiniQuiz } from './r01-mini-quiz';
import { mountTransformMix } from './r01-transform-mix';
import { mountGuideJump } from './r01-guide-jump';
import { paidWorkbookPanel } from './r01-paid-workbook';
import { COURSE_PREFIX, COURSE_RESET, refreshTopicHistory, parentCoursePanel, courseRecommendationPanel } from './r01-topic-history';
import { researchLinks, researchUnit } from './research';
import { growthTitle, growthSummary, learnerGrowth, revisitHref, stampMark } from './learner-growth';
import { LEARNING_LABS, labCompletedCount } from '../curriculum';
import { SILHOUETTES, WORDS } from '../hirosa/catalog';
import { pictureThumbnail } from '../hirosa/thumbnail';
import { portalProgress, SKILL_STATE_LABELS } from '../progress';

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

import { SUBSKILL_LABELS, SUBSKILL_TASKS, type Subskill } from './subskills';
import { movieCards, movieLibrary, moviesForUnit } from './movies';
import { curriculumIndex, directoryGroup } from './directory';
import { freeLabCards } from './workshop-directory';
import {spatialLabLinks} from './spatial-lab-links';
import { listMode, viewSwitch } from './material-cards';
import { readProgress } from '../storage';

export const sections: Record<string, string> = {
  home: 'ホーム',
  index: 'ぜんぶの 教材',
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
function themeLinks() {
  return LESSON_THEMES.map(theme => '<a class="portal-item" href="#unit/'+theme.id+'">'+esc(theme.title)+'　→</a>').join('');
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
function paperStudioEntry(topic = '') {
  const topics: Record<string, string> = { P08: 'transform', P09: 'transform', P10: 'left-right', P13: 'blocks', E11: 'net' };
  const query = Object.hasOwn(topics, topic) ? '?unit=' + topics[topic] : '';
  return '<section class="panel" aria-label="紙の教材"><h2>図形のプリント工房</h2><p>先生・おうちの方へ。基礎A・復習B、点と線から展開図まで6系統の図入りA4プリントを選べます。</p><a class="button button-primary" style="min-height:48px;display:inline-flex;align-items:center;max-width:100%;white-space:normal" href="./r01-paper/index.html' + query + '">プリント工房をひらく</a></section>';
}
function home() { return cardHome(prefs); }
function allMaterials() { return cardIndex(prefs) + paperStudioEntry(); }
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
    (id === 'E12' ? studio() : '') +
    (['P08', 'P09', 'P10', 'P13', 'E11'].includes(id) ? paperStudioEntry(id) : '') +
    (Object.hasOwn(GUIDE_UNIT_TOPICS, id) ? guideEntry(id) : '')
  );
}
function records() {
  const s = portalProgress.summary(ids);
  const stars = readProgress().completed;
  const history = portalProgress.history();
  const { completed, stamps } = growthSummary(history);
  return (
    '<h1>学習記録</h1>' + learnerGrowth(history, 'records') + parentCoursePanel() + paidWorkbookPanel() + courseRecommendationPanel() +
    '<h2>ときかたの記録</h2><p>このブラウザでたしかめた問題</p><div class="portal-metrics">' +
    [
      ['見た問題', s.seen],
      ['初回に独力で正解', s.independent],
      ['支援付きで正解', s.supported],
      ['復習で正解', s.reviewed],
    ]
      .map(([k, v]) => '<div><strong>' + v + '</strong><span>' + k + '</span></div>')
      .join('') +
    '</div>' +
    '<details class="portal-list"><summary>あつめた スタンプを みる</summary>' +
    (completed.length
      ? '<p>スタンプを おすと、その おだいを もういちど できるよ。</p><ul class="stamp-collection">' +
        completed.map(row => {
          const level = stamps.get(row.taskId) ?? 1;
          const title = growthTitle(row);
          return '<li><a href="' + esc(revisitHref(row)) + '"><span class="stamp-imprint">' +
            stampMark(level) + '</span><span><strong>' + esc(title) + '</strong><small>' +
            ['','てん','せん','さんかく'][level] + 'の スタンプ</small></span></a></li>';
        }).join('') + '</ul>'
      : '<p>問題ができると、ここにスタンプがつくよ。</p>') +
    '</details>' +
    '<p><a class="button" href="#dashboard">くわしい記録とバックアップ</a></p>' +
    '<p><a class="button" href="./r01-course/index.html?view=records">基礎コースの れんしゅう記録</a></p>' +
    '<p><a class="button" href="./r01-deep/index.html#r01/guide">じっくり工房の 記録とつづき</a></p>' +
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
    '<h2>記録の持ち出し</h2><p>きほんの れんしゅうの記録は、このファイルに入りません。</p><p>ポータルの学習記録をファイルに保存し、ほかの端末で合わせて読みこめます。作品と基地は元の端末に残ります。</p><div class="button-row"><button class="button" data-export>記録を保存</button><label class="button portal-file">記録を読みこむ<input type="file" accept=".json,application/json" data-import></label></div><p role="status" data-file-status></p>'
  );
}
function lessons(filter: string) {
  return movieLibrary(filter) + (filter || directoryGroup() ? '' :
    '<details class="portal-list"><summary>動かして学ぶ９テーマ</summary>' + themeLinks() + '</details>');
}
function labs() {
  const heading = '<h1>自由実験室</h1>' + viewSwitch() + spatialLabLinks();
  if (!listMode()) return heading + freeLabCards();
  return (
    heading + '<a class="portal-item" href="#net-atlas">箱になる11の展開図をしらべる　→</a>' +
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
function legacyCheck() {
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
export function mountIndex(host: HTMLElement, section: string, filter: string, paper: string|null = null) {
  const abort = new AbortController();
  let stopHero = () => {};
  function render() {
    stopHero();
    let html: string;
    if (section === 'home') html = home();
    else if(section === 'index') html = allMaterials();
    else if (section === 'unit') html = unit(filter);
    else if (section === 'lessons') html = lessons(filter);
    else if (section === 'labs') html = labs();
    else if (section === 'records') html = records();
    else if (section === 'check') html = guidePage(filter,paper) + (filter ? '' : '<details class="portal-list"><summary>８つの力をためす（従来の入口）</summary>' + legacyCheck() + '</details>');
    else if (section === 'problems') {
      const tag = filter as Subskill;
      const tagged = SUBSKILL_TASKS.get(tag);
      html =
        '<h1>図形の問題集</h1><p>基準課題　' + TASKS.length + '系統</p><a class="portal-item" href="#mixed">総合問題・実力チェック →</a>' + guideEntry() + paperStudioEntry() +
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
      html = curriculumIndex(section, filter, directoryGroup(), taskList);
    }
    host.innerHTML = '<div class="portal-page">' + html + '</div>';
    refreshTopicHistory(host);
    const stopVideo = mountHomeHero(host);
    const play = new AbortController();
    mountCutPlay(host, play.signal);
    stopHero = () => { play.abort(); stopVideo(); };
    host.dispatchEvent(new Event('material-render'));
  }
  render();
  const stopMiniLab = mountMiniLab(host);
  const stopMiniQuiz = mountMiniQuiz(host);
  const stopTransformMix = mountTransformMix(host);
  const stopGuideJump = mountGuideJump(host);
  if (section === 'home' || section === 'check' || section === 'records') {
    const refresh = () => {
      refreshTopicHistory(host);
      if(section==='check')return;
      const template=document.createElement('template');
      template.innerHTML=section==='home'?home():records();
      const x=window.scrollX,y=window.scrollY;
      for(const selector of ['.atlas-resume','.home-growth','.learner-growth','details:has(.stamp-collection)']){
        const find=(root:ParentNode)=>selector.startsWith('details')
          ?Array.from(root.querySelectorAll('details')).find(el=>el.querySelector('summary')?.textContent?.includes('スタンプ'))
          :root.querySelector<HTMLElement>(selector);
        const before=find(host), after=find(template.content);
        if(!before){
          if(after&&selector==='.atlas-resume')host.querySelector('.atlas-home')?.prepend(after);
          continue;
        }
        if(!after){before.remove();continue}
        const active=document.activeElement;
        const focused=active instanceof HTMLElement&&before.contains(active);
        const index=Array.from(before.querySelectorAll('a,button,summary')).indexOf(active!);
        if(before.hasAttribute('open'))after.setAttribute('open','');
        before.replaceWith(after);
        if(focused){
          const links=after.querySelectorAll<HTMLElement>('a,button,summary');
          const target=Array.from(links).find(el=>el.getAttribute('href')===active.getAttribute('href'))??links[index]??links[0];
          target?.focus({preventScroll:true});
        }
      }
      if(section==='home'){
        const current=host.querySelector('.home-compact'), updated=template.content.querySelector('.home-compact');
        if(current&&updated&&current.classList.contains('is-returning')!==updated.classList.contains('is-returning')){
          const returning=updated.classList.contains('is-returning');
          current.classList.toggle('is-returning',returning);
          const daily=current.querySelector('.home-learning'), cut=current.querySelector('.cut-play');
          const video=current.querySelector('.home-video'), growth=current.querySelector('.home-growth');
          const active=document.activeElement;
          if(daily&&cut)current.insertBefore(returning?daily:cut,returning?cut:daily);
          if(video&&growth)current.insertBefore(returning?growth:video,returning?video:growth);
          if(active instanceof HTMLElement&&current.contains(active))active.focus({preventScroll:true});
        }
      }
      window.scrollTo(x,y);
    };
    window.addEventListener('storage', event => {
      if (event.key === null || event.key === COURSE_RESET || event.key.startsWith(COURSE_PREFIX)) refresh();
    }, { signal: abort.signal });
    window.addEventListener('pageshow', refresh, { signal: abort.signal });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refresh();
    }, { signal: abort.signal });
  }
  const stopPreferences = mountHomePreferences(host, (selected) => {
    prefs = selected;
    try {
      localStorage.setItem(PREF, JSON.stringify(prefs));
    } catch {
      /* retain the session preference */
    }
    render();
  });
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
  return () => { abort.abort(); stopPreferences(); stopHero(); stopMiniLab(); stopMiniQuiz(); stopTransformMix(); stopGuideJump(); };
}
