import { shortDaily } from '../daily/cards';
import {courseHref,readCourseAchievements,STEP_NAMES} from './r01-topic-history';
import { cutPlay } from './cut-play';
import { cardGrid, HOME_CARDS, type MaterialCard } from './material-cards';
import { homeGrowth } from './learner-growth';
import { cardArt, type PreviewKind } from './card-art';
import { homePreferences } from './home-preferences';
import { homeHero } from './home-hero';
import { MOVIE_BY_ID } from '../movies/catalog';
import {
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
    ? pending.status === 'opened' ? (shortDaily(plan) ? 'つづきから' : 'つづきを やる') : pending.role === 'movie' ? 'どうがを みる' : 'はじめる'
    : deferred ? deferredAction(deferred) : 'けっかを みる';
  return (
    '<section class="mission-strip"><div><h2>きょうの おだい</h2><p>' +
    (active ? esc(stepTitle(active)) : '') + '<small class="mission-count">' +
    plan.steps.length + 'こ のうち ' + done + 'こ できた</small>' +
    '</p></div>' +
    dailyTrack(plan.steps) +
    '<div class="mission-actions"><a class="mission-link" href="' + (pending ? '#daily/start' : deferred ? '#daily/resume' : '#daily') + '"><span>' +
    startLabel +
    '</span><span aria-hidden="true">→</span></a>' +
    (active ? '<a class="mission-overview" href="#daily">' +
      (shortDaily(plan) ? 'すきな おだいを えらぶ' : 'ぜんぶの おだいを みる') + '</a>' : '') +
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
export function courseResume(rows:readonly Episode[],views:readonly {at:number}[],plan:DailyPlan,courses=readCourseAchievements()){
  const a=[...courses.values()].sort((x,y)=>y.updated-x.updated)[0];
  if(!a||rows.some(r=>r.updatedAt>=a.updated)||views.some(v=>v.at>=a.updated))return '';
  const current=currentDailyStep(plan);
  if(current&&plan.steps.some(s=>s.status==='opened'||s.status==='done')){
    return entry(stepHref(current),'きょうの おだい　'+stepTitle(current));
  }
  const href=courseHref(a,true);
  return entry(href,STEP_NAMES[href.split('&step=')[1]]);
}
function homeState(prefs: Preferences) {
  const rows = portalProgress.history(),
    lastId = resumeActivity() ?? portalProgress.lastTaskId() ?? '',
    last = TASK_BY_ID.get(lastId);
  const plan = homePlan(rows, prefs);
  const course=courseResume(rows,movieViews(),plan);
  return {rows,lastId,last,plan,course};
}
function homeEntrances() {
  const doors: readonly [string,string,string,PreviewKind,string][] = [
    ['#check','きほんの れんしゅう','てん・かがみ・つみき','mirror',' data-hero-start'],
    ['#courses','学校の 図形','学年から えらぶ','angle',' class="home-hero-school"'],
    ['#labs','立体で あそぶ','まわして みる','blocks',''],
    ['#lessons','どうがで みる','うごく 図で わかる','rotate',''],
  ];
  return '<nav class="home-entrances" aria-label="教材をえらぶ">'+doors.map(([href,title,detail,art,attr])=>
    '<a data-home-entrance href="'+href+'"'+attr+'><span class="home-entrance-art">'+cardArt(art)+'</span><span><strong>'+title+'</strong><small>'+detail+'</small></span></a>'
  ).join('')+'</nav>';
}
export function cardHome(prefs: Preferences) {
  const {rows,lastId,last,plan,course}=homeState(prefs);
  const resume=course || last || (lastId.startsWith('movie:') && MOVIE_BY_ID.has(lastId.slice(6))) || lastId === OBSERVATORY_ID
    ? '<section class="atlas-resume"><h2>前回のつづき</h2>'+(course || resumeLink(plan,lastId,last))+'</section>' : '';
  const returning=!!resume || rows.length>0 || movieViews().length>0 || readCourseAchievements().size>0;
  const daily='<div class="home-learning">'+mission(plan)+'</div>';
  const video='<div class="home-video">'+homeHero()+'</div>';
  const growth=homeGrowth(rows);
  return '<div class="atlas-home home-compact'+(returning?' is-returning':'')+'">'+
    (returning?resume+daily+cutPlay():cutPlay()+daily)+homeEntrances()+
    (returning?growth+video:video+growth)+
    '<a class="home-index-link button" href="#index">ぜんぶの 教材を みる <span aria-hidden="true">→</span></a></div>';
}

export function cardIndex(prefs: Preferences) {
  const {rows,last}=homeState(prefs);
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
  return '<div class="atlas-home atlas-index"><h1>ぜんぶの 教材</h1>'+
    (due.length || practice || followUp
      ? '<h3>もう一度たしかめる</h3><nav class="atlas-more">' +
        due
          .map((row) => {
            const t = TASK_BY_ID.get(row.taskId)!;
            const href = t.lab === 'reconstruction' && /^(paper:)?[0-3]$/.test(row.seed)
              ? stepHref({ id: t.id, seed: row.seed, role: 'retry', status: 'ready' }, false)
              : unitHref(t, row.seed);
            return entry(href, t.title);
          })
          .join('') +
        (practice ? entry('#unit/' + practice.unit, practice.label) : '') +
        followUp +
        '</nav>'
      : '') +
    '<section class="atlas-section" aria-labelledby="home-choices"><div class="atlas-section-head"><h2 id="home-choices">つぎに ためす おだい</h2><button type="button" class="motion-button" data-card-motion>カードの動き</button></div>' +
    homePreferences(prefs) +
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
    '<nav class="atlas-more">' +
    entry('#routes', '図形の学習星図') +
    entry('#records', '学習記録') +
    entry('#check', '８つの力をためす') +
    '</nav>' + '</section>' +
    `<a class="secret-entry" href="#block-secrets" data-secret-entry>
      <svg viewBox="0 0 66 56" width="66" height="56" aria-hidden="true" stroke="#183752" stroke-width="1.5" stroke-linejoin="round">
        <path d="M3 31l15-8 15 8v16l-15 8-15-8zM33 31l15-8 15 8v16l-15 8-15-8z" fill="#69d4ce"/>
        <path d="M3 31l15 8 15-8 15 8 15-8M18 39v16m30-16v16" fill="none"/>
        <path d="M18 9l15-8 15 8v16l-15 8-15-8z" fill="#ffcd62"/>
        <path d="M18 9l15 8 15-8M33 17v16" fill="none"/>
      </svg><span>つみきのひみつ</span><span aria-hidden="true">→</span>
    </a>` + '</div>';
}
