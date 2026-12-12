/** Read-only view of the existing standalone R01 course journal.
 * Never writes, migrates, resets, or awards learning credit.
 * Contract: public/r01-course/index.html (v1 observations and reset generation).
 */
export const COURSE_PREFIX = 'manabitane:katachi:r01-course:v1:attempt:';
export const COURSE_RESET = 'manabitane:katachi:r01-course:v1:reset';
export const COURSE_SEEDS: Readonly<Record<string, readonly number[]>> = {"points":[7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30],"lines":[44,45,46,47,48,49,50,52,54,56,58,59,60,62,64,65,66,68,70,71,74,76,80,82],"compose":[18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41],"left-right":[7,8,9,16],"rotate":[11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26],"transform":[19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34],"mirror":[8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23],"fold-one":[11,12,13,14,16,17,18,19,24,25,26,27,32,33,34,35,40,41,42,43,48,49,50,51],"fold-two":[12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35],"total":[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"hidden":[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"front":[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"right":[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"top":[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"net":[17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40]};
export const TOPIC_STEPS: Readonly<Record<string, readonly string[]>> = {"lines":["points","lines"],"left-right":["left-right"],"compose":["compose"],"rotate":["rotate","transform"],"mirror":["mirror"],"fold":["fold-one","fold-two"],"blocks":["total","hidden","front","right","top"],"net":["net"]};
export const STEP_NAMES: Readonly<Record<string, string>> = {"points":"てんを うつす","lines":"せんを つなぐ","compose":"かたちを つくる","left-right":"みぎ・ひだり","rotate":"くるっと まわす","transform":"かいてんと はんてん","mirror":"かがみの かたち","fold-one":"1かい おって ひらく","fold-two":"2かい おって ひらく","total":"つみきの ぜんぶの かず","hidden":"かくれた つみき","front":"しょうめんから みる","right":"みぎがわから みる","top":"うえから みる","net":"はこの むかいの めん"};
const FLAGS = ['hint','support','wrong','reveal','complete'] as const;
type Flags = Record<typeof FLAGS[number], boolean>;
type Observation = Flags & { id: string; step: string; seed: number; started: number; updated: number };
type Reader = Pick<Storage, 'length' | 'key' | 'getItem'>;
type Result = 'direct' | 'supported' | 'observed' | 'retry' | 'help-only';
const LABELS: Record<Result, string> = {
  direct: 'ついかの ヒントなしで できた',
  supported: 'てがかり・やりなおしで できた',
  observed: 'こたえを みた',
  retry: 'みなおしちゅう',
  'help-only': 'てがかりを みた',
};
const timeOK = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 8640000000000000;
function outcome(v: Flags): Result | undefined {
  return v.reveal ? 'observed' : v.complete ? (v.hint || v.support || v.wrong ? 'supported' : 'direct') : v.wrong ? 'retry' : v.hint || v.support ? 'help-only' : undefined;
}
function decode(raw: unknown, key: string, epoch: string): Observation | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
  const v = raw as Record<string, unknown>;
  if ((typeof v.epoch === 'string' ? v.epoch : 'initial') !== epoch ||
      v.version !== 1 || typeof v.id !== 'string' || !/^[A-Za-z0-9_-]{8,96}$/.test(v.id) ||
      key !== COURSE_PREFIX + v.id || typeof v.step !== 'string' || !Object.hasOwn(COURSE_SEEDS,v.step) ||
      typeof v.seed !== 'number' || !Number.isSafeInteger(v.seed) || !COURSE_SEEDS[v.step].includes(v.seed) ||
      !timeOK(v.started) || !timeOK(v.updated) || v.updated < v.started ||
      !FLAGS.every(k => typeof v[k] === 'boolean')) return;
  const flags = Object.fromEntries(FLAGS.map(k => [k,v[k]])) as Flags;
  if (!outcome(flags)) return;
  return { id: v.id, step: v.step, seed: v.seed, started: v.started, updated: v.updated, ...flags };
}
export type TopicHistory = { step: string; title: string; result: Result; label: string };
/** Only saved current-generation observations, with the course's ordering rule.
 * A storage failure or concurrent reset hides the view instead of showing stale data.
 */
export function readCourseHistory(storage: Reader): { topics: Map<string, TopicHistory>; steps: Map<string, TopicHistory> } {
  const result = { topics: new Map<string, TopicHistory>(), steps: new Map<string, TopicHistory>() };
  try {
    const epoch = storage.getItem(COURSE_RESET) ?? 'initial';
    const latest = new Map<string, Observation>(), latestStep = new Map<string, Observation>();
    const keepLatest = (map: Map<string, Observation>, key: string, row: Observation) => {
      const old = map.get(key);
      if (!old || (row.started - old.started || row.updated - old.updated || row.id.localeCompare(old.id)) > 0) map.set(key,row);
    };
    const topicFor = new Map(Object.entries(TOPIC_STEPS).flatMap(([topic,steps]) => steps.map(step => [step,topic] as const)));
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(COURSE_PREFIX)) continue;
      let row: Observation | undefined;
      const encoded = storage.getItem(key);
      try { row = decode(JSON.parse(encoded ?? 'null'),key,epoch); } catch { continue; }
      if (!row) continue;
      const topic = topicFor.get(row.step);
      if (!topic) continue;
      keepLatest(latest,topic,row);
      keepLatest(latestStep,row.step,row);
    }
    if ((storage.getItem(COURSE_RESET) ?? 'initial') !== epoch) return result;
    for (const [rows, target] of [[latest,result.topics],[latestStep,result.steps]] as const) {
      for (const [key,row] of rows) {
        const state = outcome(row)!;
        target.set(key,{step:row.step,title:STEP_NAMES[row.step],result:state,label:LABELS[state]});
      }
    }
  } catch { return { topics: new Map(), steps: new Map() }; }
  return result;
}
export function readTopicHistory(storage: Reader): Map<string, TopicHistory> {
  return readCourseHistory(storage).topics;
}
/** Update small text slots only: never remount the hero or change focus/scroll. */
export function refreshTopicHistory(host: HTMLElement) {
  const slots = host.querySelectorAll<HTMLElement>('[data-r01-topic-history], [data-r01-step-history]');
  if (!slots.length) return;
  let history: ReturnType<typeof readCourseHistory> = { topics: new Map(), steps: new Map() };
  try { history = readCourseHistory(window.localStorage); } catch { /* optional local storage */ }
  for (const slot of slots) {
    const step = slot.dataset.r01StepHistory;
    const row = step ? history.steps.get(step) : history.topics.get(slot.dataset.r01TopicHistory ?? '');
    slot.hidden = !row;
    if (row) {
      slot.dataset.result = row.result;
      slot.textContent = step ? 'まえ：' + row.label : 'まえの れんしゅう：' + row.title + ' ／ ' + row.label;
    } else {
      delete slot.dataset.result;
      slot.textContent = '';
    }
  }
}
