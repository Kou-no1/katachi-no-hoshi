import { Vector3, Euler } from 'three';
import { boxCorners, boxEdges, sliceBox, distance3, type Box } from './model';
import type { Point2, Point3 } from '../geometry/solids';
import './style.css';
const letters = 'ABCDEFGH';
const f = (x: number) => String(Number(x.toFixed(2)));
const seg = (a: Point2, b: Point2, attrs = '') =>
  '<line x1="' +
  f(a[0]) +
  '" y1="' +
  f(a[1]) +
  '" x2="' +
  f(b[0]) +
  '" y2="' +
  f(b[1]) +
  '" ' +
  attrs +
  '/>';
function sectionArt(points: readonly Point2[]) {
  if (points.length < 3) return '<p>面積のある断面はありません。</p>';
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs),
    h = Math.max(...ys) - Math.min(...ys);
  const scale = 130 / Math.max(w, h, 1);
  const verts = points.map(([x, y]) => [
    100 + (x - (Math.max(...xs) + Math.min(...xs)) / 2) * scale,
    85 - (y - (Math.max(...ys) + Math.min(...ys)) / 2) * scale,
  ]);
  return (
    '<svg viewBox="0 0 200 170" role="img" aria-label="断面の正面図"><polygon class="slice" points="' +
    verts.map((p) => p.join(',')).join(' ') +
    '"/>' +
    verts.map(([x, y], i) => '<text x="' + x + '" y="' + (y - 5) + '">' + (i + 1) + '</text>').join('') +
    '</svg>'
  );
}
export function mountSpatial(root: HTMLElement) {
  const abort = new AbortController(),
    sig = { signal: abort.signal };
  const field = (key: string, label: string, v: number) =>
    '<label>' +
    label +
    ' <input type="number" data-field="' +
    key +
    '" value="' +
    v +
    '" step="any"></label>';
  const sel = (k: string) =>
    '<select aria-label="' +
    (k === 'p' ? '一つ目の頂点' : '二つ目の頂点') +
    '" data-vertex="' +
    k +
    '">' +
    [...letters]
      .map(
        (l, i) =>
          '<option value="' + i + '" ' + (k === 'q' && i === 7 ? 'selected' : '') + '>' + l + '</option>'
      )
      .join('') +
    '</select>';
  root.innerHTML =
    '<article class="space-lab"><h1>立体の観測台</h1><p>箱の中の直角三角形と、切り口の形をしらべよう。</p><div class="space-layout"><section><svg class="space-main" viewBox="0 0 420 320" role="img" aria-label="回せる直方体と内部の線"></svg><p class="space-distance"></p><h2>取り出した断面</h2><div class="space-flat"></div></section><aside><label>横にまわす<input data-slider="yaw" type="range" min="-180" max="180" value="34"></label><label>縦にまわす<input data-slider="tilt" type="range" min="-90" max="90" value="-22"></label><details open><summary>箱と対角線</summary>' +
    ['横', '高さ', '奥行き'].map((l, i) => field('d' + i, l + ' (cm)', [3, 4, 12][i])).join('') +
    '<label><input type="checkbox" data-triangle checked> 内部の三角形</label>' +
    sel('p') +
    sel('q') +
    '<button class="button" data-action="add">二点を結ぶ</button><button class="button" data-action="erase">補助線を消す</button></details><details><summary>切断する平面</summary><p>平面 ax + by + cz = d。Aを原点として、AB、AC、AEの向きがx、y、zです。</p>' +
    ['a', 'b', 'c', 'd'].map((k, i) => field('n' + i, k, [1, 1, 1, 6][i])).join('') +
    '</details><details><summary>長方形を回す軸</summary><label>軸をえらぶ<select data-axis><option value="y">たての辺</option><option value="x">よこの辺</option></select></label><div class="axis-figure"></div><p class="axis-note"></p></details></aside></div><p role="status" data-status></p><a class="button" data-r01-section-entry href="#section-lab">切り口を しらべるラボへ</a><a class="button" href="#solids">立体を切る・回す問題へ</a><a class="button" href="#task/jr-space-distance">内部の距離の問題へ</a></article>';
  const q = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const val = (key: string) => q<HTMLInputElement>('[data-field="' + key + '"]').valueAsNumber;
  const links = new Set<string>(),
    svg = q<SVGSVGElement>('.space-main');
  function render() {
    const size = [val('d0'), val('d1'), val('d2')] as Box,
      normal = [val('n0'), val('n1'), val('n2')] as Box,
      d = val('n3');
    if (
      size.some((n) => !Number.isFinite(n) || n <= 0 || n > 1000) ||
      normal.some((n) => !Number.isFinite(n)) ||
      Math.hypot(...normal) < 1e-7 ||
      !Number.isFinite(d)
    ) {
      q('[data-status]').textContent =
        '箱の辺には0より大きく1000以下の長さを、平面には0以外の向きを入れよう。';
      return;
    }
    q('[data-status]').textContent = '';
    const yaw = (+q<HTMLInputElement>('[data-slider=yaw]').value * Math.PI) / 180,
      tilt = (+q<HTMLInputElement>('[data-slider=tilt]').value * Math.PI) / 180;
    const euler = new Euler(tilt, yaw, 0, 'XYZ'),
      scale = 240 / Math.hypot(...size);
    const project = (p: Point3): Point2 => {
      const v = new Vector3(p[0] - size[0] / 2, p[1] - size[1] / 2, p[2] - size[2] / 2).applyEuler(
        euler
      );
      return [210 + v.x * scale, 160 - v.y * scale];
    };
    const verts = boxCorners(size),
      xy = verts.map(project);
    const shell = boxEdges.map(([i, j]) => seg(xy[i], xy[j], 'class="edge"')).join('');
    const slice = sliceBox(size, { normal, offset: d }),
      poly = slice.points.map(project);
    const section =
      poly.length < 3
        ? ''
        : '<polygon class="slice" points="' +
          poly.map((p) => p.join(',')).join(' ') +
          '"/>' +
          poly
            .map(([x, y], i) => '<text x="' + x + '" y="' + (y - 5) + '">' + (i + 1) + '</text>')
            .join('');
    const triangle = q<HTMLInputElement>('[data-triangle]').checked;
    const diag = triangle
      ? '<path class="inside" d="M' +
        xy[0].join(' ') +
        'L' +
        xy[5].join(' ') +
        'L' +
        xy[7].join(' ') +
        'Z"/>'
      : '';
    const extra = [...links]
      .map((s) => {
        const [i, j] = s.split('-').map(Number);
        return seg(xy[i], xy[j], 'class="added"');
      })
      .join('');
    svg.innerHTML =
      section +
      shell +
      diag +
      extra +
      xy
        .map(([x, y], i) => '<text x="' + (x + 6) + '" y="' + (y + 13) + '">' + letters[i] + '</text>')
        .join('');
    q('.space-flat').innerHTML = sectionArt(slice.flat);
    q('.space-distance').textContent = triangle
      ? '底面の対角線 AF ≈ ' +
        f(distance3(verts[0], verts[5])) +
        ' cm。FH は高さ。内部の対角線 AH ≈ ' +
        f(distance3(verts[0], verts[7])) +
        ' cm。'
      : '';
    const vertical = q<HTMLSelectElement>('[data-axis]').value === 'y',
      rad = vertical ? size[0] : size[1],
      ht = vertical ? size[1] : size[0],
      factor = 64 / Math.max(rad, ht),
      rx = rad * factor,
      ry = rx * 0.24,
      yTop = 95 - ht * factor;
    q('.axis-figure').innerHTML =
      '<svg viewBox="0 0 180 120" role="img" aria-label="選んだ辺を軸に回した円柱"><g fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="90" cy="95" rx="' +
      rx +
      '" ry="' +
      ry +
      '"/><ellipse cx="90" cy="' +
      yTop +
      '" rx="' +
      rx +
      '" ry="' +
      ry +
      '"/>' +
      seg([90 - rx, 95], [90 - rx, yTop]) +
      seg([90 + rx, 95], [90 + rx, yTop]) +
      seg([90, 100], [90, yTop - 8], 'stroke-dasharray="4 3"') +
      '</g></svg>';
    q('.axis-note').textContent =
      'この辺を軸に一回転すると、半径' + f(rad) + ' cm、高さ' + f(ht) + ' cmの円柱になります。';
  }
  root.addEventListener('input', render, sig);
  root.addEventListener(
    'click',
    (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-action]');
      if (!b) return;
      if (b.dataset.action === 'erase') links.clear();
      else {
        const pair = ['p', 'q']
          .map((k) => +q<HTMLSelectElement>('[data-vertex=' + k + ']').value)
          .sort((a, b) => a - b);
        if (pair[0] === pair[1]) {
          q('[data-status]').textContent = '違う二つの頂点をえらぼう。';
          return;
        }
        links.add(pair.join('-'));
      }
      render();
    },
    sig
  );
  let drag: { id: number; x: number; y: number; yaw: number; tilt: number } | undefined;
  const yaw = q<HTMLInputElement>('[data-slider=yaw]');
  const tilt = q<HTMLInputElement>('[data-slider=tilt]');
  svg.addEventListener(
    'pointerdown',
    (e) => {
      if (drag || !e.isPrimary || e.button !== 0) return;
      svg.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: +yaw.value, tilt: +tilt.value };
    },
    sig
  );
  svg.addEventListener(
    'pointermove',
    (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const angle = drag.yaw + e.clientX - drag.x;
      yaw.value = String((((angle + 180) % 360 + 360) % 360) - 180);
      tilt.value = String(drag.tilt - (e.clientY - drag.y));
      render();
    },
    sig
  );
  function finish(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return;
    drag = undefined;
    if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId);
  }
  svg.addEventListener('pointerup', finish, sig);
  svg.addEventListener('pointercancel', finish, sig);
  svg.addEventListener('lostpointercapture', finish, sig);
  render();
  return () => abort.abort();
}
