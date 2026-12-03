import { SENIOR_IDS, seniorMovie } from './senior';
import { SECONDARY, SECONDARY_IDS } from './secondary';
import { FOUNDATION_IDS, FOUNDATIONS, type FoundationId } from './foundations';
/** Metadata is shared with the portal. The player and geometry are loaded on demand. */
export const MOVIE_IDS = [
  'right-hand','turn','flip','views','protractor','lines','quadrilaterals','area-perimeter','cube-net',
  'triangles','radius','rectangle','parallelogram','triangle-area','trapezoid-rhombus','correspond',
  'symmetries','scale','circle-area','volume', ...FOUNDATION_IDS, ...SECONDARY_IDS, ...SENIOR_IDS,
] as const;
export type MovieId = typeof MOVIE_IDS[number];
export interface Movie {
  id: MovieId; title: string; grade: string; unitId: string; prerequisites: MovieId[];
  taskId: string; goal: string; duration: number; mp4: boolean; narrated?: boolean;
}
const movie = (id: MovieId, title: string, grade: number, unitId: string, prerequisites: MovieId[], taskId: string, goal: string): Movie => ({
  id, title, grade: '小'+grade, unitId, prerequisites, taskId, goal, duration: 48,
  mp4: ['turn','area-perimeter','cube-net'].includes(id),
  narrated: ['turn','area-perimeter','cube-net'].includes(id),
});
const foundationPrerequisites: Record<FoundationId,MovieId[]> = {
 'square-split':[], 'tile-gap':[], 'hidden-triangle':['square-split'], 'trace-corners':[],
 'base-angles':['triangles'], 'split-floor':['rectangle','square-split'], 'rhombus-diagonals':['triangle-area'],
 'stack-layers':['rectangle'], 'diagonal-fold':['flip'], 'hidden-block':['views'],
};
export const MOVIES: Movie[] = [
  movie('right-hand','じぶんの右と あいての右',1,'P10',[],'lesson-P10-03','むかいあう ひとの みぎてを みつけよう。'),
  movie('turn','90°・180°・270°の 回転',4,'P08',['right-hand'],'lesson-P08-03','まわす かどと、てんの ゆくさきを つなごう。'),
  movie('flip','回転と うらがえし',2,'P09',['turn'],'lesson-P08-08','めじるしの ならびを くらべよう。'),
  movie('views','まえ・よこ・うえから 見る',2,'P13',[],'lesson-P13-03','みる むきで かさなる マスを みつけよう。'),
  movie('protractor','分度器の めもり',4,'E09',['turn'],'lesson-E09-03','どちらの 0° から よむか きめよう。'),
  movie('lines','平行と 垂直',4,'E10',['protractor'],'lesson-E10-06','せんを のばして、むきと かくを くらべよう。'),
  movie('quadrilaterals','四角形の なかま',4,'E08',['lines'],'lesson-E08-04','へんと かくから なかまを しらべよう。'),
  movie('area-perimeter','面積と まわりの 長さ',4,'E12',[],'lesson-E12-06','おなじ タイルでも、へりが かわるわけを みつけよう。'),
  movie('cube-net','展開図から 立方体へ',4,'E11',['views'],'lesson-E11-02','はこに すると むかいになる めんを おう。'),
  movie('triangles','二等辺三角形と 正三角形',3,'E07',[],'el-equal-sides','おなじ ながさの へんに しるしを つけよう。'),
  movie('radius','円の 中心・半径・直径',3,'E07',[],'el-diameter','ちょっけいと はんけいの つながりを みよう。'),
  movie('rectangle','長方形の 面積',4,'E12',['area-perimeter'],'el-rectangle-area','1 cm² が いくつ ならぶか かんがえよう。'),
  movie('parallelogram','平行四辺形を 長方形に',5,'E16',['rectangle','lines'],'el-parallelogram-area','きって うつすと ひろさが どうなるか みよう。'),
  movie('triangle-area','三角形の 面積',5,'E16',['parallelogram'],'el-triangle-area','おなじ さんかくを ふたつ あわせよう。'),
  movie('trapezoid-rhombus','台形と ひし形の 面積',5,'E16',['triangle-area'],'el-trapezoid-area','それぞれの かたちを わけて ひろさを もとめよう。'),
  movie('correspond','合同と 対応する 頂点',5,'E13',['turn','triangles'],'el-corresponding-vertex','ぴったり かさなる かど・へん・かくを おう。'),
  movie('symmetries','線対称と 点対称',6,'E14',['flip','turn'],'el-symmetry','おる ときと はんかいてんの あいてを さがそう。'),
  movie('scale','拡大と 面積の かわり方',6,'E15',['rectangle','correspond'],'el-scale-area','ながさを 2 ばいにした ときの マスを かぞえよう。'),
  movie('circle-area','円の 面積の わけ',6,'E16',['radius','parallelogram'],'el-circle-area','おうぎがたを ならべて、しかくに ちかづけよう。'),
  movie('volume','底面積と 高さから 体積へ',6,'E17',['rectangle','views'],'el-prism-volume','おなじ そこが なんだん かさなるか みよう。'),
  ...FOUNDATION_IDS.map(id=>{
    const f=FOUNDATIONS[id];return movie(id,f.title,f.grade,f.unit,foundationPrerequisites[id],f.task,f.goal);
  }),
  ...SECONDARY_IDS.map((id):Movie=>{
    const {title,grade,unitId,taskId,goal,duration,narrated,prerequisites}=SECONDARY[id];
    return {id,title,grade,unitId,taskId,goal,duration,mp4:narrated,narrated,prerequisites};
  }),
  ...SENIOR_IDS.map(seniorMovie),
];
export const MOVIE_BY_ID = new Map<string,Movie>(MOVIES.map(item=>[item.id,item]));
