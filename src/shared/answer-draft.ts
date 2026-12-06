import { localDay } from '../daily/session';

interface DraftKey {
  id: string;
  seed?: string | number;
  version?: number;
  daily?: boolean;
}

const prefix = 'katachi-planet:answer-draft:v1:';
const maxDrafts = 32;
const maxLength = 16000;
const fallback = new Map<string, string | null>();

function storedKeys(storage: Storage) {
  const result: string[] = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key?.startsWith(prefix)) result.push(key);
  }
  return result;
}

function storedTime(raw: string | null) {
  try {
    const entry = JSON.parse(raw ?? 'null');
    return Number.isSafeInteger(entry?.at) ? Number(entry.at) : 0;
  } catch {
    return 0;
  }
}

function prune(storage: Storage, keeping: string) {
  const keys = storedKeys(storage);
  if (keys.length <= maxDrafts) return;
  const older = keys.filter(key => key !== keeping).map(key => ({ key, at: storedTime(storage.getItem(key)) }));
  older.sort((a, b) => b.at - a.at);
  for (const entry of older.slice(maxDrafts - 1)) storage.removeItem(entry.key);
}

function rememberInMemory(key: string, raw: string | null) {
  fallback.delete(key);
  fallback.set(key, raw);
  if (fallback.size > maxDrafts) {
    const oldest = fallback.keys().next().value;
    if (oldest !== undefined) fallback.delete(oldest);
  }
}

export function clearAnswerDrafts() {
  fallback.clear();
  try {
    for (const key of storedKeys(localStorage)) localStorage.removeItem(key);
  } catch {
    // The rest of the learner's reset still works without persistent storage.
  }
}

/** The answer-in-progress is separate from the evidence for a checked answer. */
export function answerDraft<T>(
  { id, seed = '', version = 1, daily = false }: DraftKey,
  decode: (raw: unknown) => T | undefined
) {
  const key = prefix + JSON.stringify([daily ? localDay(Date.now()) : 'practice', id, String(seed), version]);
  let written = false;
  return {
    read(): T | undefined {
      try {
        const raw = fallback.has(key) ? fallback.get(key) : localStorage.getItem(key);
        if (!raw || raw.length > maxLength) return undefined;
        return decode(JSON.parse(raw)?.value);
      } catch {
        return undefined;
      }
    },
    save(value: T) {
      const raw = JSON.stringify({ at: Date.now(), value });
      if (raw.length > maxLength) return;
      try {
        localStorage.setItem(key, raw);
        fallback.delete(key);
        if (!written) prune(localStorage, key);
        written = true;
      } catch {
        rememberInMemory(key, raw);
      }
    },
    clear() {
      try {
        localStorage.removeItem(key);
        fallback.delete(key);
      } catch {
        rememberInMemory(key, null);
      }
      written = false;
    },
  };
}
