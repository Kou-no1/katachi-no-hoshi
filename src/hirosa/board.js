// Stage 1 drawing and input engine from the supplied ひろさのたね archive.
import { WORDS, SHAPES, COLORS } from './catalog';
import * as HLogic from './logic';
const NS = 'http://www.w3.org/2000/svg';
const UNIT = 60;
const PAD = 5;

function svg(tag, attributes = {}) {
  const element = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

const key = (r, c) => r + ',' + c;
const signature = (shape) => shape.join('/');
const pieceNames = new Map();
for (const [type, name] of Object.entries(WORDS.pieceNames)) {
  for (const variant of HLogic.orientations(SHAPES[type])) pieceNames.set(signature(variant), name);
}

// Trace the exposed edges as closed loops, then round the bends of each loop.
// The same outline is used for a solid block and for its matching sewing line.
function outline(cells, inset, bend) {
  const occupied = new Set(cells.map(([r, c]) => key(r, c)));
  const edges = new Map();
  function edge(x, y, nx, ny) {
    const start = key(x, y);
    const list = edges.get(start) || [];
    list.push([nx, ny]);
    edges.set(start, list);
  }
  for (const [r, c] of cells) {
    if (!occupied.has(key(r - 1, c))) edge(c, r, c + 1, r);
    if (!occupied.has(key(r, c + 1))) edge(c + 1, r, c + 1, r + 1);
    if (!occupied.has(key(r + 1, c))) edge(c + 1, r + 1, c, r + 1);
    if (!occupied.has(key(r, c - 1))) edge(c, r + 1, c, r);
  }
  let path = '';
  while (edges.size) {
    const first = edges.keys().next().value;
    const points = [];
    let current = first;
    do {
      points.push(current.split(',').map(Number));
      const exits = edges.get(current);
      const next = exits.pop();
      if (!exits.length) edges.delete(current);
      current = key(next[0], next[1]);
    } while (current !== first);
    const corners = [];
    points.forEach(([x, y], i) => {
      const before = points[(i + points.length - 1) % points.length];
      const after = points[(i + 1) % points.length];
      const dx = x - before[0],
        dy = y - before[1];
      const nx = after[0] - x,
        ny = after[1] - y;
      if (dx === nx && dy === ny) return;
      const cx = x * UNIT - inset * (dy + ny);
      const cy = y * UNIT + inset * (dx + nx);
      corners.push({
        enter: [cx - bend * dx, cy - bend * dy],
        corner: [cx, cy],
        exit: [cx + bend * nx, cy + bend * ny],
      });
    });
    path += 'M' + corners[corners.length - 1].exit;
    corners.forEach((p) => {
      path += 'L' + p.enter + 'Q' + p.corner + ' ' + p.exit;
    });
    path += 'Z';
  }
  return path;
}

function tint(hex, endpoint, fraction) {
  const rgb = [1, 3, 5].map((i) => {
    const a = parseInt(hex.slice(i, i + 2), 16);
    const b = parseInt(endpoint.slice(i, i + 2), 16);
    return Math.round(a + (b - a) * fraction);
  });
  return 'rgb(' + rgb.join(',') + ')';
}

function block(cells) {
  const color = COLORS[cells.length];
  const dark = tint(color, '#473b32', 0.43);
  const seam = tint(color, '#483c28', 0.32);
  const group = svg('g', { class: 'hg-block' });
  const body = outline(cells, 2.1, 7);
  group.append(svg('path', { d: body, fill: dark, transform: 'translate(0 1)' }));
  group.append(
    svg('path', {
      d: outline(cells, 3.2, 6.3),
      fill: color,
      stroke: dark,
      'stroke-width': 1.5,
      transform: 'translate(0 -1)',
    })
  );
  const occupied = new Set(cells.map(([r, c]) => key(r, c)));
  for (const [r, c] of cells) {
    const x = c * UNIT,
      y = r * UNIT;
    if (occupied.has(key(r, c - 1))) {
      group.append(
        svg('path', { d: 'M' + x + ' ' + (y + 3) + 'v54', stroke: seam, 'stroke-width': 2.2 })
      );
    }
    if (occupied.has(key(r - 1, c))) {
      group.append(
        svg('path', { d: 'M' + (x + 3) + ' ' + y + 'h54', stroke: seam, 'stroke-width': 2.2 })
      );
    }
    // A short, reflected arc gives each wooden unit its own readable boundary.
    group.append(
      svg('path', {
        d: 'M' + (x + 9) + ' ' + (y + 17) + 'v-4q0-5 5-5h16',
        fill: 'none',
        stroke: '#ffffff',
        'stroke-opacity': '.52',
        'stroke-width': 3.2,
        'stroke-linecap': 'round',
      })
    );
  }
  return group;
}

function pieceImage(shape) {
  const width = shape[0].length * UNIT + PAD * 2;
  const height = shape.length * UNIT + PAD * 2;
  const image = svg('svg', {
    viewBox: [-PAD, -PAD, width, height].join(' '),
    'aria-hidden': 'true',
    focusable: 'false',
    class: 'hg-piece-image',
  });
  image.append(block(HLogic.cellsOf(shape)));
  return image;
}

export function mountBoard(options) {
  const { boardElement: field, trayElement: tray, silhouette, rng, onPlace, onComplete } = options;
  const listeners = [];
  const timers = new Set();
  const returning = new Set();
  let round = HLogic.createRound(silhouette, rng);
  const rows = silhouette.rows.length,
    cols = silhouette.rows[0].length;
  const footprint = HLogic.cellsOf(silhouette.rows);
  let drag = null,
    keyboard = null,
    demo = null,
    demoTimer = null;
  let observer = null;

  function listen(target, name, fn, options) {
    target.addEventListener(name, fn, options);
    listeners.push(() => target.removeEventListener(name, fn, options));
  }
  function later(fn, ms) {
    const timer = window.setTimeout(() => {
      timers.delete(timer);
      fn();
    }, ms);
    timers.add(timer);
    return timer;
  }
  function stopDemo() {
    if (demoTimer !== null) {
      clearTimeout(demoTimer);
      timers.delete(demoTimer);
      demoTimer = null;
    }
    if (demo) {
      demo.remove();
      demo = null;
    }
  }
  function reduced() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  field.classList.add('hg-field');
  tray.classList.add('hg-tray');
  tray.style.setProperty('--hg-rows', silhouette.level + 1);
  const picture = svg('svg', {
    viewBox: [-PAD, -PAD, cols * UNIT + PAD * 2, rows * UNIT + PAD * 2].join(' '),
    class: 'hg-picture',
    role: 'img',
    'aria-label': silhouette.name,
    focusable: 'false',
  });
  const drawing = svg('g', { class: 'hg-drawing' });
  const hints = svg('g', { 'aria-hidden': 'true' });
  picture.append(drawing, hints);
  const focusTarget = document.createElement('div');
  focusTarget.className = 'hg-board-focus';
  focusTarget.tabIndex = -1;
  focusTarget.setAttribute('role', 'group');
  focusTarget.setAttribute('aria-label', silhouette.name);
  focusTarget.append(picture);
  field.replaceChildren(focusTarget);

  const slots = [0, 1, 2].map((i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hg-slot';
    button.dataset.slot = i;
    return button;
  });
  tray.replaceChildren(...slots);

  function drawBoard(lastPiece) {
    const board = svg('g');
    const frame = outline(footprint, 0.4, 8);
    board.append(
      svg('path', {
        d: frame,
        fill: '#c9ac79',
        stroke: '#ba9a69',
        'stroke-width': 3,
        'stroke-linejoin': 'round',
      })
    );
    board.append(
      svg('path', {
        d: outline(footprint, 2.3, 6.8),
        fill: '#efdfb9',
        stroke: '#e4cd9e',
        'stroke-width': 2.8,
      })
    );
    for (const [r, c] of footprint) {
      const x = c * UNIT,
        y = r * UNIT;
      board.append(
        svg('rect', {
          x: x + 2.5,
          y: y + 2.5,
          width: 55,
          height: 55,
          rx: 4.3,
          fill: '#fff6de',
          'fill-opacity': (r + c) % 2 ? '.40' : '.53',
        })
      );
    }
    if (silhouette.level === 1) {
      for (const tile of round.tiles) {
        const cells = HLogic.cellsOf(tile.shape).map(([r, c]) => [r + tile.r, c + tile.c]);
        if (cells.every(([r, c]) => round.region.has(key(r, c)))) {
          board.append(
            svg('path', {
              class: 'hg-sewing',
              d: outline(cells, 5.6, 4.9),
              fill: 'none',
              stroke: '#997945',
              'stroke-width': 2.2,
              'stroke-dasharray': '5.2 5.4',
              'stroke-linecap': 'round',
            })
          );
        }
      }
    }
    const groups = new Map();
    for (const [r, c] of footprint) {
      const cell = round.board[r][c];
      if (!cell) continue;
      if (!groups.has(cell.piece)) groups.set(cell.piece, []);
      groups.get(cell.piece).push([r, c]);
    }
    for (const [piece, cells] of groups) {
      const group = block(cells);
      if (piece === lastPiece) group.classList.add('hg-land');
      board.append(group);
    }
    if (!round.region.size) {
      const eyes = svg('g', { class: 'hg-eyes' });
      for (const [r, c] of silhouette.eye) {
        const cx = (c + 0.51) * UNIT,
          cy = (r + 0.48) * UNIT;
        eyes.append(svg('ellipse', { cx, cy, rx: 6.5, ry: 7.8, fill: '#403930' }));
        eyes.append(svg('circle', { cx: cx - 1.8, cy: cy - 2.6, r: 1.9, fill: '#fff9e9' }));
      }
      board.append(eyes);
      drawing.classList.add('hg-' + silhouette.move);
    }
    drawing.replaceChildren(board);
  }

  function layout() {
    const width = field.clientWidth,
      height = field.clientHeight;
    if (!width || !height) return;
    const cap = Math.max(72, Math.min(window.innerWidth * 0.075, window.innerHeight * 0.104));
    const unit = Math.min(width / (cols + (2 * PAD) / UNIT), height / (rows + (2 * PAD) / UNIT), cap);
    focusTarget.style.width = unit * (cols + (2 * PAD) / UNIT) + 'px';
    focusTarget.style.height = unit * (rows + (2 * PAD) / UNIT) + 'px';
    if (!round.region.size) return;
    const trayCols = Math.max(...round.tray.map((shape) => shape[0].length));
    const trayRows = Math.max(...round.tray.map((shape) => shape.length));
    const slotRect = slots[0].getBoundingClientRect();
    const trayUnit = Math.max(
      1,
      Math.min(
        (slotRect.width - 10) / (trayCols + (2 * PAD) / UNIT),
        (slotRect.height - 9) / (trayRows + (2 * PAD) / UNIT),
        44
      )
    );
    slots.forEach((slot, i) => {
      const shape = round.tray[i],
        image = slot.firstElementChild;
      image.style.width = trayUnit * (shape[0].length + (2 * PAD) / UNIT) + 'px';
      image.style.height = trayUnit * (shape.length + (2 * PAD) / UNIT) + 'px';
    });
  }

  function drawTray(usedSlot = -1) {
    const done = round.region.size === 0;
    field.classList.toggle('hg-complete', done);
    tray.classList.toggle('hg-complete', done);
    slots.forEach((button, i) => {
      button.disabled = done;
      button.classList.remove('hg-held', 'hg-selected');
      if (done) return;
      const shape = round.tray[i],
        id = signature(shape);
      if (button.dataset.shape === id && i !== usedSlot) return;
      button.dataset.shape = id;
      button.setAttribute('aria-label', pieceNames.get(id) || WORDS.block);
      const image = pieceImage(shape);
      if (usedSlot !== -1) image.classList.add('hg-refill');
      button.replaceChildren(image);
    });
    layout();
  }

  function measure() {
    const rect = picture.getBoundingClientRect();
    const unit = rect.width / (cols + (2 * PAD) / UNIT);
    return { unit, x: rect.left + (PAD / UNIT) * unit, y: rect.top + (PAD / UNIT) * unit };
  }
  function showHint(shape, spot) {
    hints.replaceChildren();
    if (!spot) return;
    const cells = HLogic.cellsOf(shape).map(([r, c]) => [r + spot.r, c + spot.c]);
    hints.append(
      svg('path', {
        d: outline(cells, 3, 6),
        fill: COLORS[cells.length],
        'fill-opacity': '.51',
        stroke: '#685c41',
        'stroke-width': 2.5,
      })
    );
  }
  function stopKeyboard() {
    if (!keyboard) return;
    slots[keyboard.slot].classList.remove('hg-selected');
    slots[keyboard.slot].setAttribute('aria-pressed', 'false');
    keyboard = null;
    hints.replaceChildren();
  }

  function place(slot, spot) {
    const next = HLogic.putPiece(round, slot, spot.r, spot.c, rng);
    if (next === round) {
      options.onReject(spot);
      return false;
    }
    round = next;
    drawBoard(round.piece);
    drawTray(slot);
    onPlace?.(spot, round.region.size);
    if (!round.region.size) onComplete?.(round.board);
    return true;
  }

  function moveDrag(event) {
    const frame = measure();
    const x = event.clientX - drag.anchorX * frame.unit;
    const y = event.clientY - (drag.anchorY + drag.lift) * frame.unit;
    const pad = (PAD / UNIT) * frame.unit;
    drag.ghost.style.left = x - pad + 'px';
    drag.ghost.style.top = y - pad + 'px';
    drag.ghost.style.width = (drag.shape[0].length + (2 * PAD) / UNIT) * frame.unit + 'px';
    drag.ghost.style.height = (drag.shape.length + (2 * PAD) / UNIT) * frame.unit + 'px';
    const spot = HLogic.nearestSpot(drag.spots, (y - frame.y) / frame.unit, (x - frame.x) / frame.unit);
    if (spot?.r !== drag.spot?.r || spot?.c !== drag.spot?.c) showHint(drag.shape, spot);
    drag.spot = spot;
  }

  function startPointer(event) {
    const button = event.target.closest('.hg-slot');
    if (!button || button.disabled || drag || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    stopDemo();
    stopKeyboard();
    // Finish an earlier return before this same piece can be picked up again.
    for (const ghost of returning) ghost.remove();
    returning.clear();
    const slot = Number(button.dataset.slot),
      shape = round.tray[slot];
    const source = button.firstElementChild.getBoundingClientRect();
    let anchorX = shape[0].length / 2,
      anchorY = shape.length / 2;
    const sourceUnit = source.width / (shape[0].length + (2 * PAD) / UNIT);
    const grabX = (event.clientX - source.left) / sourceUnit - PAD / UNIT;
    const grabY = (event.clientY - source.top) / sourceUnit - PAD / UNIT;
    if (shape[Math.floor(grabY)]?.[Math.floor(grabX)] === '#') {
      anchorX = grabX;
      anchorY = grabY;
    }
    const ghost = pieceImage(shape);
    ghost.classList.add('hg-ghost');
    document.body.append(ghost);
    drag = {
      pointer: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      slot,
      shape,
      spots: HLogic.spotsFor(round, shape),
      anchorX,
      anchorY,
      ghost,
      spot: null,
      lift: event.pointerType === 'touch' ? 1.5 : 0,
    };
    button.classList.add('hg-held');
    tray.setPointerCapture(event.pointerId);
    moveDrag(event);
  }
  function finishDrag(allowPlacement) {
    if (!drag) return;
    const { ghost, slot, spot, pointer } = drag;
    drag = null;
    if (tray.hasPointerCapture(pointer)) tray.releasePointerCapture(pointer);
    hints.replaceChildren();
    slots[slot].classList.remove('hg-held');
    if (allowPlacement && spot) {
      ghost.remove();
      place(slot, spot);
    } else if (reduced()) {
      ghost.remove();
    } else {
      const source = slots[slot].firstElementChild.getBoundingClientRect();
      returning.add(ghost);
      ghost.classList.add('hg-return');
      ghost.getBoundingClientRect();
      Object.assign(ghost.style, {
        left: source.left + 'px',
        top: source.top + 'px',
        width: source.width + 'px',
        height: source.height + 'px',
        opacity: '.1',
      });
      later(() => {
        ghost.remove();
        returning.delete(ghost);
      }, 280);
    }
  }
  listen(tray, 'pointerdown', startPointer);
  listen(tray, 'pointermove', (event) => {
    if (drag?.pointer === event.pointerId) moveDrag(event);
  });
  listen(tray, 'pointerup', (event) => {
    if (drag?.pointer !== event.pointerId) return;
    const { slot, startX, startY } = drag;
    if (Math.hypot(event.clientX - startX, event.clientY - startY) < 7) {
      drag.ghost.remove();
      finishDrag(false);
      selectSlot(slot);
      return;
    }
    moveDrag(event);
    const rect = picture.getBoundingClientRect();
    if (
      !drag.spot &&
      event.clientX >= rect.left &&
      event.clientX < rect.right &&
      event.clientY >= rect.top &&
      event.clientY < rect.bottom
    ) {
      const frame = measure();
      options.onReject({
        r: Math.floor((event.clientY - frame.y) / frame.unit),
        c: Math.floor((event.clientX - frame.x) / frame.unit),
      });
    }
    finishDrag(true);
  });
  listen(tray, 'pointercancel', (event) => {
    if (drag?.pointer === event.pointerId) finishDrag(false);
  });
  listen(tray, 'lostpointercapture', (event) => {
    if (drag?.pointer === event.pointerId) finishDrag(false);
  });
  listen(window, 'blur', () => finishDrag(false));

  function selectSlot(slot) {
    stopDemo();
    stopKeyboard();
    const shape = round.tray[slot];
    if (!shape) return;
    const button = slots[slot];
    keyboard = { slot, shape, r: 0, c: 0 };
    button.classList.add('hg-selected');
    button.setAttribute('aria-pressed', 'true');
    focusTarget.focus({ preventScroll: true });
    showHint(shape, keyboard);
    options.onCursor(0, 0);
  }
  listen(tray, 'click', (event) => {
    const button = event.target.closest('.hg-slot');
    if (event.detail === 0 && button && !button.disabled && !drag)
      selectSlot(Number(button.dataset.slot));
  });
  listen(picture, 'click', (event) => {
    if (!keyboard || !round.region.size) return;
    const frame = measure();
    const { slot, shape } = keyboard;
    const [dr, dc] = HLogic.cellsOf(shape)[0];
    const spot = {
      r: Math.floor((event.clientY - frame.y) / frame.unit) - dr,
      c: Math.floor((event.clientX - frame.x) / frame.unit) - dc,
    };
    if (place(slot, spot)) {
      stopKeyboard();
      if (round.region.size) slots[slot].focus({ preventScroll: true });
    }
  });
  listen(focusTarget, 'blur', stopKeyboard);
  listen(focusTarget, 'keydown', (event) => {
    if (!keyboard) return;
    const { slot, shape } = keyboard;
    if (['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(event.key)) {
      event.preventDefault();
      const dc = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
      const dr = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
      keyboard.r = Math.max(0, Math.min(rows - shape.length, keyboard.r + dr));
      keyboard.c = Math.max(0, Math.min(cols - shape[0].length, keyboard.c + dc));
      showHint(shape, keyboard);
      options.onCursor(keyboard.r, keyboard.c);
    } else if (['Enter', ' ', 'Escape'].includes(event.key)) {
      event.preventDefault();
      const spot = { r: keyboard.r, c: keyboard.c };
      if (event.key === 'Escape' || place(slot, spot)) {
        stopKeyboard();
        if (round.region.size) slots[slot].focus({ preventScroll: true });
      }
    }
  });

  function playDemo() {
    if (drag || keyboard || !round.region.size || !field.isConnected) return;
    stopDemo();
    const shape = round.tray[0],
      spot = HLogic.spotsFor(round, shape)[0];
    if (!spot) return;
    options.onSupport();
    if (reduced()) {
      showHint(shape, spot);
      return;
    }
    const start = slots[0].firstElementChild.getBoundingClientRect(),
      frame = measure();
    if (!start.width || !frame.unit) return;
    demo = document.createElement('div');
    demo.className = 'hg-demo';
    demo.setAttribute('aria-hidden', 'true');
    const hand = svg('svg', { viewBox: '0 0 65 65', class: 'hg-hand' });
    hand.append(
      svg('path', {
        d: 'M21 32 13 13q-2-5 2-7 4-2 7 3l10 19-1-8q0-4 4-4 4 0 5 4l1 4q0-5 4-5 4 0 5 5 2-4 5-2 3 1 4 5l1 12q0 8-5 13l-6 7-19-5-14-14q-4-5-2-8 3-4 7 0Z',
        fill: '#fff9e7',
        stroke: '#6b5a46',
        'stroke-width': 2.8,
        'stroke-linejoin': 'round',
      })
    );
    const x = start.left + start.width / 2,
      y = start.top + start.height / 2;
    const endX = frame.x + (spot.c + shape[0].length / 2) * frame.unit;
    const endY = frame.y + (spot.r + shape.length / 2) * frame.unit;
    const sample = pieceImage(shape);
    sample.classList.add('hg-demo-piece');
    const sampleWidth = (shape[0].length + (2 * PAD) / UNIT) * frame.unit;
    sample.style.width = sampleWidth + 'px';
    sample.style.height = (shape.length + (2 * PAD) / UNIT) * frame.unit + 'px';
    demo.style.setProperty('--hg-start-scale', start.width / sampleWidth);
    Object.assign(demo.style, { left: x + 'px', top: y + 'px' });
    demo.style.setProperty('--hg-demo-x', endX - x + 'px');
    demo.style.setProperty('--hg-demo-y', endY - y + 'px');
    demo.append(sample, hand);
    document.body.append(demo);
    demoTimer = later(stopDemo, 2600);
  }

  drawBoard();
  drawTray();
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(layout);
    observer.observe(field);
    observer.observe(tray);
  }
  listen(window, 'resize', layout);
  listen(options.demoButton, 'click', playDemo);
  return () => {
    stopDemo();
    drag?.ghost.remove();
    drag = null;
    returning.forEach((node) => node.remove());
    timers.forEach(clearTimeout);
    listeners.forEach((remove) => remove());
    observer?.disconnect();
    tray.style.removeProperty('--hg-rows');
    for (const node of [field, tray]) {
      node.classList.remove('hg-field', 'hg-tray', 'hg-complete');
      node.replaceChildren();
    }
  };
}
