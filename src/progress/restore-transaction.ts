/** The version-2 head is the commit marker. Old per-episode keys stay readable
 * until the replacement has finished. A journal allows recovery after a closed tab. */
export const FULL_JOURNAL = 'katachi-planet:restore-journal:v1';
export const keys = {
  stars: 'katachi-planet:prototype:v1',
  entry: 'katachi-planet:learning:v1',
  works: 'katachi-planet:workshop:v1',
  base: 'katachi-planet:base:v1',
  album: 'katachi-planet:hirosa:album:v1',
  plan: 'katachi-planet:daily:v1',
  movies: 'katachi-planet:movie-history:v1',
  prefs: 'katachi-planet:portal-preferences:v1',
  resume: 'katachi-planet:portal-resume:v1',
  ruby: 'katachi-planet:ruby',
  head: 'katachi-planet:portal:v2',
  resumeSeed: 'katachi-planet:resume-seed:v1',
  terms: 'katachi-planet:terms:v1',
} as const;
type Values = [string, string | null][];
const allowed = new Set<string>(Object.values(keys));
function put(storage: Storage, name: string, value: string | null) {
  if (value === null) storage.removeItem(name);
  else storage.setItem(name, value);
}
function rollback(storage: Storage, old: Values) {
  // Release space consumed by larger replacement entries before restoring.
  for (const [name, value] of old) if (storage.getItem(name) !== value) storage.removeItem(name);
  for (const [name, value] of old) if (storage.getItem(name) !== value) put(storage, name, value);
  storage.removeItem(FULL_JOURNAL);
}
export function recoverInterruptedRestore(storage: Storage) {
  const raw = storage.getItem(FULL_JOURNAL);
  if (!raw) return;
  const journal = JSON.parse(raw);
  if (
    !journal ||
    typeof journal.epoch !== 'string' ||
    !Array.isArray(journal.old) ||
    journal.old.length > allowed.size ||
    !journal.old.every(
      (row: unknown) =>
        Array.isArray(row) &&
        row.length === 2 &&
        allowed.has(row[0]) &&
        (typeof row[1] === 'string' || row[1] === null)
    )
  ) {
    throw Error('ふくげんの 記録を 読めません。');
  }
  const rawHead = storage.getItem(keys.head);
  let epoch: unknown;
  try {
    epoch = rawHead && JSON.parse(rawHead).epoch;
  } catch {
    /* A damaged old head can still be restored. */
  }
  if (epoch === journal.epoch) storage.removeItem(FULL_JOURNAL);
  else rollback(storage, journal.old);
}
export function commitRestore(storage: Storage, data: Values, epoch: string) {
  recoverInterruptedRestore(storage);
  const updates = data.filter(([key, value]) => storage.getItem(key) !== value);
  if (updates.at(-1)?.[0] !== keys.head || updates.some(([k]) => !allowed.has(k)))
    throw Error('invalid restore targets');
  const old: Values = updates.map(([key]) => [key, storage.getItem(key)]);
  storage.setItem(FULL_JOURNAL, JSON.stringify({ epoch, old }));
  try {
    for (const [key, value] of updates) put(storage, key, value);
  } catch (error) {
    rollback(storage, old);
    throw error;
  }
  storage.removeItem(FULL_JOURNAL);
  const oldHead = old.find(([key]) => key === keys.head)?.[1];
  if (!oldHead) return;
  try {
    const prev = JSON.parse(oldHead).epoch;
    if (typeof prev !== 'string' || prev === epoch) return;
    const prefix = keys.head + ':' + prev + ':';
    const stale: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(prefix)) stale.push(key);
    }
    for (const key of stale) storage.removeItem(key);
  } catch {
    /* The new epoch is already committed. */
  }
}
export async function withRestoreLock<T>(work: () => T): Promise<T> {
  return typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request(FULL_JOURNAL, work)
    : work();
}
