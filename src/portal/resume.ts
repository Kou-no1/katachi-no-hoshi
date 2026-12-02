const KEY = 'katachi-planet:portal-resume:v1';
let last: string | null = null;
const SEED = 'katachi-planet:resume-seed:v1';
let variant: { id: string; seed: string } | undefined;
export function resumeSeed(id: string) {
  try {
    const saved = variant ?? JSON.parse(localStorage.getItem(SEED) ?? 'null');
    if (saved?.id === id && typeof saved.seed === 'string') return saved.seed as string;
  } catch {
    /* Older bookmarks have no seed. */
  }
  return undefined;
}

/** A bookmark for the activity, independent of exposure to its assessment. */
export function rememberActivity(id: string | null, seed?: string) {
  last = id;
  variant = id && seed !== undefined ? { id, seed } : undefined;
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
