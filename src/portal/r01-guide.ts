/** R01 learning guide. Pure presentation; does not read or modify learning records.
 * The linked activities are existing routes, not new ability assessments.
 */
import { TOPIC_STEPS, STEP_NAMES, courseRecommendationPanel } from './r01-topic-history';
import { miniLab } from './r01-mini-lab';
import { miniQuiz } from './r01-mini-quiz';
import { transformMix } from './r01-transform-mix';
import { paperCycle, paperFollowup } from './r01-paper-cycle';
import { guideJumpMenu, guideJumpBack } from './r01-guide-jump';

type Step = { label: string; detail: string; href: string; kind: 'app' | 'paper' };
type Topic = { id: string; title: string; brief: string; question: string; real: string; caution: string; art: string; steps: readonly Step[] };
const app = (label: string, detail: string, href: string): Step => ({label, detail, href, kind:'app'});
const paper = (label: string, detail: string, unit: string): Step => ({label,detail,href:'./r01-paper/index.html?unit='+unit,kind:'paper'});
const diagrams = {
  lines: '<path d="M18 50 L50 15 L82 50 M50 15 V73 M18 50 H82" fill="none" stroke="#31588a" stroke-width="3"/><g fill="#d18a39" stroke="#293c59" stroke-width="1.5"><circle cx="18" cy="50" r="4"/><circle cx="50" cy="15" r="4"/><circle cx="82" cy="50" r="4"/><circle cx="50" cy="50" r="4"/><circle cx="50" cy="73" r="4"/></g>',
  position: '<g stroke="#31588a" stroke-width="3" fill="none" stroke-linecap="round"><circle cx="50" cy="24" r="10" fill="#eac99a"/><path d="M50 35V58 M50 43L26 28 M50 43L74 54 M50 58L37 76 M50 58L63 76"/></g><path d="M9 21H28M9 21L16 14M9 21L16 28" stroke="#b06424" stroke-width="3" fill="none"/>',
  compose: '<path d="M13 20H48V55Z" fill="#b2cee8" stroke="#31588a" stroke-width="2.5"/><path d="M55 20V55H90Z" fill="#f1d9aa" stroke="#31588a" stroke-width="2.5"/><path d="M33 68H67 M61 62L67 68L61 74" fill="none" stroke="#31588a" stroke-width="2.5"/>',
  rotate: '<path d="M30 20H64V30H42V55H30Z" fill="#b2cee8" stroke="#31588a" stroke-width="2.5"/><path d="M78 45V79H68V57H43V45Z" fill="#f1d9aa" stroke="#31588a" stroke-width="2.5"/><path d="M69 18Q88 20 87 38 M81 33L87 38L92 31" fill="none" stroke="#a15b24" stroke-width="2.5"/><circle cx="42" cy="45" r="3" fill="#293c59"/>',
  mirror: '<path d="M50 8V80" stroke="#52657d" stroke-width="2" stroke-dasharray="5 4"/><path d="M18 24L37 66L18 66Z M82 24L63 66L82 66Z" fill="#b2cee8" stroke="#31588a" stroke-width="2.5"/><path d="M18 24H82" stroke="#a15b24" stroke-width="2" stroke-dasharray="4 3"/>',
  fold: '<rect x="22" y="12" width="56" height="64" rx="2" fill="#d8e5f1" stroke="#31588a" stroke-width="2.5"/><path d="M50 12V76" stroke="#31588a" stroke-width="2" stroke-dasharray="5 4"/><circle cx="34" cy="30" r="4" fill="#293c59"/><circle cx="66" cy="30" r="4" fill="none" stroke="#a15b24" stroke-width="2" stroke-dasharray="2 2"/>',
  blocks: '<g stroke="#31588a" stroke-width="2" stroke-linejoin="round"><path d="M15 49L35 39L55 49L35 59Z" fill="#d8e5f1"/><path d="M15 49V69L35 79V59Z" fill="#a8c6e3"/><path d="M35 59L55 49V69L35 79Z" fill="#7c9fc7"/><path d="M35 39L55 29L75 39L55 49Z" fill="#d8e5f1"/><path d="M55 49L75 39V59L55 69Z" fill="#7c9fc7"/><path d="M35 19L55 9L75 19L55 29Z" fill="#f5dfb7"/><path d="M35 19V39L55 49V29Z" fill="#edc78a"/><path d="M55 29L75 19V39L55 49Z" fill="#d9a65e"/></g>',
  net: '<g fill="#d9e7f4" stroke="#31588a" stroke-width="2"><rect x="40" y="4" width="20" height="20"/><rect x="20" y="24" width="20" height="20"/><rect x="40" y="24" width="20" height="20" fill="#f1d9aa"/><rect x="60" y="24" width="20" height="20"/><rect x="40" y="44" width="20" height="20"/><rect x="40" y="64" width="20" height="20"/></g>',
  school: '<path d="M15 68V20H79V68Z" fill="#d8e5f1" stroke="#31588a" stroke-width="2.5"/><path d="M15 68L79 20M47 20V68 M15 44H79" stroke="#31588a" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M15 58H25V68" fill="none" stroke="#a15b24" stroke-width="2"/>'
} as const;
export const R01_TOPICS: readonly Topic[] = [
  {id:'lines',title:'てんと せん',brief:'同じ場所に点をかく・線をつなぐ',question:'見本と同じ場所に点を置いたり、線をつないだりするのがむずかしい？',real:'方眼紙に点を3つかき、別の方眼に同じ場所を写す。次に点と点をひもでつなぐ。点の位置と線のつながりは別々に見比べる。',caution:'点の位置と線のつながりは別々の練習で確認できます。見本をかくす操作は任意です。今回の工房は従来の学習記録と別の補助教材です。',art:diagrams.lines,steps:[paper('点と線のプリント','点の場所と交わる線を見本と比べる。','lines'),app('形の基礎を ためす','形を見比べる既存の基礎教材。','#preschool'),app('平行と垂直','線の向きや交わり方を学ぶ。','#unit/E10')]},
  {id:'left-right',title:'みぎ・ひだり',brief:'自分と相手の左右を分けて考える',question:'向かい合った人の右手や、向きが変わったときの左右がわかりにくい？',real:'自分の右手を上げる。人形を同じ向きに置き、次に向かい合わせて、人形の右手を一緒に確かめる。',caution:'画面の右と人物自身の右は別。利き手や一度の誤答から理解を決めつけない。',art:diagrams.position,steps:[app('どうぶつの おうち','位置を見ながら操作する既存の基礎課題。','#task/preschool-P10-01'),app('だれから みた みぎ？','見る向きと人物の基準を図で考える。','#unit/P10'),paper('左右を 紙でためす','同じ向きと対面を見比べる。','left-right')]},
  {id:'compose',title:'かたちを つくる',brief:'向きの違う形を合わせる・分ける',question:'ピースの向きを変えて合わせたり、形を見分けたりするのがむずかしい？',real:'紙の四角を対角線で切った2枚の三角形を並べ、回して元の四角に戻す。はさみは大人と安全に使う。',caution:'手で操作できない場合は口頭で場所や向きを伝えてもよい。形の理解と手先の操作を分けて見る。',art:diagrams.compose,steps:[app('形を つくってみる','形を組み合わせる既存のパズル。','#puzzle'),app('四角を 三角形に','分け方を小学校の問題につなげる。','#task/el-split-shape?seed=0&view=check'),app('ひろさのたね','タイルで形を埋める。','#unit/hirosa')]},
  {id:'rotate',title:'くるっと まわす',brief:'中心・回す向き・角度を考える',question:'形を回したときの向きが、裏返した形と混ざってしまう？',real:'L字の紙の角を1点押さえ、裏返さずに90度回す。中心からの距離は変わらないことを確かめる。',caution:'回転と反転の比較は別々に行う。90度から始め、無理に複数の条件を同時に変えない。',art:diagrams.rotate,steps:[app('まわして 点をおう','回転する点の位置を図で学ぶ。','#unit/P08'),paper('回転・鏡映のプリント','回転中心と形の向きを予想して描く。','transform'),app('角度と 分度器','回す角度を数で表す学習へ。','#unit/E09')]},
  {id:'mirror',title:'かがみの かたち',brief:'折り目の反対側・同じ距離',question:'鏡に映る点の位置や、対称な形の向きがわかりにくい？',real:'方眼紙に縦の折り目をつけ、片側の点が反対側のどこに重なるか考える。実際に折って重ねる。',caution:'折り目に沿ってずらすのではなく、折り目に直角で同じ距離。回転と同じ操作ではない。',art:diagrams.mirror,steps:[app('おりめと うつる点','鏡映の位置を既存教材で学ぶ。','#unit/P09'),paper('回転・鏡映のプリント','点を方眼に描いて確かめる。','transform'),app('うつした 点はどこ？','小6の対称の問題に挑戦する。','#task/el-symmetry?seed=0&view=check')]},
  {id:'fold',title:'おって ひらく',brief:'重なった紙・穴の場所を予想する',question:'折った紙を開くと、穴や印がどこに現れるかわかりにくい？',real:'折り紙を1回折り、重なった部分に鉛筆で印をつける。両層に印を写してから開く。次は2回折りを試す。穴あけは大人と行う。',caution:'半分に折る操作を1回または2回行い、穴の位置を予想してから1回ずつ開くことができます。自由な折り方・切り抜きの工房は未統合です。',art:diagrams.fold,steps:[app('折り目と 点の対称','1回の鏡映を確かめる。','#unit/P09'),paper('折り紙のプリント','1回・2回折った紙の穴を予想する。','fold'),app('箱の 展開図','折って形を変える別の場面へ。','#unit/E11')]},
  {id:'blocks',title:'つみきの 見えかた',brief:'かくれた積み木・見る方向',question:'隠れている積み木や、正面・横・上から見える形がわかりにくい？',real:'積み木を2〜3段に積む。目の高さを下げて正面と右側から見て、見える形を紙に描く。',caution:'見えているマスの数と、実際の積み木の総数は違う。向きは1つずつ変えて試す。',art:diagrams.blocks,steps:[app('積み木を 操作する','既存の積み木ラボで見る・作る。','#blocks'),app('つみきの 見えかた','見る方向を変えて考える。','#unit/P13'),paper('積み木のプリント','隠れた個数と投影を紙で確かめる。','blocks')]},
  {id:'net',title:'はこの てんかいず',brief:'面のつながり・向かい合う面',question:'平らな図を折って箱にしたときの面の関係がわかりにくい？',real:'空き箱の向かい合う2面に同じ印をつけ、辺を切り開く。折り目をたどって元の箱に戻す。切るときは大人と安全に。',caution:'平面で離れている面がすべて対面になるわけではない。折った結果を確かめる。',art:diagrams.net,steps:[app('展開図と 箱の面','折り目と隣接面の関係を学ぶ。','#unit/E11'),app('11種類の 展開図','箱になる形を見比べる。','#net-atlas'),paper('展開図のプリント','6面目をどこに足すか考える。','net')]},
  {id:'school',title:'学校の 図形',brief:'角度・作図・面積・体積へ',question:'学校の図形で、どの単元から復習したらいいか迷っている？',real:'定規や三角定規で身近な形の辺・角を調べ、面積は方眼で数えるところから確かめる。',caution:'学年は入口の目安。学び直しや先取りも自由に選び、既存の学年・科目別メニューへ進む。',art:diagrams.school,steps:[app('学年・科目から 選ぶ','小学校から高校までの既存の教材を探す。','#courses'),app('面積を 分けて考える','方眼と図形の分け方を学ぶ。','#unit/E12'),app('立体の 体積と表面積','箱の量を調べる既存の測定ラボへ。','#task/box-measure-volume-0')]}
];
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const art=(topic:Topic)=>'<svg class="r01g-art" aria-hidden="true" focusable="false" viewBox="0 0 100 88">'+topic.art+'</svg>';
const link=(href:string,label:string,cls='r01g-link')=>'<a class="'+cls+'" href="'+esc(href)+'">'+esc(label)+'<span aria-hidden="true"> →</span></a>';
export const GUIDE_UNIT_TOPICS: Readonly<Record<string,string>> = Object.freeze({P10:'left-right',P08:'rotate',P09:'mirror',P13:'blocks',E11:'net',E09:'rotate',E10:'lines',E08:'compose',E12:'school'});
const homeActions: Readonly<Record<string, string>> = {
  lines: 'てんを うつす・せんを つなぐ',
  'left-right': 'だれから みた みぎかな？',
  compose: 'ピースを あわせて つくろう',
  rotate: 'まわした あとの むきを みよう',
  mirror: 'かがみの むこうに うつそう',
  fold: 'ひらくと どこに あなが ある？',
  blocks: 'かくれた つみきを みつけよう',
  net: 'おると どんな はこに なる？',
  school: 'かくど・ひろさを しらべよう',
};
const topicStarts: Readonly<Record<string, { label: string; detail: string }>> = {
  lines: { label: 'てんを うつしてみる', detail: 'おてほんと おなじ ばしょに、てんを おこう。' },
  'left-right': { label: 'みぎ・ひだりを ためす', detail: 'ひとの むきを みて、みぎと ひだりを たしかめよう。' },
  compose: { label: 'ピースを あわせてみる', detail: 'AとBの ピースを まわして、わくを うめよう。' },
  rotate: { label: 'まわした かたちを えらぶ', detail: 'まわす むきに ちゅうもく。まわした あとの かたちを えらぼう。' },
  mirror: { label: 'うつる てんを えらぶ', detail: 'おりめの はんたいがわに うつる てんを えらぼう。' },
  fold: { label: 'あなの ばしょを えらぶ', detail: 'かみを 1かい おったよ。ひらくと あなは どこかな？' },
  blocks: { label: 'つみきを かぞえる', detail: 'みえない つみきも いっしょに、ぜんぶで いくつか かぞえよう。' },
  net: { label: 'むかいの めんを えらぶ', detail: 'おった はこの むかいがわに くる めんを えらぼう。' },
  school: { label: 'がくねん・かもくを えらぶ', detail: 'いま ためしたい がくねんや ないようを えらぼう。' },
};
const alternateDetails: Readonly<Record<string,string>> = {"lines":"てんと てんを むすんで、おてほんと おなじ せんを つくろう。","transform":"まわすときと、うらがえすときの ちがいを くらべよう。","fold-two":"2かい おった かみを ひらくと、あなは どこかな？","hidden":"うえから みえない つみきを かぞえよう。","front":"しょうめんから みえる かたちを つくろう。","right":"みぎがわから みえる かたちを つくろう。","top":"うえから みえる かたちを つくろう。"};
const historyForStep = (step: string) => '<span class="r01g-topic-history" data-r01-step-history="' + esc(step) + '" hidden></span>';
/** Show other steps in this topic without unlocking or gating any exercise. */
function stepChoices(topic: string) {
  const steps = Object.hasOwn(TOPIC_STEPS,topic) ? TOPIC_STEPS[topic] : [];
  if (steps.length < 2) return '';
  return '<div class="r01g-step-choices" data-r01-step-choices><h3>ほかの れんしゅうも えらべるよ</h3>' +
    '<div class="r01g-step-choice-grid">' + steps.slice(1).map((step,i) =>
      '<a class="r01g-step-choice" data-r01-step-choice="' + esc(step) + '" href="./r01-course/index.html?topic=' + esc(topic) + '&amp;step=' + esc(step) + '">' +
      '<span class="r01g-step-choice-body"><strong>' + esc(STEP_NAMES[step]) + '</strong><span>' + esc(alternateDetails[step]) + '</span>' +
      historyForStep(step) + '</span><span aria-hidden="true">→</span></a>').join('') + '</div></div>';
}
const historySlot = (topic: string) => topic === 'school' ? '' : '<span class="r01g-topic-history" data-r01-topic-history="' + esc(topic) + '" hidden></span>';
/** A direct, read-only home entrance to the existing nine-topic guide. */
export function homeTopics(): string {
  return '<section class="r01g r01g-entry r01g-home" aria-labelledby="home-foundations">' +
    '<div class="r01g-home-heading"><div><h2 id="home-foundations">きほんから えらぼう</h2>' +
    '<p>きになる えを おしてね。どこからでも はじめられるよ。</p></div>' +
    link('#check', 'えらびかたを みる') + '</div><div class="r01g-home-grid">' +
    R01_TOPICS.map(topic => '<a class="r01g-home-card" data-r01-home-topic="' + topic.id +
      '" href="#check/' + topic.id + '">' + art(topic) +
      '<span><strong>' + esc(topic.title) + '</strong><span>' + esc(homeActions[topic.id]) +
      '</span>' + historySlot(topic.id) + '</span><span class="r01g-home-arrow" aria-hidden="true">→</span></a>').join('') +
    '</div></section>'+courseRecommendationPanel()+'<p class="r01g-parent-entry"><a class="r01g-link" data-r01-parent-entry href="#records">保護者の方へ：学習状況を見る →</a></p>';
}
export function guideEntry(unit = ''): string {
  const topic=Object.hasOwn(GUIDE_UNIT_TOPICS,unit)?GUIDE_UNIT_TOPICS[unit]:'';
  return '<section class="r01g-entry" aria-label="学び直し"><div><small>図形の きほんから</small><h2>どこから はじめる？</h2><p>点と線、左右、回転、立体。気になるところから、いつでも学び直せるよ。</p></div>'+link(topic?'#check/'+topic:'#check',topic?'この学習の きほんへ':'学び直しナビを ひらく','r01g-primary')+'</section>';
}
function contrastEntry(topic: string): string {
  if (!['left-right','rotate','mirror'].includes(topic)) return '';
  return '<section class="r01g-real r01g-contrast"><h2>くらべる れんしゅう</h2><p>条件を１つだけ変えて、図のちがいを見つけよう。</p>'+link('./r01-contrast/index.html?topic='+topic,'２つの 図をくらべる','r01g-primary')+(topic==='rotate'||topic==='mirror'?link('./r01-contrast/index.html?topic=transform','回す？ うつす？')+link('./r01-family-paper/index.html?sheet='+(topic==='rotate'?'quarter':'mirror'),'かいて ためす プリント'):'')+'</section>';
}
function workshopEntry(topic: string): string {
  const modes: Record<string,readonly [string,string][]> = {lines:[['points','てんを うつす'],['lines','せんを つなぐ']],compose:[['compose','ピースで かたちを つくる']],fold:[['fold','おって ひらく']]};
  if (!Object.hasOwn(modes,topic)) return '';
  return '<section class="r01g-real r01g-workshop"><h2>図形の きほん工房</h2><p>図を見て、自分で動かして、たしかめよう。</p>'+modes[topic].map(([mode,label])=>link('./r01-workshop/index.html?mode='+mode,label,'r01g-primary')).join('')+'</section>';
}
function spaceEntry(topic: string): string {
  const modes: Record<string,readonly [string,string][]> = {blocks:[['count','つみきの 数'],['view','どこから 見る？']],net:[['net','はこの 向かいの面']]};
  if (!Object.hasOwn(modes,topic)) return '';
  return '<section class="r01g-real r01g-space"><h2>立体の きほん工房</h2><p>積み木の 段を 数えたり、見る方向や 向かいの面を 考えよう。</p>'+modes[topic].map(([mode,label])=>link('./r01-space/index.html?mode='+mode,label,'r01g-primary')).join('')+'</section>';
}
function courseEntry(topic = ''): string {
  const courses: Readonly<Record<string,string>> = {lines:'draw',compose:'draw','left-right':'turn',rotate:'turn',mirror:'fold',fold:'fold',blocks:'space',net:'space'};
  const selected = Object.hasOwn(courses,topic) ? courses[topic] : '';
  return '<section class="r01g-real r01g-course"><h2>じゅんばんに ためす コース</h2><p>答えや ヒントに あわせて、つぎの 練習を えらべるよ。</p>'+link('./r01-course/index.html'+(selected?'?course='+selected:''),selected?'この コースを ためす':'４つの コースを えらぶ','r01g-primary')+link('./r01-course/index.html?view=records','これまでの れんしゅう記録')+'</section>';
}
function motionEntry(topic = ''): string {
  const modes: Readonly<Record<string,string>> = {rotate:'turn',mirror:'turn',fold:'paper',net:'net'};
  const selected = Object.hasOwn(modes,topic) ? modes[topic] : '';
  if (topic && !selected) return '';
  return '<section class="r01g-real r01g-motion"><h2>うごく 図形の解説</h2><p>折る・回す・裏返す動きを、止めたり戻したりして見よう。</p>'+link('./r01-motion/index.html'+(selected?'?mode='+selected+(topic==='mirror'?'&variant=flip':'') : ''),'うごきを 見る','r01g-primary')+'</section>';
}
// R01 v0.21: recovered v0.9 workshop bundle; basic courses remain separate.
export const DEEP_MODE_BY_TOPIC: Readonly<Record<string,string>> = Object.freeze({lines:'copy-hidden','left-right':'hand-surface',compose:'split-tiles',rotate:'rotate-shape',mirror:'mirror-shape',fold:'diagonal-double',blocks:'support-blocks',net:'net-build'});
function deepEntry(topic = ''): string {
  const mode = Object.hasOwn(DEEP_MODE_BY_TOPIC,topic) ? DEEP_MODE_BY_TOPIC[topic] : '';
  if (topic && !mode) return '';
  return '<section class="r01g-real r01g-deep"><h2>もっと じっくり 練習</h2><p>6つの工房・34モード。曲線、ななめ折り、箱づくりなどを 自分でためそう。</p>'+link('./r01-deep/index.html#r01/'+(mode||'guide'),mode?'この分野の 練習をひらく':'34モードから えらぶ','r01g-primary')+(mode?link('./r01-deep/index.html#r01/guide','ほかの 工房へ'):'')+'</section>';
}
export function guidePage(filter = '',paper: string|null = null): string {
  const selected=R01_TOPICS.find(t=>t.id===filter);
  if (selected) {
    const start = topicStarts[selected.id];
    const followup=paperFollowup(selected.id,paper);
    const practice=followup?.practice;
    const worked=miniLab(selected.id),quiz=miniQuiz(selected.id,practice?.kind==='quiz'?practice:undefined);
    const mixed=transformMix(selected.id,practice?.kind==='mix'?practice.index:undefined),paperPanel=paperCycle(selected.id);
    const jump=guideJumpMenu({worked:!!worked,quiz:!!quiz,mixed:!!mixed,paper:!!paperPanel,options:true});
    const school = selected.id === 'school';
    const href = school ? '#courses' : './r01-course/index.html?topic=' + selected.id;
    const activities = selected.steps.map((s, i) =>
      '<a class="r01g-step" href="' + esc(s.href) + '"><span class="r01g-number" aria-hidden="true">' +
      (i + 1) + '</span><span><small>' + (s.kind === 'paper' ? '紙で やってみる' : 'アプリで ためす') +
      '</small><strong>' + esc(s.label) + '</strong><span>' + esc(s.detail) +
      '</span></span><span aria-hidden="true">→</span></a>').join('');
    return '<section class="r01g" data-r01-guide="detail">' + link('#check', 'ほかの きほんへ') +
      '<div class="r01g-hero">' + art(selected) + '<div><h1>' + esc(selected.title) + '</h1><p>' +
      esc(start.detail) + '</p>' + historySlot(selected.id) + '</div></div>' +
      '<section class="r01g-start" aria-labelledby="r01g-start-title"><h2 id="r01g-start-title">' +
      (school ? 'がくねんから えらぼう' : 'まずは この れんしゅう') + '</h2>' +
      '<a class="r01g-start-link" data-r01-start="' + selected.id + '" href="' + esc(href) + '"><span>' +
      esc(start.label) + '</span><span aria-hidden="true">→</span></a><p>' +
      (school ? 'きになる がくねんや かもくを、じゆうに えらべるよ。' : 'ヒントも つかえるよ。じぶんの ペースで ためそう。') +
      '</p>' + (!school && (TOPIC_STEPS[selected.id]?.length ?? 0) > 1 ? historyForStep(TOPIC_STEPS[selected.id][0]) : '') +
      stepChoices(selected.id) + '</section>' + jump + paperPanel +
      (selected.id==='blocks'?'<section class="r01g-real"><h2>つみきで ためそう</h2><a class="r01g-link" data-secret-entry href="#block-secrets">つみきのひみつ →</a><p>1マスに なんこ かさなるかな？ 2Dや3Dの ずで たしかめよう。</p><a class="r01g-link" data-r01-projection-entry href="#projection-lab">かさなりを ためす →</a><a class="r01g-link" data-r01-reconstruction-entry href="#reconstruction">3つの ずから つくる →</a></section>':'')+
      (selected.id==='net'?'<section class="r01g-real"><h2>11の てんかいず</h2><p>はこを おると、めん・へん・かどは どこに あつまるかな？</p><a class="r01g-link" data-r01-net-trace-entry href="#net-atlas">おって たしかめる →</a></section>':'')+
      (selected.id==='school'?'<section class="r01g-real"><h2>立体の 切り口ラボ</h2><p>切る 位置を 変えると、どんな かたちに なるかな？</p><a class="r01g-link" data-r01-section-entry href="#section-lab">切り口を しらべる →</a></section>':'')+
      (followup?'<p class="r01-paper-return-note" data-paper-return-note>紙とは ちがう ずで ためそう。ヒントも つかえるよ。紙の けっかは きろくしないよ。</p>':'')+
      worked + quiz + mixed +
      '<details class="r01g-options" data-r01-options><summary>ほかの やりかたで ためす</summary>' +
      contrastEntry(selected.id) + workshopEntry(selected.id) + spaceEntry(selected.id) +
      courseEntry(selected.id) + motionEntry(selected.id) + deepEntry(selected.id) +
      '<h2>つながる がくしゅう</h2><div class="r01g-steps">' + activities + '</div>' + guideJumpBack() + '</details>' +
      '<section class="r01g-real"><h2>実物でも やってみよう</h2><p>' + esc(selected.real) +
      '</p><details><summary>おうちの方・先生へ</summary><p>' + esc(selected.caution) +
      '</p><p>練習の順番は一例です。どこからでも始められ、できた・できないで能力を決めるものではありません。</p>' +
      '<p>同じ課題を紙で見てからアプリで解いた場合は、初見とは限りません。このナビから開いただけで星や学習結果は追加されません。</p>' +
      '</details></section><nav class="r01g-footer" aria-label="ほかの教材">' + link('#check', 'ほかの きほんへ') +
      link('#home', 'ホームへ') + '</nav></section>';
  }
  return '<section class="r01g" data-r01-guide="index"><h1>どこから はじめる？</h1><p>気になる図をえらんでね。見る、動かす、紙にかく。どこからでも始められるよ。</p>'+ (filter?'<p class="r01g-note" role="status">その学習の入口は見つからなかったよ。ここからえらんでね。</p>':'')+'<div class="r01g-grid">'+R01_TOPICS.map(t=>'<a class="r01g-card" data-r01-topic="'+t.id+'" href="#check/'+t.id+'">'+art(t)+'<span><strong>'+esc(t.title)+'</strong><span>'+esc(t.brief)+'</span></span><span class="r01g-arrow" aria-hidden="true">→</span></a>').join('')+'</div>'+courseRecommendationPanel()+courseEntry()+motionEntry()+deepEntry()+'<nav class="r01g-footer" aria-label="ほかの学び方">'+link('#courses','学年・科目から')+link('#home','ホームで つづきから')+link('./r01-paper/index.html','プリント工房')+'</nav><details class="r01g-real"><summary>おうちの方・先生へ</summary><p>基礎から学び直すための入口です。課題の順は目安で、年齢・学年で利用を制限しません。新しい能力評価や診断、記録の移行は行いません。既存のデジタル教材と紙の練習をつなぎます。</p></details></section>';
}
