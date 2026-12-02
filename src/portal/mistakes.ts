import { LESSON_TASKS, type Model, type ThemeId } from '../lessons/catalog';
import type { PortalProgress } from '../progress';

const activities = {
  TURN_DIRECTION: { unit: 'P08', label: 'みぎまわりと ひだりまわりを ためそう' },
  MIRROR_CONFUSION: { unit: 'P09', label: 'おった かたちと まわした かたちを くらべよう' },
  REFERENCE_FRAME: { unit: 'P10', label: 'ひとと おなじ むきで、みぎと ひだりを たしかめよう' },
  ANGLE_SCALE: { unit: 'E09', label: 'ぶんどきの どちらの 0° から よむか ためそう' },
  AREA_PERIMETER: { unit: 'E12', label: 'マスの かずと へりの ながさを くらべよう' },
} as const satisfies Record<string, { unit: ThemeId; label: string }>;
export type MistakeCode = keyof typeof activities;
const lessons = new Map(LESSON_TASKS.map((task) => [task.id, task]));
const mod = (n: number, d: number) => ((n % d) + d) % d;
const letter = (index: number) => 'ABCDEFGH'[mod(index, 8)];

/** Only classify a displayed wrong choice with an unambiguous model value.
 * Filler choices sometimes coincide with a modelled error or the answer. */
function matches(choice: string, expected: string, correct: string, alternatives: string[]): boolean {
  return choice === expected && choice !== correct && !alternatives.includes(choice);
}
export function mistakeFor(model: Model, choice: string): MistakeCode | undefined {
  switch (model.kind) {
    case 'turn': {
      if (model.compareShapes) {
        // The shape alternatives are a cyclic ordering of the correct figure,
        // its mirror, and the unmirrored figure rotated a further 90 degrees.
        const index = 'ABC'.indexOf(choice);
        if (choice.length !== 1 || index < 0) return;
        const variant = mod(index + model.start, 3);
        if (variant === 1) return 'MIRROR_CONFUSION';
        if (variant === 2 && mod(2 * model.turn + 90, 360) === 0) return 'TURN_DIRECTION';
      } else {
        const steps = model.turn / 45;
        const end = model.start + steps;
        if (
          matches(choice, letter(model.start - steps), letter(end), [
            letter(model.start),
            letter(end + 2),
            letter(end - 1),
          ])
        )
          return 'TURN_DIRECTION';
      }
      break;
    }
    case 'mirror': {
      const end = 2 * model.axis - model.start;
      if (
        matches(choice, letter(model.start + 4), letter(end), [
          letter(model.start),
          letter(end + 2),
          letter(end - 2),
        ])
      )
        return 'MIRROR_CONFUSION';
      break;
    }
    case 'position': {
      // Face-to-face, the learner's left/right is the opposite of the model's.
      // Side and diagonal poses can put that marker on the forward ray or
      // outside the offered choices; those are too ambiguous to attribute.
      if (model.facing !== 4) break;
      const hand = model.hand === 'right' ? 2 : -2;
      if (
        matches(choice, letter(hand), letter(model.facing + hand), [
          letter(model.facing),
          letter(model.facing + 4),
        ])
      )
        return 'REFERENCE_FRAME';
      break;
    }
    case 'angle': {
      if (model.query !== 'measure') break;
      const d = model.degrees;
      if (
        matches(
          choice,
          180 - d + '°',
          d + '°',
          [d + 5, d - 10, 90, 45].map((n) => n + '°')
        )
      )
        return 'ANGLE_SCALE';
      break;
    }
    case 'area': {
      const whole = model.width * model.height;
      const area = whole - model.cutWidth * model.cutHeight;
      const perimeter = 2 * (model.width + model.height);
      const surface = model.query === 'area';
      const unit = surface ? ' cm²' : ' cm';
      if (
        matches(
          choice,
          (surface ? perimeter : area) + unit,
          (surface ? area : perimeter) + unit,
          [whole, model.width + model.height, area + 1, perimeter + 1].map((n) => n + unit)
        )
      )
        return 'AREA_PERIMETER';
      break;
    }
  }
}

export function suggestedPractice(progress: Pick<PortalProgress, 'firstSubmissions'>) {
  const cases = new Map<MistakeCode, { ids: Set<string>; last: number }>();
  for (const record of progress.firstSubmissions()) {
    const task = lessons.get(record.taskId);
    if (
      !task ||
      task.version !== record.version ||
      record.seed !== '' ||
      record.firstCorrect !== false ||
      !record.firstAnswer
    )
      continue;
    const code = mistakeFor(task.model, record.firstAnswer);
    if (!code) continue;
    const group = cases.get(code) ?? { ids: new Set<string>(), last: 0 };
    group.ids.add(task.id);
    group.last = Math.max(group.last, record.at);
    cases.set(code, group);
  }
  const recent = [...cases].filter(([, g]) => g.ids.size >= 2).sort((a, b) => b[1].last - a[1].last)[0];
  if (recent) return { ...activities[recent[0]], code: recent[0], count: recent[1].ids.size };
}
