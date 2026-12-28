import type { CellCoord } from './types';

/**
 * Counts up to `limit` valid solutions for a Star Battle / Queens board.
 * Uses MRV (most constrained region first) backtracking for sub-millisecond performance up to 10x10.
 */
export function findSolutions(regions: number[][], limit = 2): number[][] {
  const n = regions.length;
  const regionCells: CellCoord[][] = Array.from({ length: n }, () => []);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      regionCells[regions[r][c]].push({ r, c });
    }
  }

  const solutions: number[][] = [];
  const rowUsed = new Uint8Array(n);
  const colUsed = new Uint8Array(n);
  const regUsed = new Uint8Array(n);
  const placement = new Int8Array(n).fill(-1); // placement[r] = c
  const board = Array.from({ length: n }, () => new Uint8Array(n));

  function canPlace(r: number, c: number): boolean {
    if (rowUsed[r] || colUsed[c]) return false;
    for (let dr = -1; dr <= 1; dr++) {
      const nr = r + dr;
      if (nr < 0 || nr >= n) continue;
      for (let dc = -1; dc <= 1; dc++) {
        const nc = c + dc;
        if (nc < 0 || nc >= n) continue;
        if (board[nr][nc]) return false;
      }
    }
    return true;
  }

  function dfs(placedCount: number): void {
    if (solutions.length >= limit) return;
    if (placedCount === n) {
      solutions.push(Array.from(placement));
      return;
    }

    // Pick unplaced region with fewest currently legal cells (MRV)
    let bestReg = -1;
    let bestCount = Infinity;
    for (let reg = 0; reg < n; reg++) {
      if (regUsed[reg]) continue;
      let count = 0;
      const cells = regionCells[reg];
      for (let i = 0; i < cells.length; i++) {
        const { r, c } = cells[i];
        if (canPlace(r, c)) count++;
      }
      if (count === 0) return; // dead end
      if (count < bestCount) {
        bestCount = count;
        bestReg = reg;
        if (count === 1) break;
      }
    }

    if (bestReg === -1) return;
    regUsed[bestReg] = 1;
    const cells = regionCells[bestReg];
    for (let i = 0; i < cells.length; i++) {
      const { r, c } = cells[i];
      if (!canPlace(r, c)) continue;
      rowUsed[r] = 1;
      colUsed[c] = 1;
      placement[r] = c;
      board[r][c] = 1;

      dfs(placedCount + 1);

      board[r][c] = 0;
      placement[r] = -1;
      colUsed[c] = 0;
      rowUsed[r] = 0;
      if (solutions.length >= limit) break;
    }
    regUsed[bestReg] = 0;
  }

  dfs(0);
  return solutions;
}

export interface HumanSolveGrade {
  solvable: boolean;
  maxTier: number;
  advancedSteps: number;
}

/**
 * Checks whether a board can be solved purely by human-deducible logic rules (tiers 1..5),
 * returning the maximum logical tier needed.
 */
export function gradeHumanSolvability(regions: number[][]): HumanSolveGrade {
  const n = regions.length;
  // possible[r][c]: true if cell is still open (not eliminated and not placed)
  const possible: boolean[][] = Array.from({ length: n }, () => Array(n).fill(true));
  const placedRow = new Int8Array(n).fill(-1);
  const placedCol = new Uint8Array(n);
  const placedReg = new Uint8Array(n);
  let placedCount = 0;
  let maxTier = 1;
  let advancedSteps = 0;

  const regionCells: CellCoord[][] = Array.from({ length: n }, () => []);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      regionCells[regions[r][c]].push({ r, c });
    }
  }

  function placeCritter(r: number, c: number): void {
    const reg = regions[r][c];
    placedRow[r] = c;
    placedCol[c] = 1;
    placedReg[reg] = 1;
    placedCount++;
    for (let i = 0; i < n; i++) {
      possible[r][i] = false;
      possible[i][c] = false;
    }
    for (const cell of regionCells[reg]) {
      possible[cell.r][cell.c] = false;
    }
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
          possible[nr][nc] = false;
        }
      }
    }
  }

  function getOpenInRegion(reg: number): CellCoord[] {
    const out: CellCoord[] = [];
    for (const cell of regionCells[reg]) {
      if (possible[cell.r][cell.c]) out.push(cell);
    }
    return out;
  }

  function getOpenInRow(r: number): CellCoord[] {
    const out: CellCoord[] = [];
    for (let c = 0; c < n; c++) {
      if (possible[r][c]) out.push({ r, c });
    }
    return out;
  }

  function getOpenInCol(c: number): CellCoord[] {
    const out: CellCoord[] = [];
    for (let r = 0; r < n; r++) {
      if (possible[r][c]) out.push({ r, c });
    }
    return out;
  }

  function isBlockedBy(a: CellCoord, b: CellCoord): boolean {
    if (a.r === b.r || a.c === b.c) return true;
    if (regions[a.r][a.c] === regions[b.r][b.c]) return true;
    return Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1;
  }

  while (placedCount < n) {
    let progressed = false;

    // Tier 1: Naked Single (only 1 open spot in a region, row, or col)
    for (let reg = 0; reg < n; reg++) {
      if (placedReg[reg]) continue;
      const open = getOpenInRegion(reg);
      if (open.length === 0) return { solvable: false, maxTier: 99, advancedSteps };
      if (open.length === 1) {
        placeCritter(open[0].r, open[0].c);
        progressed = true;
        break;
      }
    }
    if (progressed) continue;

    for (let r = 0; r < n; r++) {
      if (placedRow[r] !== -1) continue;
      const open = getOpenInRow(r);
      if (open.length === 0) return { solvable: false, maxTier: 99, advancedSteps };
      if (open.length === 1) {
        placeCritter(open[0].r, open[0].c);
        progressed = true;
        break;
      }
    }
    if (progressed) continue;

    for (let c = 0; c < n; c++) {
      if (placedCol[c]) continue;
      const open = getOpenInCol(c);
      if (open.length === 0) return { solvable: false, maxTier: 99, advancedSteps };
      if (open.length === 1) {
        placeCritter(open[0].r, open[0].c);
        progressed = true;
        break;
      }
    }
    if (progressed) continue;

    // Tier 2: Line-Region Lock
    for (let reg = 0; reg < n; reg++) {
      if (placedReg[reg]) continue;
      const open = getOpenInRegion(reg);
      const firstR = open[0].r;
      if (open.every((p) => p.r === firstR)) {
        let removed = false;
        for (let c = 0; c < n; c++) {
          if (possible[firstR][c] && regions[firstR][c] !== reg) {
            possible[firstR][c] = false;
            removed = true;
          }
        }
        if (removed) {
          maxTier = Math.max(maxTier, 2);
          advancedSteps++;
          progressed = true;
          break;
        }
      }
      const firstC = open[0].c;
      if (open.every((p) => p.c === firstC)) {
        let removed = false;
        for (let r = 0; r < n; r++) {
          if (possible[r][firstC] && regions[r][firstC] !== reg) {
            possible[r][firstC] = false;
            removed = true;
          }
        }
        if (removed) {
          maxTier = Math.max(maxTier, 2);
          advancedSteps++;
          progressed = true;
          break;
        }
      }
    }
    if (progressed) continue;

    // Converse Line-Region Lock (row/col entirely within 1 region)
    for (let r = 0; r < n; r++) {
      if (placedRow[r] !== -1) continue;
      const open = getOpenInRow(r);
      const reg = regions[open[0].r][open[0].c];
      if (open.every((p) => regions[p.r][p.c] === reg)) {
        let removed = false;
        for (const cell of regionCells[reg]) {
          if (possible[cell.r][cell.c] && cell.r !== r) {
            possible[cell.r][cell.c] = false;
            removed = true;
          }
        }
        if (removed) {
          maxTier = Math.max(maxTier, 2);
          advancedSteps++;
          progressed = true;
          break;
        }
      }
    }
    if (progressed) continue;

    for (let c = 0; c < n; c++) {
      if (placedCol[c]) continue;
      const open = getOpenInCol(c);
      const reg = regions[open[0].r][open[0].c];
      if (open.every((p) => regions[p.r][p.c] === reg)) {
        let removed = false;
        for (const cell of regionCells[reg]) {
          if (possible[cell.r][cell.c] && cell.c !== c) {
            possible[cell.r][cell.c] = false;
            removed = true;
          }
        }
        if (removed) {
          maxTier = Math.max(maxTier, 2);
          advancedSteps++;
          progressed = true;
          break;
        }
      }
    }
    if (progressed) continue;

    // Tier 3: Neighbor Squeeze (every candidate in a group blocks an outside cell)
    const groups: CellCoord[][] = [];
    for (let reg = 0; reg < n; reg++) if (!placedReg[reg]) groups.push(getOpenInRegion(reg));
    for (let r = 0; r < n; r++) if (placedRow[r] === -1) groups.push(getOpenInRow(r));
    for (let c = 0; c < n; c++) if (!placedCol[c]) groups.push(getOpenInCol(c));

    for (const grp of groups) {
      if (grp.length < 2 || grp.length > 5) continue;
      // Check bounding box +/- 1 of first cell
      const p0 = grp[0];
      let removed = false;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = p0.r + dr;
          const nc = p0.c + dc;
          if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
          if (!possible[nr][nc]) continue;
          if (grp.some((g) => g.r === nr && g.c === nc)) continue;
          const cand = { r: nr, c: nc };
          if (grp.every((g) => isBlockedBy(g, cand))) {
            possible[nr][nc] = false;
            removed = true;
          }
        }
      }
      if (removed) {
        maxTier = Math.max(maxTier, 3);
        advancedSteps++;
        progressed = true;
        break;
      }
    }
    if (progressed) continue;

    // Tier 4: Region Subset Lock (k regions inside k rows or k cols, k = 2..3)
    const unplacedRegs: number[] = [];
    for (let reg = 0; reg < n; reg++) if (!placedReg[reg]) unplacedRegs.push(reg);

    const regRows = new Map<number, number>();
    const regCols = new Map<number, number>();
    for (const reg of unplacedRegs) {
      let rm = 0;
      let cm = 0;
      for (const p of getOpenInRegion(reg)) {
        rm |= 1 << p.r;
        cm |= 1 << p.c;
      }
      regRows.set(reg, rm);
      regCols.set(reg, cm);
    }

    const popcount = (x: number): number => {
      let c = 0;
      let v = x;
      while (v) {
        v &= v - 1;
        c++;
      }
      return c;
    };

    outerSubset: for (let k = 2; k <= 3 && k < unplacedRegs.length; k++) {
      // Enumerate combinations of size k
      const combo: number[] = [];
      const searchCombo = (start: number, rowMask: number, colMask: number): boolean => {
        if (combo.length === k) {
          if (popcount(rowMask) === k) {
            let removed = false;
            const comboSet = new Set(combo);
            for (let r = 0; r < n; r++) {
              if (!((rowMask >> r) & 1)) continue;
              for (let c = 0; c < n; c++) {
                if (possible[r][c] && !comboSet.has(regions[r][c])) {
                  possible[r][c] = false;
                  removed = true;
                }
              }
            }
            if (removed) return true;
          }
          if (popcount(colMask) === k) {
            let removed = false;
            const comboSet = new Set(combo);
            for (let c = 0; c < n; c++) {
              if (!((colMask >> c) & 1)) continue;
              for (let r = 0; r < n; r++) {
                if (possible[r][c] && !comboSet.has(regions[r][c])) {
                  possible[r][c] = false;
                  removed = true;
                }
              }
            }
            if (removed) return true;
          }
          return false;
        }
        for (let i = start; i <= unplacedRegs.length - (k - combo.length); i++) {
          const reg = unplacedRegs[i];
          const nextR = rowMask | (regRows.get(reg) || 0);
          const nextC = colMask | (regCols.get(reg) || 0);
          if (popcount(nextR) > k && popcount(nextC) > k) continue;
          combo.push(reg);
          if (searchCombo(i + 1, nextR, nextC)) return true;
          combo.pop();
        }
        return false;
      };

      if (searchCombo(0, 0, 0)) {
        maxTier = Math.max(maxTier, 4);
        advancedSteps++;
        progressed = true;
        break outerSubset;
      }
    }
    if (progressed) continue;

    // Tier 5: 1-step Contradiction Lookahead
    outerLookahead: for (let r = 0; r < n; r++) {
      if (placedRow[r] !== -1) continue;
      for (let c = 0; c < n; c++) {
        if (!possible[r][c]) continue;
        const reg = regions[r][c];
        // Test if placing (r, c) wipes out all open spots in some other region, row, or col
        let wipesOut = false;
        for (let otherReg = 0; otherReg < n && !wipesOut; otherReg++) {
          if (placedReg[otherReg] || otherReg === reg) continue;
          let hasSurvivor = false;
          for (const p of regionCells[otherReg]) {
            if (!possible[p.r][p.c]) continue;
            if (!isBlockedBy({ r, c }, p)) {
              hasSurvivor = true;
              break;
            }
          }
          if (!hasSurvivor) wipesOut = true;
        }
        for (let otherR = 0; otherR < n && !wipesOut; otherR++) {
          if (placedRow[otherR] !== -1 || otherR === r) continue;
          let hasSurvivor = false;
          for (let cc = 0; cc < n; cc++) {
            if (!possible[otherR][cc]) continue;
            if (!isBlockedBy({ r, c }, { r: otherR, c: cc })) {
              hasSurvivor = true;
              break;
            }
          }
          if (!hasSurvivor) wipesOut = true;
        }
        for (let otherC = 0; otherC < n && !wipesOut; otherC++) {
          if (placedCol[otherC] || otherC === c) continue;
          let hasSurvivor = false;
          for (let rr = 0; rr < n; rr++) {
            if (!possible[rr][otherC]) continue;
            if (!isBlockedBy({ r, c }, { r: rr, c: otherC })) {
              hasSurvivor = true;
              break;
            }
          }
          if (!hasSurvivor) wipesOut = true;
        }

        if (wipesOut) {
          possible[r][c] = false;
          maxTier = Math.max(maxTier, 5);
          advancedSteps++;
          progressed = true;
          break outerLookahead;
        }
      }
    }

    if (!progressed) {
      return { solvable: false, maxTier: 99, advancedSteps };
    }
  }

  return { solvable: true, maxTier, advancedSteps };
}
