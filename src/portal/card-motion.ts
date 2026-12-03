import type { PreviewKind } from './card-art';
import { motionPaused, setMotionPaused } from './material-cards';
import { MOVIE_BY_ID } from '../movies/catalog';

const duration = 4000,
  interval = 1000 / 15;
export function observeMaterialCards(host: HTMLElement, app: HTMLElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set<HTMLElement>(),
    lastPlayed = new Map<HTMLElement, number>();
  let active: HTMLElement | undefined,
    timer = 0,
    token = 0,
    turn = 0;
  const enabled = () => !motionPaused() && !reduced.matches && !document.hidden;
  function stop() {
    token++;
    window.clearTimeout(timer);
    timer = 0;
    if (active) {
      active.removeAttribute('data-playing');
      active.querySelector('.material-frame')?.replaceChildren();
      active = undefined;
    }
  }
  function schedule(delay: number) {
    if (timer || active || !enabled() || !visible.size) return;
    timer = window.setTimeout(() => {
      timer = 0;
      void play();
    }, delay);
  }
  async function play() {
    if (!enabled()) return;
    const candidates = [...visible].filter((c) => host.contains(c));
    const card = candidates.sort((a, b) => (lastPlayed.get(a) ?? -1) - (lastPlayed.get(b) ?? -1))[0];
    if (!card) return;
    active = card;
    lastPlayed.set(card, turn++);
    const frame = card.querySelector<HTMLElement>('.material-frame')!,
      mine = ++token;
    try {
      let draw: (t: number) => string;
      const film = MOVIE_BY_ID.get(card.dataset.filmPreview ?? '');
      if (film) {
        const { movieDiagram } = await import('../movies/frames');
        draw = (t) => movieDiagram(film.id, film.duration * (0.32 + 0.28 * t));
      } else {
        const { cardArt } = await import('./card-art');
        draw = (t) => cardArt(card.dataset.preview as PreviewKind, t);
      }
      if (mine !== token) return;
      const start = performance.now();
      function tick() {
        timer = 0;
        if (mine !== token || !visible.has(card) || !enabled()) {
          stop();
          return;
        }
        const progress = Math.min(1, (performance.now() - start) / duration);
        frame.innerHTML = draw(progress);
        card.setAttribute('data-playing', '');
        if (progress < 1) timer = window.setTimeout(tick, interval);
        else
          timer = window.setTimeout(() => {
            stop();
            schedule(900);
          }, 800);
      }
      tick();
    } catch {
      if (mine !== token) return;
      // A readable still and the original lesson link survive an unavailable motion chunk.
      visible.delete(card);
      stop();
      schedule(900);
    }
  }
  const watcher =
    typeof IntersectionObserver === 'undefined'
      ? undefined
      : new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              const c = e.target as HTMLElement;
              if (e.isIntersecting && e.intersectionRatio >= 0.25) visible.add(c);
              else visible.delete(c);
            }
            if (active && !visible.has(active)) stop();
            schedule(220);
          },
          { threshold: [0, 0.25] }
        );
  function controls() {
    for (const button of app.querySelectorAll<HTMLButtonElement>('[data-card-motion]')) {
      const on = !reduced.matches && !motionPaused() && !!watcher;
      button.disabled = reduced.matches || !watcher;
      button.setAttribute('aria-pressed', String(on));
      button.setAttribute('aria-label', 'カードの動き');
      button.title = reduced.matches
        ? '端末の設定に合わせて静止画を表示中'
        : !watcher
          ? '静止画を表示中'
          : 'カードの動きを切り替える';
      const text = button.disabled ? '動き：静止画' : on ? '動き：オン' : '動き：オフ';
      if (button.dataset.label !== text) {
        button.textContent = text;
        button.dataset.label = text;
      }
    }
  }
  function refresh() {
    watcher?.takeRecords();
    watcher?.disconnect();
    stop();
    visible.clear();
    lastPlayed.clear();
    host.querySelectorAll<HTMLElement>('.material-card').forEach((c) => watcher?.observe(c));
    controls();
  }
  const stateChanged = () => {
    stop();
    controls();
    schedule(300);
  };
  app.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-card-motion]')) setMotionPaused(!motionPaused());
  });
  reduced.addEventListener('change', stateChanged);
  window.addEventListener('card-motion-change', stateChanged);
  document.addEventListener('visibilitychange', stateChanged);
  host.addEventListener('material-render', refresh);
  controls();
  return refresh;
}
