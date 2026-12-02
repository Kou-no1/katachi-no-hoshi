import type { TaskLevel } from '../learning/types';

export type ThemeId = 'P08' | 'P09' | 'P10' | 'P13' | 'E08' | 'E09' | 'E10' | 'E11' | 'E12';
export interface LessonTheme {
  id: ThemeId;
  title: string;
  skill: string;
  grade: string;
  prerequisiteIds: ThemeId[];
  introduction: string;
  realActivity: string;
  reason: string;
  misconception: string;
}

export const LESSON_THEMES: LessonTheme[] = [
  {
    id: 'P10',
    title: 'だれから みた みぎ？',
    skill: 'POSITION',
    grade: '基礎',
    prerequisiteIds: [],
    introduction:
      'じぶんと むかいあう ひとの みぎては、どちらに みえるかな。ずの やじるしは、そのひとの みている むきです。',
    realActivity: 'ぬいぐるみと おなじむきに たち、みぎてを あげてみよう。',
    reason: 'そのひとと おなじむきに たって かんがえた。',
    misconception: 'いつも かみの みぎが、そのひとの みぎになる。',
  },
  {
    id: 'P08',
    title: 'まわして 点を おう',
    skill: 'ROTATE',
    grade: '基礎',
    prerequisiteIds: ['P10'],
    introduction:
      'てん O に えんぴつを おいて、かみを まわしてみよう。どの かども O からの きょりを たもって うごきます。',
    realActivity: 'L じに きった かみを、ひとつの てんを おさえて まわしてみよう。',
    reason: 'O からの きょりを たもち、きめた むきと かくだけ まわした。',
    misconception: 'かみを うらがえせば、おなじ まわしかたになる。',
  },
  {
    id: 'P09',
    title: 'おりめと うつる 点',
    skill: 'REFLECT',
    grade: '基礎',
    prerequisiteIds: [],
    introduction:
      'かみを おると、ひとつの てんは おりめの むこうの どこに かさなるでしょう。おりめからの きょりを くらべましょう。',
    realActivity: 'かみを おって、まどごしに ふたつの てんを かさねよう。',
    reason: 'おりめに ちょっかくに、むこうへ おなじ きょりだけ すすんだ。',
    misconception: 'おりめに そって てんを ずらした。',
  },
  {
    id: 'P13',
    title: 'つみきの 見えかた',
    skill: 'SPACE',
    grade: '基礎',
    prerequisiteIds: ['P08'],
    introduction:
      'つみきを ひとつの むきから みると、かさなって かくれる しかくが あります。うえからの ちずには、たかさを かいてあります。',
    realActivity: 'つみきを つみ、めの たかさを さげて のぞこう。',
    reason: 'みる むきに かさなった マスを ひとつに まとめた。',
    misconception: 'みる むきに かかわらず、つみきの こすうを たした。',
  },
  {
    id: 'E09',
    title: '角度と 分度器',
    skill: 'MEASURE',
    grade: '小4',
    prerequisiteIds: ['P08'],
    introduction:
      'かどの おおきさは ふたつの へんの ひらきかたです。ぶんどきの まんなかを ちょうてんに あわせ、もとの へんが 0° の めもりを たどります。',
    realActivity: 'にほんの えんぴつの はしを あわせ、ひらきかたを かえてみよう。',
    reason: 'もとの へんを 0° として、ひらいた むきへ めもりを よんだ。',
    misconception: 'へんが ながいほど、かくは おおきい。',
  },
  {
    id: 'E10',
    title: '平行と 垂直',
    skill: 'SHAPE',
    grade: '小4',
    prerequisiteIds: ['E09'],
    introduction:
      'へいこうな ふたつの ちょくせんは、のばしても まじわりません。すいちょくな ちょくせんは、まじわると 90° になります。',
    realActivity: 'さんかくじょうぎの ちょっかくを、ふたつの せんの あいだに あてよう。',
    reason: 'せんを のばして、むきや まじわる かくを くらべた。',
    misconception: 'ななめの せんは へいこうにも すいちょくにも ならない。',
  },
  {
    id: 'E08',
    title: '四角形の なかま',
    skill: 'SHAPE',
    grade: '小4',
    prerequisiteIds: ['E10'],
    introduction:
      'しかくけいを まわしても、へんの ながさや かくは かわりません。ずの はばや かたむきより、かいてある じょうけんを つかいましょう。',
    realActivity: 'しかくい かみを まわしても、へんの ながさが かわらないことを たしかめよう。',
    reason: 'へんの ながさと ちょっかくの じょうけんを しらべた。',
    misconception: 'うえの へんが ななめなら、ちょうほうけいとは よべない。',
  },
  {
    id: 'E12',
    title: 'ひろさを 分けて 考える',
    skill: 'COMPOSE',
    grade: '小4',
    prerequisiteIds: ['E08'],
    introduction:
      'ひとマスの ひろさを 1 cm² として かぞえます。かたちを きって うつしても、かさなりや すきまが なければ、ひろさの ごうけいは おなじです。',
    realActivity: 'ほうがんしの マスを きりとって、ならべかえよう。',
    reason: 'かさなりも すきまも なく、もとの ぶぶんを すべて つかった。',
    misconception: 'まわりの ながさが おなじなら、ひろさも おなじになる。',
  },
  {
    id: 'E11',
    title: '展開図と 箱の 面',
    skill: 'SPACE',
    grade: '小4',
    prerequisiteIds: ['P13'],
    introduction:
      'てんかいずは はこの めんを ひらいた ずです。ふたつの めんが へんを わけあうと、そこが おりめに なります。',
    realActivity: 'からばこの ふたと そこの めんに しるしを つけ、ひらいてみよう。',
    reason: 'おりめを たどり、それぞれの めんが どこを むくか しらべた。',
    misconception: 'ひらいた ずで はなれた めんは、どれも むかいあう。',
  },
];

export const LESSON_REUSE: Record<ThemeId, string[]> = {
  P08: ['puzzle-turn'],
  P09: ['transform-symmetry-corner', 'transform-symmetry-steps', 'transform-symmetry-zigzag'],
  P10: ['preschool-P10-01', 'preschool-P10-02', 'preschool-P10-03', 'preschool-P10-04'],
  P13: [
    'blocks-little-house',
    'blocks-lookout',
    'blocks-space-base',
    'reconstruction-corner',
    'reconstruction-square',
    'reconstruction-stairs',
  ],
  E08: [],
  E09: [],
  E10: [],
  E11: [
    'box-1',
    'box-2',
    'box-4',
    'box-net-long-strip-1',
    'box-net-long-strip-2',
    'box-net-long-strip-5',
    'box-net-stepped-strip-1',
    'box-net-stepped-strip-2',
    'box-net-stepped-strip-5',
  ],
  E12: ['transform-area-count', 'transform-area-rectangle', 'transform-area-triangle'],
};

// Each tuple is an authored diagram, not a random variant. Angles are in degrees.
// Board directions for rotation/position start at north and increase clockwise.
export type Model =
  | { kind: 'turn'; start: number; turn: number; triangle: boolean; compareShapes: boolean }
  | { kind: 'mirror'; axis: number; start: number }
  | { kind: 'position'; facing: number; hand: 'right' | 'left' }
  | { kind: 'view'; heights: number[]; view: 'front' | 'side' | 'top' }
  | {
      kind: 'angle';
      degrees: number;
      base: number;
      clockwise: boolean;
      short: boolean;
      query: 'measure' | 'compare' | 'sum';
    }
  | { kind: 'lines'; base: number; relation: 'parallel' | 'perpendicular'; order: number }
  | {
      kind: 'quad';
      width: number;
      height: number;
      shear: number;
      tilt: number;
      query: 'name' | 'right' | 'equal';
    }
  | {
      kind: 'area';
      width: number;
      height: number;
      cutWidth: number;
      cutHeight: number;
      query: 'area' | 'perimeter';
    }
  | { kind: 'net'; net: number; face: number; offset: number; relation: 'opposite' | 'adjacent' };

const turn = (start: number, turn: number, triangle = false, compareShapes = false): Model => ({
  kind: 'turn',
  start,
  turn,
  triangle,
  compareShapes,
});
const mirror = (axis: number, start: number): Model => ({ kind: 'mirror', axis, start });
const position = (facing: number, hand: 'right' | 'left'): Model => ({ kind: 'position', facing, hand });
const view = (heights: number[], view: 'front' | 'side' | 'top'): Model => ({
  kind: 'view',
  heights,
  view,
});
const angle = (
  degrees: number,
  base = 0,
  clockwise = false,
  short = false,
  query: 'measure' | 'compare' | 'sum' = 'measure'
): Model => ({ kind: 'angle', degrees, base, clockwise, short, query });
const lines = (base: number, relation: 'parallel' | 'perpendicular', order: number): Model => ({
  kind: 'lines',
  base,
  relation,
  order,
});
const quad = (
  width: number,
  height: number,
  shear: number,
  tilt: number,
  query: 'name' | 'right' | 'equal' = 'name'
): Model => ({ kind: 'quad', width, height, shear, tilt, query });
const area = (
  width: number,
  height: number,
  cutWidth: number,
  cutHeight: number,
  query: 'area' | 'perimeter' = 'area'
): Model => ({ kind: 'area', width, height, cutWidth, cutHeight, query });
const net = (net: number, face: number, offset: number, relation: 'opposite' | 'adjacent'): Model => ({
  kind: 'net',
  net,
  face,
  offset,
  relation,
});

export const EXAMPLES: Record<ThemeId, Model> = {
  P08: turn(0, 90),
  P09: mirror(0, 1),
  P10: position(0, 'right'),
  P13: view([1, 2, 1, 0], 'front'),
  E08: quad(5, 3, 0, 0),
  E09: angle(60),
  E10: lines(15, 'parallel', 0),
  E11: net(0, 1, 0, 'opposite'),
  E12: area(4, 3, 1, 1),
};
const models: Record<ThemeId, Model[]> = {
  P08: [
    turn(2, 90),
    turn(0, -90),
    turn(4, 180),
    turn(6, 270),
    turn(4, -90),
    turn(3, 90),
    turn(1, -180),
    turn(5, -270, false, true),
    turn(7, 90, true),
    turn(5, -90, true, true),
    turn(3, 135, true, true),
  ],
  P09: [
    mirror(0, 3),
    mirror(0, 6),
    mirror(2, 1),
    mirror(2, 4),
    mirror(1, 0),
    mirror(3, 2),
    mirror(0, 4),
    mirror(1, 5),
    mirror(3, 7),
  ],
  P10: [
    position(0, 'left'),
    position(2, 'right'),
    position(4, 'right'),
    position(2, 'left'),
    position(6, 'right'),
    position(4, 'left'),
    position(1, 'left'),
    position(5, 'right'),
  ],
  P13: [
    view([1, 0, 1, 1], 'front'),
    view([2, 1, 0, 1], 'top'),
    view([2, 1, 1, 0], 'side'),
    view([1, 2, 2, 0], 'front'),
    view([1, 0, 2, 1], 'side'),
    view([0, 2, 2, 2], 'top'),
  ],
  E09: [
    angle(90),
    angle(30),
    angle(150, 180, true),
    angle(45, 20),
    angle(120, 165, true),
    angle(60, 190, true, true, 'compare'),
    angle(70, 15, false, true),
    angle(100, 150, true),
    angle(135, 170, true, true, 'sum'),
    angle(15, 0, false, true, 'compare'),
    angle(140, 185, true),
    angle(75, 35, false, true, 'sum'),
  ],
  E10: [
    lines(0, 'parallel', 0),
    lines(0, 'perpendicular', 1),
    lines(90, 'parallel', 2),
    lines(90, 'perpendicular', 0),
    lines(30, 'parallel', 1),
    lines(45, 'perpendicular', 2),
    lines(-30, 'parallel', 0),
    lines(-60, 'perpendicular', 1),
    lines(60, 'parallel', 2),
    lines(-15, 'perpendicular', 0),
    lines(20, 'parallel', 2),
    lines(70, 'perpendicular', 1),
  ],
  E08: [
    quad(4, 4, 0, 0),
    quad(6, 3, 0, 0),
    quad(5, 4, 3, 0),
    quad(7, 3, 2, 0),
    quad(4, 4, 0, 35),
    quad(5, 3, 0, 25),
    quad(5, 4, 3, 15, 'right'),
    quad(6, 3, 0, 15, 'equal'),
    quad(5, 4, 3, 25, 'equal'),
    quad(6, 4, 2, 15, 'right'),
    quad(5, 4, -3, 45),
    quad(6, 3, 0, -30, 'right'),
  ],
  E12: [
    area(4, 3, 1, 2),
    area(5, 2, 2, 1),
    area(5, 4, 2, 2),
    area(6, 3, 2, 1),
    area(4, 4, 2, 3),
    area(5, 3, 2, 1, 'perimeter'),
    area(6, 4, 3, 2),
    area(5, 5, 3, 2, 'perimeter'),
    area(7, 4, 2, 3),
  ],
  E11: [net(1, 3, 2, 'adjacent'), net(1, 4, 1, 'opposite'), net(2, 6, 4, 'adjacent')],
};
export interface LessonTask {
  id: string;
  version: 1;
  themeId: ThemeId;
  level: TaskLevel;
  title: string;
  model: Model;
}
function levelAt(slot: number): TaskLevel {
  return slot <= 2 ? 'experience' : slot <= 6 ? 'basic' : slot <= 10 ? 'applied' : 'transfer';
}
function describe(m: Model): string {
  switch (m.kind) {
    case 'turn':
      return (
        (m.triangle ? 'さんかく' : 'L じ') +
        'を ' +
        Math.abs(m.turn) +
        '° ' +
        (m.turn > 0 ? 'みぎ' : 'ひだり') +
        'まわりに'
      );
    case 'mirror':
      return ['たて', 'みぎななめ', 'よこ', 'ひだりななめ'][m.axis] + 'の おりめと 点';
    case 'position':
      return (
        (m.facing % 2 ? 'ななめを むいた' : 'むきが かわった') +
        ' ひとの ' +
        (m.hand === 'right' ? 'みぎ' : 'ひだり')
      );
    case 'view':
      return { front: 'まえ', side: 'みぎよこ', top: 'うえ' }[m.view] + 'から みえる マス';
    case 'angle':
      return m.query === 'compare'
        ? 'へんの ながさと かく'
        : m.query === 'sum'
          ? 'わけた かくを あわせる'
          : (m.base ? 'かたむいた' : 'よこむきの') + ' ものさしで はかる';
    case 'lines':
      return 'きじゅんせんと ' + (m.relation === 'parallel' ? 'へいこう' : 'すいちょく') + 'な せん';
    case 'quad':
      return {
        name: 'じょうけんから 四角形を えらぶ',
        equal: 'へんの ながさを くらべる',
        right: 'ちょっかくを しらべる',
      }[m.query];
    case 'area':
      return m.query === 'area' ? 'かけた 長方形の 面積' : 'へりを たどる ながさ';
    case 'net':
      return m.relation === 'opposite' ? 'おびを おって むかいの 面へ' : 'おったときに 接する 面';
  }
}
export const LESSON_TASKS: LessonTask[] = LESSON_THEMES.flatMap((theme) =>
  models[theme.id].map((model, index) => {
    const slot = 1 + index + LESSON_REUSE[theme.id].length;
    return {
      id: 'lesson-' + theme.id + '-' + String(index + 1).padStart(2, '0'),
      version: 1 as const,
      themeId: theme.id,
      level: levelAt(slot),
      title: describe(model),
      model,
    };
  })
);
