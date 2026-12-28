import { parseDateKey } from '../engine/prng';
import { LEAGUES } from './leagues';
import type { DailyRecord } from './storage';
import { getTheme, type ThemeId } from './themes';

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
  ].join('\n');
}

export async function shareOrCopyText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'Critterdoku Daily', text });
      return 'shared';
    } catch {
      // Fall through to clipboard if user canceled or share not allowed
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      // Fallback below
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return 'copied';
  } catch {
    return 'failed';
  }
}
