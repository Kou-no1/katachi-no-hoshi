type Coordinate = [number, number];
export interface Axes {
  x: Coordinate;
  y: Coordinate;
}
export function coordinateTicks(
  axes: Axes,
  sx: (x: number) => number,
  sy: (y: number) => number,
  occupied: Coordinate[]
) {
  const clear = (x: number, y: number) =>
    occupied.every((p) => Math.abs(sx(p[0]) - x) > 16 || Math.abs(sy(p[1]) - y) > 14);
  const result: string[] = [];
  function ticks(bounds: Coordinate, horizontal: boolean) {
    const span = bounds[1] - bounds[0];
    const rough = span / 4,
      base = 10 ** Math.floor(Math.log10(rough));
    const step = ([1, 2, 5, 10].find((n) => n * base >= rough) ?? 10) * base;
    for (let i = Math.ceil(bounds[0] / step); i <= Math.floor(bounds[1] / step); i++) {
      if (i === 0) continue;
      const v = Number((i * step).toPrecision(3));
      const x = sx(horizontal ? v : 0),
        y = sy(horizontal ? 0 : v);
      result.push(
        '<path d="M' +
          (horizontal ? x : x - 2) +
          ' ' +
          (horizontal ? y - 2 : y) +
          (horizontal ? 'v4' : 'h4') +
          '"/>'
      );
      if (clear(x, y))
        result.push(
          '<text x="' +
            (horizontal ? x : x - 5) +
            '" y="' +
            (horizontal ? y + 13 : y + 4) +
            '" text-anchor="' +
            (horizontal ? 'middle' : 'end') +
            '">' +
            v +
            '</text>'
        );
    }
  }
  ticks(axes.x, true);
  ticks(axes.y, false);
  return '<g class="hs-ticks" aria-hidden="true">' + result.join('') + '</g>';
}
export function arrowTip(
  start: Coordinate,
  end: Coordinate,
  sx: (x: number) => number,
  sy: (y: number) => number
) {
  const x = sx(end[0]),
    y = sy(end[1]),
    dx = x - sx(start[0]),
    dy = y - sy(start[1]),
    len = Math.hypot(dx, dy);
  if (len < 3) return '';
  const a = dx / len,
    b = dy / len,
    k = Math.min(9, len * 0.4);
  return (
    '<path class="hs-arrow" d="M' +
    (x - k * a - k * 0.45 * b) +
    ' ' +
    (y - k * b + k * 0.45 * a) +
    ' L' +
    x +
    ' ' +
    y +
    ' L' +
    (x - k * a + k * 0.45 * b) +
    ' ' +
    (y - k * b - k * 0.45 * a) +
    '"/>'
  );
}
