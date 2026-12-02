const KEY = 'katachi-planet:portal-resume:v1';
let last: string | null = null;

/** A bookmark for the activity, independent of exposure to its assessment. */
export function rememberActivity(id: string | null) {
  last = id;
  try {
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
