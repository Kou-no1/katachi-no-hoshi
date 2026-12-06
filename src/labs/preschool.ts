import type { GameContext } from '../types';
import { editColumn } from '../geometry/construction';
import { transformPolygon } from '../geometry/puzzle';
import { LEARNING_UNITS, LEARNING_TASKS, LEVEL_NAMES, tasksForUnit, evaluateLearningTask, copyAnswer } from '../learning/catalog';
import { readLearningRecords, saveLearningRecords, addAttempt, deriveUnitSummary, recommendTask, type LearningAttempt } from '../learning/records';
import { initialState, answerFromState, boardMarkup, controlsMarkup, escapeText, type BlockPreview } from '../learning/render';
import { restorePreschoolDraft } from '../learning/preschool-draft';
import type { UnitId, LearningTask } from '../learning/types';
import { answerDraft } from '../shared/answer-draft';
import './preschool.css';

export function mountPreschool(container: HTMLElement, context: GameContext): () => void {
  const abort = new AbortController();
  let unit: UnitId = 'P01';
  let task: LearningTask = tasksForUnit(unit)[0];
  let state = initialState(task);
  const draftFor = (item: LearningTask) => answerDraft(
    { id: item.id, version: item.version, daily: context.daily },
    value => restorePreschoolDraft(item, value)
  );
  let draft = draftFor(task);
  let records = readLearningRecords();
  let checks = 0;
  let firstAnswer: LearningAttempt['firstAnswer'] | undefined;
  let attemptId = '';
  let completed = false;
  let attemptFinished = false;
  let saveAvailable = true;
  let sessionCompleted = new Set<string>();
  let preview: BlockPreview | undefined;
  let previewLoading = false;
  let message = '';
  let setRemaining: number | null = null;
  let edits: typeof state[] = [];

  container.innerHTML = (context.daily ? '' : `<details class="panel pre-welcome"><summary>ほかの あそびを えらぶ</summary><div class="pre-unit-nav" aria-label="あそびをえらぶ"></div></details>`) + '<div class="pre-task-area"></div>';
  const get = <T extends HTMLElement=HTMLElement>(selector:string) => container.querySelector<T>(selector)!;
  const done = (id:string) => !!context.getCompleted?.()[id] || sessionCompleted.has(id);
  const snapshot = () => JSON.parse(JSON.stringify(state)) as typeof state;
  const rememberEdit = () => { edits.push(snapshot()); if(edits.length>60)edits.shift(); };

  function recordAttempt(correct: boolean) {
    if (!firstAnswer || attemptFinished) return;
    records = addAttempt(records, { attemptId, taskId: task.id, taskVersion: task.version, level: task.level,
      firstAnswer: copyAnswer(firstAnswer), checks, hintLevel: state.hint, supportUsed: state.support, correct, at: Date.now() });
    saveAvailable = saveLearningRecords(records);
    if(correct)attemptFinished=true;
  }
  function renderUnits() {
    get('.pre-unit-nav').innerHTML = LEARNING_UNITS.map(u=>`<button type="button" class="button pre-unit ${u.id===unit?'selected':''}" data-unit="${u.id}" aria-pressed="${u.id===unit}"><strong>${u.name}</strong><span>${u.caption}</span><small>${tasksForUnit(u.id).filter(t=>done(t.id)).length} / 12</small></button>`).join('');
  }
  function ensurePreview() {
    if(task.kind!=='build'||preview||previewLoading)return;
    previewLoading=true;
    void import('../shared/block-scene').then(module=>{
      preview=module.blockPreviewSvg; previewLoading=false;
      if(!abort.signal.aborted && task.kind==='build')renderPlay();
    }).catch(()=>{
      previewLoading=false;
      if(!abort.signal.aborted){message='つみきのずを ひらけなかったよ。もういちど えらんでみよう。';renderPlay();}
    });
  }
  function renderTask() {
    if (!context.daily) renderUnits();
    const summary=deriveUnitSummary(records,LEARNING_TASKS,unit);
    const tasks=tasksForUnit(unit);
    const currentUnit=LEARNING_UNITS.find(u=>u.id===unit)!;
    const badge = context.daily ? 'きょうの おだい' : `${LEVEL_NAMES[task.level]} · ${tasks.indexOf(task) + 1} / 12`;
    const shortSet = context.daily ? '' : '<button type="button" class="button button-soft" data-play="short-set">３もん あそぶ</button>';
    const picker = context.daily ? '' : `<details class="pre-picker"><summary>ほかの おだいを えらぶ</summary><div class="pre-task-list" aria-label="もんだいをえらぶ">${tasks.map((t,i)=>`<button type="button" class="button ${t.id===task.id?'selected':'button-soft'}" data-task="${t.id}" aria-label="${i+1}ばん ${escapeText(t.title)} ${LEVEL_NAMES[t.level]}${done(t.id)?' たしかめた':''}" aria-pressed="${t.id===task.id}">${i+1}${done(t.id)?' ✓':''}</button>`).join('')}</div><p class="small-text">さわってみる２こ → ためしてみる４こ → 考えてみる４こ → はじめての図２こ。むずかしいときは、いつでも もどれるよ。</p></details>`;
    const nextControls = context.daily
      ? '<a class="button button-primary" data-journey-next href="#daily/start" hidden>きょうの おだいを つづける</a>'
      : '<button type="button" class="button button-primary" data-play="next">つぎへ</button><button type="button" class="button button-soft" data-play="easier">やさしいもんだい</button><button type="button" class="button button-soft" data-play="recommended">おすすめ</button>';
    const nextLab = context.daily ? '' : `<a class="button" href="#${currentUnit.nextLab}">つながるラボへ</a>`;
    get('.pre-task-area').innerHTML = `<section class="panel pre-intro"><div class="pre-task-top"><span class="badge">${badge}</span>${shortSet}</div><h3 class="task-title">${escapeText(task.title)}</h3><p class="task-description">${escapeText(task.prompt)}</p>${picker}${task.kind==='build'&&task.mode==='projections'?'<p class="hint">もっとむずかしく、の あそび。２つのずにあえば、ちがうつくりかたも いいよ。</p>':''}</section>
      <section class="lab-stage pre-stage"><div class="stage-workspace pre-workspace ${(task.kind==='build'||task.kind==='position')?'pre-workspace-wide':''}"><div class="pre-figure"></div><aside class="stage-controller pre-controller" aria-label="あそびのそうさ"></aside></div><div class="pre-result"><p class="feedback" role="status" aria-live="polite" aria-atomic="true"></p><p class="pre-explanation small-text" hidden></p><div class="button-row">${nextControls}</div><p class="pre-save-status small-text"></p></div></section>
      <details class="panel pre-adult"><summary>おうちの方・先生へ：実物でも遊ぼう</summary><div><h4>実物でためす</h4><p>${escapeText(task.realActivity)}</p><h4>声をかける・見るところ</h4><p>${escapeText(task.observe)}</p><h4>このあそびの記録</h4><p>${summary.completed}この課題を完成。お手伝いで完成：${summary.supported}こ。初見用の図を、初回の確認・ヒントなしで：${summary.independentTransfer}こ。</p><p>星はヒントを使っても同じです。完成の数だけで、理解したと決めません。初見用の課題で数回試した場合や、支援を使った場合も記録を分けます。選んだ答えや制作途中の図は、このブラウザから同じ課題を開くと続けられます。学習の記録には、答え合わせをした結果が残ります。</p>${nextLab}</div></details>`;
    renderPlay();
    ensurePreview();
  }
  function renderPlay() {
    const active=document.activeElement as HTMLElement|null;
    const action=active?.dataset.play, value=active?.dataset.value;
    get('.pre-figure').innerHTML=boardMarkup(task,state,preview);
    get('.pre-controller').innerHTML=`${controlsMarkup(task,state)}<div class="pre-common-controls"><button type="button" class="button button-primary" data-play="check">たしかめる</button><button type="button" class="button button-soft" data-play="hint" aria-expanded="${state.hint>0}" ${state.hint===2?'disabled':''}>${state.hint===0?'ヒント':state.hint===1?'もうひとつ<br>ヒント':'ヒントをみた'}</button>${state.hint?`<p class="hint">${escapeText(task.hints[state.hint-1])}</p>`:''}<button type="button" class="button button-soft" data-play="undo" ${edits.length?'':'disabled'}>もどす</button><button type="button" class="button button-soft" data-play="restart">もういちど</button><button type="button" class="button button-soft" data-play="read">よんで</button></div>`;
    if (context.daily) get('[data-journey-next]').hidden = !completed;
    else get('[data-play="next"]').toggleAttribute('data-set-finished', setRemaining === 0);
    get('.feedback').textContent=message;
    get('.feedback').classList.toggle('success',completed);
    get('.pre-explanation').hidden=!completed;
    get('.pre-explanation').textContent=completed?task.explanation:'';
    get('.pre-save-status').textContent=saveAvailable?'記録は このブラウザに のこるよ。':'保存できないので、この画面を閉じるまで記録するよ。';
    if(action){const buttons=Array.from(container.querySelectorAll<HTMLElement>('[data-play]'));buttons.find(b=>b.dataset.play===action && b.dataset.value===value && !b.hasAttribute('disabled'))?.focus({preventScroll:true});}
  }
  function renderEdit() {
    if (!completed) draft.save(state);
    renderPlay();
  }
  function loadTask(next: LearningTask, keepSet=false) {
    recordAttempt(completed);
    unit=next.unit;task=next;checks=0;firstAnswer=undefined;completed=false;attemptFinished=false;edits=[];
    draft=draftFor(task);
    const restored=draft.read();
    state=restored??initialState(task);
    attemptId=typeof crypto.randomUUID==='function'?crypto.randomUUID():`${Date.now()}-${Math.random()}`;
    if(!keepSet)setRemaining=null;
    message=restored?'つづきから できるよ。':'';
    renderTask();context.onNarrate?.(`${task.title}。${task.prompt}`);
    context.onTaskOpen?.(task.id);
    if(state.hint || state.support)context.onTaskSupport?.(task.id,state.hint);
  }
  function check() {
    const answer=answerFromState(task,state);
    if(!answer || (answer.kind==='build' && !answer.blocks.length)){message='まずは、えらぶか つくってみよう。';renderPlay();return;}
    if(completed){message='できたね！ つぎのもんだいや、もういちども えらべるよ。';renderPlay();return;}
    checks++;firstAnswer??=copyAnswer(answer);
    completed=evaluateLearningTask(task,answer);
    context.onTaskCheck?.(task.id,completed,state.support || state.hint > 0,JSON.stringify(answer),state.hint);
    recordAttempt(completed);
    if(completed){
      draft.clear();
      sessionCompleted.add(task.id);context.onComplete(task.id,task.title);
      if(setRemaining!==null)setRemaining--;
      message=setRemaining===0?'３もん たしかめたね！ ここで おやすみしても、つづけても いいよ。':'できた！ どこをみて わかったかな？';
      renderTask();
      context.onNarrate?.(`${message} ${task.explanation}`);
    }else{
      message='もういちど くらべてみよう。ヒントも つかえるよ。';renderPlay();context.onNarrate?.(message);
    }
  }
  function beginAnswerEdit() {
    if(!completed)return;
    // Editing a finished answer starts another episode; its earned star and
    // first-check evidence remain intact while the new answer is graded again.
    completed=false;attemptFinished=false;checks=0;firstAnswer=undefined;setRemaining=null;
    context.onTaskOpen?.(task.id);
    attemptId=typeof crypto.randomUUID==='function'?crypto.randomUUID():`${Date.now()}-${Math.random()}`;
    message='かたちを かえたね。もういちど たしかめてみよう。';
  }
  function move(dx:number,dy:number) {
    if(task.kind!=='compose')return;
    const pose=state.poses[state.piece];
    const next={...pose,x:pose.x+dx,y:pose.y+dy};
    const poly=transformPolygon(task.pieces[state.piece].points,next);
    if(poly.some(p=>p.x< -1.5 || p.x>7.5 || p.y< -1.5 || p.y>7.5))return;
    beginAnswerEdit();rememberEdit();state.poses[state.piece]=next;renderEdit();
  }
  container.addEventListener('click', event=>{
    const target=event.target as Element;
    const piece=target.closest<SVGElement>('[data-board-piece]');
    if(piece && task.kind==='compose'){state.piece=Number(piece.dataset.boardPiece);renderEdit();return;}
    const svg=target.closest<SVGSVGElement>('.pre-compose-board');
    if(svg && task.kind==='compose'){
      const point=svg.createSVGPoint();point.x=(event as MouseEvent).clientX;point.y=(event as MouseEvent).clientY;
      const matrix=svg.getScreenCTM();if(!matrix)return;
      const local=point.matrixTransform(matrix.inverse());const pose=state.poses[state.piece];
      move(Math.round(local.x*2)/2-pose.x,Math.round(local.y*2)/2-pose.y);return;
    }
    const button=target.closest<HTMLButtonElement>('button');if(!button || button.disabled || !container.contains(button))return;
    if(button.dataset.unit){const id=button.dataset.unit as UnitId;get<HTMLDetailsElement>('.pre-welcome').open=false;loadTask(recommendTask(LEARNING_TASKS,records,id)??tasksForUnit(id)[0]);return;}
    if(button.dataset.task){const next=LEARNING_TASKS.find(t=>t.id===button.dataset.task);if(next)loadTask(next);return;}
    const action=button.dataset.play,value=button.dataset.value;
    if(action==='check'){check();return;}
    if(action==='read'){(context.onRead??context.onNarrate)?.(`${task.title}。${task.prompt} ${state.hint?task.hints[state.hint-1]:''}`);return;}
    if(action==='short-set'){setRemaining=3;message='３もん あそぼう。いつでも おやすみできるよ。';renderPlay();return;}
    if(action==='next'){
      const tasks=tasksForUnit(unit),index=tasks.indexOf(task);
      const next=tasks[index+1];
      if(next)loadTask(next,true);else{message='このあそびを ひとまわり！ ほかのあそびや、つながるラボも えらべるよ。';renderPlay();}
      return;
    }
    if(action==='easier'){const tasks=tasksForUnit(unit),index=tasks.indexOf(task);loadTask(tasks[Math.max(0,index-1)]);return;}
    if(action==='recommended'){loadTask(recommendTask(LEARNING_TASKS,records,unit)??tasksForUnit(unit)[0]);return;}
    if(action==='restart'){draft.clear();loadTask(task);return;}
    if(action==='hint'){state.hint=Math.min(2,state.hint+1) as 1|2;context.onTaskSupport?.(task.id,state.hint);recordAttempt(completed);renderEdit();return;}
    if(action==='undo'){
      const previous=edits.pop();if(previous){beginAnswerEdit();const hint=state.hint,support=state.support;state=previous;state.hint=hint;state.support=support;}
      renderEdit();return;
    }
    if(action==='choice'){if(state.choice!==Number(value))beginAnswerEdit();state.choice=Number(value);renderEdit();return;}
    if(action==='cell'){if(state.cell!==Number(value))beginAnswerEdit();state.cell=Number(value);renderEdit();return;}
    if(action==='piece'){state.piece=Number(value);renderEdit();return;}
    if(action==='move'){const directions={up:[0,-.5],down:[0,.5],left:[-.5,0],right:[.5,0]} as const;const d=directions[value as keyof typeof directions];if(d)move(d[0],d[1]);return;}
    if(action==='rotate' && task.kind==='compose'){
      const pose=state.poses[state.piece],next={...pose,rotation:(pose.rotation+90)%360};
      if(transformPolygon(task.pieces[state.piece].points,next).every(p=>p.x>=-1.5&&p.x<=7.5&&p.y>=-1.5&&p.y<=7.5)){beginAnswerEdit();rememberEdit();state.poses[state.piece]=next;}
      renderEdit();return;
    }
    if(action==='column' && task.kind==='build'){const cell=Number(value),blocks=editColumn(state.blocks,cell%3,Math.floor(cell/3),state.action);if(JSON.stringify(blocks)!==JSON.stringify(state.blocks)){beginAnswerEdit();rememberEdit();state.blocks=blocks;}renderEdit();return;}
    if(action==='action'){state.action=value as typeof state.action;renderEdit();return;}
    if(action==='view'){state.view=value as typeof state.view;if(task.kind==='build'&&task.mode==='copy'){state.support=true;context.onTaskSupport?.(task.id);}recordAttempt(completed);renderEdit();return;}
    if(action==='normalize'){state.normalized=true;state.support=true;}
    if(action==='align'){state.aligned=true;state.support=true;}
    if(action==='units'){state.units=true;state.support=true;}
    if(action==='reveal'){state.support=true;}
    if(state.support)context.onTaskSupport?.(task.id,state.hint);
    recordAttempt(completed);renderEdit();
  },{signal:abort.signal});
  container.addEventListener('keydown',event=>{
    if(task.kind!=='compose' || !(event.target as Element).closest('.pre-stage'))return;
    const key=(event as KeyboardEvent).key;
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','r','R'].includes(key))return;
    event.preventDefault();
    if(key.toLowerCase()==='r'){get<HTMLButtonElement>('[data-play="rotate"]').click();return;}
    move(key==='ArrowLeft'?-.5:key==='ArrowRight'?.5:0,key==='ArrowUp'?-.5:key==='ArrowDown'?.5:0);
  },{signal:abort.signal});
  loadTask(LEARNING_TASKS.find(item => item.id === context.initialTaskId) ?? task);
  return ()=>{recordAttempt(completed);abort.abort();container.replaceChildren();};
}
