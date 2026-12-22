export type LabId = 'preschool' | 'puzzle' | 'blocks' | 'box' | 'transform' | 'reconstruction' | 'solids';

export interface GameContext {
  initialTaskId?: string;
  startAtCheck?: boolean;
  initialSeed?: string;
  practice?: {
    open(id:string, seed:string, level:'basic'|'applied'|'transfer'):void;
    support(id:string, level:number):void;
    answer(id:string, correct:boolean, supported:false, answer:string):void;
  };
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
