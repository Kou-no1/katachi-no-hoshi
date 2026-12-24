// PR-A: actual learner controls, independent answers, no production or saved user data.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
const {chromium}=createRequire(process.env.PLAYWRIGHT_PACKAGE||import.meta.url)('playwright');
const base=process.env.CHECK_URL||'http://127.0.0.1:5271/';
const output=resolve(process.env.CHECK_OUTPUT||'work/r01-v069a');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
const cases=[
 {id:'el-split-shape',choice:'C',board:'.el-board'},
 {id:'el-missing-tiles',number:'1',board:'.el-board'},
 {id:'el-rectangle-area',number:'6',board:'.el-board'},
 {id:'el-cuboid-volume',number:'12',board:'.el-board'},
 {id:'jr-bisector',number:'15',board:'.jr-canvas'},
 {id:'jr-bisect-angle',number:'21',board:'.jr-canvas'},
 {id:'jr-tangent',number:'90',board:'.jr-canvas'},
 {id:'jr-vertical',number:'36',board:'.jr-canvas'},
 {id:'aux-01-01',aux:true,board:'.aux-view [data-board]'},
 {id:'hs1-ratio',high:'4/5',board:'.hs-diagram'}
];
const native='[data-journey-next]';
const panel='.clear-notice:not([hidden])', primary='[data-clear-next]';
const errors=[],results=[];
const text=el=>{const c=el.cloneNode(true);c.querySelectorAll('rt,rp').forEach(n=>n.remove());return c.textContent};
const href=(id,seed)=>'#task/'+id+(id.startsWith('el-')?'?seed='+seed+'&view=check':'?view=check&seed='+seed);
async function open(p,id,seed=0){
 await p.goto(new URL(href(id,seed),base).href);
}
async function solve(p,item){
 if(item.aux){
   await p.locator('[name=prediction][value="0"]').check();
   await p.locator('[data-act=predict]').click();
   for(const point of ['A','C']){
     await p.locator('[data-pick]').selectOption(point);
     await p.locator('[data-act=pick]').click();
   }
   await p.locator('[data-act=line]').click();
   await p.locator('[name=discovery][value="1"]').check();
   await p.locator('[data-answer]').fill('2');
   await p.locator('[data-act=grade]').click();
 }else if(item.high){
   await p.locator('.hs-sheet [name=response]').fill(item.high);
   await p.locator('.hs-sheet button[type=submit]').click();
 }else if(item.id.startsWith('jr-')){
   await p.locator('.jr-answer [name=jr-answer]').fill(item.number);
   await p.locator('.jr-answer button[type=submit]').click();
 }else{
   if(item.choice)await p.locator('.el-controls [data-choice="'+item.choice+'"]').click();
   else await p.locator('.el-controls [data-number]').fill(item.number);
   await p.locator('.el-controls [data-act=submit]').click();
 }
 await p.locator(panel).waitFor();
}
async function checkBoard(p,item,width,height){
 // Wait for the actual layout rather than an arbitrary sleep.
 await p.waitForFunction(({board,panel})=>{
   const b=document.querySelector(board)?.getBoundingClientRect(),n=document.querySelector(panel)?.getBoundingClientRect();
   if(!b||!n)return false;
   const limit=b.right<=n.left||b.left>=n.right?innerHeight:n.top;
   if(b.height<=limit+1)return b.top>=-1&&b.bottom<=limit+1;
   return Math.abs(b.top)<=1;
 },{board:item.board,panel});
 const layout=await p.evaluate(({board,panel,primary})=>{
   const b=document.querySelector(board).getBoundingClientRect(),n=document.querySelector(panel).getBoundingClientRect();
   const limit=b.right<=n.left||b.left>=n.right?innerHeight:n.top;
   return {board:{top:b.top,bottom:b.bottom,height:b.height},limit, panel:{width:n.width,height:n.height,right:n.right,bottom:n.bottom},rem:parseFloat(getComputedStyle(document.documentElement).fontSize),overflow:document.documentElement.scrollWidth,focus:document.activeElement===document.querySelector(primary)};
 },{board:item.board,panel,primary});
 assert.ok(layout.overflow<=width+1,item.id+' overflow');
 assert.ok(layout.focus,item.id+' focus');
 assert.ok(layout.panel.height<=height/2+1,item.id+' panel height');
 if(width>=1024){
   assert.ok(layout.panel.width<=22*layout.rem+1,item.id+' wide panel width '+JSON.stringify(layout));
   assert.ok(width-layout.panel.right<=layout.rem+1,item.id+' wide panel right '+JSON.stringify(layout));
 }
 for(const el of await p.locator(panel+' button:visible,'+panel+' a:visible').all()){
   const b=await el.boundingBox();
   assert.ok(b.width>=48&&b.height>=48,item.id+' touch target');
 }
 return layout;
}
async function compareNative(p,target){
 const button=p.locator(primary),link=p.locator(native);
 assert.equal(await link.getAttribute('href'),target);
 assert.equal(await link.evaluate(text),await button.evaluate(text));
}
async function capture(p,width,id){
 if([390,820,1366].includes(width))await p.screenshot({path:join(output,'v069a-'+width+'-'+id+'.png')});
}
try{
 for(const [width,height] of [[320,640],[390,844],[768,1024],[820,1180],[1366,768]]){
   const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',locale:'ja-JP',timezoneId:'Asia/Tokyo',hasTouch:width<1024});
   const p=await ctx.newPage();
   p.setDefaultTimeout(12000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   try{
     for(const [index,item] of cases.entries()){
       await open(p,item.id);
       await solve(p,item);
       const target=href(item.id,1);
       await compareNative(p,target);
       const layout=await checkBoard(p,item,width,height);
       if(item.id==='el-cuboid-volume'){
         const detail=p.locator('[data-clear-detail]');
         assert.equal(await detail.evaluate(text),'直方体の 体積は、3つの 辺の 長さを かけると わかる');
         assert.equal(await detail.locator('ruby').filter({hasText:'辺'}).locator('rt').textContent(),'へん');
       }
       await capture(p,width,item.id);
       // Alternate the panel and page-local paths; both must navigate to the same address.
       if(index%2){
         await p.keyboard.press('Escape');
         await p.locator(panel).waitFor({state:'hidden'});
         await p.locator(native).click();
       }else await p.keyboard.press('Enter');
       await p.waitForURL(u=>u.hash===target);
       results.push({width,height,id:item.id,layout});
       console.log('PASS '+width+'x'+height+' '+item.id+' result layout and matching next action');
     }
     // Two independent junior diagrams now lead to a dependent family, not a loop.
     await open(p,'jr-vertical',1);
     await solve(p,{id:'jr-vertical',number:'40'});
     const next=href('jr-corresponding-angles',0);
     await compareNative(p,next);
     await checkBoard(p,{id:'jr-vertical',board:'.jr-canvas'},width,height);
     await capture(p,width,'jr-vertical-ready');
     assert.equal(await p.locator(panel+' button').filter({hasText:'べつの 図'}).count(),1);
     await p.keyboard.press('Escape');
     await p.locator('[data-jr=words]').click();
     assert.equal(await p.locator(native).getAttribute('href'),next,'re-render preserves new target');
     await p.locator(native).click();
     await p.waitForURL(u=>u.hash===next);
     // Retry a solved elementary diagram: no old next action survives active exercise.
     await open(p,'el-split-shape',0);
     await solve(p,cases[0]);
     await p.keyboard.press('Escape');
     await p.locator('[data-act=retry]').click();
     await p.locator('.el-controls [data-act=submit]').waitFor();
     assert.equal(await p.locator(native).count(),0);
     assert.equal(await p.locator(panel).count(),0);
     await solve(p,cases[0]);
     await compareNative(p,href('el-split-shape',1));
     results.push({width,height,id:'retry-and-dependent'});
     console.log('PASS '+width+'x'+height+' retry and junior next family');
   }finally{await ctx.close()}
 }
 assert.deepEqual(errors,[]);
 console.log('PR-A browser checks: '+results.length+' passed, console errors=0');
}finally{
 await writeFile(join(output,'v069a-layout.json'),JSON.stringify({results,errors},null,2));
 await browser.close();
}
