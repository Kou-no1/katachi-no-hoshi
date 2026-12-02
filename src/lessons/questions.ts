import { oppositeFace, facePose, CUBE_NETS, type FaceId } from '../geometry/box';
import { projectBlocks, type Block } from '../geometry/blocks';
import type { Model } from './catalog';

export const mod = (n: number, m: number) => ((n % m) + m) % m;
export const boardLabel = (direction: number) => 'ABCDEFGH'[mod(direction, 8)];
export const faceLabel = (face: number, offset: number) => 'ABCDEF'[mod(face - 1 + offset, 6)];
export const viewLabel = { front: 'まえ', side: 'みぎよこ', top: 'うえ' };
export const netOpposite = (m: Extract<Model, { kind: 'net' }>) =>
  oppositeFace(m.face as FaceId, CUBE_NETS[m.net].faces);
export function netOther(m: Extract<Model, { kind: 'net' }>): number {
  // Compare one genuine neighbour and one face that only appears nearby in the open net.
  if (m.net === 2) return netOpposite(m);
  const faces = CUBE_NETS[m.net].faces;
  const opposite = netOpposite(m),
    here = facePose(m.face as FaceId, 0, faces).center;
  return faces.find(
    (f) =>
      f.id !== m.face && f.id !== opposite && here.distanceTo(facePose(f.id, 0, faces).center) > 1.01
  )!.id;
}
export function blocksFromHeights(heights: number[]): Block[] {
  return heights.flatMap((h, i) =>
    Array.from({ length: h }, (_, y) => ({ x: i % 2, y, z: Math.floor(i / 2) }))
  );
}
export function turnResult(m: Extract<Model, { kind: 'turn' }>): number {
  return mod(m.start + m.turn / 45, 8);
}
export function mirrorResult(m: Extract<Model, { kind: 'mirror' }>): number {
  return mod(2 * m.axis - m.start, 8);
}
export function positionResult(m: Extract<Model, { kind: 'position' }>): number {
  return mod(m.facing + (m.hand === 'right' ? 2 : -2), 8);
}
export function lineDirections(m: Extract<Model, { kind: 'lines' }>): number[] {
  const angles = [m.base, m.base + 90, m.base + 40];
  return angles.map((_, i) => angles[(i + m.order) % 3]);
}
export function quadFacts(m: Extract<Model, { kind: 'quad' }>) {
  const equal = m.shear * m.shear + m.height * m.height === m.width * m.width;
  const right = m.shear === 0;
  const name = right
    ? equal
      ? 'せいほうけい'
      : 'ちょうほうけい'
    : equal
      ? 'ひしがた'
      : 'へいこうしへんけい';
  return { equal, right, name };
}
/** Wrong candidates preserve scale but flip handedness or reverse the rotation. */
export function rotationChoices(m: Extract<Model, { kind: 'turn' }>) {
  const angle = 45 * m.start + m.turn;
  const variants = [
    { angle, mirror: false },
    { angle, mirror: true },
    { angle: angle + 90, mirror: false },
  ];
  return variants.map((_, i) => variants[mod(i + m.start, 3)]);
}
export interface Question {
  prompt: string;
  choices: string[];
  answer: string;
  description: string;
  hints: [string, string];
  explanation: string;
}
function options(answer: string, others: string[], offset: number): string[] {
  const choices = Array.from(new Set([answer, ...others])).slice(0, 4);
  return choices.map((_, i) => choices[mod(i - offset, choices.length)]);
}

export function question(m: Model, order = 0): Question {
  let prompt: string,
    answer: string,
    others: string[],
    description: string,
    hints: [string, string],
    explanation: string;
  switch (m.kind) {
    case 'turn': {
      const end = turnResult(m);
      const sense = m.turn > 0 ? 'みぎ' : 'ひだり';
      answer = boardLabel(end);
      prompt = 'O を ちゅうしんに ' + Math.abs(m.turn) + '° ' + sense + 'まわり。●は どの もじに つく？';
      description =
        'A から H が とけいまわりに 45°ずつ ならぶ。●は ' + boardLabel(m.start) + ' の むき。';
      others = [
        boardLabel(m.start - m.turn / 45),
        boardLabel(m.start),
        boardLabel(end + 2),
        boardLabel(end - 1),
      ];
      hints = [
        'O と ●を むすぶ せんを おいかけよう。',
        'となりの もじまでは 45°。90° なら ふたつぶん。',
      ];
      explanation =
        boardLabel(m.start) +
        ' から ' +
        sense +
        'へ ' +
        Math.abs(m.turn / 45) +
        'こぶん すすむと ' +
        answer +
        '。';
      if (m.compareShapes) {
        const variants = rotationChoices(m);
        answer = 'ABC'[variants.findIndex((v) => !v.mirror && v.angle === 45 * m.start + m.turn)];
        others = ['A', 'B', 'C'];
        prompt =
          'O を ちゅうしんに ' +
          Math.abs(m.turn) +
          '° ' +
          sense +
          'まわり。動かした あとの かたちは A・B・C の どれ？';
        const direction = (n: number) =>
          ['うえ', 'みぎうえ', 'みぎ', 'みぎした', 'した', 'ひだりした', 'ひだり', 'ひだりうえ'][
            mod(n, 8)
          ];
        description =
          'もとの てっぺんは ' +
          direction(m.start) +
          '。O から てっぺんを みて みぎに でっぱり。' +
          variants
            .map(
              (v, i) =>
                'ABC'[i] +
                ' は てっぺんが ' +
                direction(v.angle / 45) +
                '、そこを みて ' +
                (v.mirror ? 'ひだり' : 'みぎ') +
                'に でっぱり。'
            )
            .join(' ');
        hints = [
          'まずは O から てっぺんへの むきを たしかめよう。',
          'まわしても、てっぺんを むいたときの でっぱりの がわは かわらない。',
        ];
        explanation = 'てっぺんの むきと、でっぱりの がわが りょうほう あうのは ' + answer + '。';
      }
      break;
    }
    case 'mirror': {
      const end = mirrorResult(m);
      answer = boardLabel(end);
      prompt = 'てんせんで かみを おると、●は どの もじに かさなる？';
      description =
        'A から H を とけいまわりに ならべた ず。おりめは ' +
        boardLabel(m.axis) +
        ' と ' +
        boardLabel(m.axis + 4) +
        ' を とおり、●は ' +
        boardLabel(m.start) +
        ' に ある。';
      others = [boardLabel(m.start + 4), boardLabel(m.start), boardLabel(end + 2), boardLabel(end - 2)];
      hints = [
        '●から おりめまでの いちを たしかめよう。',
        'おりめから おなじ ぶんだけ、むこうがわを さがそう。おりめの うえの てんは うごかないよ。',
      ];
      explanation = boardLabel(m.start) + ' を おりめで うつした いちは ' + answer + '。';
      break;
    }
    case 'position': {
      answer = boardLabel(positionResult(m));
      const hand = m.hand === 'right' ? 'みぎ' : 'ひだり';
      prompt = 'このひとが ' + hand + 'てを まよこに のばすと、どの もじを さす？';
      description =
        'うえから みた ず。A から H まで とけいまわりに ならび、ひとは ' +
        boardLabel(m.facing) +
        ' を むいている。';
      others = [boardLabel(m.facing), boardLabel(m.facing + 4), boardLabel(positionResult(m) + 4)];
      hints = [
        'かおの むきは やじるしで わかるよ。',
        'ひとと おなじ むきで、' + hand + 'てを のばそう。',
      ];
      explanation = boardLabel(m.facing) + ' を むいたひとの ' + hand + 'は ' + answer + '。';
      break;
    }
    case 'view': {
      const squares = projectBlocks(blocksFromHeights(m.heights), m.view).length;
      answer = String(squares);
      prompt = viewLabel[m.view] + 'から まっすぐ みたとき、つみきが うつる マスは いくつ？';
      description =
        'うえからの ちず。おくの れつの たかさは ' +
        m.heights.slice(0, 2).join('、') +
        '。てまえの れつは ' +
        m.heights.slice(2).join('、') +
        '。';
      others = [squares + 1, Math.max(1, squares - 1), squares + 2, squares + 3].map(String);
      hints = [
        'ちずの すうじは、それぞれの ばしょの たかさ。',
        'うえからは 0 でない ばしょを かぞえる。よこや まえからは かさなる れつの いちばん たかい ぶんが みえる。',
      ];
      explanation = viewLabel[m.view] + 'から みえる マスを ならべると ' + answer + ' こになる。';
      break;
    }
    case 'angle': {
      answer = m.degrees + '°';
      prompt = 'てん O の かくは なんど？ ○の ついた へんを 0° にして よもう。';
      description =
        '○の へんは ものさしの 0°。もう いっぽうの へんは、○の ほうから 5° の めもり ' +
        m.degrees / 5 +
        ' こぶん。';
      others = [180 - m.degrees, m.degrees + 5, m.degrees - 10, 90, 45].map((n) => n + '°');
      hints = [
        'ちょっかくの 90° より、おおきいかな、ちいさいかな。',
        '○の ある はしが 0° になる めもりを たどろう。',
      ];
      explanation = '○の へんから よむと ' + answer + '。へんの ながさや ずの むきでは かわらない。';
      if (m.query === 'compare') {
        prompt = 'A と B で、ひらきの おおきい かくは どちら？';
        answer = 'おなじ';
        others = ['A', 'B'];
        description = 'A の かくを うつしたのが B。B は、へんに そって せんを みじかく かいてある。';
        hints = [
          'せんの ながさと、へんの ひらきかたを わけてみよう。',
          'へんに そって せんを のばしても、ひらきかたは かわらない。',
        ];
        explanation = 'A と B は ' + m.degrees + '°。へんの ながさが ちがっても ひらきかたは おなじ。';
      }
      if (m.query === 'sum') {
        const small = m.degrees > 100 ? 45 : 30;
        description =
          'なかの せんで、かくを ' + small + '° と ' + (m.degrees - small) + '° の ふたつに わけた。';
        prompt = '○の へんから ●の へんまでの かくは、あわせて なんど？';
        others = [m.degrees - small, small, Math.abs(m.degrees - 2 * small), 180 - m.degrees].map(
          (v) => v + '°'
        );
        hints = [
          'となりあう ふたつの かくに ちゅうもく。',
          'ふたつの かくを かさねずに あわせるので、たしざんを つかおう。',
        ];
        explanation = small + '° + ' + (m.degrees - small) + '° = ' + answer + '。';
      }
      break;
    }
    case 'lines': {
      const directions = lineDirections(m);
      const target = m.base + (m.relation === 'parallel' ? 0 : 90);
      answer = 'ABC'[directions.indexOf(target)];
      others = ['A', 'B', 'C'];
      prompt =
        'X と ' +
        (m.relation === 'parallel' ? 'へいこう' : 'すいちょく') +
        'な ちょくせんは A、B、C の どれ？';
      description =
        'みぎを 0° として、X の むきは ' +
        mod(m.base, 180) +
        '°。' +
        directions.map((v, i) => 'ABC'[i] + ' は ' + mod(v, 180) + '°').join('、') +
        '。';
      hints = [
        'せんは、どちらにも ずっと のびるものとして みよう。',
        'むきの さが 0° か 180°なら へいこう、90°なら すいちょく。',
      ];
      explanation =
        'X と ' + answer + ' の むきは ' + (m.relation === 'parallel' ? 'おなじ。' : '90° ちがう。');
      break;
    }
    case 'quad': {
      const f = quadFacts(m);
      description =
        'むかいあう へんは それぞれ へいこう。' +
        (f.equal ? '4 へんとも おなじ ながさ。' : 'となりあう 2 へんの ながさは ちがう。') +
        (f.right ? 'かくは ひとつが 90°。' : 'かくは ひとつが 90° より ちいさい。');
      if (m.query === 'name') {
        prompt = 'この じょうけんに あう、いちばん くわしい なまえは？';
        answer = f.name;
        others = ['ひしがた', 'ちょうほうけい', 'せいほうけい', 'へいこうしへんけい'];
      } else {
        prompt =
          m.query === 'right'
            ? 'この かたちは、かくが すべて ちょっかく？'
            : 'この かたちは、4 へんが すべて おなじ ながさ？';
        answer = (m.query === 'right' ? f.right : f.equal) ? 'はい' : 'いいえ';
        others = ['はい', 'いいえ'];
      }
      hints = [
        'ずを まわしても、かいてある じょうけんは かわらない。',
        'せいほうけいは、4 へんが おなじで 4 つの かくが 90°。ひしがたは 4 へんが おなじ。',
      ];
      explanation = description + ' この かたちの いちばん くわしい なまえは ' + f.name + '。';
      break;
    }
    case 'area': {
      const size = m.width * m.height - m.cutWidth * m.cutHeight;
      const boundary = 2 * (m.width + m.height);
      description =
        'よこ ' +
        m.width +
        ' cm、たて ' +
        m.height +
        ' cm の 長方形の みぎうえを、よこ ' +
        m.cutWidth +
        ' cm、たて ' +
        m.cutHeight +
        ' cm きりとった。';
      const surface = m.query === 'area',
        unit = surface ? ' cm²' : ' cm';
      answer = (surface ? size : boundary) + unit;
      prompt = surface ? 'のこった L じの ひろさは？' : 'のこった L じの まわりの ながさは？';
      others = [
        surface ? boundary : size,
        m.width * m.height,
        m.width + m.height,
        size + 1,
        boundary + 1,
      ].map((n) => n + unit);
      hints = [
        'もとの しかくと、きりとった しかくを いろわけして みよう。',
        surface
          ? 'おおきい しかくの ひろさから、きりとった ひろさを ひく。'
          : 'とりのぞいた へりと あたらしく できた へりは、ながさが それぞれ おなじ。',
      ];
      explanation = surface
        ? m.width + ' × ' + m.height + ' − ' + m.cutWidth + ' × ' + m.cutHeight + ' = ' + size + ' cm²。'
        : 'へりの ながさは もとの しかくと おなじ。2 × (' +
          m.width +
          ' + ' +
          m.height +
          ') = ' +
          boundary +
          ' cm。';
      break;
    }
    case 'net': {
      const label = (n: number) => faceLabel(n, m.offset);
      if (m.relation === 'opposite') {
        answer = label(netOpposite(m));
        prompt = 'はこに したとき、' + label(m.face) + ' の むかいの めんは？';
        others = [1, 2, 3, 4, 5, 6].filter((x) => x !== m.face).map(label);
      } else {
        const other = netOther(m);
        prompt =
          'はこに したとき、' + label(m.face) + ' と ' + label(other) + ' は ひとつの へんで せっする？';
        answer = other === netOpposite(m) ? 'いいえ' : 'はい';
        others = ['はい', 'いいえ'];
      }
      description =
        m.net === 0
          ? 'まんなか ' +
            label(1) +
            ' の みぎに ' +
            label(2) +
            '、ひだりに ' +
            label(3) +
            '、うえに ' +
            label(4) +
            '、したに ' +
            label(5) +
            '。' +
            label(4) +
            ' の うえに ' +
            label(6) +
            '。'
          : [1, 2, 3, 4].map(label).join('・') +
            ' が ひだりから ならぶ。' +
            label(m.net === 1 ? 1 : 2) +
            ' の うえに ' +
            label(5) +
            '、' +
            label(3) +
            ' の したに ' +
            label(6) +
            '。';
      hints = [
        'ひとつの めんを そこに きめて、まわりの めんを おりあげよう。',
        'むかいの めんとは へんを わけあわない。のこった 4 めんとは へんを わけあう。',
      ];
      explanation =
        label(m.face) +
        ' の むかいは ' +
        label(netOpposite(m)) +
        '。ほかの 4 めんとは へんが つながる。';
      break;
    }
  }
  return { prompt, choices: options(answer, others, order), answer, description, hints, explanation };
}
