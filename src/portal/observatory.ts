import { portalProgress } from '../progress';
import { stampLevel } from '../progress/evidence';
import { rememberActivity } from './resume';
export const OBSERVATORY_ID = 'obs-quarter';
export function mountObservatory(
  host: HTMLElement,
  onWin?: (advance: () => void) => void,
  onReset?: () => void,
  seed?: string
) {
  const frame = document.createElement('iframe');
  frame.className = 'astro-frame';
  frame.title = '星図の観測台';
  frame.src = import.meta.env.BASE_URL + 'observatory.html' +
    (seed && /^[0-5]$/.test(seed) ? '?seed=' + seed : '');
  let active = '';
  let won = false;
  const controller = new AbortController();
  function sendCount() {
    frame.contentWindow?.postMessage(
      { source: 'portal', type: 'count', count: stampLevel(portalProgress.history(), OBSERVATORY_ID) },
      location.origin,
    );
  }
  window.addEventListener(
    'message',
    (event) => {
      if (
        event.source !== frame.contentWindow ||
        event.origin !== location.origin ||
        event.data?.source !== 'observatory'
      )
        return;
      const msg = event.data;
      if (msg.type === 'height') {
        if (Number.isFinite(msg.height))
          frame.style.height = Math.max(240, Math.min(3200, msg.height)) + 'px';
        return;
      }
      if (msg.type === 'home' || msg.type === 'ready') {
        active = '';
        won = false;
        onReset?.();
      }
      const valid =
        typeof msg.attempt === 'string' &&
        /^[\w-]{1,80}$/.test(msg.attempt) &&
        Number.isInteger(msg.index) &&
        msg.index >= 0 &&
        msg.index < 6;
      if ((msg.type === 'open' || (msg.type === 'ready' && msg.playing)) && valid) {
        won = false;
        onReset?.();
        active = msg.attempt;
        rememberActivity(OBSERVATORY_ID);
        portalProgress.reopen(OBSERVATORY_ID, 'obs.' + active, {
          seed: String(msg.index),
          eligible: true,
          level: 'basic',
        });
      }
      if (msg.type === 'ready') {
        sendCount();
        return;
      }
      if (!valid || msg.attempt !== active || won) return;
      if (msg.type === 'hint') portalProgress.support(OBSERVATORY_ID, 1);
      if (msg.type === 'answer' && typeof msg.correct === 'boolean') {
        portalProgress.answer(OBSERVATORY_ID, msg.correct, msg.help === true, String(msg.turns));
        sendCount();
        if (msg.correct) {
          won = true;
          const attempt = active;
          onWin?.(() => {
            if (controller.signal.aborted || active !== attempt || !won) return;
            frame.contentWindow?.postMessage({ source: 'portal', type: 'next', attempt }, location.origin);
          });
        }
      }
    },
    { signal: controller.signal },
  );
  const app = host.closest('#app');
  const syncReadings = () => {
    const root = frame.contentDocument?.documentElement;
    if (!root) return;
    root.classList.toggle('ruby-off', app?.classList.contains('ruby-off') ?? false);
    root.style.fontSize = getComputedStyle(document.documentElement).fontSize;
  };
  window.addEventListener('resize', syncReadings, { signal: controller.signal });
  app?.addEventListener('reading-preference', syncReadings, { signal: controller.signal });
  frame.addEventListener('load', syncReadings, { signal: controller.signal });
  host.append(frame);
  return () => controller.abort();
}
