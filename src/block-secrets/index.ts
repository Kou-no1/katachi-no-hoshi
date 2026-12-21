import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { motionPaused } from '../portal/material-cards';
import './style.css';

// Heights in rows from back to front. The scene, spoken description and answer
// are all derived from the same stacks, including cubes hidden from view.
const puzzles = [
  { heights: [[2, 2, 1], [1, 1, 1]], first: 6 },
  { heights: [[1, 3, 2], [1, 2, 0], [1, 1, 0]], first: 10 },
  { heights: [[2, 3, 1], [2, 2, 1], [1, 1, 1]], first: 11 },
];
const colors = ['#22acb3', '#ffb334', '#ef7362'];
const maxGap = 1.25;

export function mountBlockSecrets(host: HTMLElement): () => void {
  host.innerHTML = `
    <section data-block-secrets aria-label="つみきのひみつ">
      <div class="secret-head"><h1>つみきのひみつ</h1><span data-secret-progress></span></div>
      <h2>つみきは ぜんぶで何こ？</h2>
      <div class="secret-stage">
        <canvas tabindex="0" aria-label="積み木。指で回すか矢印キーで向きを変えられます"></canvas>
        <span data-secret-hint>↔ 指で まわそう</span>
      </div>
      <div class="secret-tools">
        <button type="button" data-secret-view="left" aria-label="左へ回す">↶ 左</button>
        <button type="button" data-secret-view="right" aria-label="右へ回す">右 ↷</button>
        <button type="button" data-secret-view="above">真上</button>
        <button type="button" data-secret-view="front">正面</button>
        <button type="button" data-secret-view="reset">もどす</button>
        <button type="button" data-secret-mode>2Dへ</button>
        <button type="button" data-secret-split hidden>重ねる</button>
      </div>
      <label hidden class="secret-adjust">段のすきま<input data-secret-gap type="range" min="0" max="100" value="0"></label>
      <div class="secret-answer">
        <div data-secret-feedback role="status" aria-live="polite" aria-atomic="true"></div>
        <div class="secret-row">
          <div class="secret-choices" role="group" aria-label="予想する数"></div>
          <div data-secret-equation hidden></div>
          <button type="button" data-secret-confirm disabled>たしかめる</button>
        </div>
      </div>
      <a class="secret-build" href="#reconstruction">３つの 図を 見て つくろう →</a>
    </section>`;
  const root = host.querySelector<HTMLElement>('[data-block-secrets]')!;
  const find = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const stage = find('.secret-stage');
  const canvas3d = find<HTMLCanvasElement>('canvas');
  const canvas2d = canvas3d.cloneNode() as HTMLCanvasElement;
  const ctx = canvas2d.getContext('2d')!;
  const mode = find<HTMLButtonElement>('[data-secret-mode]');
  const choices = find('.secret-choices');
  const confirm = find<HTMLButtonElement>('[data-secret-confirm]');
  const feedback = find('[data-secret-feedback]');
  const equation = find('[data-secret-equation]');
  const split = find('[data-secret-split]');
  const gap = find<HTMLInputElement>('[data-secret-gap]');
  const hint = find('[data-secret-hint]');
  const abort = new AbortController();
  const { signal } = abort;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 80);
  const light = new THREE.DirectionalLight(0xfff8e7, 2.15);
  light.position.set(-3, 8, 5);
  const group = new THREE.Group();
  scene.add(group, light, new THREE.HemisphereLight(0xfffaff, 0xc6e0f5, 1.75));
  const geometry = new RoundedBoxGeometry(0.975, 0.975, 0.975, 3, 0.065);
  const materials = colors.map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.72 }));
  let renderer: THREE.WebGLRenderer | undefined;
  let canvas = canvas3d;
  let width = 0, height = 0, yaw = 0, pitch = 0;
  let index = -1, amount = 0, frame = 0;
  let levels: number[] = [];
  let prediction: number | null = null;
  let opened = false, separated = false;
  let drag: { id: number; x: number; y: number; yaw: number; pitch: number } | undefined;

  // Keep the same pose, prediction and controls after a lost GPU context.
  function selectMode(use3d: boolean) {
    const next = use3d && renderer ? canvas3d : canvas2d;
    if (next !== canvas) {
      drag = undefined;
      const focused = document.activeElement === canvas;
      canvas.replaceWith(next);
      canvas = next;
      if (focused) canvas.focus({ preventScroll: true });
    }
    root.dataset.mode = canvas === canvas3d ? '3d' : '2d';
    mode.disabled = !renderer;
    mode.textContent = !renderer ? '2D' : canvas === canvas3d ? '2Dへ' : '3Dへ';
    if (index >= 0) resize();
  }
  try {
    const gl = canvas3d.getContext('webgl2', { alpha: true, antialias: true });
    if (gl) renderer = new THREE.WebGLRenderer({ canvas: canvas3d, context: gl, alpha: true, antialias: true });
  } catch { /* Some devices expose WebGL but cannot create a renderer. */ }
  selectMode(true);
  canvas3d.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer?.dispose();
    renderer = undefined;
    selectMode(false);
  }, { signal });
  mode.addEventListener('click', () => selectMode(canvas !== canvas3d), { signal });

  function flat() {
    ctx.clearRect(0, 0, width, height);
    const order = [...group.children].sort((a, b) => a.position.dot(camera.position) - b.position.dot(camera.position));
    for (const box of order) {
      for (const [axis, one, two, factor] of [['x', 'y', 'z', .73], ['z', 'x', 'y', .92], ['y', 'x', 'z', 1.26]] as const) {
        if (Math.abs(camera.position[axis]) < .00001) continue;
        ctx.beginPath();
        for (const [a, b] of [[-1,-1], [1,-1], [1,1], [-1,1]]) {
          const v = box.position.clone();
          v[axis] += .486 * Math.sign(camera.position[axis]);
          v[one] += .486 * a;
          v[two] += .486 * b;
          v.project(camera);
          ctx.lineTo((v.x + 1) * width / 2, (1 - v.y) * height / 2);
        }
        ctx.closePath();
        ctx.fillStyle = materials[box.userData.layer].color.clone().multiplyScalar(factor).getStyle();
        ctx.fill();
        ctx.strokeStyle = '#17405c';
        ctx.stroke();
      }
    }
  }

  function draw() {
    if (!width || !height || signal.aborted) return;
    const map = puzzles[index].heights;
    const fullHeight = levels.length + (levels.length - 1) * amount;
    const depth = map[0].length * Math.abs(Math.sin(yaw)) + map.length * Math.abs(Math.cos(yaw));
    const extent = Math.max(4.6, fullHeight + 1.18, 4.9 * height / width,
      fullHeight * Math.cos(pitch) + depth * Math.sin(pitch) + .32);
    camera.left = -extent * width / height / 2;
    camera.right = -camera.left;
    camera.top = extent / 2;
    camera.bottom = -camera.top;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(15);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const b of group.children) b.position.y = b.userData.layer * (1 + amount) - (fullHeight - 1) / 2;
    if (canvas === canvas3d && renderer) renderer.render(scene, camera);
    else flat();
  }

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height || signal.aborted) return;
    const ratio = Math.min(devicePixelRatio, 2);
    if (canvas === canvas3d && renderer) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    } else {
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    draw();
  }

  function next() {
    cancelAnimationFrame(frame);
    index = (index + 1) % puzzles.length;
    const { heights, first } = puzzles[index];
    group.clear();
    levels = [];
    opened = separated = false;
    prediction = null;
    amount = 0;
    gap.value = '0';
    heights.forEach((row, z) => row.forEach((n, x) => {
      for (let layer = 0; layer < n; layer++) {
        const block = new THREE.Mesh(geometry, materials[layer]);
        block.userData.layer = layer;
        block.position.set(x - (row.length - 1) / 2, layer, z - (heights.length - 1) / 2);
        group.add(block);
        levels[layer] = (levels[layer] || 0) + 1;
      }
    }));
    for (const surface of [canvas3d, canvas2d]) {
      surface.setAttribute('aria-description', '正面から、奥の列から順に左から右へ。各マスの高さは' +
        heights.map(row => row.join('、')).join('。次の列は') + '。');
    }
    find('[data-secret-progress]').textContent = '0' + (index + 1) + ' / 0' + puzzles.length;
    feedback.textContent = '何こか えらぼう';
    hint.hidden = choices.hidden = false;
    find('.secret-adjust').hidden = equation.hidden = split.hidden = true;
    equation.replaceChildren();
    choices.replaceChildren();
    confirm.disabled = true;
    confirm.textContent = 'たしかめる';
    for (let n = first; n < first + 4; n++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = button.dataset.secretPredict = String(n);
      button.setAttribute('aria-label', n + 'こ');
      button.setAttribute('aria-pressed', 'false');
      choices.append(button);
    }
    yaw = .62;
    pitch = .48;
    resize();
  }

  function toggle() {
    separated = !separated;
    split.textContent = separated ? '重ねる' : '段をわける';
    cancelAnimationFrame(frame);
    const start = performance.now(), from = amount, to = separated ? maxGap : 0;
    const animate = !motionPaused();
    const update = (now: number) => {
      const t = reduced.matches || !animate ? 1 : Math.min(1, Math.max(0, (now - start) / 480));
      amount = from + (to - from) * t * t * (3 - 2 * t);
      gap.value = String(Math.round(amount / maxGap * 100));
      draw();
      if (t < 1) frame = requestAnimationFrame(update);
    };
    update(start);
  }

  choices.addEventListener('click', e => {
    if (opened || !(e.target instanceof HTMLButtonElement)) return;
    prediction = Number(e.target.dataset.secretPredict);
    confirm.disabled = false;
    for (const child of choices.children) child.setAttribute('aria-pressed', String(child === e.target));
    feedback.textContent = prediction + 'こ と予想したよ';
  }, { signal });

  confirm.addEventListener('click', () => {
    if (opened) {
      next();
      choices.querySelector('button')!.focus();
      return;
    }
    if (prediction === null) return;
    opened = true;
    hint.hidden = choices.hidden = true;
    find('.secret-adjust').hidden = equation.hidden = split.hidden = false;
    const total = group.children.length;
    feedback.textContent = (prediction === total ? 'ぴったり！' : '予想は ' + prediction + 'こ。') + ' 下から 数えよう';
    equation.innerHTML = levels.map((n, i) =>
      '<span style="--tint:' + colors[i] + '"><small>' + (i+1) + '段目</small> ' + n + '</span>'
    ).join(' + ') + ' = ' + total + 'こ';
    confirm.textContent = index === puzzles.length - 1 ? 'もう１回' : 'つぎの形';
    orient(.52, .32);
    toggle();
  }, { signal });

  split.addEventListener('click', toggle, { signal });
  gap.addEventListener('input', () => {
    cancelAnimationFrame(frame);
    amount = gap.valueAsNumber / 100 * maxGap;
    separated = amount > 0;
    split.textContent = separated ? '重ねる' : '段をわける';
    draw();
  }, { signal });

  function orient(a = .62, b = .48) {
    hint.hidden = true;
    yaw = a;
    pitch = Math.min(Math.PI / 2 - .00001, Math.max(0, b));
    draw();
  }
  const views = {
    left: () => orient(yaw - Math.PI / 4, pitch > 1.5 ? .48 : pitch),
    right: () => orient(yaw + Math.PI / 4, pitch > 1.5 ? .48 : pitch),
    above: () => orient(0, Math.PI / 2),
    front: () => orient(0, 0),
    reset: () => orient(),
  };
  for (const [key, action] of Object.entries(views)) {
    find('[data-secret-view="' + key + '"]').addEventListener('click', action, { signal });
  }
  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    stage.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
  }, { signal });
  stage.addEventListener('pointermove', e => {
    if (drag?.id === e.pointerId) orient(drag.yaw - (e.clientX - drag.x) * .012, drag.pitch + (e.clientY - drag.y) * .009);
  }, { signal });
  stage.addEventListener('lostpointercapture', () => { drag = undefined; }, { signal });
  stage.addEventListener('keydown', e => {
    const delta = { ArrowLeft: [-.3,0], ArrowRight: [.3,0], ArrowUp: [0,.2], ArrowDown: [0,-.2] }[e.key];
    if (delta) {
      e.preventDefault();
      orient(yaw + delta[0], pitch + delta[1]);
    }
  }, { signal });
  next();
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  return () => {
    abort.abort();
    cancelAnimationFrame(frame);
    observer.disconnect();
    group.clear();
    geometry.dispose();
    materials.forEach(m => m.dispose());
    renderer?.dispose();
    renderer?.forceContextLoss();
    root.remove();
  };
}
