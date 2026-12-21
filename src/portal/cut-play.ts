import './cut-play.css';

export function cutPlay() {
  return `<section class="cut-play" aria-label="形を切って動かす">
    <button type="button" data-cut-board aria-label="点線で切る">
      <svg viewBox="0 0 360 182" aria-hidden="true">
        <defs>
          <pattern id="cut-dots" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="6" cy="6" r="1" fill="#acc8d2"/>
          </pattern>
          <pattern id="cut-stripes" width="9" height="9" patternUnits="userSpaceOnUse">
            <path d="M0 9L9 0" stroke="#a2540b" stroke-width="1.5"/>
          </pattern>
        </defs>
        <rect width="360" height="182" rx="16" fill="url(#cut-dots)"/>
        <g stroke="#123954" stroke-width="2.5" stroke-linejoin="round">
          <path data-slot fill="#fff" stroke-dasharray="5 5"/>
          <path data-body fill="#75d9cf"/>
          <g data-piece>
            <path fill="#ffcc65"/>
            <path fill="url(#cut-stripes)" stroke="none"/>
          </g>
          <g data-guide>
            <path d="M0 42V158" stroke-dasharray="5 5" stroke-width="4"/>
            <g data-scissors fill="none" stroke-width="3.5" stroke-linecap="round">
              <circle r="21" stroke="none" fill="#ffdc72"/>
              <circle cx="-9" cy="-10" r="6"/><circle cx="9" cy="-10" r="6"/>
              <path d="M-5 -5L8 13M5 -5L-8 13"/>
            </g>
          </g>
          <path data-arrow fill="none" stroke-width="5" stroke-linecap="round"
            d="M133 100H223M209 86L223 100L209 114"/>
        </g>
      </svg>
    </button>
    <div role="status" aria-live="polite" aria-atomic="true"></div>
    <div class="cut-actions">
      <button type="button" data-again>もう１回</button>
      <button type="button" data-finish>おわる</button>
    </div>
  </section>`;
}

export function mountCutPlay(host: HTMLElement, signal: AbortSignal) {
  const root = host.querySelector<HTMLElement>('.cut-play');
  if (!root) return;
  const board = root.querySelector<HTMLButtonElement>('[data-cut-board]')!;
  const svg = board.querySelector('svg')!;
  const status = root.querySelector<HTMLElement>('[role=status]')!;
  const again = root.querySelector<HTMLButtonElement>('[data-again]')!;
  const finish = root.querySelector<HTMLButtonElement>('[data-finish]')!;
  const piece = svg.querySelector('[data-piece]')!;
  const scissors = svg.querySelector('[data-scissors]')!;
  const widths = [72, 48, 84];
  let round = 0;
  let step = 0;
  let drag: { valid: boolean; id: number; x: number; y: number } | undefined;
  // The triangle travels exactly one base length, independent of the slant.
  const base = 200;
  const move = (dx: number) => piece.setAttribute('transform', 'translate(' + dx + ' 0)');
  function render() {
    const w = widths[round], left = (360 - base - w) / 2, cut = left + w;
    const triangle = 'M' + left + ' 158h' + w + 'V42Z';
    svg.querySelector('[data-body]')!.setAttribute('d', `M${cut} 42h${base}l-${w} 116H${cut}Z`);
    svg.querySelector('[data-slot]')!.setAttribute('d', triangle);
    svg.querySelector('[data-slot]')!.setAttribute('transform', 'translate(' + base + ' 0)');
    piece.querySelectorAll('path').forEach(path => path.setAttribute('d', triangle));
    svg.querySelector('[data-guide]')!.setAttribute('transform', 'translate(' + cut + ' 0)');
    scissors.setAttribute('transform', 'translate(0 23)');
    move(step === 2 ? base : 0);
    root!.dataset.step = String(step);
    board.setAttribute('aria-label', ['点線で切る', '切れた三角形を右のすきまにはめる', '長方形ができた。もう１回'][step]);
    status.textContent = ['点線を なぞろう', '三角を 右へ', 'ぴったり！ 広さを「面積」というよ。切って動かしても面積は同じ。'][step];
    again.hidden = step !== 2;
  }
  function restart() {
    round = (round + 1) % widths.length;
    step = 0;
    render();
    board.focus({ preventScroll: true });
  }
  function advance() {
    if (step === 2) return restart();
    step++;
    render();
  }
  function point(e: PointerEvent) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
  }
  // A native click follows pointerup. Handle taps and completed drags only once.
  let skipClick = false;
  board.addEventListener('pointerdown', e => {
    skipClick = false;
    if (!e.isPrimary || e.button !== 0 || step === 2) return;
    const {x, y} = point(e);
    const cut = (360 - base + widths[round]) / 2;
    const valid = step === 0 ? Math.abs(x - cut) <= 34 : x <= cut + 20;
    board.setPointerCapture(e.pointerId);
    drag = {valid, id: e.pointerId, x, y};
  }, {signal});
  board.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId || !drag.valid) return;
    const {x, y} = point(e);
    if (step === 0) scissors.setAttribute('transform', 'translate(0 ' + Math.max(23, Math.min(158, y)) + ')');
    else move(Math.max(0, Math.min(base, x - drag.x)));
  }, {signal});
  board.addEventListener('lostpointercapture', e => {
    if (drag?.id !== e.pointerId) return;
    drag = undefined;
    render();
  }, {signal});

  board.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    const {x, y} = point(e);
    const dx = x - drag.x, dy = y - drag.y;
    const valid = drag.valid;
    drag = undefined;
    if (Math.hypot(dx, dy) < 8) return;
    skipClick = true;
    if (valid && (step === 0 ? Math.abs(dy) >= 65 && Math.abs(dx) <= 35 : dx >= base - 38 && Math.abs(dy) <= 70)) advance();
    else render();
  }, {signal});
  board.addEventListener('click', e => {
    if (!skipClick || e.detail === 0) advance();
    skipClick = false;
  }, {signal});
  again.addEventListener('click', restart, {signal});
  finish.addEventListener('click', () => {
    root.hidden = true;
    host.querySelector<HTMLElement>('[data-hero-start]')?.focus();
  }, {signal});
  render();
}
