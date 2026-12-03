import { MOVIES, type Movie } from '../movies/catalog';
import { TASK_BY_ID } from './catalog';

export function moviesForUnit(id: string) {
  return MOVIES.filter((m) => m.unitId === id || TASK_BY_ID.get(m.taskId)?.unit === id);
}
export function movieCards(movies: readonly Movie[]) {
  return (
    '<div class="movie-cards">' +
    movies
      .map(
        (m) =>
          `<a class="movie-card" href="#movie/${m.id}"><div class="movie-poster"><img loading="lazy" width="300" height="225" alt="" src="${import.meta.env.BASE_URL}movie-thumbs/${m.id}.png"><span aria-hidden="true">▶</span></div>
    <div class="movie-card-copy"><small>${m.grade}　·　${m.duration}秒</small><strong>${m.title}</strong></div></a>`
      )
      .join('') +
    '</div>'
  );
}
export function movieLibrary(grade: string) {
  const grades = ['小1', '小2', '小3', '小4', '小5', '小6', '中1', '中2', '中3', '数学Ⅰ', '数学A', '数学Ⅱ', '数学Ⅲ', '数学C'];
  const selected = grades.includes(grade) ? grade : '';
  const filters = ['', ...grades]
    .map(
      (g) =>
        `<a href="#lessons${g ? '/' + g : ''}" ${g === selected ? 'aria-current="page"' : ''}>${g || 'すべて'}</a>`
    )
    .join('');
  return (
    '<h1>動く図形図鑑</h1><nav class="portal-chips" aria-label="動画の学年・科目">' +
    filters +
    '</nav>' +
    movieCards(MOVIES.filter((m) => !selected || m.grade === selected))
  );
}
