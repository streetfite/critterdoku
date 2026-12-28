import { formatDateKey, parseDateKey } from '../engine/prng';
import {
  LEAGUES,
  buildWeeklyLeaderboard,
  getPlayerLeagueRank,
  getWeekKey,
} from './leagues';
import { MAX_HINTS, MAX_SHIELDS } from './scoring';
import { THEMES, type ThemeId, isThemeUnlocked } from './themes';

export interface DailyRecord {
  dateKey: string;
  size: number;
  score: number;
  livesRemaining: number;
  hintsUsed: number;
  multiplier: number;
  timeSeconds: number;
}

export interface SettingsState {
  soundEnabled: boolean;
  colorblindPatterns: boolean;
  preplacedStarter: boolean;
}

export interface SaveState {
  version: 1;
  playerName: string;
  activeTheme: ThemeId;
  unlockedThemes: ThemeId[];
  tutorialDone: boolean;

  // Progression & Economy
  campaignLevel: number;
  freePlayCount: number;
  lifetimePoints: number;
  hints: number;
  streakShields: number;
  totalSolved: number;
  cleanSolves: number;

  // Streaks
  currentWinStreak: number;
  bestWinStreak: number;
  dailyStreak: number;
  bestDailyStreak: number;
  lastDailyDate: string | null;
  dailyRecords: Record<string, DailyRecord>;

  // Weekly League
  leagueIndex: number;
  weekKey: string;
  weeklyPoints: number;
  lastWeekPromotionBanner: string | null;

  settings: SettingsState;
}

const STORAGE_KEY = 'critterdoku_save_v1';

export function createDefaultSave(now: Date = new Date()): SaveState {
  return {
    version: 1,
    playerName: 'Cozy Wrangler',
    activeTheme: 'otter',
    unlockedThemes: ['otter'],
    tutorialDone: false,

    campaignLevel: 1,
    freePlayCount: 1,
    lifetimePoints: 0,
    hints: 3,
    streakShields: 0,
    totalSolved: 0,
    cleanSolves: 0,

    currentWinStreak: 0,
    bestWinStreak: 0,
    dailyStreak: 0,
    bestDailyStreak: 0,
    lastDailyDate: null,
    dailyRecords: {},

    leagueIndex: 0,
    weekKey: getWeekKey(now),
    weeklyPoints: 0,
    lastWeekPromotionBanner: null,

    settings: {
      soundEnabled: true,
      colorblindPatterns: false,
      preplacedStarter: false,
    },
  };
}

function dayDiff(olderKey: string, newerKey: string): number {
  const a = parseDateKey(olderKey);
  const b = parseDateKey(newerKey);
  a.setHours(0, 0, 0, 0);
  b.setHours(0, 0, 0, 0);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Reconciles calendar transitions:
 * 1) Daily streak shield protection if exactly 1 day was missed
 * 2) Weekly league rollover (check Top 5 promotion)
 * 3) Auto-unlock any newly earned themes
 */
export function reconcileCalendarAndUnlocks(
  save: SaveState,
  now: Date = new Date()
): { save: SaveState; newlyUnlocked: ThemeId[]; shieldSavedDaily: boolean } {
  const today = formatDateKey(now);
  let shieldSavedDaily = false;

  // 1. Check daily streak gap
  if (save.lastDailyDate && save.dailyStreak > 0) {
    const gap = dayDiff(save.lastDailyDate, today);
    if (gap === 2 && save.streakShields > 0) {
      // Missed yesterday -> Streak Shield saves the streak!
      save.streakShields = Math.max(0, save.streakShields - 1);
      // Advance lastDailyDate to yesterday so completing today continues the streak
      const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      save.lastDailyDate = formatDateKey(yesterday);
      shieldSavedDaily = true;
    } else if (gap >= 2) {
      save.dailyStreak = 0;
    }
  }

  // 2. Check weekly league rollover
  const currentWeek = getWeekKey(now);
  if (save.weekKey !== currentWeek) {
    if (save.weeklyPoints > 0) {
      const finalBoard = buildWeeklyLeaderboard({
        weekKey: save.weekKey,
        leagueIndex: save.leagueIndex,
        playerName: save.playerName,
        playerTheme: save.activeTheme,
        playerWeeklyPoints: save.weeklyPoints,
        now: new Date(now.getTime() - 1000), // end of previous week
      });
      const rank = getPlayerLeagueRank(finalBoard);
      if (rank <= 5 && save.leagueIndex < LEAGUES.length - 1) {
        save.leagueIndex += 1;
        save.hints = Math.min(MAX_HINTS, save.hints + 2);
        save.lastWeekPromotionBanner = `Promoted to ${LEAGUES[save.leagueIndex].name} (#${rank} last week, +2 hints)!`;
      } else {
        save.lastWeekPromotionBanner = null;
      }
    }
    save.weekKey = currentWeek;
    save.weeklyPoints = 0;
  }

  // 3. Check instant league promotion within current week
  const curLeague = LEAGUES[save.leagueIndex];
  if (
    save.leagueIndex < LEAGUES.length - 1 &&
    save.weeklyPoints >= curLeague.instantPromotePoints
  ) {
    save.leagueIndex += 1;
    save.hints = Math.min(MAX_HINTS, save.hints + 2);
    save.lastWeekPromotionBanner = `Instant promotion to ${LEAGUES[save.leagueIndex].name}! (+2 hints)`;
  }

  // 4. Unlock themes earned via lifetime points or daily streak
  const newlyUnlocked: ThemeId[] = [];
  for (const theme of THEMES) {
    if (
      !save.unlockedThemes.includes(theme.id) &&
      isThemeUnlocked(theme, save.lifetimePoints, save.bestDailyStreak)
    ) {
      save.unlockedThemes.push(theme.id);
      newlyUnlocked.push(theme.id);
    }
  }

  // Clamp caps
  save.hints = Math.min(MAX_HINTS, Math.max(0, save.hints));
  save.streakShields = Math.min(MAX_SHIELDS, Math.max(0, save.streakShields));

  return { save, newlyUnlocked, shieldSavedDaily };
}

export function loadSave(now: Date = new Date()): SaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave(now);
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const merged: SaveState = {
      ...createDefaultSave(now),
      ...parsed,
      settings: {
        ...createDefaultSave(now).settings,
        ...(parsed.settings || {}),
      },
      dailyRecords: parsed.dailyRecords || {},
      unlockedThemes:
        Array.isArray(parsed.unlockedThemes) && parsed.unlockedThemes.length > 0
          ? parsed.unlockedThemes
          : ['otter'],
    };
    const { save } = reconcileCalendarAndUnlocks(merged, now);
    saveState(save);
    return save;
  } catch {
    return createDefaultSave(now);
  }
}

export function saveState(state: SaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

/** Encodes save state into a compact, portable Sync Code string */
export function exportSyncCode(state: SaveState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return `CD1:${btoa(bin)}`;
}

/** Decodes & validates a Sync Code string back into a SaveState */
export function importSyncCode(code: string, now: Date = new Date()): SaveState {
  const trimmed = code.trim();
  if (!trimmed.startsWith('CD1:')) {
    throw new Error('Invalid sync code format. Codes start with "CD1:".');
  }
  const b64 = trimmed.slice(4);
  let bin = '';
  try {
    bin = atob(b64);
  } catch {
    throw new Error('Sync code appears corrupted (invalid base64).');
  }
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(json) as Partial<SaveState>;
  if (parsed.version !== 1 || typeof parsed.campaignLevel !== 'number') {
    throw new Error('Sync code does not match Critterdoku save data.');
  }
  const merged: SaveState = {
    ...createDefaultSave(now),
    ...parsed,
    settings: {
      ...createDefaultSave(now).settings,
      ...(parsed.settings || {}),
    },
    dailyRecords: parsed.dailyRecords || {},
    unlockedThemes:
      Array.isArray(parsed.unlockedThemes) && parsed.unlockedThemes.length > 0
        ? parsed.unlockedThemes
        : ['otter'],
  };
  return reconcileCalendarAndUnlocks(merged, now).save;
}
