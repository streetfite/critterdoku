import { SeededRNG, hashSeed } from '../engine/prng';
import type { LivePlayerRecord } from './cloud';
import type { ThemeId } from './themes';

export interface LeagueDef {
  index: number;
  name: string;
  badge: string;
  color: string;
  /** Target weekly top-5 pace for simulated rivals */
  weeklyPace: number;
  /** Instant promotion threshold if player blows past the league in one week */
  instantPromotePoints: number;
}

export const LEAGUES: LeagueDef[] = [
  { index: 0, name: 'Pebble League', badge: '🪨', color: '#8E8A84', weeklyPace: 4500, instantPromotePoints: 7000 },
  { index: 1, name: 'Meadow League', badge: '🌼', color: '#78A866', weeklyPace: 9500, instantPromotePoints: 14000 },
  { index: 2, name: 'Brook League', badge: '💧', color: '#589AB5', weeklyPace: 16000, instantPromotePoints: 23000 },
  { index: 3, name: 'Grove League', badge: '🌿', color: '#4B8C68', weeklyPace: 25000, instantPromotePoints: 36000 },
  { index: 4, name: 'Canopy League', badge: '🍃', color: '#C88D38', weeklyPace: 38000, instantPromotePoints: 52000 },
  { index: 5, name: 'Summit League', badge: '⛰️', color: '#9E6E9E', weeklyPace: 54000, instantPromotePoints: 72000 },
  { index: 6, name: 'Aurora League', badge: '✨', color: '#5D7EC4', weeklyPace: 75000, instantPromotePoints: 98000 },
  { index: 7, name: 'Mythic League', badge: '👑', color: '#D67648', weeklyPace: 105000, instantPromotePoints: 150000 },
];

const RIVAL_PREFIXES = [
  'Mochi', 'Barnaby', 'Yuzu', 'Pippin', 'Clover', 'Pebble', 'Maple', 'Biscuit',
  'Waffles', 'Acorn', 'Nori', 'Hazel', 'Juniper', 'Puddle', 'Bramble', 'Truffle',
  'Miso', 'Olive', 'Fern', 'Cricket', 'Willow', 'Poppy', 'Cinnamon', 'Sprout',
  'Saffron', 'Fig', 'Honey', 'Nutmeg', 'Dandelion', 'Pecan',
];

const RIVAL_SUFFIXES = [
  'Otter', 'Fox', 'Capy', 'Frog', 'Owl', 'Bee', 'Penguin', 'Cat', 'Paws', 'Tail', 'Whisker', 'Snout',
];

const RIVAL_THEMES: ThemeId[] = [
  'otter', 'fox', 'capybara', 'frog', 'hedgehog', 'bunny', 'owl',
  'redpanda', 'bee', 'shiba', 'axolotl', 'koala', 'penguin', 'cat',
];

export interface LeaderboardEntry {
  id: string;
  name: string;
  themeId: ThemeId;
  points: number;
  isPlayer: boolean;
  isLive: boolean;
  liveRecord?: LivePlayerRecord;
  rank: number;
  inPromotionZone: boolean;
}

/** ISO-like Monday week key, e.g. "week-2026-12-28" based on local Monday 00:00 */
export function getWeekKey(now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = d.getDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `week-${y}-${m}-${dd}`;
}

/** Fraction [0.06, 1.0] of the current Monday–Sunday week elapsed */
export function getWeekProgress(now: Date = new Date()): number {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = start.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);
  const elapsedMs = now.getTime() - start.getTime();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  return Math.min(1, Math.max(0.06, elapsedMs / weekMs));
}

export function getDaysLeftInWeek(now: Date = new Date()): string {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = start.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diffToMonday);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  const diffHours = Math.max(1, Math.floor((end.getTime() - now.getTime()) / (1000 * 60 * 60)));
  if (diffHours >= 24) {
    const days = Math.floor(diffHours / 24);
    const hrs = diffHours % 24;
    return `${days}d ${hrs}h left`;
  }
  return `${diffHours}h left`;
}

/**
 * Builds the 20-player Weekly League leaderboard:
 * Includes real live players in the same league + week first, then fills remaining slots with deterministic cozy rivals.
 */
export function buildWeeklyLeaderboard(params: {
  weekKey: string;
  leagueIndex: number;
  playerName: string;
  playerTheme: ThemeId;
  playerWeeklyPoints: number;
  playerId?: string | null;
  livePlayers?: LivePlayerRecord[];
  now?: Date;
}): LeaderboardEntry[] {
  const league = LEAGUES[Math.min(LEAGUES.length - 1, Math.max(0, params.leagueIndex))];
  const rng = new SeededRNG(hashSeed(`critterdoku-league-${params.weekKey}-${league.index}`));
  const progress = getWeekProgress(params.now ?? new Date());

  const usedNames = new Set<string>([params.playerName.toLowerCase()]);
  const combined: Omit<LeaderboardEntry, 'rank' | 'inPromotionZone'>[] = [];

  // 1. Add real live players in this league (excluding self)
  const realPeers = (params.livePlayers || [])
    .filter(
      (p) =>
        p.league_index === league.index &&
        p.week_key === params.weekKey &&
        (!params.playerId || p.player_id !== params.playerId)
    )
    .slice(0, 19);

  for (const p of realPeers) {
    usedNames.add(p.display_name.toLowerCase());
    combined.push({
      id: p.player_id,
      name: p.display_name,
      themeId: p.active_theme,
      points: p.weekly_points,
      isPlayer: false,
      isLive: true,
      liveRecord: p,
    });
  }

  // 2. Fill remaining slots up to 19 peers with simulated cozy rivals
  const rivalsNeeded = Math.max(0, 19 - realPeers.length);
  for (let i = 0; i < rivalsNeeded; i++) {
    let name = '';
    for (let tries = 0; tries < 20; tries++) {
      const cand = `${rng.pick(RIVAL_PREFIXES)}${rng.pick(RIVAL_SUFFIXES)}`;
      if (!usedNames.has(cand.toLowerCase())) {
        name = cand;
        usedNames.add(cand.toLowerCase());
        break;
      }
    }
    if (!name) name = `CritterFan${i + 1}`;

    const tierFactor =
      i < 3
        ? 0.95 + rng.next() * 0.45
        : i < 10
          ? 0.42 + rng.next() * 0.52
          : 0.08 + rng.next() * 0.34;

    const burst = Math.pow(progress, 0.8 + rng.next() * 0.45);
    const rawPts = league.weeklyPace * tierFactor * burst;
    const points = Math.max(120, Math.round(rawPts / 10) * 10);

    combined.push({
      id: `rival-${i}`,
      name,
      themeId: rng.pick(RIVAL_THEMES),
      points,
      isPlayer: false,
      isLive: false,
    });
  }

  // 3. Add the player
  combined.push({
    id: params.playerId || 'player',
    name: params.playerName,
    themeId: params.playerTheme,
    points: params.playerWeeklyPoints,
    isPlayer: true,
    isLive: true,
  });

  combined.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return a.isPlayer ? -1 : b.isPlayer ? 1 : a.name.localeCompare(b.name);
  });

  const canPromote = league.index < LEAGUES.length - 1;
  return combined.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    inPromotionZone: canPromote && idx < 5,
  }));
}

export function getPlayerLeagueRank(entries: LeaderboardEntry[]): number {
  return entries.find((e) => e.isPlayer)?.rank ?? entries.length;
}
