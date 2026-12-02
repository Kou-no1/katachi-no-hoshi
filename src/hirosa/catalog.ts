// Geometry and silhouettes supplied with ひろさのたね, Stage 1.
export type Shape = string[];
export interface Silhouette {
  id: string;
  name: string;
  level: number;
  rows: Shape;
  eye: number[][];
  move: 'jump' | 'swim' | 'sway';
}

export const SHAPES: Record<string, Shape> = {
  o1: ['#'],
  i2: ['##'],
  i3: ['###'],
  l3: ['#.', '##'],
  i4: ['####'],
  o4: ['##', '##'],
  l4: ['#.', '#.', '##'],
  j4: ['.#', '.#', '##'],
  t4: ['###', '.#.'],
  s4: ['.##', '##.'],
  z4: ['##.', '.##'],
  i5: ['#####'],
  v5: ['#..', '#..', '###'],
  r6: ['###', '###'],
  o9: ['###', '###', '###'],
};

export const COLORS: Record<number, string> = {
  1: '#F0E442',
  2: '#56B4E9',
  3: '#009E73',
  4: '#E69F00',
  5: '#CC79A7',
  6: '#0072B2',
  9: '#D55E00',
};

const easy = ['o1', 'i2', 'o4'];
const regular = [...easy, 'i3', 'l3'];
export const BLOCK_SETS: Record<number, string[]> = {
  1: easy,
  2: regular,
  3: [...regular, 'i4', 'l4', 'j4', 't4'],
};

// # がブロックを置くマス。目の位置は [上からの行, 左からの列] で、どちらも0から数える。
export const SILHOUETTES: Silhouette[] = [
  { id: 'kotori', name: 'ことり', level: 1, eye: [[0, 2]], move: 'jump', rows: ['.##', '###', '.#.'] },
  {
    id: 'katatsumuri',
    name: 'かたつむり',
    level: 1,
    eye: [[0, 3]],
    move: 'sway',
    rows: ['...#', '##.#', '####'],
  },
  { id: 'usagi', name: 'うさぎ', level: 1, eye: [[1, 2]], move: 'jump', rows: ['#.#', '###', '###'] },
  {
    id: 'hiyoko',
    name: 'ひよこ',
    level: 1,
    eye: [[0, 1]],
    move: 'jump',
    rows: ['.#.', '.##', '##.', '##.'],
  },

  {
    id: 'sakana',
    name: 'さかな',
    level: 2,
    eye: [[0, 1]],
    move: 'swim',
    rows: ['.##.#', '#####', '.##.#'],
  },
  {
    id: 'kame',
    name: 'かめ',
    level: 2,
    eye: [[1, 4]],
    move: 'sway',
    rows: ['.##..', '#####', '.###.', '.#.#.'],
  },
  {
    id: 'chouchou',
    name: 'ちょうちょ',
    level: 2,
    eye: [[1, 2]],
    move: 'sway',
    rows: ['##.##', '.###.', '#####', '#...#'],
  },
  {
    id: 'pengin',
    name: 'ぺんぎん',
    level: 2,
    eye: [[0, 2]],
    move: 'jump',
    rows: ['.##.', '.###', '###.', '.##.', '####'],
  },

  {
    id: 'neko',
    name: 'ねこ',
    level: 3,
    eye: [
      [2, 1],
      [2, 3],
    ],
    move: 'jump',
    rows: ['#...#', '##.##', '#####', '#####', '.###.'],
  },
  {
    id: 'kujira',
    name: 'くじら',
    level: 3,
    eye: [[2, 4]],
    move: 'swim',
    rows: ['#..##.', '##.###', '.#####', '..###.'],
  },
  {
    id: 'kirin',
    name: 'きりん',
    level: 3,
    eye: [[1, 3]],
    move: 'sway',
    rows: ['...#..', '...###', '...#..', '####..', '####..', '#..#..'],
  },
  {
    id: 'zou',
    name: 'ぞう',
    level: 3,
    eye: [[1, 4]],
    move: 'sway',
    rows: ['..###.', '.#####', '######', '.###.#', '.#.#.#'],
  },
];

export const WORDS = {
  brand: 'ひろさのたね',
  shapeLabel: 'かたち',
  tray: 'ブロック',
  stepLabel: 'できた おはな',
  mapTitle: 'あそびの ちず',
  levelNames: ['かたちに あわせて', 'すきまを うめて', 'おおきな かたち'],
  garden: 'きょうの おはな',
  gallery: 'つくった かたち',
  soundOn: 'おと あり',
  soundOff: 'おと なし',
  back: 'もどる',
  finish: 'おしまい',
  choose: 'えらぶ',
  playHere: 'ここで あそぶ',
  flower: 'はなまる',
  block: 'ブロック',
  pieceNames: {
    o1: 'ちいさな しかく',
    i2: 'みじかい ぼう',
    o4: 'おおきな しかく',
    i3: 'ながい ぼう',
    l3: 'かぎの かたち',
    i4: 'ながい ぼう',
    l4: 'かぎの かたち',
    j4: 'かぎの かたち',
    t4: 'きの かたち',
  },
  stage: 'ぴったり',
  prompt: 'ぴったり うめよう',
  complete: 'ぴったり！',
  map: 'ちず',
  retry: 'やりなおし',
  sound: 'おと',
  next: 'つぎへ',
  replay: 'もういちど',
  toMap: 'ちずへ',
  end: 'おしまい',
};

export const HIROSA_TASKS = SILHOUETTES.map((picture) => ({
  id: 'hirosa-' + picture.id,
  title: 'ぴったり・' + picture.name,
}));
