import { foldedFacesSvg } from '../lessons/scenes';
import {
  NET_ATLAS,
  correspondingFeatures,
  inspectNet,
  type Cell,
  type Feature,
} from '../geometry/net-atlas';
import { oppositeFace, type FaceId } from '../geometry/box';
import './net-atlas.css';

const toKey = ([x, y]: Cell) => x + ',' + y;
function silhouette(cells: Cell[]) {
  const w = Math.max(...cells.map((c) => c[0])) + 1,
    h = Math.max(...cells.map((c) => c[1])) + 1;
  return (
    '<svg viewBox="-0.1 -0.1 ' +
    (w + 0.2) +
    ' ' +
    (h + 0.2) +
    '" aria-hidden="true">' +
    cells
      .map(
        ([x, y]) =>
          '<rect x="' +
          x +
          '" y="' +
          (h - 1 - y) +
          '" width="1" height="1" fill="#b49ac5" stroke="#20314e" stroke-width=".07"/>'
      )
      .join('') +
    '</svg>'
  );
}
const invalidMessages = {
  count: 'マスを６つえらぼう。',
  disconnected: 'はなれたマスがあるよ。辺と辺でつないでみよう。',
  loop: '辺がわになっていて、箱の角を折れないよ。マスをひとつ動かしてみよう。',
  overlap: '折ると２つの面がかさなるよ。マスの場所をかえてみよう。',
};
function options(values: string[]) {
  return values.map((label, i) => '<option value="' + i + '">' + label + '</option>').join('');
}
export function mountNetAtlas(host: HTMLElement) {
  let index = 0,
    custom = false,
    amount = 0,
    turn = 0,
    inclination = 0,
    face: FaceId = 1,
    mark = 'face',
    part = 0;
  let cells: Cell[] = [];
  const abort = new AbortController();
  host.innerHTML = `<article class="portal-page net-atlas"><h1>箱になる11の展開図</h1>
    <p>形をえらび、右のつまみで折ろう。同じ辺や頂点に、どの面があつまるかな。</p>
    <div class="net-samples" aria-label="展開図をえらぶ">${NET_ATLAS.map((net, i) => '<button class="button" data-net="' + i + '" aria-label="展開図 ' + (i + 1) + '">' + silhouette(net.cells) + '<span>' + (i + 1) + '</span></button>').join('')}</div>
    <button class="button" data-edit aria-pressed="false">自分で６マスをつくる</button>
    <div class="net-editor" hidden><p>マスを押すと、つけたり消したりできるよ。</p><div class="net-grid" role="group" aria-label="６列６行の方眼"></div>
    <button class="button" data-clear>空にする</button></div>
    <p class="net-status" aria-live="polite"></p>
    <div class="net-work"><div class="net-canvas"><svg viewBox="0 0 300 225" role="img" aria-label="展開図の折り方"></svg></div>
    <aside aria-label="箱の操作"><label><span>折りぐあい <output data-percent></output></span><input type="range" data-fold min="0" max="100" value="0"></label>
    <label><span>見る向き</span><input type="range" data-turn min="-180" max="180" step="5" value="0"></label>
    <label><span>上・下から</span><input type="range" data-tilt min="-80" max="80" step="5" value="0"></label>
    <label><span>しらべる面</span><select data-face>${[1, 2, 3, 4, 5, 6].map((n) => '<option>' + n + '</option>').join('')}</select></label>
    <label><span>しるし</span><select data-mark><option value="face">むかいの めん</option><option value="edge">おなじ へん</option><option value="corner">おなじ ちょうてん</option></select></label>
    <label data-part-label hidden><span>ひらいた図での場所</span><select data-part></select></label></aside></div><p data-relation></p>
    <a href="#unit/E11">展開図の問題へ →</a></article>`;
  const el = <T extends HTMLElement>(s: string) => host.querySelector<T>(s)!;
  const svg = host.querySelector<SVGSVGElement>('.net-canvas svg')!;
  el('.net-grid').innerHTML = Array.from(
    { length: 36 },
    (_, i) =>
      `<button data-cell="${i % 6},${5 - Math.floor(i / 6)}" aria-label="上から${1 + Math.floor(i / 6)}、左から${1 + (i % 6)}" aria-pressed="false"></button>`
  ).join('');
  let shape = inspectNet([]);
  function selectShape() {
    shape = custom
      ? inspectNet(cells)
      : { valid: true, faces: [...NET_ATLAS[index].faces], cells: NET_ATLAS[index].cells };
    host
      .querySelectorAll<HTMLButtonElement>('[data-net]')
      .forEach((b) =>
        b.setAttribute('aria-pressed', String(!custom && Number(b.dataset.net) === index))
      );
    el('[data-edit]').setAttribute('aria-pressed', String(custom));
    el('.net-editor').hidden = !custom;
    if (custom) {
      const selected = new Set(cells.map(toKey));
      host
        .querySelectorAll<HTMLButtonElement>('[data-cell]')
        .forEach((b) => b.setAttribute('aria-pressed', String(selected.has(b.dataset.cell!))));
    }
    el('.net-status').textContent = custom
      ? shape.valid
        ? '箱になる展開図ができたよ。'
        : cells.length + ' / 6　' + invalidMessages[shape.reason]
      : '展開図 ' + (index + 1) + ' / 11';
    host
      .querySelectorAll<
        HTMLInputElement | HTMLSelectElement
      >('.net-work aside input,.net-work aside select')
      .forEach((input) => (input.disabled = !shape.valid));
    draw();
  }
  function draw() {
    el('[data-percent]').textContent = amount + '%';
    if (!shape.valid) {
      svg.innerHTML = '';
      el('[data-relation]').textContent = '';
      el('.net-work').hidden = true;
      return;
    }
    el('.net-work').hidden = false;
    const targets: Feature[] =
      mark === 'face'
        ? []
        : correspondingFeatures(shape.faces, { face, type: mark as Feature['type'], index: part });
    const opposite = oppositeFace(face, shape.faces);
    const rad = Math.PI / 180,
      fold = amount / 100;
    svg.innerHTML = foldedFacesSvg(shape.faces, fold, String, {
      yaw: 0.63 * fold + turn * rad,
      pitch: 0.37 * fold + inclination * rad,
      mark: (id, vertices) => {
        if (mark === 'face') {
          if (id !== face && id !== opposite) return '';
          return (
            '<polygon points="' +
            vertices.map((p) => p.join(',')).join(' ') +
            '" fill="none" stroke="#7d382b" stroke-width="2.7" ' +
            (id === opposite ? 'stroke-dasharray="5 3"' : '') +
            '/>'
          );
        }
        return targets
          .filter((t) => t.face === id)
          .map((t) => {
            const [x, y] = vertices[t.index],
              [x2, y2] = vertices[(t.index + 1) % 4];
            return t.type === 'corner'
              ? `<circle cx="${x}" cy="${y}" r="3" fill="#752d37" stroke="white"/>`
              : `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="#752d37" stroke-width="4"/>`;
          })
          .join('');
      },
    });
    el('[data-relation]').textContent =
      mark === 'face'
        ? face + 'の面（実線）と ' + opposite + ' の面（点線）が向かい合うよ。'
        : targets.map((t) => t.face).join('・') +
          ' の面のしるしが、箱にすると同じ' +
          (mark === 'edge' ? '辺' : '頂点') +
          'になるよ。';
  }
  host.addEventListener(
    'click',
    (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button');
      if (!b) return;
      if (b.hasAttribute('data-net')) {
        index = Number(b.dataset.net);
        custom = false;
      } else if (b.hasAttribute('data-edit')) {
        custom = !custom;
        if (custom) cells = NET_ATLAS[index].cells.map(([x, y]) => [x, y]);
      } else if (b.hasAttribute('data-clear')) cells = [];
      else if (b.dataset.cell) {
        const val = b.dataset.cell;
        const found = cells.findIndex((c) => toKey(c) === val);
        if (found >= 0) cells.splice(found, 1);
        else if (cells.length < 6) {
          const [x, y] = val.split(',').map(Number);
          cells.push([x, y]);
        } else {
          el('.net-status').textContent = 'いまは６マス。ひとつ消してから、新しい場所をえらぼう。';
          return;
        }
      } else return;
      amount = 0;
      el<HTMLInputElement>('[data-fold]').value = '0';
      selectShape();
    },
    { signal: abort.signal }
  );
  host.addEventListener(
    'input',
    (e) => {
      const input = e.target as HTMLInputElement;
      if (input.hasAttribute('data-fold')) amount = Number(input.value);
      else if (input.hasAttribute('data-turn')) turn = Number(input.value);
      else if (input.hasAttribute('data-tilt')) inclination = Number(input.value);
      else if (input.hasAttribute('data-face')) face = Number(input.value) as FaceId;
      else if (input.hasAttribute('data-mark')) {
        mark = input.value;
        part = 0;
        el('[data-part-label]').hidden = mark === 'face';
        el('[data-part]').innerHTML = options(
          mark === 'edge'
            ? ['した', 'みぎ', 'うえ', 'ひだり']
            : ['ひだりした', 'みぎした', 'みぎうえ', 'ひだりうえ']
        );
      } else if (input.hasAttribute('data-part')) part = Number(input.value);
      else return;
      draw();
    },
    { signal: abort.signal }
  );
  selectShape();
  return () => abort.abort();
}
