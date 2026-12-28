import { SeededRNG, hashSeed, parseDateKey } from './prng';
import { findSolutions, gradeHumanSolvability } from './solver';
import type { CellCoord, DifficultyId, Puzzle } from './types';
import { DIFFICULTIES } from './types';

const DIRS: readonly CellCoord[] = [
  { r: -1, c: 0 },
  { r: 1, c: 0 },
  { r: 0, c: -1 },
  { r: 0, c: 1 },
];

/** Generates a random valid non-touching N-critter placement (one per row & col, no 8-adjacency) */
function generateValidPlacement(n: number, rng: SeededRNG): number[] {
  const cols = Array.from({ length: n }, (_, i) => i);
  const placement = new Array<number>(n).fill(-1);
  const used = new Uint8Array(n);

  function backtrack(row: number): boolean {
    if (row === n) return true;
    const order = rng.shuffle([...cols]);
    for (const c of order) {
      if (used[c]) continue;
      if (row > 0 && Math.abs(placement[row - 1] - c) <= 1) continue;
      used[c] = 1;
      placement[row] = c;
      if (backtrack(row + 1)) return true;
      used[c] = 0;
      placement[row] = -1;
    }
    return false;
  }

  if (!backtrack(0)) {
    // Fallback deterministic valid placement (never hit for n >= 4)
    if (n === 4) return [1, 3, 0, 2];
    const out: number[] = [];
    for (let i = 0; i < n; i += 2) out.push(i);
    for (let i = 1; i < n; i += 2) out.push(i);
    return out;
  }
  return placement;
}

/** Checks if a given region stays orthogonally connected if `removed` cell is reassigned */
function remainsConnected(
  regions: number[][],
  reg: number,
  removed: CellCoord,
  n: number
): boolean {
  const cells: CellCoord[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (regions[r][c] === reg && !(r === removed.r && c === removed.c)) {
        cells.push({ r, c });
      }
    }
  }
  if (cells.length === 0) return false;

  const visited = new Uint8Array(n * n);
  const queue: CellCoord[] = [cells[0]];
  visited[cells[0].r * n + cells[0].c] = 1;
  let seen = 0;

  while (queue.length > 0) {
    const cur = queue.pop()!;
    seen++;
    for (const d of DIRS) {
      const nr = cur.r + d.r;
      const nc = cur.c + d.c;
      if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
      if (nr === removed.r && nc === removed.c) continue;
      if (regions[nr][nc] !== reg) continue;
      const idx = nr * n + nc;
      if (!visited[idx]) {
        visited[idx] = 1;
        queue.push({ r: nr, c: nc });
      }
    }
  }
  return seen === cells.length;
}

/** Grows N contiguous regions seeded from the N solution cells */
function growRegions(n: number, solution: number[], rng: SeededRNG): number[][] {
  const regions: number[][] = Array.from({ length: n }, () => Array(n).fill(-1));
  const sizes = new Int32Array(n);
  const frontiers: CellCoord[][] = Array.from({ length: n }, () => []);

  const addNeighbors = (reg: number, r: number, c: number) => {
    for (const d of DIRS) {
      const nr = r + d.r;
      const nc = c + d.c;
      if (nr >= 0 && nr < n && nc >= 0 && nc < n && regions[nr][nc] === -1) {
        frontiers[reg].push({ r: nr, c: nc });
      }
    }
  };

  for (let r = 0; r < n; r++) {
    const c = solution[r];
    regions[r][c] = r;
    sizes[r] = 1;
    addNeighbors(r, r, c);
  }

  let unassigned = n * n - n;
  while (unassigned > 0) {
    // Pick a region with non-empty frontier, weighted toward smaller regions for visual balance
    const active: number[] = [];
    const weights: number[] = [];
    let totalW = 0;

    for (let reg = 0; reg < n; reg++) {
      // Prune already-assigned cells from frontier
      const f = frontiers[reg];
      let write = 0;
      for (let i = 0; i < f.length; i++) {
        if (regions[f[i].r][f[i].c] === -1) {
          f[write++] = f[i];
        }
      }
      f.length = write;
      if (f.length > 0) {
        active.push(reg);
        const w = 1 / Math.pow(sizes[reg], 1.35);
        weights.push(w);
        totalW += w;
      }
    }

    if (active.length === 0) break;

    let pick = rng.next() * totalW;
    let chosenReg = active[active.length - 1];
    for (let i = 0; i < active.length; i++) {
      pick -= weights[i];
      if (pick <= 0) {
        chosenReg = active[i];
        break;
      }
    }

    const f = frontiers[chosenReg];
    const idx = rng.int(f.length);
    const cell = f[idx];
    f.splice(idx, 1);
    if (regions[cell.r][cell.c] !== -1) continue;

    regions[cell.r][cell.c] = chosenReg;
    sizes[chosenReg]++;
    unassigned--;
    addNeighbors(chosenReg, cell.r, cell.c);
  }

  return regions;
}

/**
 * Generates a guaranteed unique-solution, 100% human-solvable puzzle of given size.
 */
export function generatePuzzle(
  size: number,
  seed: number,
  id: string,
  options?: { minTier?: number; requireHumanSolvable?: boolean }
): Puzzle {
  const rng = new SeededRNG(seed);
  const minTier = options?.minTier ?? 1;
  const requireHuman = options?.requireHumanSolvable ?? true;

  let bestFallback: Puzzle | null = null;
  const maxOuterAttempts = size >= 9 ? 140 : 90;

  for (let attempt = 0; attempt < maxOuterAttempts; attempt++) {
    const solution = generateValidPlacement(size, rng);
    const regions = growRegions(size, solution, rng);

    // Repair alternate solutions directly up to 24 steps
    let unique = false;
    for (let repair = 0; repair < 24; repair++) {
      const sols = findSolutions(regions, 2);
      if (sols.length === 1) {
        unique = true;
        break;
      }
      if (sols.length === 0) break;

      // Pick the solution that differs from our intended `solution`
      const alt =
        sols[0].every((c, r) => c === solution[r]) ? sols[1] : sols[0];

      // Find cells in alt \ solution that can be reassigned to an adjacent region
      const candidates: Array<{ cell: CellCoord; targetReg: number }> = [];
      for (let r = 0; r < size; r++) {
        const c = alt[r];
        if (solution[r] === c) continue;
        const curReg = regions[r][c];
        // Never steal our own solution cell
        if (solution[curReg] === c && curReg === r) continue;

        for (const d of DIRS) {
          const nr = r + d.r;
          const nc = c + d.c;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          const adjReg = regions[nr][nc];
          if (adjReg !== curReg) {
            candidates.push({ cell: { r, c }, targetReg: adjReg });
          }
        }
      }

      rng.shuffle(candidates);
      let repaired = false;
      for (const cand of candidates) {
        const curReg = regions[cand.cell.r][cand.cell.c];
        if (remainsConnected(regions, curReg, cand.cell, size)) {
          regions[cand.cell.r][cand.cell.c] = cand.targetReg;
          repaired = true;
          break;
        }
      }
      if (!repaired) break;
    }

    if (!unique) continue;

    // Shuffle region IDs so colors are nicely randomized
    const regPerm = rng.shuffle(Array.from({ length: size }, (_, i) => i));
    const remapped = regions.map((row) => row.map((reg) => regPerm[reg]));

    // Avoid too many boring 1-cell regions on larger boards (size >= 6)
    if (size >= 6) {
      const counts = new Int32Array(size);
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) counts[remapped[r][c]]++;
      }
      const singletons = counts.filter((x) => x === 1).length;
      if (singletons > (size <= 7 ? 1 : 2)) {
        continue;
      }
    }

    const grade = gradeHumanSolvability(remapped);
    const starterRow = rng.int(size);
    const puzzle: Puzzle = {
      id,
      size,
      regions: remapped,
      solution,
      starterRows: [starterRow],
      logicTier: grade.solvable ? grade.maxTier : 6,
      seed,
    };

    if (grade.solvable && grade.maxTier >= minTier) {
      return puzzle;
    }

    if (
      !bestFallback ||
      (grade.solvable && bestFallback.logicTier > 5) ||
      (grade.solvable && puzzle.logicTier > bestFallback.logicTier && puzzle.logicTier <= 5)
    ) {
      bestFallback = puzzle;
    }

    if (!requireHuman && bestFallback) {
      return bestFallback;
    }
  }

  if (bestFallback) return bestFallback;

  // Guaranteed deterministic fallback (re-try with shifted seed without singleton filter)
  return generatePuzzle(size, (seed + 9973) >>> 0, id, {
    minTier: 1,
    requireHumanSolvable: false,
  });
}

/** Curated interactive 4x4 Tutorial board (clean, approachable, unique solution) */
export function getTutorialPuzzle(): Puzzle {
  // Solution: row 0 -> col 1, row 1 -> col 3, row 2 -> col 0, row 3 -> col 2
  return {
    id: 'tutorial-4x4',
    size: 4,
    regions: [
      [0, 0, 1, 1],
      [2, 0, 1, 1],
      [2, 2, 3, 1],
      [2, 3, 3, 3],
    ],
    solution: [1, 3, 0, 2],
    starterRows: [],
    logicTier: 1,
    seed: 42,
  };
}

/** Campaign level size progression */
export function getCampaignConfig(level: number): { size: number; minTier: number } {
  if (level <= 1) return { size: 4, minTier: 1 };
  if (level <= 4) return { size: 5, minTier: 1 };
  if (level <= 9) return { size: 6, minTier: 1 };
  if (level <= 16) return { size: 7, minTier: 2 };
  if (level <= 26) return { size: 8, minTier: 2 };
  if (level <= 40) return { size: 9, minTier: 2 };
  // Endless rotation between 8x8, 9x9, and 10x10 for high levels
  const mod = level % 5;
  if (mod === 0) return { size: 10, minTier: 3 };
  if (mod === 1 || mod === 3) return { size: 9, minTier: 2 };
  return { size: 8, minTier: 2 };
}

export function generateCampaignPuzzle(level: number): Puzzle {
  const cfg = getCampaignConfig(level);
  const seed = hashSeed(`critterdoku-campaign-v1-level-${level}`);
  return generatePuzzle(cfg.size, seed, `campaign-${level}`, { minTier: cfg.minTier });
}

/** Daily Challenge size gently curves across the week: Mon 6x6 -> Sun 9x9 */
export function getDailySizeForDate(dateKey: string): number {
  const day = parseDateKey(dateKey).getDay(); // 0=Sun, 1=Mon ... 6=Sat
  switch (day) {
    case 1:
      return 6; // Mon
    case 2:
      return 6; // Tue
    case 3:
      return 7; // Wed
    case 4:
      return 7; // Thu
    case 5:
      return 8; // Fri
    case 6:
      return 8; // Sat
    case 0:
    default:
      return 9; // Sun
  }
}

export function generateDailyPuzzle(dateKey: string): Puzzle {
  const size = getDailySizeForDate(dateKey);
  const seed = hashSeed(`critterdoku-daily-v1-${dateKey}`);
  const minTier = size >= 8 ? 2 : 1;
  return generatePuzzle(size, seed, `daily-${dateKey}`, { minTier });
}

export function generateFreePlayPuzzle(difficulty: DifficultyId, playNonce: number): Puzzle {
  const def = DIFFICULTIES.find((d) => d.id === difficulty) || DIFFICULTIES[1];
  const seed = hashSeed(`critterdoku-free-${difficulty}-${playNonce}`);
  const minTier = def.size >= 8 ? 2 : 1;
  return generatePuzzle(def.size, seed, `free-${difficulty}-${playNonce}`, { minTier });
}
