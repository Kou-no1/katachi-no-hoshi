/** In-page guide navigation. Only opens existing sections; never rebuilds practice or writes records. */
export const GUIDE_JUMPS=[
 {id:'worked',selector:'[data-r01-mini]',label:'ずを うごかす'},
 {id:'quiz',selector:'[data-r01-quiz]',label:'もんだいを とく'},
 {id:'mixed',selector:'[data-r01-mix]',label:'まわす？ うつす？'},
 {id:'paper',selector:'[data-r01-paper-cycle]',label:'かみで ためす'},
 {id:'options',selector:'[data-r01-options]',label:'ほかの やりかた'},
] as const;
type JumpId=typeof GUIDE_JUMPS[number]['id'];
export function guideJumpMenu(available:Readonly<Partial<Record<JumpId,boolean>>>):string{
 const items=GUIDE_JUMPS.filter(item=>available[item.id]===true);
 return '<nav class="r01g-jump" data-r01-guide-jump-menu aria-label="このページの れんしゅう">'+
 '<h2 data-r01-guide-jump-heading tabindex="-1">どんな れんしゅうに する？</h2><div class="r01g-jump-grid">'+
 items.map(item=>'<button type="button" data-r01-guide-jump="'+item.id+'">'+item.label+' →</button>').join('')+'</div></nav>';
}
export const guideJumpBack=()=>'<button type="button" class="r01g-jump-back" data-r01-guide-jump="menu">れんしゅうを えらびなおす ↑</button>';
/** Use immediate scroll and actual focus, including for native disclosures.
 * Do not change hash, close other panels, or clear current answers. */
export function focusGuideControl(node:HTMLElement|undefined|null){
 if(!node)return;
 node.focus({preventScroll:true});
 node.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
}
export function mountGuideJump(host:HTMLElement):()=>void{
 const abort=new AbortController();
 host.addEventListener('click',event=>{
  if(!(event.target instanceof Element))return;
  const button=event.target.closest<HTMLButtonElement>('button[data-r01-guide-jump]');
  const guide=button?.closest<HTMLElement>('[data-r01-guide="detail"]');
  if(!button||!guide||!host.contains(guide))return;
  const id=button.dataset.r01GuideJump;
  if(id==='menu'){
   focusGuideControl(guide.querySelector<HTMLElement>('[data-r01-guide-jump-heading]'));
   return;
  }
  const item=GUIDE_JUMPS.find(row=>row.id===id);
  const target=item?guide.querySelector<HTMLElement>(item.selector):null;
  if(!target)return;
  if(target instanceof HTMLDetailsElement){
   target.open=true;
   focusGuideControl(target.querySelector<HTMLElement>(':scope > summary'));
  }else{
   const heading=target.querySelector<HTMLElement>(':scope > h2');
   if(heading){heading.tabIndex=-1;focusGuideControl(heading);}
  }
 },{signal:abort.signal});
 return ()=>abort.abort();
}
