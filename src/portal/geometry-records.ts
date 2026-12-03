import { portalProgress } from '../progress';
import { GEOMETRY_KINDS, type GeometryKind, type Episode } from '../progress/evidence';
export function recordGeometry(element: HTMLElement, id: string, seed: string, example: boolean) {
  const abort = new AbortController();
  function open() {
    if (example) {
      portalProgress.example(id, seed);
      // The standard secondary worksheet prints both variants of its difficulty.
      if (id.startsWith('jr-') && /^[0-7]$/.test(seed))
        portalProgress.example(id, String(Number(seed) ^ 1));
    } else {
      const level = /^[0-7]$/.test(seed) ? Number(seed) : 0;
      portalProgress.open(id, {
        seed,
        eligible: true,
        level: id.startsWith('hs') ? 'basic' : level >= 6 ? 'transfer' : level >= 4 ? 'applied' : 'basic',
      });
    }
  }
  open();
  element.addEventListener('geometry-retry', open, { signal: abort.signal });
  element.addEventListener(
    'geometry-step',
    (event) => {
      const detail = (event as CustomEvent).detail;
      if (example || !detail || !GEOMETRY_KINDS.includes(detail.kind)) return;
      const kind = detail.kind as GeometryKind,
        value = String(detail.value ?? ''),
        yes = typeof detail.correct === 'boolean' ? detail.correct : undefined;
      const level = Number.isSafeInteger(detail.level)
        ? Math.max(0, Math.min(3, detail.level))
        : undefined;
      portalProgress.geometryStep(id, kind, value, yes, level);
      if (kind === 'hint' || kind === 'example' || kind === 'self')
        portalProgress.support(id, level ?? 1);
      if (kind === 'answer' && yes !== undefined) portalProgress.answer(id, yes, false, value);
    },
    { signal: abort.signal }
  );
  return () => abort.abort();
}
export function reasoningReport(rows: readonly Episode[]) {
  const labels: Partial<Record<GeometryKind, string>> = {
    line: '作図・補助線',
    discovery: '図形・条件の発見',
    theorem: '定理・根拠の選択',
    answer: '最終答案',
    self: '自己確認',
  };
  return (
    '<h2>図形を解く過程</h2><table><thead><tr><th>学習の段階</th><th>取り組んだ回数</th><th>最後に確かめられた回数</th></tr></thead><tbody>' +
    Object.entries(labels)
      .map(([key, label]) => {
        const marks = rows.flatMap((r) =>
          r.geometry?.[key as GeometryKind] ? [r.geometry[key as GeometryKind]!] : []
        );
        return (
          '<tr><th>' +
          label +
          '</th><td>' +
          marks.length +
          '</td><td>' +
          (key === 'self' ? '—' : marks.filter((m) => m.correct === true).length) +
          '</td></tr>'
        );
      })
      .join('') +
    '</tbody></table><p>同じ取り組みの操作は一回にまとめます。自由記述の自己確認は別に数えます。</p>'
  );
}
