import { reasoningReport } from '../portal/geometry-records';
import { portalProgress, SKILL_STATE_LABELS } from '../progress';
import { SKILLS, TASK_BY_ID, TASKS } from '../portal/catalog';
import { SUBSKILL_TASKS, SUBSKILL_LABELS } from '../portal/subskills';
import { loadDaily, localDay, movieViews, saveDaily, type DailyPlan } from './session';
import { currentDailyStep, deferredDailyStep, makePlan, reconcile, stepHref, stepTitle } from './planner';
import { shortDaily, dailyCards, dailyProgress } from './cards';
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
  const action = location.hash;
  if (action === '#daily/start' || action === '#daily/resume') {
    const plan = todayPlan();
    const step = action === '#daily/start' ? currentDailyStep(plan) : deferredDailyStep(plan);
    if (step) {
      markOpened(step);
      saveDaily(plan);
      location.replace(stepHref(step));
      return () => abort.abort();
    }
    history.replaceState(null, '', '#daily');
  }
  let displayed: DailyPlan;
  const render = () => {
    displayed = todayPlan();
    host.innerHTML = '<article class="portal-page daily-page"><div class="daily-heading"><h1 data-route-heading tabindex="-1">' +
      (shortDaily(displayed) ? 'すきな おだいを えらぶ' : 'きょうの おだい') + '</h1>' +
      dailyProgress(displayed) + '</div>' + dailyCards(displayed) +
      '<nav class="daily-footer" aria-label="きょうのおだいのリンク"><a class="button" href="#home">ホームへ</a>' +
      '<a class="button" href="#records">わたしの あしあと</a>' +
      '<a class="button" href="#dashboard">くわしい 記録</a></nav></article>';
  };
  render();
  host.addEventListener(
    'click',
    (event) => {
      const action = (event.target as Element).closest<HTMLElement>('[data-skip],[data-again]');
      if (!action) return;
      const skip = action.dataset.skip !== undefined;
      const selected = displayed.steps[Number(action.dataset.skip ?? action.dataset.again)];
      const plan = todayPlan();
      const step = selected && plan.day === displayed.day
        ? plan.steps.find(item => stepHref(item) === stepHref(selected)) : undefined;
      if (!skip && step?.status === 'skipped') {
        markOpened(step);
        saveDaily(plan);
        location.hash = stepHref(step);
        return;
      }
      if (skip && (step?.status === 'ready' || step?.status === 'opened')) {
        step.status = 'skipped';
        delete step.startedAt;
        saveDaily(plan);
      }
      render();
      (host.querySelector<HTMLElement>('[aria-current="step"] a, .daily-now h2') ??
        host.querySelector<HTMLElement>('h1'))?.focus();
    },
    { signal: abort.signal }
  );
  (host.querySelector<HTMLElement>('.daily-now h2') ?? host.querySelector<HTMLElement>('.daily-heading h1'))
    ?.focus({ preventScroll: true });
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
    '<h2>まるごと バックアップ</h2><p>きほんの れんしゅうの記録は、このファイルに入りません。</p><p>学習記録、星、作品、基地、どうぶつの アルバムと 設定を ひとつの ファイルに 保存します。</p>' +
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
