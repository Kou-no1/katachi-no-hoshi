import './clear-notice.css';

export interface ClearNotice {
  heading: string;
  detail: string;
  next: string;
  advance: () => void;
  end?: boolean;
  progress?:{count:number;total:number;lesson?:boolean};
  secondary?:{href:string;label:string};
  reason?:string;
}

const preference = 'katachi-planet:auto-advance:v1';
const readingSeconds = 8;
export const autoEnabled=(value:string|null)=>value==='on';

export function mountClearNotice(app: HTMLElement, settings: HTMLElement) {
  let automatic = autoEnabled(null);
  try {
    automatic = autoEnabled(localStorage.getItem(preference));
  } catch {
    /* Session preference. */
  }
  const control = document.createElement('button');
  control.type = 'button';
  control.className = 'button';
  control.dataset.autoAdvance = '';
  settings.append(control);
  const panel = document.createElement('section');
  panel.className = 'clear-notice';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'clear-title');
  panel.innerHTML =
    '<div class="clear-message" role="status"><h2 id="clear-title"></h2><p data-clear-detail></p></div><div class="clear-actions"><button type="button" class="button button-primary" data-clear-next></button><button type="button" class="button" data-clear-pause></button></div><p class="clear-time" aria-live="off"></p>';
  panel.setAttribute('data-math-readings','');
  app.append(panel);
  const title = panel.querySelector('h2')!;
  const detail = panel.querySelector<HTMLElement>('[data-clear-detail]')!;
  detail.id = 'clear-detail';
  const next = panel.querySelector<HTMLButtonElement>('[data-clear-next]')!;
  next.setAttribute('aria-describedby', 'clear-title clear-detail');
  const pause = panel.querySelector<HTMLButtonElement>('[data-clear-pause]')!;
  const timing = panel.querySelector<HTMLElement>('.clear-time')!;
  const progress=document.createElement('div'), reason=document.createElement('p');
  progress.className='clear-progress';
  detail.after(progress);
  const other=document.createElement('button'), home=document.createElement('button');
  other.className=home.className='button';
  home.textContent='きょうは ここまで';
  home.onclick=()=>{reset();location.hash='#home'};
  other.onclick=()=>{
    const target=state?.secondary;
    if(target){reset();location.hash=target.href}
  };
  next.after(reason,other,home);
  let state: ClearNotice | undefined;
  let timer = 0,
    seconds = readingSeconds;
  let address = '';
  function cancel() {
    window.clearTimeout(timer);
    timer = 0;
  }
  function reset() {
    cancel();
    state = undefined;
    panel.hidden = true;
  }
  function advance() {
    const item = state;
    reset();
    if (item && location.hash === address) item.advance();
  }
  function sync() {
    cancel();
    control.textContent = 'つぎへ じどうで すすむ：' + (automatic ? 'オン' : 'オフ');
    control.setAttribute('aria-pressed', String(automatic));
    if (!state) return;
    pause.hidden = !!state.end||!automatic;
    timing.hidden=!automatic||!!state.end;
    pause.textContent='すすむのを とめる';

    timing.textContent = state.end
      ? ''
      : automatic
        ? 'あと ' + seconds + ' 秒で すすむよ。'
        : 'つづけるときは、上のボタンを おしてね。';
    if (!state.end && automatic && !document.hidden) timer = window.setTimeout(tick, 1000);
  }
  function tick() {
    if (!state || location.hash !== address) return reset();
    if (document.hidden) return sync();
    if (--seconds <= 0) advance();
    else {
      timing.textContent = 'あと ' + seconds + ' 秒で すすむよ。';
      timer = window.setTimeout(tick, 1000);
    }
  }
  function setAuto(value: boolean) {
    automatic = value;
    seconds = readingSeconds;
    try {
      localStorage.setItem(preference, value ? 'on' : 'off');
    } catch {
      /* Keep current visit. */
    }
    sync();
  }
  control.onclick = pause.onclick = () => setAuto(!automatic);
  next.onclick = advance;
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('keydown', (event) => {
    if (state && event.key === 'Escape') {
      reset();
    }
  });
  sync();
  return {
    reset,
    show(item: ClearNotice) {
      reset();
      state = item;
      address = location.hash;
      seconds = readingSeconds;
      title.textContent = item.heading;
      detail.textContent = item.detail;
      next.textContent = item.next;
      home.hidden=new URLSearchParams(address.split('?')[1]).get('daily')==='1';
      other.hidden=!item.secondary;
      other.textContent=item.secondary?.label??'';
      reason.textContent=item.reason??'';
      progress.replaceChildren();
      if(item.progress){
        const {count,total,lesson}=item.progress;
        progress.textContent=lesson?total+'もんの うち '+count+'もん できた':total+'つの 図の うち '+count+'つ できた';
        const dots=document.createElement('span');
        dots.setAttribute('aria-hidden','true');
        dots.textContent='■'.repeat(count)+'□'.repeat(total-count);
        progress.append(dots);
      }
      panel.scrollTop=0;
      panel.hidden = false;
      sync();
      next.focus({ preventScroll: true });
      const board=app.querySelector<HTMLElement>(".el-board");
      if(board&&item.progress){
        const box=board.getBoundingClientRect(), limit=panel.getBoundingClientRect().top;
        if(box.top<0||box.bottom>limit)window.scrollBy({top:box.top-Math.max(8,(limit-box.height)/2),behavior:"instant"});
      }
    },
  };
}
