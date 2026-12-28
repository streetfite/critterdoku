export interface CellCoord {
  r: number;
  c: number;
}

export type CellState = 'empty' | 'x' | 'critter';

export type GameMode = 'campaign' | 'daily' | 'freeplay' | 'tutorial';

export type DifficultyId = 'cozy' | 'classic' | 'clever' | 'tricky' | 'master' | 'grand';

export interface Puzzle {
  id: string;
  size: number;
  /** regions[r][c] is the 0..size-1 region index */
  regions: number[][];
  /** solution[r] = c (the column of the critter in row r) */
  solution: number[];
  /** Optional pre-placed critter rows (controlled by Settings toggle) */
  starterRows: number[];
  /** Human-logic tier required to solve (1=direct/single, 2=line-lock, 3=squeeze, 4=subset, 5=lookahead) */
  logicTier: number;
  seed: number;
}

export type HintKind =
  | 'wrong_x'
  | 'direct_elim'
  | 'last_spot'
  | 'line_region_lock'
  | 'neighbor_squeeze'
  | 'subset_lock'
  | 'contradiction';

export interface TeachingHint {
  kind: HintKind;
  title: string;
  explanation: string;
  /** Premise cells to highlight warmly (e.g. the critter or patch causing the deduction) */
  focusCells: CellCoord[];
  /** Cells to cross out (or clear if kind === 'wrong_x') */
  actionCells: CellCoord[];
  /** If set, the single cell where the player should double-tap to place a critter */
  targetCell?: CellCoord;
  /** Button label if an action is offered (e.g., "Cross them out" or "Clear this X") */
  actionLabel?: string;
}

export interface RegionColorInfo {
  name: string;
  fill: string;
  border: string;
  pattern: number;
}

export const REGION_PALETTE: RegionColorInfo[] = [
  { name: 'coral', fill: '#F3A28E', border: '#D47B66', pattern: 0 },
  { name: 'teal', fill: '#8CCAC4', border: '#5BA39C', pattern: 1 },
  { name: 'honey', fill: '#F5CA78', border: '#D4A148', pattern: 2 },
  { name: 'lavender', fill: '#BFAEE0', border: '#937EC0', pattern: 3 },
  { name: 'sage', fill: '#A8CF98', border: '#7AA66A', pattern: 4 },
  { name: 'sky', fill: '#94C4EA', border: '#6199C7', pattern: 5 },
  { name: 'peach', fill: '#F5B999', border: '#D4906D', pattern: 6 },
  { name: 'berry', fill: '#E4A3C1', border: '#BD7497', pattern: 7 },
  { name: 'sand', fill: '#DFCFA8', border: '#B6A274', pattern: 8 },
  { name: 'mint', fill: '#A7DEC3', border: '#6FB594', pattern: 9 },
];

export const DIFFICULTIES: Array<{
  id: DifficultyId;
  label: string;
  size: number;
  basePerCritter: number;
  clearBonus: number;
  description: string;
}> = [
  { id: 'cozy', label: 'Cozy', size: 5, basePerCritter: 100, clearBonus: 350, description: '5×5 · Gentle warm-up' },
  { id: 'classic', label: 'Classic', size: 6, basePerCritter: 120, clearBonus: 450, description: '6×6 · Relaxed deduction' },
  { id: 'clever', label: 'Clever', size: 7, basePerCritter: 140, clearBonus: 550, description: '7×7 · Smart patterns' },
  { id: 'tricky', label: 'Tricky', size: 8, basePerCritter: 165, clearBonus: 700, description: '8×8 · Deep logic' },
  { id: 'master', label: 'Master', size: 9, basePerCritter: 190, clearBonus: 850, description: '9×9 · Serious challenge' },
  { id: 'grand', label: 'Grand', size: 10, basePerCritter: 220, clearBonus: 1050, description: '10×10 · Ultimate grid' },
];
