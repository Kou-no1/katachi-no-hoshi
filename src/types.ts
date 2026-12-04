export type LabId = 'preschool' | 'puzzle' | 'blocks' | 'box' | 'transform' | 'reconstruction' | 'solids';

export interface GameContext {
  initialTaskId?: string;
  daily?: boolean;
  onTaskOpen?: (id: string) => void;
  onTaskSupport?: (id: string, hintLevel?: number) => void;
  onTaskCheck?: (id: string, correct: boolean, support: boolean, answer: string, hintLevel?: number) => void;
  reducedMotion: boolean;
  onComplete: (id: string, label: string) => void;
  onNarrate?: (text: string) => void;
  onRead?: (text: string) => void;
  getCompleted?: () => Record<string,string>;
}

export type MountLab = (container: HTMLElement, context: GameContext) => () => void;
