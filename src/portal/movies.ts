import { MOVIES } from '../movies/catalog';
export { compactMovieList as movieCards, movieDirectory as movieLibrary } from './movie-directory';
import { TASK_BY_ID } from './catalog';

export function moviesForUnit(id: string) {
  return MOVIES.filter((m) => m.unitId === id || TASK_BY_ID.get(m.taskId)?.unit === id);
}
