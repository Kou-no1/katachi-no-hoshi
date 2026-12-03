import { reasoningReport } from '../portal/geometry-records';
import { portalProgress, SKILL_STATE_LABELS } from '../progress';
import { SKILLS, TASK_BY_ID, TASKS } from '../portal/catalog';
import { SUBSKILL_TASKS, SUBSKILL_LABELS } from '../portal/subskills';
import { loadDaily, localDay, movieViews, saveDaily, type DailyPlan } from './session';
import { currentDailyStep, makePlan, reconcile, roleLabels, stepHref, stepTitle } from './planner';
import { learningReport } from './report';
import {
  backupCounts,
  exportFullBackup,
  parseFullBackup,
  restoreFullBackup,
  type FullBackup,
} from '../progress/full-backup';
import './style.css';

function preferences() {
  try {
    const p = JSON.parse(localStorage.getItem('katachi-planet:portal-preferences:v1') ?? 'null');
    return {
      grade: typeof p?.grade === 'string' ? p.grade : '',
      skill: typeof p?.skill === 'string' ? p.skill : '',
    };
  } catch {
    return {};
  }
}
function todayPlan() {
  const previous = loadDaily(),
    now = Date.now(),
    rows = portalProgress.history(),
    watched = movieViews();
  const plan =
    previous?.day === localDay(now) && previous.steps.every((step) => stepTitle(step))
      ? reconcile(previous, rows, watched)
      : makePlan(rows, watched, now, preferences());
  saveDaily(plan);
  return plan;
}
export function mountDaily(host: HTMLElement): () => void {
  const abort = new AbortController();
  function markOpened(step: DailyPlan['steps'][number]) {
    step.status = 'opened';
    step.startedAt ??= Date.now();
  }
  if (location.hash === '#daily/start') {
    const plan = todayPlan();
    const current = currentDailyStep(plan);
    if (current) {
      markOpened(current);
      saveDaily(plan);
      location.replace(stepHref(current));
      return () => abort.abort();
    }
    history.replaceState(null, '', '#daily');
  }
  function openLink(step: DailyPlan['steps'][number], index: number, primary = false) {
    const label = step.status === 'opened' ? 'つづきを やる' : step.role === 'movie' ? 'どうがを みる' : 'おだいを やる';
    return '<a class="button' + (primary ? ' button-primary' : '') + '" href="' + stepHref(step) +
      '" data-open="' + index + '">' + label + '</a>';
  }
  const render = (showPlan = false) => {
    const plan = todayPlan();
    const done = plan.steps.filter(s => s.status === 'done').length;
    const current = currentDailyStep(plan);
    const index = current ? plan.steps.indexOf(current) : -1;
    const total = plan.steps.length;
    const currentPanel = current
      ? '<section class="daily-now" aria-labelledby="daily-now-title"><p>' + (index + 1) + 'つめのおだい</p>' +
        '<h2 id="daily-now-title">' + stepTitle(current) + '</h2><div class="daily-actions">' +
        openLink(current, index, true) + '<button class="button" data-skip="' + index + '">あとで やる</button></div></section>'
      : '<section class="daily-now"><h2>' + (done === total ? 'きょうのおだいを ぜんぶクリア！' : 'きょうは ここまで') +
        '</h2><a class="button button-primary" href="#records">できた おだいを みる</a></section>';
    const steps = plan.steps.map((s, i) => {
      const control = s.status === 'done' ? '<span>クリア</span>' :
        s.status === 'skipped' ? '<button class="button" data-again="' + i + '">もういちど えらぶ</button>' :
        s === current ? '<span>いまの おだい</span>' : '<div class="daily-actions">' + openLink(s, i) +
          '<button class="button" data-skip="' + i + '">あとで やる</button></div>';
      return '<li' + (s === current ? ' aria-current="step"' : '') + '><div><small>' +
        roleLabels[s.role] + '</small><strong>' + stepTitle(s) + '</strong></div>' + control + '</li>';
    });
    host.innerHTML = '<article class="portal-page daily-page"><h1>きょうの おだい</h1>' +
      '<p class="daily-count" role="status">' + total + 'こ のうち <strong>' + done + 'こ</strong> できた</p>' +
      '<progress class="daily-meter" aria-label="きょう できた おだい" max="' + total + '" value="' + done + '"></progress>' +
      currentPanel + '<details class="daily-plan"' + (showPlan ? ' open' : '') +
      '><summary>きょうのおだいを ぜんぶ みる</summary><ol class="daily-steps">' + steps.join('') +
      '</ol></details><p><a href="#home">ホームへ</a>　 <a href="#dashboard">学習の レポート</a></p></article>';
  };
  const edit = (index: number, change: (step: DailyPlan['steps'][number]) => void) => {
    const plan = todayPlan();
    if (plan.steps[index]) {
      change(plan.steps[index]);
      saveDaily(plan);
    }
  };
  host.addEventListener(
    'click',
    (event) => {
      const action = (event.target as Element).closest<HTMLElement>(
        '[data-open],[data-skip],[data-again]'
      );
      if (!action) return;
      if (action.dataset.open !== undefined) {
        edit(Number(action.dataset.open), markOpened);
      } else {
        const skip = action.dataset.skip !== undefined,
          index = Number(skip ? action.dataset.skip : action.dataset.again);
        edit(index, (s) => {
          s.status = skip ? 'skipped' : 'ready';
          delete s.startedAt;
        });
        const fromPlan = !!action.closest('.daily-plan');
        render(fromPlan);
        const nextFocus = fromPlan
          ? host.querySelector<HTMLElement>('li:nth-child(' + (index + 1) + ') :is(a,button)')
          : host.querySelector<HTMLElement>('.daily-now .button-primary');
        (nextFocus ?? host.querySelector<HTMLElement>('.daily-plan summary'))?.focus();
      }
    },
    { signal: abort.signal }
  );
  render();
  return () => abort.abort();
}
function formatDay(day: number) {
  const v = new Date(day * 86400000);
  return v.getUTCMonth() + 1 + '/' + v.getUTCDate();
}
function date(at: number) {
  return new Date(at).toLocaleDateString('ja-JP');
}
function evidenceTable(rows: { title: string; ids: string[] }[]) {
  return (
    '<table><thead><tr><th>図形の力</th><th>学習のようす</th></tr></thead><tbody>' +
    rows
      .map(({ title, ids }) => {
        const summary = portalProgress.summary(ids);
        return (
          '<tr><th>' +
          title +
          '</th><td>' +
          (summary.attempts
            ? SKILL_STATE_LABELS[portalProgress.skillState(ids)] + ' ・ ' + summary.completed + '問'
            : 'まだ 確認していません') +
          '</td></tr>'
        );
      })
      .join('') +
    '</tbody></table>'
  );
}
export function mountDashboard(host: HTMLElement): () => void {
  const abort = new AbortController();
  let staged: FullBackup | undefined,
    readToken = 0;
  const rows = portalProgress.history(),
    report = learningReport(rows, movieViews(), Date.now());
  const plan = todayPlan();
  const next = plan.steps.find((s) => s.status === 'ready' || s.status === 'opened');
  const cards = [
    ['回答した 教材', report.tasks],
    ['見おわった 動画', report.movies],
    ['はじめての 問題で 独力正解', report.fresh],
    ['新しい 類題で 独力正解', report.related],
    ['同じ 図で 独力正解', report.repeat],
    ['別の日に 同じ 図で 独力正解', report.later],
    ['支援付きの 正解', report.supported],
    ['見た おてほんの 図', report.examples],
  ];
  host.innerHTML =
    '<article class="portal-page daily-page daily-report"><h1>学習の レポート</h1><p>' +
    date(Date.now()) +
    '　この端末の 記録</p>' +
    '<div class="report-counters">' +
    cards.map(([l, n]) => '<div><strong>' + n + '</strong><span>' + l + '</span></div>').join('') +
    '</div><h2>週ごとの 学習</h2><table><thead><tr><th>週の はじめ</th><th>日数</th><th>たしかめた 図</th><th>動画</th></tr></thead><tbody>' +
    report.weeks
      .map(
        (w) =>
          '<tr><th>' +
          formatDay(w.start) +
          '</th><td>' +
          w.activeDays +
          '</td><td>' +
          w.checked +
          '</td><td>' +
          w.movies +
          '</td></tr>'
      )
      .join('') +
    '</tbody></table>' +
    reasoningReport(rows) + '<h2>もういちど ためしたい 問題</h2>' +
    (report.misses
      .filter((e) => TASK_BY_ID.has(e.taskId))
      .map(
        (e) =>
          '<a class="portal-item" href="' +
          stepHref({ id: e.taskId, seed: e.seed, role: 'retry', status: 'ready' }, false) +
          '"><span>' +
          TASK_BY_ID.get(e.taskId)!.title +
          '</span><span>' +
          date(e.updatedAt) +
          '</span></a>'
      )
      .join('') || '<p>いまは ありません。</p>') +
    (next ? '<p>つぎの おすすめ　<a href="#daily">' + stepTitle(next) + '</a></p>' : '') +
    '<h2>８つの 図形の力</h2>' +
    evidenceTable(
      Object.entries(SKILLS).map(([code, title]) => ({
        title,
        ids: TASKS.filter((t) => t.skills.includes(code)).map((t) => t.id),
      }))
    ) +
    '<details class="report-detail"><summary>くわしい 技能の記録</summary>' +
    evidenceTable([...SUBSKILL_TASKS].map(([code, ids]) => ({ title: SUBSKILL_LABELS[code], ids }))) +
    '</details>' +
    '<section class="daily-tools"><button type="button" class="button" data-report-print>レポートを 印刷</button>' +
    '<h2>まるごと バックアップ</h2><p>学習記録、星、作品、基地、どうぶつの アルバムと 設定を ひとつの ファイルに 保存します。</p>' +
    '<button class="button" data-full-save>すべて 保存</button> <label class="button portal-file">ファイルから もどす<input type="file" accept=".json,application/json" data-full-load></label>' +
    '<div data-preview></div><p role="status" aria-live="polite" data-status></p><a href="#records">学習記録へ</a></section></article>';
  const status = host.querySelector<HTMLElement>('[data-status]')!;
  const preview = host.querySelector<HTMLElement>('[data-preview]')!;
  const file = host.querySelector<HTMLInputElement>('[data-full-load]')!;
  file.addEventListener(
    'change',
    async () => {
      const token = ++readToken,
        selected = file.files?.[0];
      staged = undefined;
      preview.replaceChildren();
      if (!selected) return;
      try {
        const b = parseFullBackup(await selected.text());
        if (abort.signal.aborted || readToken !== token) return;
        staged = b;
        const c = backupCounts(b);
        preview.innerHTML =
          '<h3>ファイルの 内容</h3><p>' +
          date(b.at) +
          ' ・ 星 ' +
          c.stars +
          ' ・ 作品 ' +
          c.works +
          ' ・ 基地の たてもの ' +
          c.base +
          ' ・ アルバム ' +
          c.album +
          ' ・ 学習の 記録 ' +
          c.exercises +
          '</p><p>この端末の 学習記録と 作品を、ファイルに 保存した ときの 内容に 入れかえます。</p>' +
          '<button class="button button-primary" data-full-confirm>この 内容に もどす</button> <button class="button" data-full-cancel>やめる</button>';
        status.textContent = '内容を たしかめてください。';
        preview.querySelector<HTMLElement>('button')?.focus();
      } catch {
        if (!abort.signal.aborted && readToken === token)
          status.textContent = 'この ファイルを 読みこめませんでした。';
      }
    },
    { signal: abort.signal }
  );
  host.addEventListener(
    'click',
    async (event) => {
      const b = (event.target as Element).closest<HTMLButtonElement>('button');
      if (!b) return;
      if (b.hasAttribute('data-report-print')) {
        window.print();
        return;
      }
      if (b.hasAttribute('data-full-save')) {
        try {
          const saved = exportFullBackup(),
            blob = new Blob([JSON.stringify(saved)], { type: 'application/json' });
          const url = URL.createObjectURL(blob),
            a = document.createElement('a');
          a.href = url;
          a.download = 'katachi-all-' + new Date().toISOString().slice(0, 10) + '.json';
          a.click();
          window.setTimeout(() => URL.revokeObjectURL(url), 3000);
          status.textContent = 'バックアップを つくりました。';
        } catch {
          status.textContent = '保存できませんでした。端末の 保存設定を たしかめてください。';
        }
      }
      if (b.hasAttribute('data-full-cancel')) {
        readToken++;
        staged = undefined;
        file.value = '';
        preview.replaceChildren();
        status.textContent = 'もとの 記録を 使います。';
        file.focus();
      }
      if (b.hasAttribute('data-full-confirm') && staged) {
        const data = staged;
        b.disabled = true;
        try {
          await restoreFullBackup(data);
          location.reload();
        } catch {
          b.disabled = false;
          status.textContent = '復元できませんでした。端末の 空きと 保存設定を たしかめてください。';
        }
      }
    },
    { signal: abort.signal }
  );
  const detail = host.querySelector<HTMLDetailsElement>('.report-detail')!;
  let previouslyOpen = false;
  window.addEventListener(
    'beforeprint',
    () => {
      previouslyOpen = detail.open;
      detail.open = true;
    },
    { signal: abort.signal }
  );
  window.addEventListener(
    'afterprint',
    () => {
      detail.open = previouslyOpen;
    },
    { signal: abort.signal }
  );
  return () => abort.abort();
}
