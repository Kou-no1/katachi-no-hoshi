import type { GameContext } from '../types';
import { evaluatePuzzle, PUZZLE_CHALLENGES, transformPolygon } from '../geometry/puzzle';
import type { PiecePose, Point } from '../geometry/puzzle';
import './puzzle.css';

const pointsAttribute = (points: Point[]) => points.map((point) => `${point.x},${point.y}`).join(' ');
const snapped = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(value / 20) * 20));

export function mountPuzzle(container: HTMLElement, context: GameContext): () => void {
  let challengeIndex = 0;
  let selectedIndex = 0;
  let poses: PiecePose[] = [];
  let showHint = false;
  let placementArmed = false;

  let pointer: {
    id: number;
    pieceIndex: number | null;
    startClient: Point;
    offset: Point;
    originalPose?: PiecePose;
    originalSelection: number;
    dragged: boolean;
    placeOnTap: boolean;
  } | null = null;

  container.innerHTML = `
    <div class="lab-layout puzzle-lab">
      <div class="lab-stage">
        <div class="stage-toolbar puzzle-toolbar">
          <span class="badge">かたち工房</span>
          <span class="small-text">選ぶ → 動かす → たしかめる</span>
        </div>
        <div class="stage-workspace">
          <div class="canvas-host puzzle-canvas">
            <svg class="puzzle-board" viewBox="0 0 640 420" role="group" aria-label="ピースを動かす場所。矢印キーで移動、Rで回転、数字キーでピースを選べます。" tabindex="0"></svg>
          </div>
          <div class="stage-controller puzzle-controller">
            <h3 class="panel-title">動かそう</h3>
            <div class="puzzle-piece-select" aria-label="動かすピースを選ぶ"></div>
            <div class="puzzle-dpad" aria-label="選んだピースを動かす">
              <button class="button button-icon" data-action="up" aria-label="上へ動かす">↑</button>
              <button class="button button-icon" data-action="down" aria-label="下へ動かす">↓</button>
              <button class="button button-icon" data-action="left" aria-label="左へ動かす">←</button>
              <button class="button button-icon" data-action="right" aria-label="右へ動かす">→</button>
            </div>
            <button class="button button-soft puzzle-rotate" data-action="rotate" aria-label="右に90度回す"><span aria-hidden="true">↻</span>くるっと</button>
          </div>
        </div>
      </div>
      <aside class="lab-sidebar">
        <div class="panel">
          <p class="task-kicker">MISSION <span data-mission-number></span></p>
          <h2 class="task-title" data-title></h2>
          <p class="task-description" data-description></p>
          <div class="puzzle-challenges" aria-label="あそびを選ぶ">
            <button class="button button-soft" data-challenge="0">さんかくで しかく</button>
            <button class="button button-soft" data-challenge="1">くるっと あわせよう</button>
          </div>
        </div>
        <div class="panel puzzle-controls">
          <p class="small-text" data-selected></p>
          <p class="small-text">ピースを運ぼう。選んでから、置く場所をタップしてもいいよ。</p>
          <button class="button button-primary puzzle-check" data-action="check">これで どうかな？</button>
          <p class="feedback puzzle-feedback" aria-live="polite" aria-atomic="true" data-feedback></p>
          <div class="button-row">
            <button class="button button-soft" data-action="hint" aria-expanded="false">ヒント</button>
            <button class="button button-soft" data-action="reset">はじめから</button>
          </div>
          <p class="hint puzzle-hint" data-hint hidden></p>
          <p class="small-text puzzle-keyboard">キーボード：矢印で移動 ／ Rで回す ／ １・２で選ぶ</p>
        </div>
      </aside>
    </div>`;

  const svg = container.querySelector<SVGSVGElement>('.puzzle-board')!;
  const canvas = container.querySelector<HTMLElement>('.puzzle-canvas')!;
  let compactBoard = canvas.clientWidth < 360;
  const feedback = container.querySelector<HTMLElement>('[data-feedback]')!;
  const pieceSelect = container.querySelector<HTMLElement>('.puzzle-piece-select')!;
  const selectedText = container.querySelector<HTMLElement>('[data-selected]')!;
  const hint = container.querySelector<HTMLElement>('[data-hint]')!;
  const hintButton = container.querySelector<HTMLButtonElement>('[data-action="hint"]')!;
  const challenge = () => PUZZLE_CHALLENGES[challengeIndex];

  function say(message: string, success = false): void {
    feedback.textContent = message;
    feedback.classList.toggle('is-success', success);
  }

  function renderBoard(): void {
    const current = challenge();
    const order = current.pieces.map((_, index) => index).filter((index) => index !== selectedIndex);
    order.push(selectedIndex);
    const pieces = order.map((index) => {
      const piece = current.pieces[index];
      const transformed = transformPolygon(piece.points, poses[index]);
      const center = transformed.reduce((sum, point) => ({ x: sum.x + point.x / transformed.length, y: sum.y + point.y / transformed.length }), { x: 0, y: 0 });
      return `<g data-piece="${index}" role="button" tabindex="0" aria-label="ピース${piece.label}を選ぶ" aria-pressed="${index === selectedIndex}" class="puzzle-piece ${index === selectedIndex ? 'is-selected' : ''}">
        <polygon points="${pointsAttribute(transformed)}" fill="${piece.color}" stroke="#20314e" stroke-width="${index === selectedIndex ? 4 : 2}" stroke-linejoin="round"/>
        <text x="${center.x}" y="${center.y + 7}" text-anchor="middle" class="puzzle-piece-number">${piece.label}</text>
      </g>`;
    }).join('');
    const frame = compactBoard ? { x: 340, y: 70, width: 240, height: 510 } : { x: 0, y: 0, width: 640, height: 420 };
    svg.setAttribute('viewBox', `${frame.x} ${frame.y} ${frame.width} ${frame.height}`);
    svg.classList.toggle('is-compact', compactBoard);
    svg.innerHTML = `
      <defs>
        <pattern id="puzzle-dot-grid" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="0" cy="0" r="1.2" fill="#c4c9cd"/></pattern>
        <filter id="puzzle-piece-shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#20314e" flood-opacity=".10"/></filter>
      </defs>
      <rect x="${frame.x}" y="${frame.y}" width="${frame.width}" height="${frame.height}" rx="20" fill="#fffdf8"/>
      <rect x="${frame.x + 20}" y="${frame.y + 30}" width="${frame.width - 40}" height="${frame.height - 60}" fill="url(#puzzle-dot-grid)"/>
      ${compactBoard
        ? '<text x="460" y="110" text-anchor="middle" class="puzzle-board-label">ここへ！</text><text x="460" y="295" text-anchor="middle" class="puzzle-board-label">ピース</text>'
        : '<text x="155" y="62" text-anchor="middle" class="puzzle-board-label">ピースを はこぼう</text><text x="460" y="62" text-anchor="middle" class="puzzle-board-label">ここに ぴったり！</text><path d="M290 66 C320 46 345 46 366 62 M353 53 L366 62 L352 68" stroke="#8190a4" stroke-width="2.5" fill="none" stroke-linecap="round"/>'}
      <polygon points="${pointsAttribute(current.target)}" fill="#efe9d6" stroke="#4e6076" stroke-width="3" stroke-dasharray="7 6" stroke-linejoin="round"/>
      ${pieces}`;
    selectedText.textContent = `いま選んでいるのは ピース${current.pieces[selectedIndex].label}`;
    // Keep these controls in place so pointer/keyboard selection retains focus.
    pieceSelect.querySelectorAll<HTMLButtonElement>('[data-select]').forEach((button) => {
      const selected = Number(button.dataset.select) === selectedIndex;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function initialPose(index: number): PiecePose {
    if (!compactBoard) return { ...challenge().pieces[index].initialPose };
    if (challenge().pieces.length === 1) return { x: 460, y: 440, rotation: 0 };
    return index === 0 ? { x: 420, y: 360, rotation: 0 } : { x: 500, y: 500, rotation: 0 };
  }

  function loadChallenge(index: number): void {
    challengeIndex = index;
    context.onTaskOpen?.('puzzle-' + challenge().id);
    selectedIndex = 0;
    poses = challenge().pieces.map((_, pieceIndex) => initialPose(pieceIndex));
    showHint = false;
    placementArmed = false;
    pointer = null;
    pieceSelect.innerHTML = challenge().pieces.map((piece, pieceIndex) =>
      `<button class="button button-soft puzzle-select-button" data-select="${pieceIndex}" aria-pressed="false"><span style="background:${piece.color}" aria-hidden="true"></span>ピース${piece.label}</button>`,
    ).join('');
    container.querySelector<HTMLElement>('[data-mission-number]')!.textContent = `${index + 1} / ${PUZZLE_CHALLENGES.length}`;
    container.querySelector<HTMLElement>('[data-title]')!.textContent = challenge().label;
    container.querySelector<HTMLElement>('[data-description]')!.textContent = challenge().description;
    container.querySelectorAll<HTMLButtonElement>('[data-challenge]').forEach((button) => {
      const active = Number(button.dataset.challenge) === index;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    hint.hidden = true;
    hint.textContent = challenge().hint;
    hintButton.setAttribute('aria-expanded', 'false');
    say('まずは動かして、ためしてみよう。');
    renderBoard();
  }

  function updatePose(x: number, y: number): void {
    const pose = poses[selectedIndex];
    pose.x = snapped(x, compactBoard ? 400 : 80, compactBoard ? 520 : 560);
    pose.y = snapped(y, compactBoard ? 140 : 100, compactBoard ? 500 : 340);
    renderBoard();
  }

  function act(action: string): void {
    const pose = poses[selectedIndex];
    if (action === 'reset') { loadChallenge(challengeIndex); return; }
    if (action === 'hint') {
      showHint = !showHint;
      hint.hidden = !showHint;
      hintButton.setAttribute('aria-expanded', String(showHint));
      return;
    }
    if (action === 'check') {
      const evaluation = evaluatePuzzle(challenge(), poses);
      if (evaluation.success) {
        say(challengeIndex === 0 ? 'ぴったり！ ２つの三角で四角ができたね。' : 'ぴったり！ 回しても、ピースの形は同じだね。', true);
        context.onComplete(`puzzle-${challenge().id}`, challenge().label);
      } else if (evaluation.overlapArea > 0.01) {
        say('ピースが重なっているよ。長い辺を合わせてみよう。');
      } else {
        say(challengeIndex === 0 ? 'もう少し！ 点線からはみ出さず、すきまなく合わせよう。' : 'もう少し！ 向きと場所を、点線と見くらべよう。');
      }
      return;
    }
    if (action === 'rotate') {
      pose.rotation = (pose.rotation + 90) % 360;
      renderBoard();
      say('くるっと回ったよ。どこが変わったかな？');
      return;
    }
    const moves: Record<string, Point> = { up: { x: 0, y: -20 }, down: { x: 0, y: 20 }, left: { x: -20, y: 0 }, right: { x: 20, y: 0 } };
    if (moves[action]) {
      updatePose(pose.x + moves[action].x, pose.y + moves[action].y);
      say('いい場所に置けたら、たしかめてみよう。');
    }
  }

  function boardPoint(event: PointerEvent): Point {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const matrix = svg.getScreenCTM();
    if (!matrix) return { x: 0, y: 0 };
    const transformed = point.matrixTransform(matrix.inverse());
    return { x: transformed.x, y: transformed.y };
  }

  function onPointerDown(event: PointerEvent): void {
    if (pointer || !event.isPrimary || event.button !== 0) return;
    const pieceElement = (event.target as Element).closest<SVGElement>('[data-piece]');
    const pieceIndex = pieceElement ? Number(pieceElement.dataset.piece) : null;
    const point = boardPoint(event);
    // A tap after a selector button places the chosen piece, even on another
    // piece. If this becomes a drag, the grabbed piece still follows naturally.
    const placeOnTap = placementArmed;
    placementArmed = false;
    pointer = {
      id: event.pointerId,
      pieceIndex,
      startClient: { x: event.clientX, y: event.clientY },
      offset: pieceIndex === null ? { x: 0, y: 0 } : { x: point.x - poses[pieceIndex].x, y: point.y - poses[pieceIndex].y },
      originalPose: pieceIndex === null ? undefined : { ...poses[pieceIndex] },
      originalSelection: selectedIndex,
      dragged: false,
      placeOnTap,
    };
    if (pieceIndex !== null && !placeOnTap) selectedIndex = pieceIndex;
    svg.setPointerCapture(event.pointerId);
    svg.focus({ preventScroll: true });
  }

  function onPointerMove(event: PointerEvent): void {
    if (!pointer || pointer.id !== event.pointerId) return;
    if (!pointer.dragged && Math.hypot(event.clientX - pointer.startClient.x, event.clientY - pointer.startClient.y) >= 7) {
      pointer.dragged = true;
    }
    if (!pointer.dragged || pointer.pieceIndex === null) return;
    const point = boardPoint(event);
    selectedIndex = pointer.pieceIndex;
    updatePose(point.x - pointer.offset.x, point.y - pointer.offset.y);
  }

  function onPointerUp(event: PointerEvent): void {
    if (!pointer || pointer.id !== event.pointerId) return;
    if (!pointer.dragged && (pointer.placeOnTap || pointer.pieceIndex === null)) {
      const point = boardPoint(event);
      updatePose(point.x, point.y);
      say('ピースを置いたよ。矢印で少しずつ動かせるよ。');
    } else if (pointer.dragged && pointer.pieceIndex !== null) {
      const point = boardPoint(event);
      updatePose(point.x - pointer.offset.x, point.y - pointer.offset.y);
      say('いい場所に置けたら、たしかめてみよう。');
    } else if (!pointer.dragged) {
      renderBoard();
      say(`ピース${challenge().pieces[selectedIndex].label}を選んだよ。置く場所をタップしてみよう。`);
    }
    pointer = null;
    if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
  }

  function onPointerCancel(event?: PointerEvent): void {
    if (!pointer || (event && event.pointerId !== pointer.id)) return;
    const active = pointer;
    pointer = null;
    selectedIndex = active.originalSelection;
    placementArmed = active.placeOnTap;
    if (active.pieceIndex !== null && active.originalPose) poses[active.pieceIndex] = active.originalPose;
    if (svg.hasPointerCapture(active.id)) svg.releasePointerCapture(active.id);
    renderBoard();
  }
  const onWindowBlur = () => onPointerCancel();

  // SVG shapes do not consistently own native pan gestures across browsers.
  // Reserve a touch that starts on a piece; the surrounding paper can still scroll.
  function onPieceTouch(event: TouchEvent): void {
    if (event.cancelable && (event.target as Element).closest('[data-piece]')) event.preventDefault();
  }

  function onClick(event: MouseEvent): void {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button || !container.contains(button)) return;
    if (button.dataset.challenge !== undefined) loadChallenge(Number(button.dataset.challenge));
    if (button.dataset.select !== undefined) {
      selectedIndex = Number(button.dataset.select);
      placementArmed = true;
      renderBoard();
      say(`ピース${challenge().pieces[selectedIndex].label}を選んだよ。次に、置く場所をタップしよう。`);
    }
    if (button.dataset.action) act(button.dataset.action);
  }

  function onKeyDown(event: KeyboardEvent): void {
    const pieceElement = (event.target as Element).closest<SVGElement>('[data-piece]');
    if (pieceElement && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      selectedIndex = Number(pieceElement.dataset.piece);
      renderBoard();
      svg.focus({ preventScroll: true });
      say(`ピース${challenge().pieces[selectedIndex].label}を選んだよ。`);
      return;
    }
    const keys: Record<string, string> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', r: 'rotate', R: 'rotate', Enter: 'check' };
    if (event.key === '1' || (event.key === '2' && challenge().pieces.length > 1)) {
      event.preventDefault();
      selectedIndex = Number(event.key) - 1;
      renderBoard();
      say(`ピース${challenge().pieces[selectedIndex].label}を選んだよ。`);
    } else if (keys[event.key]) {
      event.preventDefault();
      if (pieceElement) {
        selectedIndex = Number(pieceElement.dataset.piece);
        svg.focus({ preventScroll: true });
      }
      act(keys[event.key]);
    }
  }

  container.addEventListener('click', onClick);
  svg.addEventListener('touchstart', onPieceTouch, { passive: false });
  svg.addEventListener('pointerdown', onPointerDown);
  svg.addEventListener('pointermove', onPointerMove);
  svg.addEventListener('pointerup', onPointerUp);
  svg.addEventListener('pointercancel', onPointerCancel);
  svg.addEventListener('lostpointercapture', onPointerCancel);
  window.addEventListener('blur', onWindowBlur);
  svg.addEventListener('keydown', onKeyDown);
  loadChallenge(Math.max(0, PUZZLE_CHALLENGES.findIndex(item => 'puzzle-' + item.id === context.initialTaskId)));
  const resizeObserver = new ResizeObserver(() => {
    const nextCompact = canvas.clientWidth < 360;
    if (nextCompact === compactBoard) return;
    onPointerCancel();
    compactBoard = nextCompact;
    poses = poses.map((pose, index) => {
      // Keep pieces at the target in place; only move the off-board play area.
      if (pose.x >= 380 && pose.x <= 540 && pose.y >= 120 && pose.y <= 280) {
        return compactBoard ? { ...pose, x: snapped(pose.x,400,520), y: snapped(pose.y,140,500) } : pose;
      }
      return { ...initialPose(index), rotation: pose.rotation };
    });
    renderBoard();
  });
  resizeObserver.observe(canvas);

  return () => {
    container.removeEventListener('click', onClick);
    svg.removeEventListener('touchstart', onPieceTouch);
    svg.removeEventListener('pointerdown', onPointerDown);
    svg.removeEventListener('pointermove', onPointerMove);
    svg.removeEventListener('pointerup', onPointerUp);
    svg.removeEventListener('pointercancel', onPointerCancel);
    svg.removeEventListener('lostpointercapture', onPointerCancel);
    window.removeEventListener('blur', onWindowBlur);
    svg.removeEventListener('keydown', onKeyDown);
    resizeObserver.disconnect();
    pointer = null;
  };
}
