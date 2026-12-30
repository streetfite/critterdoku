import type { SaveState } from './storage';
import type { ThemeId } from './themes';

export const SUPABASE_URL = 'https://jopczehnbvreibnjixry.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_0Nbs5xfPlZFPTvVNjcJLVQ_fVpT9mDn';

export interface LivePlayerRecord {
  player_id: string;
  display_name: string;
  active_theme: ThemeId;
  league_index: number;
  week_key: string;
  weekly_points: number;
  lifetime_points: number;
  campaign_level: number;
  total_solved: number;
  clean_solves: number;
  current_win_streak: number;
  best_win_streak: number;
  daily_streak: number;
  best_daily_streak: number;
  unlocked_count: number;
  updated_at: string;
}

const KEY_WORDS_A = [
  'OTTER', 'FOX', 'CAPY', 'FROG', 'OWL', 'BEE', 'PANDA', 'SHIBA',
  'KOALA', 'BUNNY', 'HEDGE', 'AXO', 'PENGUIN', 'CAT', 'MAPLE', 'CLOVER',
];
const KEY_WORDS_B = [
  'SHELL', 'BERRY', 'YUZU', 'LILY', 'ACORN', 'HONEY', 'PEARL', 'LEAF',
  'FISH', 'YARN', 'CARROT', 'BAMBOO', 'MOSS', 'BROOK', 'GLADE', 'FERN',
];

/** Generates a memorable, collision-resistant Cloud Sync Key (e.g. OTTER-4829-SHELL-7K) */
export function generateCloudKey(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const wordA = KEY_WORDS_A[bytes[0] % KEY_WORDS_A.length];
  const wordB = KEY_WORDS_B[bytes[1] % KEY_WORDS_B.length];
  const num = String(((bytes[2] << 8) | bytes[3]) % 9000 + 1000);
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const tag = chars[bytes[4] % chars.length] + chars[bytes[5] % chars.length];
  return `${wordA}-${num}-${wordB}-${tag}`;
}

export async function pushCloudSave(
  save: SaveState
): Promise<{ ok: boolean; playerId?: string; error?: string }> {
  if (typeof fetch === 'undefined' || !save.cloudKey) {
    return { ok: false, error: 'Offline' };
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/sync-player`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({
        action: 'push',
        secretKey: save.cloudKey,
        save,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; playerId?: string; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Sync failed' };
    }
    return { ok: true, playerId: data.playerId };
  } catch {
    return { ok: false, error: 'Offline — will sync next time' };
  }
}

export async function pullCloudSave(
  cloudKey: string
): Promise<{ ok: boolean; playerId?: string; save?: Partial<SaveState>; error?: string }> {
  if (typeof fetch === 'undefined') {
    return { ok: false, error: 'Offline' };
  }
  const cleanKey = cloudKey.trim().toUpperCase().replace(/\s+/g, '');
  if (cleanKey.length < 8) {
    return { ok: false, error: 'Enter your full Cloud Sync Key (e.g. OTTER-4829-SHELL-7K).' };
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/sync-player`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({
        action: 'pull',
        secretKey: cleanKey,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      playerId?: string;
      save?: Partial<SaveState>;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.save) {
      return { ok: false, error: data.error || 'Cloud key not found.' };
    }
    return { ok: true, playerId: data.playerId, save: data.save };
  } catch {
    return { ok: false, error: 'Could not reach cloud server. Check your connection.' };
  }
}

/** Fetches live real players from Supabase (weekly or all-time) */
export async function fetchLiveLeaderboard(
  mode: 'weekly' | 'alltime',
  weekKey: string,
  limit = 50
): Promise<LivePlayerRecord[] | null> {
  if (typeof fetch === 'undefined') return null;
  try {
    const params = new URLSearchParams();
    params.set(
      'select',
      'player_id,display_name,active_theme,league_index,week_key,weekly_points,lifetime_points,campaign_level,total_solved,clean_solves,current_win_streak,best_win_streak,daily_streak,best_daily_streak,unlocked_count,updated_at'
    );
    if (mode === 'weekly') {
      params.set('week_key', `eq.${weekKey}`);
      params.set('order', 'weekly_points.desc,updated_at.desc');
    } else {
      params.set('order', 'lifetime_points.desc,updated_at.desc');
    }
    params.set('limit', String(limit));

    const res = await fetch(`${SUPABASE_URL}/rest/v1/leaderboard_players?${params.toString()}`, {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as LivePlayerRecord[];
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}
