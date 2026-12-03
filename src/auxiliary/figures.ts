import type { Diagram } from '../geometry/diagram';

type Layout = {
  points: Record<string, [number, number]>;
  chains: string[];
  circle?: [string, number];
};
// Coordinates are in mathematical units. Letter chains describe the given straight lines.
export const layouts = {
  rect: {
    points: {
      A: [0, 0],
      B: [6, 0],
      C: [6, 4],
      D: [0, 4],
      E: [3, 0],
      F: [3, 4],
      G: [0, 2],
      H: [6, 2],
      O: [3, 2],
    },
    chains: ['ABCDA'],
  },
  square: {
    points: {
      A: [0, 0],
      B: [4, 0],
      C: [4, 4],
      D: [0, 4],
      E: [2, 0],
      F: [4, 2],
      G: [2, 4],
      H: [0, 2],
      O: [2, 2],
    },
    chains: ['ABCDA'],
  },
  tri: {
    points: { A: [0, 0], B: [8, 0], C: [2, 4], D: [2, 0], M: [4, 0], E: [1, 2], F: [5, 2] },
    chains: ['ABCA'],
  },
  obtuse: { points: { A: [0, 0], B: [6, 0], C: [-2, 2], H: [-2, 0] }, chains: ['ABCA'] },
  iso: {
    points: { A: [0, 0], B: [8, 0], C: [4, 3], M: [4, 0], E: [2, 1.5], F: [6, 1.5] },
    chains: ['ABCA'],
  },
  right: {
    points: { A: [0, 0], B: [8, 0], C: [0, 6], M: [4, 3], D: [2.88, 3.84], E: [4, 0], F: [0, 3] },
    chains: ['ABCA'],
  },
  para: {
    points: { A: [0, 0], B: [6, 0], C: [8, 3], D: [2, 3], H: [2, 0], M: [3, 0], N: [5, 3], O: [4, 1.5] },
    chains: ['ABCDA'],
  },
  trap: {
    points: {
      A: [0, 0],
      B: [8, 0],
      C: [6, 3],
      D: [2, 3],
      H: [2, 0],
      K: [6, 0],
      M: [1, 1.5],
      N: [7, 1.5],
      P: [4, 0],
      O: [4, 2],
    },
    chains: ['ABCDA'],
  },
  ell: {
    points: { A: [0, 0], B: [6, 0], C: [6, 2], D: [2, 2], E: [2, 5], F: [0, 5], G: [2, 0], H: [0, 2] },
    chains: ['ABCDEFA'],
  },
  kite: { points: { A: [0, 0], B: [3, 2], C: [0, 6], D: [-3, 2], O: [0, 2] }, chains: ['ABCDA'] },
  pent: {
    points: { A: [0, 0], B: [6, 0], C: [6, 3], D: [3, 5], E: [0, 3], M: [3, 3] },
    chains: ['ABCDEA'],
  },
  circle: {
    points: {
      O: [0, 0],
      A: [-5, 0],
      B: [5, 0],
      C: [0, 5],
      D: [3, 4],
      E: [-3, 4],
      M: [0, 4],
      T: [5, 5],
      P: [0, -5],
    },
    chains: [],
    circle: ['O', 5],
  },
  tangent: {
    points: { O: [0, 0], A: [4, 0], P: [4, 3], B: [1.12, 3.84] },
    chains: ['AP'],
    circle: ['O', 4],
  },
  sectors: {
    points: {
      O: [0, 0],
      A: [4, 0],
      B: [2, 3.4641016151377544],
      C: [-2, 3.4641016151377544],
      D: [-4, 0],
      T: [4, 3],
      P: [0, -4],
    },
    chains: [],
    circle: ['O', 4],
  },
  trans: {
    points: {
      A: [0, 0],
      B: [8, 0],
      C: [0, 4],
      D: [8, 4],
      P: [2, 0],
      Q: [6, 4],
      E: [4, 2],
      F: [1, 2],
      G: [7, 2],
    },
    chains: ['AB', 'CD', 'PQ'],
  },
  cross: { points: { A: [-4, 0], B: [4, 0], C: [2, 3], D: [-2, -3], O: [0, 0] }, chains: ['AB', 'CD'] },
  similar: {
    points: { A: [0, 0], B: [8, 0], C: [0, 6], D: [4, 0], E: [0, 3], F: [6, 0], G: [0, 4.5], M: [4, 3] },
    chains: ['ABCA'],
  },
  squareOut: {
    points: { A: [0, 0], B: [4, 0], C: [4, 4], D: [0, 4], P: [6, 0], Q: [0, 6], E: [6, 4], H: [4, 2] },
    chains: ['ABCDA', 'BP', 'DQ'],
  },
  bow: {
    points: { A: [-4, 2], B: [-4, -2], O: [0, 0], C: [6, -3], D: [6, 3] },
    chains: ['AC', 'BD', 'AB'],
  },
} satisfies Record<string, Layout>;
export type FigureName = keyof typeof layouts;
export function makeFigure(name: FigureName, extra: string[], base: string[], seed: number): Diagram {
  const layout: Layout = layouts[name],
    flip = seed % 2 ? -1 : 1;
  const lines = [...layout.chains, ...base];
  const names = [
    ...new Set([...lines.join(''), ...extra, ...(layout.circle ? [layout.circle[0]] : [])]),
  ];
  function basis(point: [number, number]): [number, number] {
    const [x, y] = point,
      turn = Math.floor(seed / 2) % 4;
    return [
      [x * flip, y],
      [-y, x * flip],
      [-x * flip, -y],
      [y, -x * flip],
    ][turn] as [number, number];
  }
  const coords = names.map((k) => basis(layout.points[k]));
  const xs = coords.map((p) => p[0]),
    ys = coords.map((p) => p[1]);
  if (layout.circle) {
    const [o, r] = layout.circle,
      [x, y] = basis(layout.points[o]);
    xs.push(x - r, x + r);
    ys.push(y - r, y + r);
  }
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const zoom = Math.min(280 / Math.max(1, maxX - minX), 185 / Math.max(1, maxY - minY));
  const cx = (minX + maxX) / 2,
    cy = (minY + maxY) / 2;
  const points = names.map((id) => {
    const [x, y] = basis(layout.points[id]);
    return {
      id,
      label: id,
      dot: true,
      x: 190 + (x - cx) * zoom,
      y: 131 - (y - cy) * zoom,
      labelOffset: [x > cx ? 12 : -12, y >= cy ? -12 : 13] as [number, number],
    };
  });
  const edges: Diagram['edges'] = [];
  for (const chain of lines)
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i - 1],
        b = chain[i],
        id = [a, b].sort().join('');
      if (!edges.some((e) => e.id === id)) edges.push({ id, a, b });
    }
  return {
    description: '条件で与えた図形。点の名前を確かめよう。長さは問題文の単位を使う。',
    viewport: [0, 0, 380, 265],
    points,
    edges,
    regions: [],
    angles: [],
    circles: layout.circle ? [{ center: layout.circle[0], radius: layout.circle[1] * zoom }] : [],
  };
}
