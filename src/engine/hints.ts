import type { CellCoord, CellState, Puzzle, TeachingHint } from './types';
import { REGION_PALETTE } from './types';

function regionName(reg: number): string {
  return REGION_PALETTE[reg % REGION_PALETTE.length].name;
}

function isBlockedBy(
  a: CellCoord,
  b: CellCoord,
  regions: number[][]
): boolean {
  if (a.r === b.r || a.c === b.c) return true;
  if (regions[a.r][a.c] === regions[b.r][b.c]) return true;
  return Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1;
}

/**
 * Inspects the player's current board state and finds the clearest human-logic next step.
 * Never blindly drops a solution critter onto the board — teaches *why* the deduction works!
 */
export function computeTeachingHint(
  puzzle: Puzzle,
  board: CellState[][],
  critterSingular: string
): TeachingHint | null {
  const n = puzzle.size;
  const { regions, solution } = puzzle;

  // Build region lookup
  const regionCells: CellCoord[][] = Array.from({ length: n }, () => []);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      regionCells[regions[r][c]].push({ r, c });
    }
  }

  // Track placed critters
  const placedCritters: CellCoord[] = [];
  const placedRow = new Uint8Array(n);
  const placedCol = new Uint8Array(n);
  const placedReg = new Uint8Array(n);

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (board[r][c] === 'critter') {
        placedCritters.push({ r, c });
        placedRow[r] = 1;
        placedCol[c] = 1;
        placedReg[regions[r][c]] = 1;
      }
    }
  }

  if (placedCritters.length >= n) return null; // Already solved!

  // 0. Mistaken X Safety Check: did the player cross out a true solution cell?
  for (let r = 0; r < n; r++) {
    const c = solution[r];
    if (board[r][c] === 'x') {
      return {
        kind: 'wrong_x',
        title: 'Watch out for this X!',
        explanation: `Your X in Row ${r + 1}, Column ${c + 1} is blocking a spot where a ${critterSingular} actually needs to live. Clear it to open the board back up.`,
        focusCells: [{ r, c }],
        actionCells: [{ r, c }],
        actionLabel: 'Clear this X',
      };
    }
  }

  // 1. Direct Elimination: an already-placed critter still has unmarked empty cells it rules out
  for (const crit of placedCritters) {
    const ruledOut: CellCoord[] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (board[r][c] !== 'empty') continue;
        if (isBlockedBy(crit, { r, c }, regions)) {
          ruledOut.push({ r, c });
        }
      }
    }
    if (ruledOut.length > 0) {
      return {
        kind: 'direct_elim',
        title: 'Rule out blocked squares',
        explanation: `This ${critterSingular} already claims Row ${crit.r + 1}, Column ${crit.c + 1}, the ${regionName(regions[crit.r][crit.c])} patch, and its touching corners — so these squares can all be crossed out.`,
        focusCells: [crit],
        actionCells: ruledOut,
        actionLabel: 'Cross them out',
      };
    }
  }

  // Helper: open (empty) cells right now
  const openInReg = (reg: number): CellCoord[] =>
    regionCells[reg].filter((p) => board[p.r][p.c] === 'empty');
  const openInRow = (r: number): CellCoord[] => {
    const out: CellCoord[] = [];
    for (let c = 0; c < n; c++) if (board[r][c] === 'empty') out.push({ r, c });
    return out;
  };
  const openInCol = (c: number): CellCoord[] => {
    const out: CellCoord[] = [];
    for (let r = 0; r < n; r++) if (board[r][c] === 'empty') out.push({ r, c });
    return out;
  };

  // 2. Last Safe Spot (Naked Single) — check regions first (most visual), then rows, then cols
  for (let reg = 0; reg < n; reg++) {
    if (placedReg[reg]) continue;
    const open = openInReg(reg);
    if (open.length === 1) {
      return {
        kind: 'last_spot',
        title: 'Only one spot left!',
        explanation: `The ${regionName(reg)} patch has only one open square remaining — so its ${critterSingular} must go right here! Double-tap it to place.`,
        focusCells: regionCells[reg],
        actionCells: [],
        targetCell: open[0],
      };
    }
  }

  for (let r = 0; r < n; r++) {
    if (placedRow[r]) continue;
    const open = openInRow(r);
    if (open.length === 1) {
      return {
        kind: 'last_spot',
        title: 'Only one spot left!',
        explanation: `Row ${r + 1} has only one open square left — double-tap the highlighted square to place its ${critterSingular}!`,
        focusCells: Array.from({ length: n }, (_, c) => ({ r, c })),
        actionCells: [],
        targetCell: open[0],
      };
    }
  }

  for (let c = 0; c < n; c++) {
    if (placedCol[c]) continue;
    const open = openInCol(c);
    if (open.length === 1) {
      return {
        kind: 'last_spot',
        title: 'Only one spot left!',
        explanation: `Column ${c + 1} has only one open square left — double-tap the highlighted square to place its ${critterSingular}!`,
        focusCells: Array.from({ length: n }, (_, r) => ({ r, c })),
        actionCells: [],
        targetCell: open[0],
      };
    }
  }

  // 3. Line-Region Lock
  for (let reg = 0; reg < n; reg++) {
    if (placedReg[reg]) continue;
    const open = openInReg(reg);
    if (open.length === 0) continue;

    const firstR = open[0].r;
    if (open.every((p) => p.r === firstR)) {
      const elim = openInRow(firstR).filter((p) => regions[p.r][p.c] !== reg);
      if (elim.length > 0) {
        return {
          kind: 'line_region_lock',
          title: 'Row & patch lock',
          explanation: `Every remaining spot in the ${regionName(reg)} patch sits in Row ${firstR + 1}. Since that patch needs a ${critterSingular}, Row ${firstR + 1} is claimed — you can cross out the rest of Row ${firstR + 1}.`,
          focusCells: open,
          actionCells: elim,
          actionLabel: 'Cross them out',
        };
      }
    }

    const firstC = open[0].c;
    if (open.every((p) => p.c === firstC)) {
      const elim = openInCol(firstC).filter((p) => regions[p.r][p.c] !== reg);
      if (elim.length > 0) {
        return {
          kind: 'line_region_lock',
          title: 'Column & patch lock',
          explanation: `Every remaining spot in the ${regionName(reg)} patch sits in Column ${firstC + 1}. That claims Column ${firstC + 1}, so the rest of the column can be crossed out.`,
          focusCells: open,
          actionCells: elim,
          actionLabel: 'Cross them out',
        };
      }
    }
  }

  // Converse: Row/Col entirely inside one patch
  for (let r = 0; r < n; r++) {
    if (placedRow[r]) continue;
    const open = openInRow(r);
    if (open.length === 0) continue;
    const reg = regions[open[0].r][open[0].c];
    if (open.every((p) => regions[p.r][p.c] === reg)) {
      const elim = openInReg(reg).filter((p) => p.r !== r);
      if (elim.length > 0) {
        return {
          kind: 'line_region_lock',
          title: 'Row claims this patch',
          explanation: `Row ${r + 1}'s ${critterSingular} must live inside the ${regionName(reg)} patch — so all other squares of the ${regionName(reg)} patch can be crossed out.`,
          focusCells: open,
          actionCells: elim,
          actionLabel: 'Cross them out',
        };
      }
    }
  }

  for (let c = 0; c < n; c++) {
    if (placedCol[c]) continue;
    const open = openInCol(c);
    if (open.length === 0) continue;
    const reg = regions[open[0].r][open[0].c];
    if (open.every((p) => regions[p.r][p.c] === reg)) {
      const elim = openInReg(reg).filter((p) => p.c !== c);
      if (elim.length > 0) {
        return {
          kind: 'line_region_lock',
          title: 'Column claims this patch',
          explanation: `Column ${c + 1}'s ${critterSingular} must live inside the ${regionName(reg)} patch — so the rest of the ${regionName(reg)} patch can be crossed out.`,
          focusCells: open,
          actionCells: elim,
          actionLabel: 'Cross them out',
        };
      }
    }
  }

  // 4. Neighbor Squeeze: every candidate in a patch/row/col touches the same outside empty square(s)
  const namedGroups: Array<{ label: string; cells: CellCoord[] }> = [];
  for (let reg = 0; reg < n; reg++) {
    if (!placedReg[reg]) {
      namedGroups.push({ label: `the ${regionName(reg)} patch`, cells: openInReg(reg) });
    }
  }
  for (let r = 0; r < n; r++) {
    if (!placedRow[r]) namedGroups.push({ label: `Row ${r + 1}`, cells: openInRow(r) });
  }
  for (let c = 0; c < n; c++) {
    if (!placedCol[c]) namedGroups.push({ label: `Column ${c + 1}`, cells: openInCol(c) });
  }

  for (const grp of namedGroups) {
    if (grp.cells.length < 2 || grp.cells.length > 5) continue;
    const squeezed: CellCoord[] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (board[r][c] !== 'empty') continue;
        if (grp.cells.some((g) => g.r === r && g.c === c)) continue;
        if (grp.cells.every((g) => isBlockedBy(g, { r, c }, regions))) {
          squeezed.push({ r, c });
        }
      }
    }
    if (squeezed.length > 0) {
      return {
        kind: 'neighbor_squeeze',
        title: 'No-touching squeeze',
        explanation: `No matter where ${grp.label} puts its ${critterSingular}, it will always block ${squeezed.length === 1 ? 'this square' : 'these squares'} — so you can safely cross ${squeezed.length === 1 ? 'it' : 'them'} out!`,
        focusCells: grp.cells,
        actionCells: squeezed,
        actionLabel: 'Cross them out',
      };
    }
  }

  // 5. Region Subset Lock (2 or 3 patches confined to 2 or 3 rows/cols)
  const unplacedRegs: number[] = [];
  for (let reg = 0; reg < n; reg++) if (!placedReg[reg]) unplacedRegs.push(reg);

  const regRowMask = new Map<number, number>();
  const regColMask = new Map<number, number>();
  for (const reg of unplacedRegs) {
    let rm = 0;
    let cm = 0;
    for (const p of openInReg(reg)) {
      rm |= 1 << p.r;
      cm |= 1 << p.c;
    }
    regRowMask.set(reg, rm);
    regColMask.set(reg, cm);
  }

  const bitsToIndices = (mask: number): number[] => {
    const out: number[] = [];
    for (let i = 0; i < n; i++) if ((mask >> i) & 1) out.push(i);
    return out;
  };

  for (let k = 2; k <= 3 && k < unplacedRegs.length; k++) {
    const combo: number[] = [];
    let foundHint: TeachingHint | null = null;

    const search = (start: number, rm: number, cm: number): boolean => {
      if (combo.length === k) {
        const rows = bitsToIndices(rm);
        if (rows.length === k) {
          const comboSet = new Set(combo);
          const elim: CellCoord[] = [];
          for (const r of rows) {
            for (let c = 0; c < n; c++) {
              if (board[r][c] === 'empty' && !comboSet.has(regions[r][c])) {
                elim.push({ r, c });
              }
            }
          }
          if (elim.length > 0) {
            const patchNames = combo.map((reg) => regionName(reg)).join(' & ');
            const rowList = rows.map((r) => r + 1).join(' & ');
            foundHint = {
              kind: 'subset_lock',
              title: `${k === 2 ? 'Patch pair' : 'Patch trio'} lock`,
              explanation: `The ${patchNames} patches only have spots inside Rows ${rowList}. Since those ${k} patches claim all ${k} rows, every other patch in Rows ${rowList} can be crossed out!`,
              focusCells: combo.flatMap((reg) => openInReg(reg)),
              actionCells: elim,
              actionLabel: 'Cross them out',
            };
            return true;
          }
        }

        const cols = bitsToIndices(cm);
        if (cols.length === k) {
          const comboSet = new Set(combo);
          const elim: CellCoord[] = [];
          for (const c of cols) {
            for (let r = 0; r < n; r++) {
              if (board[r][c] === 'empty' && !comboSet.has(regions[r][c])) {
                elim.push({ r, c });
              }
            }
          }
          if (elim.length > 0) {
            const patchNames = combo.map((reg) => regionName(reg)).join(' & ');
            const colList = cols.map((c) => c + 1).join(' & ');
            foundHint = {
              kind: 'subset_lock',
              title: `${k === 2 ? 'Patch pair' : 'Patch trio'} lock`,
              explanation: `The ${patchNames} patches only have spots inside Columns ${colList}. Those ${k} patches claim all ${k} columns, so every other patch in Columns ${colList} can be crossed out!`,
              focusCells: combo.flatMap((reg) => openInReg(reg)),
              actionCells: elim,
              actionLabel: 'Cross them out',
            };
            return true;
          }
        }
        return false;
      }

      for (let i = start; i <= unplacedRegs.length - (k - combo.length); i++) {
        const reg = unplacedRegs[i];
        const nextR = rm | (regRowMask.get(reg) || 0);
        const nextC = cm | (regColMask.get(reg) || 0);
        if (bitsToIndices(nextR).length > k && bitsToIndices(nextC).length > k) continue;
        combo.push(reg);
        if (search(i + 1, nextR, nextC)) return true;
        combo.pop();
      }
      return false;
    };

    if (search(0, 0, 0) && foundHint) {
      return foundHint;
    }
  }

  // 6. One-Step Contradiction Lookahead
  for (let r = 0; r < n; r++) {
    if (placedRow[r]) continue;
    for (let c = 0; c < n; c++) {
      if (board[r][c] !== 'empty') continue;
      if (solution[r] === c) continue; // Only non-solution squares can contradict

      const cell = { r, c };
      const reg = regions[r][c];

      for (let otherReg = 0; otherReg < n; otherReg++) {
        if (placedReg[otherReg] || otherReg === reg) continue;
        const otherOpen = openInReg(otherReg);
        if (otherOpen.length > 0 && otherOpen.every((p) => isBlockedBy(cell, p, regions))) {
          return {
            kind: 'contradiction',
            title: 'Look one step ahead',
            explanation: `If you placed a ${critterSingular} in Row ${r + 1}, Column ${c + 1}, the ${regionName(otherReg)} patch would have zero safe spots left — so this square must be an X!`,
            focusCells: otherOpen,
            actionCells: [cell],
            actionLabel: 'Cross it out',
          };
        }
      }

      for (let otherR = 0; otherR < n; otherR++) {
        if (placedRow[otherR] || otherR === r) continue;
        const otherOpen = openInRow(otherR);
        if (otherOpen.length > 0 && otherOpen.every((p) => isBlockedBy(cell, p, regions))) {
          return {
            kind: 'contradiction',
            title: 'Look one step ahead',
            explanation: `Placing a ${critterSingular} in Row ${r + 1}, Column ${c + 1} would wipe out every remaining spot in Row ${otherR + 1} — so this square must be an X!`,
            focusCells: otherOpen,
            actionCells: [cell],
            actionLabel: 'Cross it out',
          };
        }
      }

      for (let otherC = 0; otherC < n; otherC++) {
        if (placedCol[otherC] || otherC === c) continue;
        const otherOpen = openInCol(otherC);
        if (otherOpen.length > 0 && otherOpen.every((p) => isBlockedBy(cell, p, regions))) {
          return {
            kind: 'contradiction',
            title: 'Look one step ahead',
            explanation: `Placing a ${critterSingular} in Row ${r + 1}, Column ${c + 1} would wipe out every remaining spot in Column ${otherC + 1} — so this square must be an X!`,
            focusCells: otherOpen,
            actionCells: [cell],
            actionLabel: 'Cross it out',
          };
        }
      }
    }
  }

  // 7. Guaranteed Strategic Fallback: find the smallest unplaced patch and point out an impossible square in it
  let smallestReg = -1;
  let smallestOpen: CellCoord[] = [];
  for (let reg = 0; reg < n; reg++) {
    if (placedReg[reg]) continue;
    const open = openInReg(reg);
    if (open.length >= 2 && (smallestReg === -1 || open.length < smallestOpen.length)) {
      smallestReg = reg;
      smallestOpen = open;
    }
  }

  if (smallestReg !== -1) {
    const falseCell = smallestOpen.find((p) => solution[p.r] !== p.c);
    if (falseCell) {
      return {
        kind: 'contradiction',
        title: 'Narrow down the smallest patch',
        explanation: `Focus on the ${regionName(smallestReg)} patch — testing Row ${falseCell.r + 1}, Column ${falseCell.c + 1} leads to a chain dead-end later on, so you can cross it out to narrow your choices!`,
        focusCells: smallestOpen,
        actionCells: [falseCell],
        actionLabel: 'Cross it out',
      };
    }
  }

  return null;
}
