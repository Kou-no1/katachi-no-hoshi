import { createChime } from './sound';
import { pictureThumbnail } from './thumbnail';
import { mountBoard } from './board.js';
import { SILHOUETTES, WORDS, type Silhouette } from './catalog';
import { cellsOf, mulberry32, parseRoundSeed } from './logic';
import { loadAlbum, nextPicture, saveWork } from './album';
import './board.css';
import './hirosa.css';

interface HirosaContext {
  taskId?: string;
  seed?: string | null;
  onOpen: (id: string, seed?: string) => void;
  onResult: (id: string, correct: boolean, supported: boolean, answer?: string) => void;
  onRead: (text: string) => void;
  onSupport?: (id: string) => void;
}

export function mountHirosa(container: HTMLElement, context: HirosaContext): () => void {
  const abort = new AbortController();
  const chime = createChime();
  let disposeBoard: (() => void) | undefined;
  let picture = SILHOUETTES.find((p) => 'hirosa-' + p.id === context.taskId) ?? SILHOUETTES[0];
  let book = loadAlbum();
  const query = <T extends HTMLElement>(s: string) => container.querySelector<T>(s)!;

  function showPicture(next: Silhouette, seed = Math.floor(Math.random() * 0x100000000)) {
    disposeBoard?.();
    picture = next;
    const id = 'hirosa-' + picture.id;
    context.onOpen(id, String(seed));
    const total = cellsOf(picture.rows).length;
    let supported = picture.level === 1;
    let done = false;
    const options = [1, 2, 3]
      .map((level) => {
        const items = SILHOUETTES.filter((p) => p.level === level).map(
          (p) => `<option value="${p.id}" ${p.id === picture.id ? 'selected' : ''}>${p.name}</option>`
        );
        return `<optgroup label="${WORDS.levelNames[level - 1]}">${items.join('')}</optgroup>`;
      })
      .join('');
    const prompt =
      picture.level === 1
        ? 'ブロックを ひとつ えらんで、おなじ かたちの てんせんに おこう。'
        : 'ブロックを ひとつ えらんで、えの あいている ところに おこう。';
    container.innerHTML = `<article class="hirosa panel"><div class="hirosa-header"><div><p class="task-kicker">ひろさのたね · ぴったり</p>
      <h2 class="task-title">${picture.name}</h2><p class="task-description">${prompt}</p></div>
      <label>えを えらぶ <select data-picture>${options}</select></label></div>
      <div class="hirosa-play"><div class="hirosa-board"></div><aside aria-label="ブロックのそうさ">
      <strong>ブロック</strong><div class="hirosa-tray"></div><button class="button" data-hint>おてほん</button>
      <button class="button" data-read>よんで</button></aside></div>
      <p class="hirosa-feedback" role="status" aria-live="polite">あと ${total} マスで ${picture.name}が できるよ。</p>
      <div class="button-row"><button class="button" data-reset>やりなおし</button><button class="button" data-chime aria-pressed="${chime.enabled}">おと：${chime.enabled ? 'オン' : 'オフ'}</button>
      <button class="button button-primary" data-next hidden>つぎの えへ</button></div>
      <details><summary>おきかた</summary><p>ブロックを えの うえに はこぼう。タップで おくときは、ブロックの いちばん うえの れつの、ひだりはしの マスを おきたい ところを えらんでね。</p>
      <p>キーボードでは、Tabで ブロックを えらんで Enter。やじるしで うごかして Enterで おくよ。Escで もどれるよ。</p></details>
      <details><summary>きょうの おはなと さくひん</summary><p class="hirosa-flowers"></p><div class="hirosa-gallery"></div></details></article>`;
    function gallery() {
      query('.hirosa-flowers').textContent = WORDS.levelNames
        .map((name, i) => name + ' ' + book.counts[i] + '/3')
        .join('　');
      const cards = book.works.map((work) => {
        const shape = SILHOUETTES.find((p) => p.id === work.id)!;
        return `<figure>${pictureThumbnail(shape, work.sizes)}<figcaption>${shape.name}${work.flower ? ' ✿' : ''}</figcaption></figure>`;
      });
      query('.hirosa-gallery').innerHTML = cards.length
        ? cards.join('')
        : '<p>えが できたら、ここに ならぶよ。</p>';
    }
    gallery();
    const status = query('.hirosa-feedback');
    query<HTMLButtonElement>('[data-read]').onclick = () =>
      context.onRead(picture.name + '。' + prompt + ' ' + status.textContent);
    if (supported) context.onSupport?.(id);
    disposeBoard = mountBoard({
      boardElement: query('.hirosa-board'),
      trayElement: query('.hirosa-tray'),
      demoButton: query('[data-hint]'),
      silhouette: picture,
      rng: mulberry32(seed),
      onSupport() {
        supported = true;
        context.onSupport?.(id);
        status.textContent = 'いちばん うえの ブロックを、めじるしの ところに おいてみよう。';
      },
      onCursor(r, c) {
        status.textContent = `ブロックの ひだりうえは、うえから ${r + 1}、ひだりから ${c + 1}。`;
      },
      onReject(spot) {
        status.textContent = 'ここには はいらないよ。あきの かたちを みてみよう。';
        context.onResult(id, false, supported, JSON.stringify({ seed, row: spot.r, col: spot.c }));
      },
      onPlace(_spot, remaining) {
        status.textContent = `${total - remaining} マス うまったよ。あと ${remaining} マス。`;
        if (remaining) chime.play('place');
      },
      onComplete(board) {
        if (done) return;
        done = true;
        const sizes = cellsOf(picture.rows).map(([r, c]) => board[r][c]!.size);
        book = saveWork(picture, sizes);
        context.onResult(id, true, supported, JSON.stringify({ seed, pieces: board, area: total }));
        status.textContent = `ぴったり！ ${picture.name}の ひろさは ${total} マス。`;
        chime.play('complete');
        query<HTMLButtonElement>('[data-hint]').disabled = true;
        const nextButton = query<HTMLButtonElement>('[data-next]');
        nextButton.hidden = false;
        nextButton.focus({ preventScroll: true });
        gallery();
      },
    });
  }
  container.addEventListener(
    'change',
    (e) => {
      if (!(e.target instanceof HTMLSelectElement) || !e.target.matches('[data-picture]')) return;
      const selected = e.target.value;
      const next = SILHOUETTES.find((p) => p.id === selected);
      if (next) showPicture(next);
    },
    { signal: abort.signal }
  );
  container.addEventListener(
    'click',
    (e) => {
      const button = e.target instanceof Element ? e.target.closest('button') : null;
      if (!button || button.disabled) return;
      if (button.hasAttribute('data-next')) showPicture(nextPicture(picture, book, Math.random));
      if (button.hasAttribute('data-reset')) showPicture(picture);
      if (button.hasAttribute('data-chime')) {
        chime.toggle();
        button.textContent = chime.enabled ? 'おと：オン' : 'おと：オフ';
        button.setAttribute('aria-pressed', String(chime.enabled));
      }
    },
    { signal: abort.signal }
  );
  showPicture(picture, parseRoundSeed(context.seed));
  return () => {
    abort.abort();
    disposeBoard?.();
    chime.dispose();
    container.replaceChildren();
  };
}
