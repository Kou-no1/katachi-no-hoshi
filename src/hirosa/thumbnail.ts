import { COLORS, type Silhouette } from './catalog';
import { cellsOf } from './logic';

export function pictureThumbnail(picture: Silhouette, sizes?: number[]) {
  const side = 14;
  const cells = cellsOf(picture.rows)
    .map(
      ([r, c], i) =>
        `<rect x="${c * side + 1}" y="${r * side + 1}" width="${side - 2}" height="${side - 2}" rx="2" fill="${sizes ? (COLORS[sizes[i]] ?? '#8cb8d4') : '#8cb8d4'}"/>`
    )
    .join('');
  const eyes = picture.eye
    .map(([r, c]) => `<circle cx="${(c + 0.5) * side}" cy="${(r + 0.5) * side}" r="2" fill="#20314e"/>`)
    .join('');
  return `<svg viewBox="0 0 ${picture.rows[0].length * side} ${picture.rows.length * side}" aria-hidden="true">${cells}${eyes}</svg>`;
}
