import { describe, expect, it } from 'vitest';
import {
  generateCampaignPuzzle,
  generateDailyPuzzle,
  generateFreePlayPuzzle,
  generatePuzzle,
  getTutorialPuzzle,
} from '../src/engine/generator';
import { computeTeachingHint } from '../src/engine/hints';
import { findSolutions, gradeHumanSolvability } from '../src/engine/solver';
import type { CellState } from '../src/engine/types';
import { buildWeeklyLeaderboard, getPlayerLeagueRank } from '../src/game/leagues';
import { calculateWinScore, getMultiplierForStreak } from '../src/game/scoring';
import { buildDailyShareText } from '../src/game/share';
import {
  createDefaultSave,
  exportSyncCode,
  importSyncCode,
  reconcileCalendarAndUnlocks,
} from '../src/game/storage';

describe('Puzzle Generator & Solver', () => {
  it('tutorial 4x4 puzzle has a unique valid solution and is human solvable', () => {
    const p = getTutorialPuzzle();
    const sols = findSolutions(p.regions, 2);
    expect(sols).toHaveLength(1);
    expect(sols[0]).toEqual(p.solution);
    expect(gradeHumanSolvability(p.regions).solvable).toBe(true);
  });

  it('generates guaranteed unique-solution puzzles across sizes 4x4 to 10x10', () => {
    for (const size of [4, 5, 6, 7, 8, 9, 10]) {
      const p = generatePuzzle(size, 1000 + size * 37, `test-${size}`);
      expect(p.size).toBe(size);
      const sols = findSolutions(p.regions, 2);
      expect(sols).toHaveLength(1);
      expect(sols[0]).toEqual(p.solution);

      // Verify solution satisfies row, col, region, and no-touching rules
      const seenCols = new Set<number>();
      const seenRegs = new Set<number>();
      for (let r = 0; r < size; r++) {
        const c = p.solution[r];
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThan(size);
        seenCols.add(c);
        seenRegs.add(p.regions[r][c]);
        if (r > 0) {
          expect(Math.abs(p.solution[r] - p.solution[r - 1])).toBeGreaterThanOrEqual(2);
        }
      }
      expect(seenCols.size).toBe(size);
      expect(seenRegs.size).toBe(size);
    }
  });

  it('produces deterministic Daily and Campaign boards for identical seeds', () => {
    const d1 = generateDailyPuzzle('2026-12-28');
    const d2 = generateDailyPuzzle('2026-12-28');
    expect(d1.regions).toEqual(d2.regions);
    expect(d1.solution).toEqual(d2.solution);

    const c1 = generateCampaignPuzzle(12);
    const c2 = generateCampaignPuzzle(12);
    expect(c1.regions).toEqual(c2.regions);
    expect(c1.solution).toEqual(c2.solution);
  });
});

describe('Teaching Hint Engine', () => {
  it('flags a mistaken X placed on a true solution square', () => {
    const p = getTutorialPuzzle();
    const board: CellState[][] = Array.from({ length: 4 }, () =>
      Array<CellState>(4).fill('empty')
    );
    board[0][p.solution[0]] = 'x';
    const hint = computeTeachingHint(p, board, 'otter');
    expect(hint?.kind).toBe('wrong_x');
    expect(hint?.actionCells).toEqual([{ r: 0, c: p.solution[0] }]);
  });

  it('can guide a player from empty board to complete solution without ever stalling', () => {
    const puzzles = [
      getTutorialPuzzle(),
      generateFreePlayPuzzle('cozy', 1),
      generateFreePlayPuzzle('classic', 2),
      generateFreePlayPuzzle('clever', 3),
      generateFreePlayPuzzle('tricky', 4),
    ];

    for (const p of puzzles) {
      const board: CellState[][] = Array.from({ length: p.size }, () =>
        Array<CellState>(p.size).fill('empty')
      );
      let steps = 0;
      let placed = 0;

      while (placed < p.size && steps < 200) {
        steps++;
        const hint = computeTeachingHint(p, board, 'otter');
        expect(hint).not.toBeNull();
        if (!hint) break;

        if (hint.targetCell) {
          expect(p.solution[hint.targetCell.r]).toBe(hint.targetCell.c);
          board[hint.targetCell.r][hint.targetCell.c] = 'critter';
          placed++;
        } else if (hint.kind === 'wrong_x') {
          for (const c of hint.actionCells) board[c.r][c.c] = 'empty';
        } else {
          expect(hint.actionCells.length).toBeGreaterThan(0);
          for (const c of hint.actionCells) {
            expect(p.solution[c.r]).not.toBe(c.c);
            board[c.r][c.c] = 'x';
          }
        }
      }
      expect(placed).toBe(p.size);
    }
  });
});

describe('Scoring, Multipliers, Leagues & Storage', () => {
  it('scales multiplier 1x -> 5x and applies Clean Solve bonuses + hint reward', () => {
    expect(getMultiplierForStreak(0)).toBe(1);
    expect(getMultiplierForStreak(1)).toBe(2);
    expect(getMultiplierForStreak(4)).toBe(5);
    expect(getMultiplierForStreak(9)).toBe(5);

    const win5x = calculateWinScore({
      size: 6,
      placedByPlayer: 6,
      livesRemaining: 3,
      hintsUsed: 0,
      winStreakBeforeWin: 4, // 5th consecutive win -> 5x
    });
    expect(win5x.isCleanSolve).toBe(true);
    expect(win5x.multiplier).toBe(5);
    expect(win5x.earnedHint).toBe(true);
    expect(win5x.earnedShield).toBe(true); // 5th win milestone!
    expect(win5x.totalPoints).toBe(win5x.subtotal * 5);
  });

  it('builds a 20-player deterministic simulated weekly leaderboard', () => {
    const lb1 = buildWeeklyLeaderboard({
      weekKey: 'week-2026-12-28',
      leagueIndex: 0,
      playerName: 'Tester',
      playerTheme: 'otter',
      playerWeeklyPoints: 2500,
      now: new Date(2026, 11, 30, 12, 0),
    });
    const lb2 = buildWeeklyLeaderboard({
      weekKey: 'week-2026-12-28',
      leagueIndex: 0,
      playerName: 'Tester',
      playerTheme: 'otter',
      playerWeeklyPoints: 2500,
      now: new Date(2026, 11, 30, 12, 0),
    });
    expect(lb1).toHaveLength(20);
    expect(lb1).toEqual(lb2);
    expect(getPlayerLeagueRank(lb1)).toBeGreaterThanOrEqual(1);
  });

  it('round-trips Sync Code export/import and unlocks themes + protects daily streak with shields', () => {
    const save = createDefaultSave(new Date(2026, 11, 26));
    save.lifetimePoints = 6000;
    save.dailyStreak = 4;
    save.bestDailyStreak = 4;
    save.streakShields = 1;
    save.lastDailyDate = '2026-12-26';

    // Simulate opening on Dec 28 (missed Dec 27 -> shield saves streak!)
    const { save: updated, newlyUnlocked, shieldSavedDaily } = reconcileCalendarAndUnlocks(
      save,
      new Date(2026, 11, 28)
    );
    expect(shieldSavedDaily).toBe(true);
    expect(updated.dailyStreak).toBe(4);
    expect(updated.streakShields).toBe(0);
    expect(newlyUnlocked).toContain('fox');
    expect(newlyUnlocked).toContain('capybara');
    expect(newlyUnlocked).toContain('penguin'); // 3-day daily streak unlock!

    const code = exportSyncCode(updated);
    const restored = importSyncCode(code, new Date(2026, 11, 28));
    expect(restored.lifetimePoints).toBe(6000);
    expect(restored.unlockedThemes).toContain('penguin');

    const card = buildDailyShareText({
      record: {
        dateKey: '2026-12-28',
        size: 6,
        score: 2100,
        livesRemaining: 3,
        hintsUsed: 0,
        multiplier: 3,
        timeSeconds: 95,
      },
      themeId: 'otter',
      dailyStreak: 5,
      leagueIndex: 0,
      leagueRank: 2,
    });
    expect(card).toContain('Critterdoku Daily');
    expect(card).toContain('3× Multiplier');
    expect(card).toContain('5-Day Streak');
  });
});
