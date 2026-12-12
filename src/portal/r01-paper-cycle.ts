import { guideJumpBack } from './r01-guide-jump';
/** Optional links between the four family worksheets and existing digital exercises.
 * No completion is inferred from the route, and no storage is used. */
type MiniStart={kind:'quiz';level:number;variant:number};
type MixStart={kind:'mix';index:number};
export type PaperFollowup={sheet:string;topic:'rotate'|'mirror';title:string;learnHref:string;practice:MiniStart|MixStart};
export const PAPER_FOLLOWUPS:readonly PaperFollowup[]=[
 {sheet:'quarter',topic:'rotate',title:'90° まわそう',learnHref:'./r01-course/index.html?topic=rotate&step=rotate',practice:{kind:'quiz',level:0,variant:1}},
 {sheet:'turn',topic:'rotate',title:'180° まわそう',learnHref:'./r01-course/index.html?topic=rotate&step=rotate',practice:{kind:'quiz',level:2,variant:1}},
 {sheet:'mirror',topic:'mirror',title:'かがみに うつそう',learnHref:'./r01-course/index.html?topic=mirror&step=mirror',practice:{kind:'quiz',level:1,variant:1}},
 {sheet:'mixed',topic:'rotate',title:'回す？ うつす？',learnHref:'./r01-course/index.html?topic=rotate&step=transform',practice:{kind:'mix',index:4}},
];
export function paperFollowup(topic:string,sheet:unknown):PaperFollowup|undefined{
 return PAPER_FOLLOWUPS.find(row=>row.topic===topic&&row.sheet===sheet);
}
const attr=(v:string)=>v.replace(/&/g,'&amp;');
export function paperCycle(topic:string):string{
 const rows=PAPER_FOLLOWUPS.filter(row=>row.topic===topic);
 if(!rows.length)return '';
 return '<section class="r01g-real r01-paper-cycle" data-r01-paper-cycle><h2>アプリと 紙で ためそう</h2><p>1、2、3の じゅんばんは ひとつの 例だよ。どこからでも できるよ。</p>'+
 rows.map(row=>'<section class="r01-paper-cycle-row" data-paper-cycle-sheet="'+row.sheet+'"><h3>'+row.title+'</h3><div class="r01-paper-cycle-links">'+
 '<a data-paper-cycle-learn href="'+attr(row.learnHref)+'">1　アプリで うごかす →</a>'+
 '<a data-paper-cycle-print href="./r01-family-paper/index.html?sheet='+row.sheet+'">2　紙に かく →</a>'+
 '<a data-paper-cycle-try href="#check/'+row.topic+'?paper='+row.sheet+'">3　ちがう ずに チャレンジ →</a></div></section>').join('')+
 '<p>紙で できたかどうかは アプリには きろくされないよ。</p>'+guideJumpBack()+'</section>';
}
