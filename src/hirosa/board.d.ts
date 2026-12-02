import type { Silhouette } from './catalog';
import type { Board, Spot } from './logic';
export interface BoardOptions {
  boardElement: HTMLElement;
  trayElement: HTMLElement;
  demoButton: HTMLButtonElement;
  silhouette: Silhouette;
  rng: () => number;
  onPlace: (spot: Spot, remaining: number) => void;
  onComplete: (board: Board) => void;
  onSupport: () => void;
  onCursor: (row: number, col: number) => void;
  onReject: (spot: Spot) => void;
}
export function mountBoard(options: BoardOptions): () => void;
