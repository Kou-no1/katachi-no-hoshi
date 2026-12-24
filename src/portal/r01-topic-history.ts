/** Read-only view of the existing standalone R01 course journal.
 * Never writes, migrates, resets, or awards learning credit.
 * Contract: public/r01-course/index.html (v1 observations and reset generation).
 */
export const COURSE_PREFIX = 'manabitane:katachi:r01-course:v1:attempt:';
export const COURSE_RESET = 'manabitane:katachi:r01-course:v1:reset';
export const COURSE_SEEDS: Readonly<Record<string, readonly number[]>> = {"points":[7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30],"lines":[44,45,46,47,48,49,50,52,54,56,58,59,60,62,64,65,66,68,70,71,74,76,80,82],"compose":[18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41],"left-right":[7,8,9,16],"rotate":[11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26],"transform":[19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34],"mirror":[8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23],"fold-one":[11,12,13,14,16,17,18,19,24,25,26,27,32,33,34,35,40,41,42,43,48,49,50,51],"fold-two":[12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35],"total":[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"hidden":[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"front":[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"right":[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"top":[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"net":[17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40]};
export const TOPIC_STEPS: Readonly<Record<string, readonly string[]>> = {"lines":["points","lines"],"left-right":["left-right"],"compose":["compose"],"rotate":["rotate","transform"],"mirror":["mirror"],"fold":["fold-one","fold-two"],"blocks":["total","hidden","front","right","top"],"net":["net"]};
export const STEP_NAMES: Readonly<Record<string, string>> = {"points":"てんを うつす","lines":"せんを つなぐ","compose":"かたちを つくる","left-right":"みぎ・ひだり","rotate":"くるっと まわす","transform":"かいてんと はんてん","mirror":"かがみの かたち","fold-one":"1かい おって ひらく","fold-two":"2かい おって ひらく","total":"つみきの ぜんぶの かず","hidden":"かくれた つみき","front":"しょうめんから みる","right":"みぎがわから みる","top":"うえから みる","net":"はこの むかいの めん"};
const FLAGS = ['hint','support','wrong','reveal','complete'] as const;
type Flags = Record<typeof FLAGS[number], boolean>;
type Observation = Flags & { id: string; step: string; seed: number; started: number; updated: number };
type Reader = Pick<Storage, 'length' | 'key' | 'getItem'>;
type Result = 'direct' | 'supported' | 'observed' | 'retry' | 'help-only';
const LABELS: Record<Result, string> = {
  direct: 'ついかの ヒントなしで できた',
  supported: 'てがかり・やりなおしで できた',
  observed: 'こたえを みた',
  retry: 'みなおしちゅう',
  'help-only': 'てがかりを みた',
};
const timeOK = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 8640000000000000;
function outcome(v: Flags): Result | undefined {
  return v.reveal ? 'observed' : v.complete ? (v.hint || v.support || v.wrong ? 'supported' : 'direct') : v.wrong ? 'retry' : v.hint || v.support ? 'help-only' : undefined;
}
function decode(raw: unknown, key: string, epoch: string): Observation | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
  const v = raw as Record<string, unknown>;
  if ((typeof v.epoch === 'string' ? v.epoch : 'initial') !== epoch ||
      v.version !== 1 || typeof v.id !== 'string' || !/^[A-Za-z0-9_-]{8,96}$/.test(v.id) ||
      key !== COURSE_PREFIX + v.id || typeof v.step !== 'string' || !Object.hasOwn(COURSE_SEEDS,v.step) ||
      typeof v.seed !== 'number' || !Number.isSafeInteger(v.seed) || !COURSE_SEEDS[v.step].includes(v.seed) ||
      !timeOK(v.started) || !timeOK(v.updated) || v.updated < v.started ||
      !FLAGS.every(k => typeof v[k] === 'boolean')) return;
  const flags = Object.fromEntries(FLAGS.map(k => [k,v[k]])) as Flags;
  if (!outcome(flags)) return;
  return { id: v.id, step: v.step, seed: v.seed, started: v.started, updated: v.updated, ...flags };
}
export type TopicHistory = { step: string; title: string; result: Result; label: string };
/** Only saved current-generation observations, with the course's ordering rule.
 * A storage failure or concurrent reset hides the view instead of showing stale data.
 */
export function readCourseHistory(storage: Reader): { topics: Map<string, TopicHistory>; steps: Map<string, TopicHistory> } {
  const result = { topics: new Map<string, TopicHistory>(), steps: new Map<string, TopicHistory>() };
  try {
    const epoch = storage.getItem(COURSE_RESET) ?? 'initial';
    const latest = new Map<string, Observation>(), latestStep = new Map<string, Observation>();
    const keepLatest = (map: Map<string, Observation>, key: string, row: Observation) => {
      const old = map.get(key);
      if (!old || (row.started - old.started || row.updated - old.updated || row.id.localeCompare(old.id)) > 0) map.set(key,row);
    };
    const topicFor = new Map(Object.entries(TOPIC_STEPS).flatMap(([topic,steps]) => steps.map(step => [step,topic] as const)));
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(COURSE_PREFIX)) continue;
      let row: Observation | undefined;
      const encoded = storage.getItem(key);
      try { row = decode(JSON.parse(encoded ?? 'null'),key,epoch); } catch { continue; }
      if (!row) continue;
      const topic = topicFor.get(row.step);
      if (!topic) continue;
      keepLatest(latest,topic,row);
      keepLatest(latestStep,row.step,row);
    }
    if ((storage.getItem(COURSE_RESET) ?? 'initial') !== epoch) return result;
    for (const [rows, target] of [[latest,result.topics],[latestStep,result.steps]] as const) {
      for (const [key,row] of rows) {
        const state = outcome(row)!;
        target.set(key,{step:row.step,title:STEP_NAMES[row.step],result:state,label:LABELS[state]});
      }
    }
  } catch { return { topics: new Map(), steps: new Map() }; }
  return result;
}
export function readTopicHistory(storage: Reader): Map<string, TopicHistory> {
  return readCourseHistory(storage).topics;
}
/** An earlier skill is a voluntary review suggestion, not a diagnosis. */
const REVIEW_FIRST:Readonly<Record<string,string>>=Object.freeze({
 points:'points',lines:'points',compose:'compose','left-right':'left-right',rotate:'rotate',
 transform:'rotate',mirror:'mirror','fold-one':'mirror','fold-two':'fold-one',
 total:'total',hidden:'total',front:'front',right:'front',top:'front',net:'net',
});
const REVIEW_RANK:Readonly<Partial<Record<Result,number>>>={retry:0,observed:1,supported:2};
const STEP_TOPIC=new Map(Object.entries(TOPIC_STEPS).flatMap(([topic,steps])=>steps.map(step=>[step,topic] as const)));
export type CourseRecommendation={sourceStep:string;targetStep:string;topic:string;title:string;reason:string;href:string;result:Result};
/** Suggest at most two distinct topics. Missing history, direct success and
 * hint-only observations never trigger a recommendation. */
export function courseRecommendations(steps:ReadonlyMap<string,TopicHistory>):CourseRecommendation[]{
 const candidates=Object.keys(REVIEW_FIRST).flatMap((step,index)=>{
  const row=steps.get(step);
  if(!row||row.step!==step||!Object.hasOwn(REVIEW_RANK,row.result))return [];
  return [{step,row,index,rank:REVIEW_RANK[row.result]!}];
 }).sort((a,b)=>a.rank-b.rank||a.index-b.index);
 const sources=new Set<string>(),targets=new Set<string>(),out:CourseRecommendation[]=[];
 for(const {step,row} of candidates){
  const sourceTopic=STEP_TOPIC.get(step)!;
  if(sources.has(sourceTopic))continue;
  const first=REVIEW_FIRST[step];
  const target=first!==step&&steps.get(first)?.result==='direct'?step:first;
  const topic=STEP_TOPIC.get(target)!;
  if(targets.has(topic))continue;
  const reason=STEP_NAMES[step]+'：'+LABELS[row.result]+'。'+(target===step?'もういちど ためそう。':'きほんの ずから ためそう。');
  out.push({sourceStep:step,targetStep:target,topic,title:STEP_NAMES[target],reason,result:row.result,href:'./r01-course/index.html?topic='+topic+'&step='+target});
  sources.add(sourceTopic);targets.add(topic);
  if(out.length===2)break;
 }
 return out;
}
export function courseRecommendationPanel():string{
 return '<section class="r01g r01g-recommend" data-r01-recommend hidden aria-label="おすすめの学び直し">'+
 '<h2 data-r01-recommend-heading tabindex="-1">もういちど ためすなら</h2><p>まえの れんしゅうから えらんだ おすすめだよ。どれも じゆうに えらべるよ。</p>'+
 '<div class="r01g-recommend-grid">'+[0,1].map(i=>'<a class="r01g-recommend-link" data-r01-recommend-slot="'+i+'" hidden><span><strong data-r01-recommend-title></strong><span data-r01-recommend-reason></span></span><span aria-hidden="true">→</span></a>').join('')+'</div>'+
 '<p class="r01g-recommend-note">できる・できないを きめる ものでは ないよ。</p></section>';
}
function refreshRecommendations(host:HTMLElement,steps:ReadonlyMap<string,TopicHistory>){
 const recommendations=courseRecommendations(steps);
 for(const panel of host.querySelectorAll<HTMLElement>('[data-r01-recommend]')){
  const slots=panel.querySelectorAll<HTMLAnchorElement>('[data-r01-recommend-slot]');
  for(let i=0;i<slots.length;i++){
   const slot=slots[i],row=recommendations[i];
   if(!row){
    if(document.activeElement===slot){
     host.querySelector<HTMLElement>('[data-r01-home-topic], [data-r01-topic], [data-parent-step-link]')?.focus({preventScroll:true});
    }
    slot.hidden=true;slot.removeAttribute('href');delete slot.dataset.sourceStep;delete slot.dataset.targetStep;
    for(const label of slot.querySelectorAll<HTMLElement>('[data-r01-recommend-title],[data-r01-recommend-reason]')){
     delete label.dataset.value;label.textContent='';
    }
    continue;
   }
   if(document.activeElement===slot&&slot.getAttribute('href')!==row.href)
    panel.querySelector<HTMLElement>('[data-r01-recommend-heading]')?.focus({preventScroll:true});
   slot.setAttribute('href',row.href);
   slot.dataset.sourceStep=row.sourceStep;slot.dataset.targetStep=row.targetStep;
   const title=slot.querySelector<HTMLElement>('[data-r01-recommend-title]')!,reason=slot.querySelector<HTMLElement>('[data-r01-recommend-reason]')!;
   if(title.dataset.value!==row.title){title.dataset.value=row.title;title.textContent=row.title;}
   if(reason.dataset.value!==row.reason){reason.dataset.value=row.reason;reason.textContent=row.reason;}
   slot.hidden=false;
  }
  panel.hidden=recommendations.length===0;
 }
}
/** Parent overview: one latest observation per existing course step.
 * Counts describe steps, not attempts, grades or mastery. */
export type ParentStatus=Result|'unrecorded';
const PARENT_LABELS:Readonly<Record<ParentStatus,string>>={
 direct:'追加ヒントなしで完了',supported:'手がかり・やり直しで完了',observed:'答えを見た',
 retry:'見直し中','help-only':'手がかりを見た',unrecorded:'確認できる記録なし',
};
const PARENT_TOPICS:Readonly<Record<string,string>>={
 lines:'点と線','left-right':'左右',compose:'形づくり',rotate:'回転・反転',mirror:'鏡映',fold:'折り紙',blocks:'積み木・見え方',net:'展開図',
};
export function parentCourseSummary(steps:ReadonlyMap<string,TopicHistory>){
 const counts:Record<ParentStatus,number>={direct:0,supported:0,observed:0,retry:0,'help-only':0,unrecorded:0};
 const groups=Object.entries(TOPIC_STEPS).map(([topic,ids])=>({
  topic,title:PARENT_TOPICS[topic],steps:ids.map(step=>{
   const row=steps.get(step);
   const status:ParentStatus=row?.step===step&&Object.hasOwn(PARENT_LABELS,row.result)?row.result:'unrecorded';
   counts[status]++;
   return {step,title:STEP_NAMES[step],status,label:PARENT_LABELS[status]};
  })
 }));
 return {counts,groups,total:Object.values(counts).reduce((a,b)=>a+b,0)};
}
export function parentCoursePanel():string{
 const summary=parentCourseSummary(new Map());
 return '<section class="r01g r01g-parent" data-r01-parent aria-labelledby="r01-parent-title">'+
 '<h2 id="r01-parent-title">保護者の方へ：基礎コースの学習状況</h2>'+
 '<p>基礎8テーマ・15ステップについて、このブラウザで確認できる各練習の最新の記録を表示します。</p>'+
 '<p class="r01-parent-total" data-parent-total role="status" aria-live="polite">記録が確認できる練習 0 / '+summary.total+'</p>'+
 '<dl class="r01-parent-counts">'+Object.entries(summary.counts).map(([status,count])=>'<div><dt>'+PARENT_LABELS[status as ParentStatus]+'</dt><dd data-parent-count="'+status+'">'+count+'</dd></div>').join('')+'</dl>'+
 '<p class="r01-parent-note">上の数は練習の種類数で、問題数や試行回数ではありません。最新の記録だけを示しており、正答率・能力・習得度を判定するものではありません。記録なしには保存先を読み取れない場合も含まれます。</p>'+
 '<div class="r01-parent-groups">'+summary.groups.map(g=>'<section class="r01-parent-group" data-parent-topic="'+g.topic+'"><h3>'+g.title+'</h3>'+
 '<ul>'+g.steps.map(row=>'<li><a class="r01-parent-step" data-parent-step-link="'+row.step+'" href="./r01-course/index.html?topic='+g.topic+'&amp;step='+row.step+'"><span><strong>'+row.title+'</strong><span data-parent-step="'+row.step+'" data-result="unrecorded">'+row.label+'</span></span><span aria-hidden="true">→</span></a></li>').join('')+'</ul></section>').join('')+'</div>'+
 '<p>「どこを見て考えた？」「紙や積み木で試してみる？」と一緒に確かめてみましょう。ヒントの利用も大切な学習です。</p>'+
 '<p class="r01-parent-note">画面内だけのミニ練習・横断練習、他の問題集や工房の記録はこの集計には含めません。学習記録の保存・移行・外部送信は行いません。</p>'+
 '</section>';
}
function refreshParentCourse(host:HTMLElement,steps:ReadonlyMap<string,TopicHistory>){
 const panel=host.querySelector<HTMLElement>('[data-r01-parent]');
 if(!panel)return;
 const summary=parentCourseSummary(steps);
 const count=summary.total-summary.counts.unrecorded;
 const total=panel.querySelector<HTMLElement>('[data-parent-total]')!;
 if(total.dataset.value!==String(count)){
  total.dataset.value=String(count);total.textContent='記録が確認できる練習 '+count+' / '+summary.total;
 }
 for(const [status,n] of Object.entries(summary.counts)){
  const node=panel.querySelector<HTMLElement>('[data-parent-count="'+status+'"]')!;
  if(node.textContent!==String(n))node.textContent=String(n);
 }
 for(const group of summary.groups)for(const row of group.steps){
  const node=panel.querySelector<HTMLElement>('[data-parent-step="'+row.step+'"]')!;
  if(node.dataset.result!==row.status){node.dataset.result=row.status;node.textContent=row.label;}
 }
}
/** Update small text slots only: never remount the hero or change scroll. */
export function refreshTopicHistory(host: HTMLElement) {
  const slots = host.querySelectorAll<HTMLElement>('[data-r01-topic-history], [data-r01-step-history]');
  if (!slots.length && !host.querySelector('[data-r01-recommend], [data-r01-parent]')) return;
  let history: ReturnType<typeof readCourseHistory> = { topics: new Map(), steps: new Map() };
  try { history = readCourseHistory(window.localStorage); } catch { /* optional local storage */ }
  refreshRecommendations(host,history.steps);
  refreshParentCourse(host,history.steps);
  for (const slot of slots) {
    const step = slot.dataset.r01StepHistory;
    const row = step ? history.steps.get(step) : history.topics.get(slot.dataset.r01TopicHistory ?? '');
    slot.hidden = !row;
    if (row) {
      slot.dataset.result = row.result;
      slot.textContent = step ? 'まえ：' + row.label : 'まえの れんしゅう：' + row.title + ' ／ ' + row.label;
    } else {
      delete slot.dataset.result;
      slot.textContent = '';
    }
  }
}

export type Achievement = {
  step:string; topic:string; updated:number; count:number; figures:Set<number>;
  direct:Set<number>; last:number; result?:'direct'|'supported';
};
export function readCourseAchievements(reader?:Reader) {
  const steps=new Map<string,Achievement>();
  try {
    const storage=reader??localStorage;
    const epoch=storage.getItem(COURSE_RESET)??'initial';
    for(let i=0;i<storage.length;i++){
      const key=storage.key(i);
      if(!key?.startsWith(COURSE_PREFIX))continue;
      const raw=storage.getItem(key);
      let row:Observation|undefined;
      try{row=decode(JSON.parse(raw??'null'),key,epoch)}catch{continue}
      if(!row)continue;
      const {step,updated,seed}=row;
      const a:Achievement=steps.get(step)??{step,topic:STEP_TOPIC.get(step)!,updated,count:0,figures:new Set(),direct:new Set(),last:0};
      steps.set(step,a);
      a.updated=Math.max(a.updated,updated);
      const result=outcome(row);
      if(result!=='direct'&&result!=='supported')continue;
      a.count++;
      a.figures.add(seed);
      if(result==='direct')a.direct.add(seed);
      if(updated>=a.last){a.last=updated;a.result=result}
    }
    if((storage.getItem(COURSE_RESET)??'initial')!==epoch)steps.clear();
  }catch{steps.clear()}
  return steps;
}
export function courseHref(a:Achievement,resume=false){
  const ids=TOPIC_STEPS[a.topic];
  const next=resume&&a.direct.size>=2?ids[ids.indexOf(a.step)+1]:undefined;
  return './r01-course/index.html?topic='+a.topic+'&step='+(next??a.step);
}
export function resetCourse(storage?: Storage){
  try{
    const target=storage??localStorage;
    const token='reset-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
    const previous=target.getItem(COURSE_RESET);
    let expected:string|null=token;
    try{target.setItem(COURSE_RESET,token)}
    catch{expected=previous; /* Full storage may allow deletion but not writing. */}
    const keys=Array.from({length:target.length},(_,i)=>target.key(i)).filter((k):k is string=>!!k&&k.startsWith(COURSE_PREFIX));
    for(const key of keys){
      if(target.getItem(COURSE_RESET)!==expected)return;
      let epoch;
      try{epoch=JSON.parse(target.getItem(key)??'null')?.epoch}catch{/* invalid record */}
      if(epoch!==token)try{target.removeItem(key)}catch{/* keep trying remaining records */}
    }
    // Retry after freeing storage; do not overwrite another tab's reset.
    if(expected!==token&&target.getItem(COURSE_RESET)===expected)target.setItem(COURSE_RESET,token);
  }catch{/* storage unavailable */}
}
