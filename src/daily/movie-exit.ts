import { loadDaily, localDay, saveDaily } from './session';

/** The companion exercise in the video atlas can differ from today's next activity. */
export function dailyMovieExit(movieId: string) {
  const openedDay = localDay(Date.now());
  function resolve(leaving: boolean) {
    const plan = loadDaily();
    const step = plan?.steps.find(s => s.role === 'movie' && s.id === movieId);
    if (!plan || plan.day !== openedDay || localDay(Date.now()) !== openedDay || !step || step.status === 'ready') {
      return { label: 'きょうの おだいへ', href: '#daily' };
    }
    const skipping = step.status === 'opened';
    const more = plan.steps.some(s => s !== step && (s.status === 'ready' || s.status === 'opened'));
    if (skipping && leaving) {
      step.status = 'skipped';
      delete step.startedAt;
      saveDaily(plan);
    }
    const next = more ? 'つぎの おだいへ' : 'きょうの きろくへ';
    return { label: skipping ? 'どうがを あとにして ' + next : next, href: more ? '#daily/start' : '#daily' };
  }
  return { label: () => resolve(false).label, leave: () => resolve(true).href };
}
