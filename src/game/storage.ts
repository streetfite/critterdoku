import { formatDateKey, parseDateKey } from '../engine/prng';
import { generateCloudKey } from './cloud';
import {
  LEAGUES,
  buildWeeklyLeaderboard,
  getPlayerLeagueRank,
  getWeekKey,
} from './leagues';
import { MAX_HINTS, MAX_SHIELDS, STARTING_HINTS } from './scoring';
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
  playerId: string | null;
  cloudKey: string;
  playerName: string;
  activeTheme: ThemeId;
  unlockedThemes: ThemeId[];
  tutorialDone: boolean;

  // Progression & Economy
  campaignLevel: number;
  freePlayCount: number;
  lifetimePoints: number;
  hints: number;
  cleanSolveHintProgress: number;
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
    playerId: null,
    cloudKey: generateCloudKey(),
    playerName: 'Cozy Wrangler',
    activeTheme: 'otter',
    unlockedThemes: ['otter'],
    tutorialDone: false,

    campaignLevel: 1,
    freePlayCount: 1,
    lifetimePoints: 0,
    hints: STARTING_HINTS,
    cleanSolveHintProgress: 0,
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
 * Reconciles calendar transitions & unlocks without ever revoking previously unlocked themes:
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

  if (!save.cloudKey || save.cloudKey.length < 8) {
    save.cloudKey = generateCloudKey();
  }

  // 1. Check daily streak gap
  if (save.lastDailyDate && save.dailyStreak > 0) {
    const gap = dayDiff(save.lastDailyDate, today);
    if (gap === 2 && save.streakShields > 0) {
      save.streakShields = Math.max(0, save.streakShields - 1);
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
        now: new Date(now.getTime() - 1000),
      });
      const rank = getPlayerLeagueRank(finalBoard);
      if (rank <= 5 && save.leagueIndex < LEAGUES.length - 1) {
        save.leagueIndex += 1;
        save.hints = Math.min(MAX_HINTS, save.hints + 1);
        save.lastWeekPromotionBanner = `Promoted to ${LEAGUES[save.leagueIndex].name} (#${rank} last week, +1 hint)!`;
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
    save.hints = Math.min(MAX_HINTS, save.hints + 1);
    save.lastWeekPromotionBanner = `Instant promotion to ${LEAGUES[save.leagueIndex].name}! (+1 hint)`;
  }

  // 4. Unlock newly earned themes (never remove themes the player already unlocked)
  const newlyUnlocked: ThemeId[] = [];
  const progress = {
    lifetimePoints: save.lifetimePoints,
    cleanSolves: save.cleanSolves,
    campaignLevel: save.campaignLevel,
    bestDailyStreak: save.bestDailyStreak,
  };
  for (const theme of THEMES) {
    if (!save.unlockedThemes.includes(theme.id) && isThemeUnlocked(theme, progress)) {
      save.unlockedThemes.push(theme.id);
      newlyUnlocked.push(theme.id);
    }
  }

  // Clamp caps gracefully (preserve hints above MAX_HINTS if an existing save had more, just cap future earning)
  save.hints = Math.max(0, save.hints);
  save.cleanSolveHintProgress = Math.max(0, Math.min(4, save.cleanSolveHintProgress ?? 0));
  save.streakShields = Math.min(MAX_SHIELDS, Math.max(0, save.streakShields));

  return { save, newlyUnlocked, shieldSavedDaily };
}

export function hydrateSave(parsed: Partial<SaveState>, now: Date = new Date()): SaveState {
  const base = createDefaultSave(now);
  const merged: SaveState = {
    ...base,
    ...parsed,
    cloudKey:
      typeof parsed.cloudKey === 'string' && parsed.cloudKey.trim().length >= 8
        ? parsed.cloudKey.trim().toUpperCase()
        : base.cloudKey,
    settings: {
      ...base.settings,
      ...(parsed.settings || {}),
    },
    dailyRecords: parsed.dailyRecords || {},
    unlockedThemes:
      Array.isArray(parsed.unlockedThemes) && parsed.unlockedThemes.length > 0
        ? (Array.from(new Set(parsed.unlockedThemes)) as ThemeId[])
        : ['otter'],
  };
  return reconcileCalendarAndUnlocks(merged, now).save;
}

export function loadSave(now: Date = new Date()): SaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave(now);
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const hydrated = hydrateSave(parsed, now);
    saveState(hydrated);
    return hydrated;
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

/** Encodes save state into a compact, portable offline Sync Code string */
export function exportSyncCode(state: SaveState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return `CD1:${btoa(bin)}`;
}

/** Decodes & validates an offline Sync Code string (tolerant of whitespace/line-wraps from iOS Notes/Messages) */
export function importSyncCode(code: string, now: Date = new Date()): SaveState {
  const match = code.match(/CD1:[A-Za-z0-9+/=\s_-]+/);
  if (!match) {
    throw new Error('Invalid sync code. Look for a code starting with "CD1:".');
  }
  const b64 = match[0].slice(4).replace(/\s+/g, '');
  let bin = '';
  try {
    bin = atob(b64);
  } catch {
    throw new Error('Sync code looks incomplete or corrupted. Copy the entire CD1:... code.');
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
  return hydrateSave(parsed, now);
}
