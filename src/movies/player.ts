import { MOVIE_BY_ID, type Movie } from './catalog';
import { chaptersFor, SCRIPTS, chapterAt, motionAt } from './timeline';
import { movieDiagram } from './frames';
import './player.css';

interface MovieContext {
  onWatch?: (id: string) => void;
  onRead?: (text: string) => void;
  dailyExit?: { label(): string; leave(): string };
}
const stamp = (time: number) =>
  Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2, '0');
const lessonURL = (movie: Movie) =>
  '#task/' + movie.taskId + '?view=check';
const mediaBase = () => new URL(
  import.meta.env.BASE_URL + import.meta.env.VITE_BUNDLED_MOVIE_DIR, document.baseURI
).href;
const mathWords: Record<string, string> = {
  'hsa-centroid': 'この図は二等辺三角形です。対称軸を使って中心の位置を比べられます。一般の三角形では、それぞれの中心を中線・角の二等分線・垂直二等分線・高さから作図します。傍心は三つのうち一つを表示しています。',
  'right-hand': '位置と方向',
  turn: '回転の中心と角度',
  flip: '回転と鏡映',
  views: '立体の投影',
  protractor: '分度器の基線と角度',
  lines: '平行と垂直',
  quadrilaterals: '四角形の分類',
  'area-perimeter': '面積と周長',
  'cube-net': '展開図と向かい合う面',
  triangles: '二等辺三角形と正三角形',
  radius: '中心・半径・直径',
  rectangle: '長方形の面積',
  parallelogram: '平行四辺形の等積変形',
  'triangle-area': '底辺と高さ',
  'trapezoid-rhombus': '対角線による分割',
  correspond: '合同と対応する頂点',
  symmetries: '線対称と点対称',
  scale: '拡大率と面積比',
  'circle-area': '円周率と円の面積',
  volume: '底面積と体積',
};
export function mountMovie(container: HTMLElement, id: string, context: MovieContext = {}): () => void {
  const movie = MOVIE_BY_ID.get(id);
  if (!movie) throw Error('Unknown movie ' + id);
  const dailyExit = context.dailyExit;
  const abort = new AbortController(),
    signal = abort.signal;
  const script = SCRIPTS[movie.id];
  const chapters = chaptersFor(movie.duration);
  const predictionTime = chapters[2].time, moveStart = chapters[3].time, moveEnd = chapters[4].time;
  const at = (time: number) => chapterAt(time, chapters);
  const motionFraction = (time: number) => motionAt(time, chapters);
  const canSpeak = 'speechSynthesis' in window;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const taught = new Set<number>();
  const get = <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
  const watch = (name: string, text: string) =>
    '<button type="button" class="button" data-film="' + name + '">' + text + '</button>';
  const chapterOptions = chapters.map(
    (c, i) => '<option value="' + i + '">' + stamp(c.time) + '　' + c.name + '</option>'
  ).join('');
  const related = movie.prerequisites
    .map((key) => '<a href="#movie/' + key + '">' + MOVIE_BY_ID.get(key)!.title + '</a>')
    .join('　');
  const message = '<p class="film-message" role="status">';
  const guided = dailyExit
    ? '<div class="film-guided"><div class="film-guided-actions">' +
      '<button type="button" class="button button-primary" data-film="play" aria-pressed="false">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v16l12-8z"/><path d="M7 4h4v16H7zm7 0h4v16h-4z"/></svg>' +
      '<span data-film-text>どうがを みる</span></button>' +
      '<button type="button" class="button" data-film="daily-exit">あとで みる</button>' +
      '</div>' + message + 'はじめから さいごまで みると、クリアだよ。</p></div>'
    : '';
  container.innerHTML =
    '<article class="film panel' + (dailyExit ? ' film-daily' : '') + '"' +
    (id.startsWith('hs') ? ' data-math-readings' : '') + '><header><p class="task-kicker">' +
    (dailyExit ? 'きょうの おだい' : movie.grade) +
    ' · ' + movie.duration + ' びょう</p><h1>' +
    movie.title +
    '</h1><p>' +
    movie.goal +
    '</p></header>' +
    '<div class="film-play">' + guided + '<div class="film-stage"><div class="film-diagram"></div></div><aside class="film-controls" aria-label="どうがの そうさ">' +
    (dailyExit ? '' : watch('play', 'さいせい')) +
    watch('zoom', 'ずを おおきく') +
    '<details class="film-settings"' + (matchMedia('(min-width: 601px)').matches ? ' open' : '') + '><summary>せってい</summary><div>' +
    watch('reset', 'はじめへ') +
    watch('back', 'まえの ばめん') +
    watch('next', 'つぎの ばめん') +
    '<label>はやさ<select data-speed>' +
    [0.5, 0.75, 1, 1.25, 1.5]
      .map((s) => '<option ' + (s === 1 ? 'selected' : '') + ' value="' + s + '">' + s + ' ×</option>')
      .join('') +
    '</select></label>' +
    watch('captions', 'じまく：オン') +
    watch('voice', 'こえ：オフ') +
    watch('screen', 'ぜんがめん') +
    '</div></details></aside><p class="film-value"></p><p class="film-caption"></p></div><div class="film-time"><label>さいせい いち<input type="range" data-seek min="0" max="' +
    movie.duration +
    '" step="0.1" value="0"></label><output data-clock></output></div>' +
    '<div class="film-links"><label>ばめん <select data-chapter>' +
    chapterOptions +
    '</select></label>' +
    watch('free', 'じぶんで うごかす') +
    watch('sheet', 'ばめんカードを いんさつ') +
    '</div>' +
    '<div data-free hidden><label>ずの うごき <input type="range" min="0" max="100" step="1" value="0" data-motion></label><p>やじるしキーでも うごかせるよ。</p></div>' +
    (dailyExit ? '' : message + '</p>') + '<div class="film-links">' +
    (dailyExit ? '' : '<a class="button button-primary" href="' + lessonURL(movie) + '">べつの ずで たしかめる</a>') +
    '<a href="#unit/' +
    movie.unitId +
    '">この 単元へ</a></div>' +
    (related ? '<p class="film-prereqs">さきに みる　' + related + '</p>' : '') +
    '<details><summary>ことばと ばめんの きろく</summary><p>' +
    (mathWords[id] ?? movie.title) +
    '</p><ol class="film-transcript">' +
    script
      .map(
        (c, i) =>
          '<li><button data-jump="' +
          i +
          '">' +
          stamp(chapters[i].time) +
          '　' +
          chapters[i].name +
          '</button> ' +
          c +
          '</li>'
      )
      .join('') +
    '</ol></details>' +
    (movie.mp4
      ? '<details data-file-panel><summary>MP4で みる</summary><p>' +
        (movie.narrated ? 'にほんごの こえと じまくが ついているよ。<small lang="en">Voice: HTS Voice Mei · MMDAgent Project Team · © 2009–2013 Nagoya Institute of Technology. <a href="https://creativecommons.org/licenses/by/3.0/" rel="license">CC BY 3.0</a></small>' : 'じまくつき・おとなし。') +
        '</p><div data-files></div></details>'
      : '') +
    '<dialog class="film-zoom"><div></div>' +
    watch('close', 'とじる') +
    '</dialog></article>';
  const diagram = get<HTMLElement>('.film-diagram'),
    caption = get<HTMLElement>('.film-caption'),
    clock = get<HTMLOutputElement>('[data-clock]');
  const seek = get<HTMLInputElement>('[data-seek]'),
    motion = get<HTMLInputElement>('[data-motion]'),
    chapter = get<HTMLSelectElement>('[data-chapter]');
  const notes = get<HTMLElement>('.film-message'),
    player = get<HTMLElement>('.film');
  const button = (id: string) => get<HTMLButtonElement>('[data-film="' + id + '"]');
  const playButton = button('play');
  const playText = playButton.querySelector<HTMLElement>('[data-film-text]') ?? playButton;
  let time = 0,
    playing = false,
    free = false,
    speed = 1,
    subtitles = true,
    voice = false,
    predicted = false,
    completed = false;
  let request = 0,
    lastTime = 0,
    lastDraw = '',
    lastChapter = -1,
    lastSecond = -1;
  let native: HTMLVideoElement | undefined;
  function stopSpeech() {
    if (voice && canSpeak) window.speechSynthesis.cancel();
  }
  function say(index: number) {
    if (!voice || !canSpeak) return;
    const local = window.speechSynthesis
      .getVoices()
      .find((v) => v.localService && v.lang.toLowerCase().startsWith('ja'));
    if (!local) {
      notes.textContent = 'この たんまつで つかえる にほんごの こえが みつからないよ。じまくで みよう。';
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(script[index]);
    utterance.voice = local;
    utterance.lang = 'ja-JP';
    utterance.rate = 0.93;
    window.speechSynthesis.speak(utterance);
  }
  function pause() {
    cancelAnimationFrame(request);
    playing = false;
    stopSpeech();
    playText.textContent = dailyExit
      ? time >= movie!.duration ? 'もういちど みる' : time > 0 ? 'つづきを みる' : 'どうがを みる'
      : time >= movie!.duration ? 'もういちど' : 'さいせい';
    playButton.setAttribute('aria-pressed', 'false');
  }
  function complete() {
    if (completed) return;
    completed = true;
    context.onWatch?.(id);
    if (dailyExit) {
      const next = button('daily-exit');
      next.textContent = dailyExit.label();
      next.classList.add('button-primary');
      playButton.classList.remove('button-primary');
      notes.textContent = 'さいごまで みたね。';
    } else notes.textContent = 'さいごまで みたね。べつの ずで ためそう。';
  }
  function render() {
    const index = at(time);
    let drawingTime = time;
    if (free) drawingTime = moveStart + (moveEnd - moveStart) * Number(motion.value) / 100;
    else if (reduced.matches && time >= moveStart && time < moveEnd)
      drawingTime = moveStart + Math.floor(motionFraction(time) * 4) * (moveEnd - moveStart) / 4;
    const key = [at(drawingTime), Math.round(motionFraction(drawingTime) * 300)].join('-');
    if (key !== lastDraw) {
      diagram.innerHTML = movieDiagram(movie!.id, drawingTime);
      get<HTMLElement>('.film-value').textContent = diagram.querySelector('[data-film-formula]')?.textContent ?? '';
      lastDraw = key;
    }
    if (index !== lastChapter) {
      lastChapter = index;
      chapter.value = String(index);
      caption.textContent = script[index];
      if (playing) say(index);
    }
    if (Math.floor(time) !== lastSecond) {
      lastSecond = Math.floor(time);
      clock.textContent = stamp(time) + ' / ' + stamp(movie!.duration);
    }
    seek.value = String(time);
    caption.hidden = !subtitles || free;
    seek.setAttribute('aria-valuetext', stamp(time));
  }
  function leaveFree() {
    if (!free) return;
    free = false;
    get('[data-free]').hidden = true;
    button('free').textContent = 'じぶんで うごかす';
    button('free').setAttribute('aria-pressed', 'false');
    lastDraw = '';
  }
  function go(seconds: number) {
    leaveFree();
    native?.pause();
    time = Math.min(movie!.duration, Math.max(0, seconds));
    pause();
    predicted = time >= predictionTime;
    notes.textContent = '';
    render();
  }
  function tick(now: number) {
    if (!playing) return;
    const prev = time;
    time = Math.min(movie!.duration, time + ((now - lastTime) * speed) / 1000);
    lastTime = now;
    if (!predicted && prev < predictionTime && time >= predictionTime) {
      time = predictionTime;
      predicted = true;
      render();
      pause();
      say(2);
      notes.textContent = dailyExit
        ? 'よそうしたら「つづきを みる」を おしてね。'
        : 'よそうしてから、さいせいを おしてね。';
      return;
    }
    taught.add(Math.min(movie!.duration - 1, Math.floor(prev)));
    render();
    if (time >= movie!.duration) {
      pause();
      if (taught.size >= movie!.duration - 1) complete();
      else notes.textContent = dailyExit
        ? 'とばした ばめんが あるよ。もういちど みるか、あとに できるよ。'
        : 'べつの ずで ためそう。';
      return;
    }
    request = requestAnimationFrame(tick);
  }
  function play() {
    if (playing) {
      pause();
      return;
    }
    if (time >= movie!.duration) go(0);
    native?.pause();
    leaveFree();
    notes.textContent = '';
    playing = true;
    lastTime = performance.now();
    playText.textContent = 'いちじ ていし';
    playButton.setAttribute('aria-pressed', 'true');
    say(at(time));
    request = requestAnimationFrame(tick);
  }
  container.addEventListener(
    'click',
    async (e) => {
      if (!(e.target instanceof Element)) return;
      const target = e.target.closest<HTMLButtonElement>('button');
      if (!target) return;
      if (target.dataset.jump !== undefined) {
        go(chapters[Number(target.dataset.jump)].time);
        return;
      }
      switch (target.dataset.film) {
        case 'daily-exit':
          if (dailyExit) location.hash = dailyExit.leave();
          break;
        case 'play':
          play();
          break;
        case 'reset':
          go(0);
          break;
        case 'back':
          go(chapters[Math.max(0, at(time) - 1)].time);
          break;
        case 'next':
          go(chapters[at(time) + 1]?.time ?? movie.duration);
          break;
        case 'captions':
          subtitles = !subtitles;
          target.setAttribute('aria-pressed', String(subtitles));
          target.textContent = 'じまく：' + (subtitles ? 'オン' : 'オフ');
          render();
          break;
        case 'voice':
          stopSpeech();
          voice = !voice;
          target.setAttribute('aria-pressed', String(voice));
          target.textContent = 'こえ：' + (voice ? 'オン' : 'オフ');
          if (voice) say(at(time));
          break;
        case 'free':
          pause();
          native?.pause();
          if (free) {
            leaveFree();
            render();
          } else {
            free = true;
            motion.value = String(motionFraction(time) * 100);
            get('[data-free]').hidden = false;
            target.textContent = 'どうがに もどる';
            target.setAttribute('aria-pressed', 'true');
            render();
            motion.focus();
          }
          break;
        case 'zoom': {
          pause();
          const dialog = get<HTMLDialogElement>('.film-zoom');
          dialog.querySelector('div')!.innerHTML = diagram.innerHTML;
          dialog.showModal();
          break;
        }
        case 'close':
          get<HTMLDialogElement>('.film-zoom').close();
          break;
        case 'sheet': {
          pause();
          native?.pause();
          let sheet = player.querySelector<HTMLElement>('.film-sheet');
          if (!sheet) {
            sheet = document.createElement('section');
            sheet.className = 'film-sheet';
            const moments = [
              { time: 0, caption: script[0] },
              { time: chapters[2].time, caption: script[2] },
              { time: (moveStart + moveEnd) / 2, caption: script[3] },
              { time: moveEnd, caption: script[4] },
            ];
            sheet.innerHTML =
              '<h1>' +
              movie.title +
              '</h1><p>' +
              movie.goal +
              '</p><div class="film-sheet-scenes">' +
              moments
                .map(
                  (m, i) =>
                    '<figure>' +
                    movieDiagram(movie.id, m.time) +
                    '<figcaption>' +
                    (i + 1) +
                    '　' +
                    m.caption +
                    '</figcaption></figure>'
                )
                .join('') +
              '</div><p>' +
              script[5] +
              '</p><p>' +
              script[6] +
              '</p><p>きづいた ことを かこう。</p><div class="film-writing"></div>';
            player.append(sheet);
          }
          requestAnimationFrame(() => {
            if (!signal.aborted) window.print();
          });
          break;
        }
        case 'screen':
          if (document.fullscreenElement) {
            await document.exitFullscreen();
          } else if (player.requestFullscreen) {
            try {
              await player.requestFullscreen();
            } catch {
              button('zoom').click();
            }
          } else {
            button('zoom').click();
          }
          break;
      }
    },
    { signal }
  );
  container.addEventListener(
    'input',
    (e) => {
      if (e.target === seek) go(Number(seek.value));
      if (e.target === motion) render();
    },
    { signal }
  );
  container.addEventListener(
    'change',
    (e) => {
      if (e.target === chapter) go(chapters[Number(chapter.value)].time);
      const sender = e.target as HTMLSelectElement;
      if (sender.matches('[data-speed]')) speed = Number(sender.value);
    },
    { signal }
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause();
    },
    { signal }
  );
  const files = container.querySelector<HTMLDetailsElement>('[data-file-panel]');
  let fileStarted = false;
  files?.addEventListener(
    'toggle',
    () => {
      if (!files.open) {
        native?.pause();
        return;
      }
      if (fileStarted) return;
      fileStarted = true;
      const base = mediaBase();
      const dest = get<HTMLElement>('[data-files]');
      native = document.createElement('video');
      native.setAttribute('aria-label', movie.title);
      native.controls = true;
      native.preload = 'metadata';
      native.playsInline = true;
      native.poster = base + id + '.png';
      native.src = base + id + '.mp4';
      const track = document.createElement('track');
      track.kind = 'captions';
      track.label = '日本語';
      track.srclang = 'ja';
      track.src = base + id + '.vtt';
      native.append(track);
      native.addEventListener('play', pause, { signal });
      native.addEventListener(
        'ended',
        () => {
          let seen = 0;
          for (let i = 0; i < native!.played.length; i++)
            seen += native!.played.end(i) - native!.played.start(i);
          if (seen >= movie.duration - 1) complete();
        },
        { signal }
      );
      native.addEventListener(
        'error',
        () => {
          notes.textContent = dailyExit
            ? 'MP4を よみこめませんでした。うえの ▶ ボタンで おなじ ずと じまくを みられます。'
            : 'MP4を よみこめませんでした。うえの さいせいボタンで おなじ ずと じまくを みられます。';
        },
        { signal }
      );
      dest.append(native);
      for (const ext of ['mp4', 'vtt', 'srt', 'png']) {
        const a = document.createElement('a');
        a.href = base + id + '.' + ext;
        a.textContent = ext.toUpperCase();
        a.download = id + '.' + ext;
        dest.append(a);
      }
    },
    { signal }
  );
  button('voice').disabled = !canSpeak;
  button('voice').setAttribute('aria-pressed', 'false');
  button('captions').setAttribute('aria-pressed', 'true');
  button('free').setAttribute('aria-pressed', 'false');
  render();
  return () => {
    pause();
    abort.abort();
    native?.pause();
    if (native) {
      native.removeAttribute('src');
      native.load();
    }
    container.replaceChildren();
  };
}
