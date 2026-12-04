const KEY = 'katachi-planet:portal-resume:v1';
let last: string | null = null;
const SEED = 'katachi-planet:resume-seed:v1';
export interface ResumeVariant {
  id: string;
  seed: string;
  /** Missing on older bookmarks, null for independent practice. */
  dailyDay?: number | null;
}
let variant: ResumeVariant | undefined;
export function resumeVariant(id: string): ResumeVariant | undefined {
  try {
    const saved = variant ?? JSON.parse(localStorage.getItem(SEED) ?? 'null');
    if (saved?.id === id && typeof saved.seed === 'string') return saved;
  } catch {
    /* Older bookmarks have no seed. */
  }
  return undefined;
}
export const resumeSeed = (id: string) => resumeVariant(id)?.seed;

/** A bookmark for the activity, independent of exposure to its assessment. */
export function rememberActivity(id: string | null, seed = '', dailyDay: number | null = null) {
  last = id;
  variant = id ? { id, seed, dailyDay } : undefined;
  try {
    if (variant) localStorage.setItem(SEED, JSON.stringify(variant));
    else localStorage.removeItem(SEED);
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    /* Keep a bookmark for this session when storage is unavailable. */
  }
}
export function resumeActivity(): string | undefined {
  try {
    return last ?? localStorage.getItem(KEY) ?? undefined;
  } catch {
    return last ?? undefined;
  }
}
