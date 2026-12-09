import { cardGrid, HOME_CARDS, type MaterialCard } from './material-cards';
import { learnerGrowth } from './learner-growth';
import { MOVIE_BY_ID } from '../movies/catalog';
import {
  COURSES,
  SKILLS,
  TASKS,
  TASK_BY_ID,
  LESSON_THEMES,
  inTheme,
  taskHref,
  type PortalTask,
} from './catalog';
import { OBSERVATORY_ID } from './observatory';
import { resumeActivity, resumeSeed, resumeVariant } from './resume';
import { portalProgress } from '../progress';
import { dueFigures, type Episode } from '../progress/evidence';
import { loadDaily, localDay, movieViews, type DailyPlan, type DailyStep } from '../daily/session';
import { currentDailyStep, deferredAction, deferredDailyStep, makePlan, reconcile, stepHref, stepTitle } from '../daily/planner';
import { svgEscape as esc } from '../geometry/diagram';
import { readingSegments } from '../shared/furigana';
import { suggestedPractice } from './mistakes';

const groups = {
  play: ['mirror', 'blocks'],
  school: ['perpendicular', 'congruent', 'similar'],
  challenge: ['split', 'section', 'vector'],
};
const homeDefaults = ['rotate', 'tiles', 'angle', 'net'];
const byCard = new Map(HOME_CARDS.map((c) => [c.id, c]));
const entry = (href: string, label: string) =>
  '<a class="atlas-entry" href="' +
  esc(href) +
  '"><span>' +
  esc(label) +
  '</span><span aria-hidden="true">→</span></a>';
type Preferences = { grade: string; skill: string };
function unitHref(task: PortalTask, seed?: string) {
  return ['elementary', 'auxiliary', 'junior', 'senior'].includes(task.lab)
    ? stepHref({ id: task.id, seed: seed ?? '0', role: 'retry', status: 'ready' }, false)
    : taskHref(task.id) + (task.lab === 'lesson' ? '?view=check' : '');
}
function dailyTrack(steps: DailyStep[]) {
  const points = steps.map((_, i) => [12 + 38 * i, [35, 21, 32, 10, 23][i % 5]]);
  const w = (steps.length - 1) * 38 + 24;
  return (
    '<svg class="daily-track" aria-hidden="true" viewBox="0 0 ' +
    w +
    ' 48"><path d="M' +
    points.map((p) => p.join(' ')).join(' L') +
    '" fill="none" stroke="currentColor"/>' +
    steps
      .map((s, i) => {
        const [x, y] = points[i];
        return (
          '<g transform="translate(' +
          x +
          ' ' +
          y +
          ')" stroke="currentColor" stroke-width="1.8" fill="' +
          (s.status === 'done' ? 'currentColor' : 'var(--atlas-navy)') +
          '">' +
          (s.role === 'movie' ? '<path d="m0 -5 5 5 -5 5 -5 -5Z"/>' : '<circle r="4.5"/>') +
          '</g>'
        );
      })
      .join('') +
    '</svg>'
  );
}
function homePlan(rows: readonly Episode[], prefs: Preferences) {
  const now = Date.now(),
    saved = loadDaily(),
    views = movieViews();
  return (
    saved?.day === localDay(now) && saved.steps.every((s) => stepTitle(s))
      ? reconcile(saved, rows, views)
      : makePlan(rows, views, now, prefs)
  );
}
function mission(plan: DailyPlan) {
  const done = plan.steps.filter((s) => s.status === 'done').length,
    pending = currentDailyStep(plan);
  const deferred = pending ? undefined : deferredDailyStep(plan);
  const active = pending ?? deferred;
  const startLabel = pending
    ? pending.status === 'opened' ? 'つづきを やる' : pending.role === 'movie' ? 'どうがを みる' : 'おだいを やる'
    : deferred ? deferredAction(deferred) : 'けっかを みる';
  return (
    '<section class="mission-strip"><div><h1>きょうの おだい</h1><p>' +
    (active ? esc(stepTitle(active)) : '') + '<small class="mission-count">' +
    plan.steps.length + 'こ のうち ' + done + 'こ できた</small>' +
    '</p></div>' +
    dailyTrack(plan.steps) +
    '<div class="mission-actions"><a class="mission-link" href="' + (pending ? '#daily/start' : deferred ? '#daily/resume' : '#daily') + '"><span>' +
    startLabel +
    '</span><span aria-hidden="true">→</span></a>' +
    (active ? '<a class="mission-overview" href="#daily">ぜんぶの おだいを みる</a>' : '') +
    '</div></section>'
  );
}
function resumeLink(plan: DailyPlan, lastId: string, last?: PortalTask) {
  const bookmark = resumeVariant(lastId);
  const movie = lastId.startsWith('movie:') ? MOVIE_BY_ID.get(lastId.slice(6)) : undefined;
  const previous = plan.steps.find(s =>
    (s.role === 'movie' ? 'movie:' + s.id : s.id) === lastId && s.seed === (bookmark?.seed ?? '')
  );
  let dailyStep = bookmark?.dailyDay === plan.day ? previous : undefined;
  if (bookmark?.dailyDay === undefined) {
    // Older bookmarks lost the day both on resume and when following a film's companion exercise.
    dailyStep = plan.steps.find(s => s.status === 'opened' &&
      (s === previous || (s.role === 'movie' && MOVIE_BY_ID.get(s.id)?.taskId === lastId)));
  }
  if (dailyStep) {
    const next = dailyStep.status === 'opened' ? dailyStep : currentDailyStep(plan);
    if (next) return entry(stepHref(next), 'きょうの おだい　' + stepTitle(next));
    const deferred = deferredDailyStep(plan);
    return deferred ? entry('#daily/resume', deferredAction(deferred)) : entry('#daily', 'きょうの きろくを みる');
  }
  if (movie) return entry('#movie/' + movie.id, movie.title);
  if (last) return entry(last.lab === 'lesson' ? taskHref(last.id) : unitHref(last, resumeSeed(last.id)), last.title);
  if (lastId === OBSERVATORY_ID) return entry('#observatory', '星図の観測台');
  return '<p>はじめた教材がここに出るよ。</p>';
}
function schoolSettings(prefs: Preferences) {
  const options = (map: Record<string, string>, selected: string, keys: boolean) =>
    '<option value="">おまかせ</option>' +
    Object.entries(map)
      .map(
        ([key, value]) =>
          '<option value="' +
          esc(key) +
          '" ' +
          (key === selected ? 'selected' : '') +
          '>' +
          esc(
            readingSegments(keys ? key : value)
              .map((s) => s.reading ?? s.text)
              .join('')
          ) +
          '</option>'
      )
      .join('');
  return (
    '<details class="portal-list atlas-prefs"><summary>おすすめの設定</summary><div class="portal-filters"><label>学年・科目 <select data-pref="grade">' +
    options(COURSES, prefs.grade, true) +
    '</select></label><label>好きなテーマ <select data-pref="skill">' +
    options(SKILLS, prefs.skill, false) +
    '</select></label><button class="button" data-pref-save>設定を使う</button></div></details>'
  );
}
function recommendations(prefs: Preferences) {
  const rank = (c: MaterialCard) => {
    const t = TASK_BY_ID.get(c.taskId);
    return (
      Number(!!prefs.grade && !!t?.grades.includes(prefs.grade)) * 4 +
      Number(!!prefs.skill && !!t?.skills.includes(prefs.skill)) * 2
    );
  };
  return [
    ...homeDefaults.map((id) => byCard.get(id)!),
    ...HOME_CARDS.filter((c) => !homeDefaults.includes(c.id)),
  ]
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, 4);
}
function filmCards(): MaterialCard[] {
  return [
    ['turn', 'rotate', '回る形を見よう'],
    ['cube-net', 'net', '箱がとじるところを見よう'],
    ['area-perimeter', 'tiles', '広さとまわりを見よう'],
  ].map(([id, kind, title]) => {
    const movie = MOVIE_BY_ID.get(id)!,
      card = byCard.get(kind)!;
    return {
      ...card,
      id: 'film-' + id,
      title,
      href: '#movie/' + id,
      taskId: movie.taskId,
      grade: movie.grade,
      action: movie.goal,
      learning: movie.title,
      studio: '動画図鑑',
      filmPreview: movie.id,
    };
  });
}
function practiceLinks(last: PortalTask | undefined, prefs: Preferences) {
  if (!last && !prefs.grade && !prefs.skill) return '';
  const matching = TASKS.filter(
    (t) =>
      (!prefs.grade || t.grades.includes(prefs.grade)) &&
      (!prefs.skill || t.skills.includes(prefs.skill))
  );
  const ordered = [
    ...matching.filter((t) => t.lab === 'lesson'),
    ...matching.filter((t) => t.lab !== 'lesson'),
  ];
  const suggested = TASK_BY_ID.get(portalProgress.recommend(ordered.map((t) => t.id)) ?? '');
  const links: string[] = [];
  if (suggested && suggested.id !== last?.id)
    links.push(entry(unitHref(suggested), 'つぎのおすすめ　' + suggested.title));
  if (last) {
    const theme = LESSON_THEMES.find((t) => t.id === last.unit);
    const related = inTheme(last.unit);
    const transfer =
      related.find((t) => t.level === 'transfer') ??
      TASKS.find((t) => t.lab === 'lesson' && t.level === 'transfer');
    if (last.lab === 'senior') {
      const nextSeed = ((Number(resumeSeed(last.id)) || 0) + 1) % 8;
      links.push(entry(unitHref(last, String(nextSeed)), '別の図でたしかめる'));
    } else if (transfer) links.push(entry(unitHref(transfer), '別の図でたしかめる'));
    const before = theme?.prerequisiteIds[0];
    if (before && portalProgress.needsPrerequisite(related.map((t) => t.id)))
      links.push(entry('#unit/' + before, 'ひとつ前の考え方をためす'));
  }
  return links.join('');
}
export function cardHome(prefs: Preferences) {
  const rows = portalProgress.history(),
    lastId = resumeActivity() ?? portalProgress.lastTaskId() ?? '',
    last = TASK_BY_ID.get(lastId);
  const plan = homePlan(rows, prefs);
  const picked = recommendations(prefs),
    used = new Set(picked.map((c) => c.id));
  const remaining = (group: string[]) =>
    group.filter((id) => !used.has(id)).map((id) => byCard.get(id)!);
  // Keep all twelve choices reachable when a preference moves a card into the first row.
  const play = remaining([...groups.play, 'rotate', 'tiles', 'net']),
    school = remaining([...groups.school, 'angle']),
    challenge = remaining(groups.challenge);
  const section = (id: string, title: string, cards: MaterialCard[], links: string) =>
    '<section class="atlas-section" aria-labelledby="' +
    id +
    '"><div class="atlas-section-head"><h2 id="' +
    id +
    '">' +
    title +
    '</h2></div>' +
    (cards.length ? cardGrid(cards) : '') +
    (links ? '<nav class="atlas-more" aria-label="' + title + 'の入口">' + links + '</nav>' : '') +
    '</section>';
  const due = dueFigures(
    rows,
    Date.now(),
    TASKS.map((t) => t.id)
  ).slice(0, 2);
  const practice = suggestedPractice(portalProgress);
  const followUp = practiceLinks(last, prefs);
  return (
    '<div class="atlas-home">' +
    mission(plan) +
    '<section class="atlas-resume"><h2>前回のつづき</h2>' +
    resumeLink(plan, lastId, last) +
    (rows.length ? entry('#records','わたしの あしあとを見る') : '') +
    '<button type="button" class="mb-share" data-share-url="https://manabitane.jp/katachi-no-hoshi/" data-share-title="カタチのほし" data-share-kind="material" hidden>この教材を共有</button></section>' +
    '<section class="atlas-section" aria-labelledby="home-choices"><div class="atlas-section-head"><h2 id="home-choices">えを おして えらぼう</h2><button type="button" class="motion-button" data-card-motion>カードの動き</button></div>' +
    cardGrid(picked, { id: 'home-materials' }) +
    '</section>' +
    section(
      'home-play',
      '図形であそぶ',
      play,
      entry('#labs', '自由実験室') +
        entry('#space-lab', '立体の観測台') +
        entry('#unit/hirosa', 'ひろさのたね')
    ) +
    section(
      'home-school',
      '学校の図形を学ぶ',
      school,
      entry('#courses', '学年・科目からえらぶ') +
        entry('#skills', '図形の力からえらぶ') +
        entry('#problems', '問題集をひらく')
    ) +
    section('home-films', '動画でわかる', filmCards(), entry('#lessons', '動く図形図鑑をひらく')) +
    section(
      'home-mastery',
      '図形の達人に挑戦',
      challenge,
      entry('#auxiliary', '補助線研究室') +
        entry('#compass', '作図工房') +
        entry('#proof', '証明トレーニング') +
        entry('#mixed', '総合問題・実力チェック')
    ) +
    '<section class="atlas-section"><h2>学習星図・学習記録</h2>' +
    learnerGrowth(rows, 'home') +
    '<nav class="atlas-more">' +
    entry('#routes', '図形の学習星図') +
    entry('#records', '学習記録') +
    entry('#check', '８つの力をためす') +
    '</nav>' +
    (due.length || practice || followUp
      ? '<h3>もう一度たしかめる</h3><nav class="atlas-more">' +
        due
          .map((row) => {
            const t = TASK_BY_ID.get(row.taskId)!;
            return entry(unitHref(t, row.seed), t.title);
          })
          .join('') +
        (practice ? entry('#unit/' + practice.unit, practice.label) : '') +
        followUp +
        '</nav>'
      : '') +
    schoolSettings(prefs) +
    '</section></div>'
  );
}
