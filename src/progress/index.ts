import { recoverOnLoad } from './restore-startup';
import { readLearningRecords } from '../learning/records';
import { readProgress } from '../storage';
import { LEGACY_MISSIONS } from '../learning/legacy';
import type { TaskLevel } from '../learning/types';
import {
  analyse,
  normalizeFigure,
  dueIds,
  parseBackup,
  validEpisode,
  validId,
  type Backup,
  type Confidence,
  type GeometryKind,
  type Episode,
} from './evidence';
export { SKILL_STATE_LABELS } from './evidence';
export type { Confidence, Episode, SkillState } from './evidence';

export const PORTAL_KEY = 'katachi-planet:portal:v2';
type Head = Backup & { epoch: string };
interface Options {
  version?: number;
  mode?: 'example';
  seed?: string;
  eligible?: boolean;
  level?: TaskLevel;
  at?: number;
}
interface ResultOptions {
  hintLevel?: number;
  confidence?: Confidence;
  at?: number;
}
const uuid = () =>
  globalThis.crypto?.randomUUID?.() ??
  Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
const knownV1 = new Set([
  ...LEGACY_MISSIONS.map((m) => m.id),
  ...['P01', 'P05', 'P10', 'P04', 'P14', 'P17'].flatMap((unit) =>
    Array.from({ length: 12 }, (_, i) => 'preschool-' + unit + '-' + String(i + 1).padStart(2, '0'))
  ),
]);
function initialEpisode(id: string, at: number, options: Options = {}): Episode {
  return normalizeFigure({
    key: uuid(),
    taskId: id,
    version: options.version ?? 1,
    seed: options.seed ?? '',
    eligible: options.eligible ?? true,
    level: options.level,
    source: 'portal',
    ...(options.mode === 'example' ? { mode: options.mode, eligible: false } : {}),
    openedAt: at,
    updatedAt: at,
    checks: 0,
    firstAnswer: null,
    lastAnswer: null,
    firstCorrect: null,
    correct: null,
    supported: false,
    hintLevel: 0,
  });
}
function completion(id: string, at: number): Episode {
  return { ...initialEpisode(id, at), key: 'star:' + id, source: 'completion', eligible: false };
}
function legacyEpisodes(): Episode[] {
  const stars = Object.keys(readProgress().completed)
    .filter((id) => knownV1.has(id))
    .map((id) => completion(id, 0));
  const attempts: Episode[] = readLearningRecords()
    .attempts.filter((a) => knownV1.has(a.taskId))
    .map((a) => ({
      ...initialEpisode(a.taskId, a.firstAt ?? a.at),
      key: 'v1:' + a.attemptId,
      source: 'v1',
      eligible: false,
      level: a.level,
      updatedAt: a.at,
      checks: a.checks,
      firstAnswer: JSON.stringify(a.firstAnswer),
      firstCorrect: a.checks === 1 ? a.correct : null,
      correct: a.correct,
      supported: a.supportUsed || a.hintLevel > 0,
      hintLevel: a.hintLevel,
    }));
  // Version 1 recorded submissions only. Even a correct first check does not
  // establish whether its figure had been opened before the checked episode.
  return [...stars, ...attempts].filter(validEpisode);
}
function getStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export class PortalProgress {
  private head?: Head;
  private rawHead: string | null = null;
  private entries = new Map<string, Episode>();
  private pending = new Set<string>();
  private active = new Map<string, string>();
  private readable = true;
  private stored = true;
  private detached = false;
  private detachedFrom: string | null = null;
  private watching = false;
  private current = false;
  constructor(
    private storage = getStorage(),
    private clock = Date.now,
    private migrate = legacyEpisodes
  ) {}
  get persistent() {
    this.read();
    return !!this.storage && this.stored && this.readable;
  }

  watchChanges(window: Window) {
    // A single page can render many skill summaries from the same snapshot.
    // Only read the underlying keys again after another document changes them.
    this.watching = true;
    window.addEventListener('storage', (event) => {
      if (!event.key || event.key.startsWith(PORTAL_KEY)) this.current = false;
    });
  }

  private prefix(epoch = this.head!.epoch) {
    return PORTAL_KEY + ':' + epoch + ':';
  }
  private adopt(head: Head, raw: string | null) {
    this.head = head;
    this.rawHead = raw;
    this.entries = new Map(head.episodes.map((e) => [e.key, e]));
    this.active.clear();
    this.pending.clear();
  }
  private read() {
    if (this.watching && this.current && this.stored && !this.detached) return;
    if (this.detached && this.storage && this.head) {
      // Quota or access may have recovered. Never replace another tab's
      // intervening import/reset or a damaged head we could not read.
      try {
        if (this.storage.getItem(PORTAL_KEY) === this.detachedFrom) {
          this.readable = true;
          // A quota retry reuses exactly the same episodes. Keep in-flight
          // attempts attached to their seed, even when persistence fails again.
          const active = new Map(this.active);
          this.replace([...this.entries.values()]);
          this.active = active;
        }
      } catch {
        this.readable = false;
      }
    }
    if (this.storage && !this.detached) {
      try {
        const raw = this.storage.getItem(PORTAL_KEY);
        if (raw !== this.rawHead || !this.head) {
          if (raw !== null) {
            const epoch: unknown = JSON.parse(raw).epoch;
            if (!validId(epoch)) throw new Error('invalid record epoch');
            this.adopt({ ...parseBackup(raw), epoch }, raw);
          } else this.head = undefined;
        }
        this.readable = true;
      } catch {
        this.readable = false;
      }
    }
    if (!this.head) {
      const head: Head = { version: 2, migratedV1: true, epoch: 'initial', episodes: this.migrate() };
      this.adopt(head, null);
      this.writeHead(head);
    }
    if (!this.storage || !this.readable || this.detached) return;
    const prefix = this.prefix();
    try {
      for (let i = 0; i < this.storage.length; i++) {
        const key = this.storage.key(i);
        if (!key?.startsWith(prefix)) continue;
        const id = key.slice(prefix.length);
        if (this.pending.has(id)) continue;
        try {
          const item = JSON.parse(this.storage.getItem(key) ?? 'null');
          if (validEpisode(item) && item.key === id) this.entries.set(id, normalizeFigure(item));
        } catch {
          /* A damaged episode does not affect the others. */
        }
      }
      for (const key of this.pending) {
        this.storage.setItem(prefix + key, JSON.stringify(this.entries.get(key)));
        this.pending.delete(key);
      }
      this.stored = true;
      this.current = true;
    } catch {
      this.stored = false;
    }
  }
  private writeHead(head: Head) {
    const raw = JSON.stringify(head);
    try {
      if (!this.storage || !this.readable) throw new Error();
      this.storage.setItem(PORTAL_KEY, raw);
      this.rawHead = raw;
      this.stored = true;
      this.detached = false;
      return true;
    } catch {
      this.stored = false;
      if (!this.detached) this.detachedFrom = this.rawHead;
      this.detached = true;
      return false;
    }
  }
  private save(record: Episode) {
    if (!validEpisode(record)) throw new Error('きろくの かたちを たしかめてください。');
    this.entries.set(record.key, record);
    this.pending.add(record.key);
    if (!this.storage || this.detached || !this.readable) {
      this.stored = false;
      return;
    }
    try {
      this.storage.setItem(this.prefix() + record.key, JSON.stringify(record));
      this.pending.delete(record.key);
      this.stored = this.pending.size === 0;
    } catch {
      this.stored = false;
    }
  }
  private list() {
    this.read();
    return [...this.entries.values()];
  }

  history(): Episode[] {
    return this.list().map((e) => ({ ...e }));
  }
  example(id: string, seed: string, version = 1) {
    this.open(id, { version, seed, mode: 'example', eligible: false });
  }
  open(id: string, options: Options = {}) {
    this.read();
    const e = initialEpisode(id, options.at ?? this.clock(), options);
    this.save(e);
    this.active.set(id, e.key);
  }
  reopen(id: string, key: string, options: Options) {
    this.read();
    if (!validId(key)) return;
    const existing = this.entries.get(key);
    if (existing && (existing.taskId !== id || existing.seed !== options.seed)) return;
    if (!existing) this.save({ ...initialEpisode(id, this.clock(), options), key });
    this.active.set(id, key);
  }
  geometryStep(id: string, kind: GeometryKind, value: string, correct?: boolean, level?: number) {
    this.read();
    const key = this.active.get(id),
      episode = key && this.entries.get(key);
    if (!episode || episode.mode === 'example' || (episode.correct === true && kind !== 'self')) return;
    this.save({
      ...episode,
      ...(kind === 'self' ? { practiceFinished: true } : {}),
      geometry: {
        ...episode.geometry,
        [kind]: {
          attempts: (episode.geometry?.[kind]?.attempts ?? 0) + 1,
          firstCorrect:
            episode.geometry?.[kind]?.firstCorrect ?? episode.geometry?.[kind]?.correct ?? correct,
          value: value.slice(0, 300),
          correct,
          level,
        },
      },
      updatedAt: episode.correct ? episode.updatedAt : Math.max(episode.updatedAt, this.clock()),
    });
  }
  support(id: string, hintLevel = 0) {
    this.read();
    const key = this.active.get(id),
      e = key && this.entries.get(key);
    if (!e || e.correct === true) return;
    this.save({ ...e, supported: true, hintLevel: Math.max(e.hintLevel, hintLevel) });
  }
  answer(
    id: string,
    correct: boolean,
    supported: boolean,
    answer?: string,
    options: ResultOptions = {}
  ) {
    this.read();
    const key = this.active.get(id);
    let e = key ? this.entries.get(key) : undefined;
    const at = options.at ?? this.clock();
    if (!e) {
      e = initialEpisode(id, at, { eligible: false });
      this.active.set(id, e.key);
    }
    if (e.correct === true || e.mode === 'example') return;
    const response = answer?.slice(0, 12000) ?? null;
    const hintLevel = Math.max(e.hintLevel, options.hintLevel ?? 0);
    this.save({
      ...e,
      checks: e.checks + 1,
      lastAnswer: response,
      firstAnswer: e.checks ? e.firstAnswer : response,
      firstCorrect: e.firstCorrect ?? correct,
      correct,
      supported: e.supported || supported || hintLevel > 0,
      hintLevel,
      updatedAt: Math.max(at, e.updatedAt),
      confidence: options.confidence ?? e.confidence,
    });
  }
  complete(id: string) {
    this.read();
    const key = this.active.get(id),
      episode = key && this.entries.get(key);
    if (episode && !episode.practiceFinished && episode.mode !== 'example')
      this.save({
        ...episode,
        practiceFinished: true,
        updatedAt: Math.max(episode.updatedAt, this.clock()),
      });
    if (!this.entries.has('star:' + id)) this.save(completion(id, this.clock()));
  }
  lastTaskId(): string | undefined {
    return this.list()
      .filter((e) => e.source !== 'completion')
      .sort((a, b) => b.updatedAt - a.updatedAt)[0]?.taskId;
  }
  summary(ids?: readonly string[]) {
    return analyse(this.list(), ids).summary;
  }
  firstSubmissions() {
    // A later retry cannot turn an initial success into evidence of a mistake.
    // If imported tabs disagree about the first episode at the same timestamp,
    // return neither answer rather than guessing their order.
    const first = new Map<string, Episode>();
    const tied = new Set<string>();
    for (const e of this.list()) {
      if (e.source !== 'portal' || !e.checks) continue;
      const key = JSON.stringify([e.taskId, e.version, e.seed]);
      const previous = first.get(key);
      if (!previous || e.openedAt < previous.openedAt) {
        first.set(key, e);
        tied.delete(key);
      } else if (e.openedAt === previous.openedAt) tied.add(key);
    }
    return [...first.entries()]
      .filter(([key]) => !tied.has(key))
      .map(([, e]) => ({
        taskId: e.taskId,
        version: e.version,
        seed: e.seed,
        firstCorrect: e.firstCorrect,
        firstAnswer: e.firstAnswer,
        at: e.openedAt,
      }));
  }
  skillState(ids: readonly string[]) {
    return analyse(this.list(), ids).skill;
  }
  needsPrerequisite(ids: readonly string[]) {
    return analyse(this.list(), ids).needsPrerequisite;
  }
  due(ids?: readonly string[]): string[] {
    return dueIds(this.list(), this.clock(), ids);
  }
  recommend(ids: readonly string[]): string | undefined {
    const list = this.list();
    const seen = new Set(list.map((e) => e.taskId));
    return dueIds(list, this.clock(), ids)[0] ?? ids.find((id) => !seen.has(id)) ?? ids[0];
  }
  exportJSON(): string {
    const data: Backup = { version: 2, migratedV1: true, episodes: this.list() };
    return JSON.stringify(data);
  }
  private replace(episodes: Episode[]) {
    // Commit the full replacement first. All old per-episode keys remain valid
    // until the single head write succeeds; cleanup only touches the old epoch.
    const oldPrefix = this.prefix();
    const head: Head = { version: 2, migratedV1: true, epoch: uuid(), episodes };
    const stored = this.writeHead(head);
    this.adopt(head, stored ? this.rawHead : null);
    if (!stored || !this.storage) return;
    try {
      const keys: string[] = [];
      for (let i = 0; i < this.storage.length; i++) {
        const key = this.storage.key(i);
        if (key?.startsWith(oldPrefix)) keys.push(key);
      }
      keys.forEach((k) => this.storage!.removeItem(k));
    } catch {
      /* Unreferenced keys can remain if browser access is denied. */
    }
  }
  importJSON(text: string) {
    const imported = parseBackup(text);
    this.current = false;
    this.read();
    const merged = new Map(this.entries);
    for (const e of imported.episodes) {
      const prev = merged.get(e.key);
      if (!prev) merged.set(e.key, e);
      else {
        // Same ID with conflicting provenance is not a newer snapshot.
        if (
          prev.taskId !== e.taskId ||
          prev.version !== e.version ||
          prev.seed !== e.seed ||
          prev.source !== e.source ||
          prev.mode !== e.mode ||
          (prev.source !== 'completion' && prev.openedAt !== e.openedAt)
        ) {
          throw new Error('きろくの ID が あいません。');
        }
        if (
          prev.checks &&
          e.checks &&
          (prev.firstCorrect !== e.firstCorrect || prev.firstAnswer !== e.firstAnswer)
        )
          throw new Error('さいしょの こたえが あいません。');
        const newest =
          e.checks > prev.checks || (e.checks === prev.checks && e.updatedAt > prev.updatedAt)
            ? e
            : prev;
        merged.set(e.key, {
          ...newest,
          ...(prev.source === 'completion'
            ? {
                openedAt: Math.min(prev.openedAt, e.openedAt),
                updatedAt: Math.min(prev.updatedAt, e.updatedAt),
              }
            : {}),
          ...(prev.practiceFinished || e.practiceFinished ? { practiceFinished: true } : {}),
          ...(prev.geometry || e.geometry
            ? {
                geometry: Object.fromEntries(
                  [
                    ...new Set([...Object.keys(prev.geometry ?? {}), ...Object.keys(e.geometry ?? {})]),
                  ].map((key) => {
                    const k = key as GeometryKind,
                      a = prev.geometry?.[k],
                      b = e.geometry?.[k];
                    return [
                      k,
                      !a
                        ? b
                        : !b
                          ? a
                          : a.attempts > b.attempts
                            ? a
                            : b.attempts > a.attempts
                              ? b
                              : (newest.geometry?.[k] ?? a),
                    ];
                  })
                ),
              }
            : {}),
          supported: prev.supported || e.supported,
          hintLevel: Math.max(prev.hintLevel, e.hintLevel),
          eligible: prev.eligible && e.eligible,
        });
      }
    }
    this.replace([...merged.values()]);
  }
  reset() {
    this.current = false;
    this.read();
    this.replace([]);
  }
}

export const portalProgress = new PortalProgress();
if (typeof window !== 'undefined') {
  portalProgress.watchChanges(window);
  const pendingRestore = recoverOnLoad();
  if (pendingRestore) await pendingRestore;
}
