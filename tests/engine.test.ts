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
import {
  CLEAN_SOLVES_PER_HINT,
  STARTING_HINTS,
  calculateWinScore,
  getMultiplierForStreak,
} from '../src/game/scoring';
import { buildDailyShareText, buildProgressShareText } from '../src/game/share';
import {
  createDefaultSave,
  exportSyncCode,
  importSyncCode,
  reconcileCalendarAndUnlocks,
} from '../src/game/storage';
import { THEMES } from '../src/game/themes';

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

describe('Earned Hints, 14 Critter Themes, Live Leagues & Sync Codes', () => {
  it('requires 5 clean solves (or a clean daily) to earn a Teaching Hint', () => {
    expect(STARTING_HINTS).toBe(1);
    expect(CLEAN_SOLVES_PER_HINT).toBe(5);
    expect(getMultiplierForStreak(0)).toBe(1);
    expect(getMultiplierForStreak(4)).toBe(5);

    // 1st clean solve -> progress 1/5, no hint yet
    const clean1 = calculateWinScore({
      size: 6,
      placedByPlayer: 6,
      livesRemaining: 3,
      hintsUsed: 0,
      winStreakBeforeWin: 0,
      cleanSolveHintProgressBeforeWin: 0,
    });
    expect(clean1.isCleanSolve).toBe(true);
    expect(clean1.earnedHint).toBe(false);
    expect(clean1.nextCleanSolveHintProgress).toBe(1);

    // 5th clean solve -> earns +1 hint and resets meter to 0
    const clean5 = calculateWinScore({
      size: 6,
      placedByPlayer: 6,
      livesRemaining: 3,
      hintsUsed: 0,
      winStreakBeforeWin: 4,
      cleanSolveHintProgressBeforeWin: 4,
    });
    expect(clean5.earnedHint).toBe(true);
    expect(clean5.nextCleanSolveHintProgress).toBe(0);
    expect(clean5.earnedShield).toBe(true);
    expect(clean5.multiplier).toBe(5);

    // Clean daily earns +1 hint directly
    const cleanDaily = calculateWinScore({
      size: 7,
      placedByPlayer: 7,
      livesRemaining: 3,
      hintsUsed: 0,
      winStreakBeforeWin: 1,
      cleanSolveHintProgressBeforeWin: 2,
      isDaily: true,
    });
    expect(cleanDaily.earnedHint).toBe(true);
    expect(cleanDaily.earnedHintReason).toBe('Clean Daily Solve');
  });

  it('includes 14 themes with steeper unlocks while preserving already-unlocked animals', () => {
    expect(THEMES).toHaveLength(14);
    const save = createDefaultSave(new Date(2026, 11, 26));
    // Simulate a legacy player who already unlocked fox at old threshold
    save.unlockedThemes = ['otter', 'fox'];
    save.lifetimePoints = 6000; // below new 10k fox threshold, should STILL stay unlocked!
    save.campaignLevel = 25; // unlocks redpanda!
    save.cleanSolves = 15; // unlocks owl!
    save.dailyStreak = 7;
    save.bestDailyStreak = 7; // unlocks penguin!
    save.streakShields = 1;
    save.lastDailyDate = '2026-12-26';

    const { save: updated, newlyUnlocked, shieldSavedDaily } = reconcileCalendarAndUnlocks(
      save,
      new Date(2026, 11, 28)
    );
    expect(shieldSavedDaily).toBe(true);
    expect(updated.unlockedThemes).toContain('fox'); // preserved!
    expect(updated.unlockedThemes).not.toContain('capybara'); // needs 25k pts now
    expect(newlyUnlocked).toContain('owl');
    expect(newlyUnlocked).toContain('redpanda');
    expect(newlyUnlocked).toContain('penguin');
  });

  it('merges live players into the 20-player Weekly League leaderboard', () => {
    const lb = buildWeeklyLeaderboard({
      weekKey: 'week-2026-12-28',
      leagueIndex: 0,
      playerName: 'Tester',
      playerTheme: 'otter',
      playerWeeklyPoints: 2500,
      playerId: 'p-self',
      livePlayers: [
        {
          player_id: 'p-friend',
          display_name: 'RealFriend',
          active_theme: 'shiba',
          league_index: 0,
          week_key: 'week-2026-12-28',
          weekly_points: 3100,
          lifetime_points: 18000,
          campaign_level: 14,
          total_solved: 22,
          clean_solves: 19,
          current_win_streak: 5,
          best_win_streak: 8,
          daily_streak: 4,
          best_daily_streak: 4,
          unlocked_count: 2,
          updated_at: '2026-12-30T12:00:00Z',
        },
      ],
      now: new Date(2026, 11, 30, 12, 0),
    });
    expect(lb).toHaveLength(20);
    const friendRow = lb.find((e) => e.id === 'p-friend');
    expect(friendRow?.isLive).toBe(true);
    expect(friendRow?.liveRecord?.display_name).toBe('RealFriend');
    expect(getPlayerLeagueRank(lb)).toBeGreaterThanOrEqual(1);
  });

  it('round-trips Sync Codes even with iOS line-wraps/extra text and builds share cards', () => {
    const save = createDefaultSave(new Date(2026, 11, 28));
    save.playerName = 'Mark';
    save.campaignLevel = 11;
    save.lifetimePoints = 42000;
    const code = exportSyncCode(save);
    // Simulate iOS Notes wrapping lines and adding surrounding text
    const mangled = `My Critterdoku backup:\n${code.slice(0, 20)}\n  ${code.slice(20, 60)}\r\n${code.slice(60)}\n`;
    const restored = importSyncCode(mangled, new Date(2026, 11, 28));
    expect(restored.playerName).toBe('Mark');
    expect(restored.campaignLevel).toBe(11);
    expect(restored.lifetimePoints).toBe(42000);

    const progressCard = buildProgressShareText(restored);
    expect(progressCard).toContain('Mark on Critterdoku');
    expect(progressCard).toContain('Level 11');

    const dailyCard = buildDailyShareText({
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
    expect(dailyCard).toContain('Critterdoku Daily');
    expect(dailyCard).toContain('3× Multiplier');
  });
});
