/** Optional PWA support. No account, analytics or record migration. */
interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
}

export function mountOfflineSettings(host: HTMLElement) {
  const area = document.createElement('section');
  area.className = 'offline-settings';
  area.innerHTML = '<p data-offline-status role="status" aria-live="polite">オフライン学習を準備しています。</p><button class="button" type="button" data-install-app hidden>ホーム画面に追加</button><p class="small-text">最初は通信が必要です。準備できた図形教材は通信なしでも使えます。動画（MP4など）の再生は通信が必要です。学習記録はこの端末に残ります。</p>';
  host.append(area);
  const status = area.querySelector<HTMLElement>('[data-offline-status]')!;
  const install = area.querySelector<HTMLButtonElement>('[data-install-app]')!;
  let prompt: InstallEvent | undefined;
  let registration: ServiceWorkerRegistration | undefined;
  const workerUrl = new URL('./sw.js', document.baseURI);
  const controlled = () => navigator.serviceWorker.controller?.scriptURL === workerUrl.href;
  let statusSequence=0;
  let retryTimer:number|undefined;
  function retryStatus(){window.clearTimeout(retryTimer);retryTimer=window.setTimeout(()=>{if(!document.hidden)void show();},1500);}
  async function show() {
    const sequence=++statusSequence;
    window.clearTimeout(retryTimer);
    if (!controlled()) {
      status.textContent = '教材を保存中です。通信できる状態で準備を終えてください。';
      return;
    }
    const worker=navigator.serviceWorker.controller;
    if (!worker) return;
    try {
      const result=await new Promise<{ready:boolean;stored:number;total:number}>((resolve,reject)=>{
        const channel=new MessageChannel();
        const timeout=window.setTimeout(()=>{channel.port1.close();reject(Error('timeout'));},5000);
        channel.port1.onmessage=event=>{window.clearTimeout(timeout);channel.port1.close();resolve(event.data);};
        try{worker.postMessage({type:'KATACHI_OFFLINE_STATUS'},[channel.port2]);}
        catch(error){window.clearTimeout(timeout);channel.port1.close();reject(error);}
      });
      if(sequence!==statusSequence) return;
      if(!result.ready){
        status.textContent = '教材の保存が一部不足しています（'+result.stored+'/'+result.total+'）。通信できる状態で必要な教材を開いてください。';
        if(navigator.onLine&&!document.hidden) retryStatus();
      } else if(registration?.waiting){
        status.textContent = '新しい版の準備ができました。学習を終えてから、このアプリのタブをすべて閉じて開き直してください。';
      } else {
        status.textContent = navigator.onLine ? 'オフライン学習の準備ができました。' : 'オフラインで学習しています。';
      }
    }catch {
      if(sequence===statusSequence){status.textContent='オフライン教材の保存状況を確認できません。通信環境を確認してください。';if(navigator.onLine&&!document.hidden)retryStatus();}
    }
  }
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    status.textContent = 'この環境ではオフライン学習を準備できません。';
    return;
  }
  if (!import.meta.env.PROD) {
    status.textContent = '開発モードではオフライン保存を行いません。';
    return;
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event as InstallEvent;
    install.hidden = false;
  });
  install.addEventListener('click', async () => {
    const pending = prompt;
    if (!pending) return;
    prompt = undefined;
    install.hidden = true;
    try { await pending.prompt(); await pending.userChoice; }
    catch { /* installing is optional */ }
  });
  window.addEventListener('appinstalled', () => { install.hidden = true; prompt = undefined; });
  window.addEventListener('online', show);
  window.addEventListener('offline', show);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void show();});
  area.closest('details')?.addEventListener('toggle',()=>{void show();});
  navigator.serviceWorker.addEventListener('controllerchange', show);
  navigator.serviceWorker.register(workerUrl, {scope:'./',updateViaCache:'none'})
    .then(reg => {
      registration = reg;
      const watch = () => {
        const installing = reg.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'redundant' && !controlled()) {
            status.textContent = '教材を保存できませんでした。通信環境や端末容量を確認し、もう一度開いてください。';
          } else show();
        });
        show();
      };
      reg.addEventListener('updatefound', watch);
      watch();
    }).catch(() => {
      if (controlled()) show();
      else status.textContent = 'オフライン保存を開始できませんでした。通信環境や端末の設定を確認してください。';
    });
}
