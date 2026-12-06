import type { DailyStep } from '../daily/session';
import { makeProblem } from '../elementary/model';
import { diagramSvg, type Diagram } from '../geometry/diagram';
import { drawingPaint as paint } from '../geometry/paints';
import { cubeSection, revolutionProfile, SECTION_PLANES, type Point3, type RevolutionKind } from '../geometry/solids';
import { LEARNING_TASKS } from '../learning/catalog';
import { tokenSvg } from '../learning/render';
import { MOVIE_BY_ID } from '../movies/catalog';
import type { Episode } from '../progress/evidence';
import { TASK_BY_ID } from './catalog';
import { seriesCard, seriesKey } from './directory';
import { OBSERVATORY_ID } from './observatory';

function plate(content: string) {
  return '<svg aria-hidden="true" focusable="false" viewBox="0 0 240 154" fill="none" stroke-linejoin="round" stroke-linecap="round">' +
    content + '</svg>';
}

function tileArt(diagram: Diagram) {
  const points = new Map(diagram.points.map(p => [p.id, p]));
  const tiles = diagram.regions.map(region => {
    const a = points.get(region.points[0])!, b = points.get(region.points[2])!;
    const inset = region.fill === 'paper' ? 3.5 : 1.5;
    const size = 'x="' + (a.x + inset) + '" y="' + (a.y + inset) + '" width="' + (b.x - a.x - 2 * inset) +
      '" height="' + (b.y - a.y - 2 * inset) + '"';
    return region.fill === 'paper'
      ? '<rect ' + size + ' fill="' + paint.paper + '" stroke="' + paint.annotation + '" stroke-dasharray="5 3"/>'
      : '<rect ' + size + ' rx="2" fill="' + paint.blue + '" stroke="' + paint.ink + '"/>';
  }).join('');
  return '<svg aria-hidden="true" focusable="false" viewBox="57 35 306 194" stroke-width="2.4">' + tiles + '</svg>';
}

function splitArt(diagram: Diagram, start: string) {
  const ring = diagram.regions[0].points;
  const index = ring.indexOf(start);
  const corners = Array.from({ length: 4 }, (_, i) => diagram.points.find(p => p.id === ring[(index + i) % 4])!);
  const triangle = (tip: number, fill: string) => {
    const [a, b, c] = [corners[0], corners[tip], corners[2]];
    const dx = b.x - (a.x + c.x) / 2, dy = b.y - (a.y + c.y) / 2;
    const distance = Math.hypot(dx, dy);
    const points = [a, b, c].map(p => (p.x + 9 * dx / distance) + ',' + (p.y + 9 * dy / distance)).join(' ');
    return '<polygon points="' + points + '" fill="' + fill + '"/>';
  };
  return '<svg aria-hidden="true" focusable="false" viewBox="15 5 380 240"><g stroke="' + paint.ink + '" stroke-width="3" stroke-linejoin="round">' +
    triangle(1, paint.blue) + triangle(3, paint.ochre) + '</g></svg>';
}

function sectionArt(kind: keyof typeof SECTION_PLANES) {
  const project = ([x, y, z]: Point3) => (120 + 43 * x - 23 * z) + ',' + (77 - 42 * y + 10 * x + 21 * z);
  const corners = Array.from({ length: 8 }, (_, i): Point3 =>
    [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
  let back = '', front = '';
  for (const [i, corner] of corners.entries()) {
    for (const bit of [1, 2, 4]) {
      if (i & bit) continue;
      const line = '<path d="M' + project(corner) + ' L' + project(corners[i | bit]) + '"/>';
      if (i === 0) back += line;
      else front += line;
    }
  }
  const section = cubeSection(SECTION_PLANES[kind]).map(project).join(' ');
  return plate('<g stroke="' + paint.muted + '" stroke-width="1.7" stroke-dasharray="4 5">' + back + '</g>' +
    '<polygon points="' + section + '" fill="' + paint.ochre + '" stroke="' + paint.annotation + '" stroke-width="2.6"/>' +
    '<g stroke="' + paint.ink + '" stroke-width="2.5">' + front + '</g>');
}

function observatoryArt() {
  // The pin and the three stars are the first constellation in the observatory.
  return plate('<rect width="240" height="154" fill="' + paint.ink + '"/>' +
    '<g transform="translate(113 122) scale(.7)" stroke="' + paint.ochre + '" stroke-width="3">' +
    '<path d="M0 0 -52 -145 76 -91Z"/><circle cx="-52" cy="-145" r="6" fill="' + paint.ochre + '"/>' +
    '<circle cx="76" cy="-91" r="6" fill="' + paint.ochre + '"/><circle r="11"/><circle r="4" fill="' + paint.paper + '"/></g>');
}

function revolveArt(kind: RevolutionKind) {
  const profile = revolutionProfile(kind).map(([x, y]) => (109 + 43 * x) + ',' + (77 - 43 * y)).join(' ');
  return plate('<polygon points="' + profile + '" fill="' + paint.blue + '" stroke="' + paint.ink + '" stroke-width="2.5"/>' +
    '<path d="M109 19v116" stroke="' + paint.annotation + '" stroke-width="3" stroke-dasharray="6 4"/>' +
    '<path d="M150 96c13 19-72 29-75 10 M72 115l3-9 9 3" stroke="' + paint.ink + '" stroke-width="3"/>');
}

function poster(source: string) {
  return '<img alt="" loading="lazy" decoding="async" width="240" height="154" src="' +
    import.meta.env.BASE_URL + source + '">';
}

function activityArt(id: string, seed: string, solved: boolean): string {
  if (id === OBSERVATORY_ID) return observatoryArt();
  const task = TASK_BY_ID.get(id);
  if (!task) return '';
  if (task.lab === 'elementary') {
    const problem = makeProblem(task.id, seed);
    if (task.id === 'el-missing-tiles') return tileArt(problem.diagram);
    if (task.id === 'el-split-shape' && solved) return splitArt(problem.diagram, problem.guide[0].a);
    return diagramSvg(problem.diagram);
  }
  if (task.lab === 'preschool') {
    const problem = LEARNING_TASKS.find(item => item.id === id);
    if (problem?.kind === 'shape') return tokenSvg(problem.reference);
  }
  if (task.lab === 'solids' && task.id.startsWith('solids-section-')) {
    const kind = task.id.slice('solids-section-'.length);
    if (kind === 'triangle' || kind === 'rectangle' || kind === 'hexagon') return sectionArt(kind);
  }
  if (task.lab === 'solids' && task.id.startsWith('solids-revolve-')) {
    const kind = task.id.slice('solids-revolve-'.length);
    if (kind === 'cylinder' || kind === 'cone' || kind === 'sphere') return revolveArt(kind);
  }
  const card = seriesCard(seriesKey(task), [task], '');
  const source = card.filmPreview
    ? 'movie-thumbs/' + card.filmPreview + '.png'
    : 'card-previews/' + card.preview + '.svg';
  return poster(source);
}

/** A static, non-interactive preview of a finished exercise. */
export function growthArt(row: Episode): string {
  return activityArt(row.taskId, row.seed, true);
}

/** Preview the scheduled activity without drawing its solution before it is solved. */
export function dailyArt(step: DailyStep): string {
  if (step.role === 'movie') {
    const movie = MOVIE_BY_ID.get(step.id);
    return movie ? poster('movie-thumbs/' + movie.id + '.png') : '';
  }
  return activityArt(step.id, step.seed, step.status === 'done');
}
