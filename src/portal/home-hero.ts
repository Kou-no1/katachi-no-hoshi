import { motionPaused } from './material-cards';

const mediaRoot = './media/hero/';
const mobileQuery = '(max-width: 47.99rem)';

/** Text stays selectable and scalable; the supplied artwork is decorative. */
export function homeHero(): string {
  return `<section class="home-hero" data-home-hero aria-labelledby="home-hero-title">
    <div class="home-hero-copy">
      <p class="home-hero-name">カタチのほし</p>
      <h1 id="home-hero-title"><span>まわす。</span><span>おる。</span><span>つくる。</span></h1>
      <p class="home-hero-sub">かたちの「わかった！」を、ここから。</p>
    </div>
    <div class="home-hero-art" aria-hidden="true">
      <picture>
        <source media="${mobileQuery}" srcset="${mediaRoot}katachi-hero-mobile.webp" width="1600" height="900">
        <img src="${mediaRoot}katachi-hero-desktop.webp" alt="" width="1920" height="600" loading="eager" fetchpriority="high" decoding="async">
      </picture>
      <video class="home-hero-video" data-hero-video muted playsinline loop preload="none" tabindex="-1" aria-hidden="true"></video>
    </div>
  </section>
  <div class="home-hero-actions">
    <button type="button" class="home-hero-start" data-hero-start aria-controls="home-foundations"><span>かたちを えらぶ</span><span aria-hidden="true">↓</span></button>
    <a class="home-hero-school" href="#courses"><span>がくねん・かもくから</span><span aria-hidden="true">→</span></a>
    <button type="button" class="motion-button home-hero-motion" data-card-motion data-hero-motion aria-label="画面の動き">動き：オン</button>
  </div>`;
}

/** Mount once per home render and dispose before replacing its DOM. */
export function mountHomeHero(host: HTMLElement): () => void {
  const hero = host.querySelector<HTMLElement>('[data-home-hero]');
  const video = hero?.querySelector<HTMLVideoElement>('[data-hero-video]');
  if (!hero || !video) return () => {};

  const abort = new AbortController();
  const { signal } = abort;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia(mobileQuery);
  let disposed = false;
  let inView = false;
  let source = '';
  let failedSource = '';
  let playToken = 0;
  let pendingPlay = false;

  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;

  const sourceForView = () => mediaRoot + (mobile.matches
    ? 'katachi-hero-mobile.mp4'
    : video.canPlayType('video/webm; codecs="vp9"')
      ? 'katachi-hero-desktop.webm'
      : 'katachi-hero-desktop.mp4');

  const permitted = () => !disposed && hero.isConnected && inView &&
    !reduced.matches && !motionPaused() && navigator.onLine !== false && !document.hidden;

  function pause() {
    ++playToken;
    pendingPlay = false;
    hero!.removeAttribute('data-hero-playing');
    video!.pause();
  }

  function stillAfterFailure(attemptedSource: string) {
    failedSource = attemptedSource;
    pause();
  }

  function sync() {
    if (!permitted()) { pause(); return; }
    const nextSource = sourceForView();
    if (failedSource === nextSource) { pause(); return; }

    // A resize while paused keeps the picture responsive without fetching a video.
    // The matching movie is selected only once playback is permitted again.
    if (source !== nextSource || video!.error) {
      pause();
      source = nextSource;
      video!.src = source;
      video!.load();
    }
    if (pendingPlay || !video!.paused) return;

    const mine = ++playToken;
    pendingPlay = true;
    try {
      void video!.play().then(() => {
        if (disposed || mine !== playToken) return;
        pendingPlay = false;
        if (permitted() && source === nextSource && !video!.paused)
          hero!.setAttribute('data-hero-playing', '');
        else pause();
      }).catch(() => {
        if (disposed || mine !== playToken) return;
        stillAfterFailure(nextSource);
      });
    } catch {
      if (!disposed && mine === playToken) stillAfterFailure(nextSource);
    }
  }

  const retry = () => {
    failedSource = '';
    sync();
  };

  const observer = typeof IntersectionObserver === 'undefined' ? undefined :
    new IntersectionObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        if (entry.target === hero)
          inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
      }
      sync();
    }, { threshold: [0, 0.15] });

  video.addEventListener('playing', () => {
    if (permitted() && source === sourceForView()) hero.setAttribute('data-hero-playing', '');
    else pause();
  }, { signal });
  video.addEventListener('pause', () => hero.removeAttribute('data-hero-playing'), { signal });
  video.addEventListener('emptied', () => hero.removeAttribute('data-hero-playing'), { signal });
  video.addEventListener('error', () => { if (!disposed) stillAfterFailure(source); }, { signal });
  mobile.addEventListener('change', retry, { signal });
  reduced.addEventListener('change', retry, { signal });
  window.addEventListener('card-motion-change', retry, { signal });
  window.addEventListener('online', retry, { signal });
  window.addEventListener('offline', sync, { signal });
  document.addEventListener('visibilitychange', sync, { signal });
  window.addEventListener('pagehide', pause, { signal });
  window.addEventListener('pageshow', sync, { signal });

  host.querySelector<HTMLButtonElement>('[data-hero-start]')?.addEventListener('click', () => {
    const heading = host.querySelector<HTMLElement>('#home-foundations');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start', behavior: reduced.matches || motionPaused() ? 'auto' : 'smooth' });
  }, { signal });

  observer?.observe(hero);
  sync();

  return () => {
    disposed = true;
    abort.abort();
    observer?.disconnect();
    pause();
    video.removeAttribute('src');
    video.load();
  };
}
