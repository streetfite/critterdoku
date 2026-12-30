import { parseDateKey } from '../engine/prng';
import { LEAGUES } from './leagues';
import type { DailyRecord, SaveState } from './storage';
import { THEMES, getTheme, type ThemeId } from './themes';

const PATCH_SQUARES = ['🟧', '🟦', '🟨', '🟪', '🟩', '🩵', '🍑', '🩷', '🟫', '🫧'];

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function buildDailyShareText(params: {
  record: DailyRecord;
  themeId: ThemeId;
  dailyStreak: number;
  leagueIndex: number;
  leagueRank: number;
}): string {
  const theme = getTheme(params.themeId);
  const date = parseDateKey(params.record.dateKey);
  const dateLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const patches = PATCH_SQUARES.slice(0, params.record.size).join('');

  const treatsStr =
    theme.treatEmoji.repeat(params.record.livesRemaining) +
    '🤍'.repeat(Math.max(0, 3 - params.record.livesRemaining));

  const qualityLabel =
    params.record.livesRemaining === 3 && params.record.hintsUsed === 0
      ? 'Flawless Clean Solve'
      : params.record.livesRemaining === 3
        ? 'No Mistakes'
        : `${params.record.livesRemaining}/3 ${theme.treatPlural}`;

  const league = LEAGUES[params.leagueIndex] || LEAGUES[0];

  return [
    `${theme.critterEmoji} Critterdoku Daily — ${dateLabel} (${params.record.size}×${params.record.size})`,
    patches,
    `${treatsStr} ${qualityLabel} · 💡 ${params.record.hintsUsed} hints · ⏱ ${formatDuration(params.record.timeSeconds)}`,
    `🔥 ${params.record.multiplier}× Multiplier · 📅 ${params.dailyStreak}-Day Streak`,
    `⭐ ${params.record.score.toLocaleString()} pts · ${league.badge} #${params.leagueRank} ${league.name}`,
    `https://streetfite.github.io/critterdoku/`,
  ].join('\n');
}

export function buildProgressShareText(save: SaveState): string {
  const theme = getTheme(save.activeTheme);
  const league = LEAGUES[save.leagueIndex] || LEAGUES[0];
  const cleanRate =
    save.totalSolved > 0 ? Math.round((save.cleanSolves / save.totalSolved) * 100) : 0;

  return [
    `${theme.critterEmoji} ${save.playerName} on Critterdoku!`,
    `${league.badge} ${league.name} · Level ${save.campaignLevel}`,
    `⭐ ${save.lifetimePoints.toLocaleString()} pts · ✅ ${save.totalSolved} solved (${cleanRate}% clean)`,
    `📅 ${save.dailyStreak}d Daily Streak · 🔥 Best ${save.bestWinStreak} Win Streak`,
    `🎨 ${save.unlockedThemes.length}/${THEMES.length} critters unlocked`,
    `Join me on the live leaderboard: https://streetfite.github.io/critterdoku/`,
  ].join('\n');
}

/** Direct clipboard copy (never opens iOS Share sheet — safe for Sync Codes & Cloud Keys!) */
export async function copyTextOnly(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0.01';
    ta.style.userSelect = 'text';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function shareOrCopyText(
  text: string,
  title = 'Critterdoku'
): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch {
      // Fall through to clipboard
    }
  }
  return (await copyTextOnly(text)) ? 'copied' : 'failed';
}
