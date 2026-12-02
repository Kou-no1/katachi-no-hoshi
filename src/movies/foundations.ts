/** Additional elementary films. Every chapter uses a distinct worked example, separate from its quiz. */
export const FOUNDATION_IDS = [
  'square-split',
  'tile-gap',
  'hidden-triangle',
  'trace-corners',
  'base-angles',
  'split-floor',
  'rhombus-diagonals',
  'stack-layers',
  'diagonal-fold',
  'hidden-block',
] as const;
export type FoundationId = (typeof FOUNDATION_IDS)[number];
type Script = [string, string, string, string, string, string, string];
interface Foundation {
  title: string;
  grade: number;
  unit: string;
  task: string;
  goal: string;
  script: Script;
}
export const FOUNDATIONS: Record<FoundationId, Foundation> = {
  'square-split': {
    title: 'しかくを ふたつの 三角形に',
    grade: 1,
    unit: 'E03',
    task: 'el-split-shape',
    goal: 'はなした ピースを もういちど あわせよう。',
    script: [
      'しかくい かみを、まっすぐ ひときり。さんかくが ふたつ できるかな？',
      'A・B・C・D は かみの かど。となりでない かどを さがそう。',
      'A から どこに むけて きると よいかな？',
      'A と C を むすんで きり、ふたつを そっと はなすよ。',
      'どちらの ピースにも、まっすぐな へんが ３ぼん。',
      'きった へんを あわせると、すきまなく もとの しかくに もどる。',
      'しかくの むかいの かどを むすぶと、ふたつの さんかくに わけられる。',
    ],
  },
  'tile-gap': {
    title: 'かくれた タイルは 何まい？',
    grade: 1,
    unit: 'E03',
    task: 'el-missing-tiles',
    goal: 'あいた ところを たてと よこの ならびで しらべよう。',
    script: [
      'タイルが ぬけている。あと なんまいで しかくに なる？',
      '１まいの はばは どれも おなじ。あいた ところは みぎうえ。',
      'あきが、よこに いくつ、たてに いくつ あるか よそうしよう。',
      'したの マスから せんを のばして、あきに タイルを おこう。',
      'よこに ２まいの れつが、たてに ２だん。',
      '２まいと ２まいを あわせて ４まい。これで すきまが なくなる。',
      'あいている ところにも マスの せんを のばすと、かぞえやすい。',
    ],
  },
  'hidden-triangle': {
    title: '線の 中に かくれた 三角形',
    grade: 2,
    unit: 'E02',
    task: 'el-hidden-triangles',
    goal: 'ちいさい かたちを あわせて、おおきい かたちを みつけよう。',
    script: [
      'この ずに さんかくは いくつ ある？',
      'おおきな さんかくの てっぺんから、したまで せんが １ぽん。',
      'ちいさい さんかくだけで ぜんぶかな？',
      'ひだりを なぞろう。つぎは みぎ。さいごに そとがわだけ なぞろう。',
      'そとがわも まっすぐな ３ぼんの へんで とじている。',
      'ちいさいものが ２つ。ふたつを あわせた おおきいものが １つ。',
      'なかの せんを とおりすぎて、そとまわりも たどってみよう。',
    ],
  },
  'trace-corners': {
    title: 'かたむいた 形の かどを たどる',
    grade: 2,
    unit: 'E01',
    task: 'el-shape-corners',
    goal: 'ひとまわりして、かどを ひとつずつ かぞえよう。',
    script: [
      'ひしの ように かたむいても、しかくけいかな？',
      'くろい てんを スタートに しよう。',
      'とちゅうで むきが かわる ところは いくつ？',
      'へんに そって すすみ、かどで とまって しるしを つけよう。',
      '４つめを すぎると、はじめの てんに もどる。',
      'はじめの てんを にど かぞえない。かどが ４つ、へんも ４ほん。',
      'むきが かわっても、へんと かどを たどって なかまを きめよう。',
    ],
  },
  'base-angles': {
    title: '同じ長さの辺と むかいの角',
    grade: 3,
    unit: 'E07',
    task: 'el-equal-angles',
    goal: '二等辺三角形を おって 角を かさねよう。',
    script: [
      'ながさが おなじ ２へんの むかいの かくは、どう なる？',
      'しるしの ついた へんは おなじ ながさ。したに ふたつの かくが ある。',
      'まんなかの てんせんで おると、どの てんが かさなるかな？',
      'みぎはんぶんを おこして、ひだりはんぶんに かさねよう。',
      'したの ふたつの かどと、そこから のびる へんが ぴったり。',
      'おおきさを かえずに おって かさなるので、ふたつの かくは おなじ。',
      'にとうへんさんかくけいでは、ひとしい へんの むかいの かくも ひとしい。',
    ],
  },
  'split-floor': {
    title: 'Ｌの形を ふた通りに 分ける',
    grade: 4,
    unit: 'E12',
    task: 'el-split-floor',
    goal: 'たてに わけても よこに わけても、ぜんぶの マスが はいるかな。',
    script: [
      'Ｌの かたちの ひろさ。しかくに わける せんは １ぽんだけ？',
      '１マスは １ cm²。へこんだ かどに しるしを つけよう。',
      'その かどから ひだりへ？ それとも したへ？',
      'ひだりの ずは よこに、みぎの ずは たてに せんを のばそう。',
      'ひだりは ３マスと 10マス。みぎは ９マスと ４マス。',
      '３＋10 も ９＋４ も 13。どちらも かさなりと すきまが ない。',
      'せんの ひきかたが ちがっても、おなじ ひろさを もとめられる。',
    ],
  },
  'rhombus-diagonals': {
    title: 'ひし形の 対角線を つかう',
    grade: 5,
    unit: 'E16',
    task: 'el-rhombus-area',
    goal: 'ひしがたの そとに しかくを つくって くらべよう。',
    script: [
      'ひしがたの ひろさ。２ほんの たいかくせんが わかると なにが できる？',
      'よこの たいかくせんは ６ cm、たては ４ cm。',
      'この ひしがたは、そとの ちょうほうけいの どれくらい？',
      'たいかくせんを なぞり、そとの しかくを ４つの しかくに わけよう。',
      '４つの しかくには、それぞれ ひしがたの さんかくが はんぶんずつ。',
      'そとの ひろさは ６×４。ひしがたは その はんぶんで 12 cm²。',
      'ひしがたの めんせきは、たいかくせんの ながさを かけて ２で わる。',
    ],
  },
  'stack-layers': {
    title: '１だんずつ 数える 直方体',
    grade: 5,
    unit: 'E17',
    task: 'el-cuboid-volume',
    goal: '１だんの こすうと だんの かずを むすびつけよう。',
    script: [
      'みえない ところも ふくめて、つみきは いくつ？',
      '１この つみきは １ cm³。そこには ３こずつ ２れつ ならぶ。',
      'おなじ だんを ３だんに すると、ぜんぶで いくつ？',
      '１だん、２だん、３だんと おなじ まとまりを かさねるよ。',
      '１だんは ３×２ で ６こ。どの だんも すきまなく うまっている。',
      '６こずつが ３だんで 18こ。ちょくほうたいの たいせきは 18 cm³。',
      'そこに いくつ ならぶかと、なんだん あるかを わけて かんがえよう。',
    ],
  },
  'diagonal-fold': {
    title: 'ななめの おりめと 対応する点',
    grade: 6,
    unit: 'P09',
    task: 'lesson-P09-05',
    goal: 'おりめが ななめの ときも、おりめまでの きょりを くらべよう。',
    script: [
      'ななめの せんで かみを おると、てん A の あいては どこ？',
      'てんせんが おりめ。A から おりめへ ちょっかくに おろすよ。',
      'そこから むこうへ、おなじ きょりだけ すすむと？',
      'かみを おった ときの A の かさなりさきを おいかけよう。',
      'おりめの てまえと むこうに おなじ ながさの しるし。',
      'A と あいてを むすぶ せんは、おりめと ちょっかくに まじわり はんぶんずつ。',
      'みぎひだり だけで きめず、おりめへの むきと きょりを たしかめよう。',
    ],
  },
  'hidden-block': {
    title: 'かくれた 積み木を 見つける',
    grade: 4,
    unit: 'P13',
    task: 'blocks-lookout',
    goal: 'みえない つみきも、だんを はずして たしかめよう。',
    script: [
      'うえからは ３つの ばしょ。つみきも ３こかな？',
      'ひとつの ばしょだけ、たかさが ２だんに なっている。',
      'うえの つみきを はずすと、その したには なにが ある？',
      '２だんめを よこに ずらして、もとの １だんめを のぞこう。',
      '１だんめは ３こ。はずした ２だんめは １こ。',
      'うえから かくれていた １こも ふくめると、ぜんぶで ４こ。',
      'みえる マスと ぜんぶの こすうを わけ、だんや ばしょごとに かぞえよう。',
    ],
  },
};
export function isFoundation(id: string): id is FoundationId {
  return Object.hasOwn(FOUNDATIONS, id);
}
export const FOUNDATION_SCRIPTS = Object.fromEntries(
  FOUNDATION_IDS.map((id) => [id, FOUNDATIONS[id].script])
) as Record<FoundationId, Script>;
