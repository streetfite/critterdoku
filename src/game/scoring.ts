export interface ScoreBreakdown {
  basePoints: number;
  flawlessBonus: number;
  pureLogicBonus: number;
  subtotal: number;
  multiplier: number;
  totalPoints: number;
  isFlawless: boolean;
  isPureLogic: boolean;
  isCleanSolve: boolean;
  earnedHint: boolean;
  earnedHintReason: string | null;
  nextCleanSolveHintProgress: number;
  earnedShield: boolean;
}

export const MAX_MULTIPLIER = 5;
export const STARTING_HINTS = 1;
export const MAX_HINTS = 5;
export const CLEAN_SOLVES_PER_HINT = 5;
export const MAX_SHIELDS = 2;

/** Returns base per-critter & completion points scaled by grid size */
export function getSizeScoreConfig(size: number): { perCritter: number; clearBonus: number } {
  switch (size) {
    case 4:
      return { perCritter: 80, clearBonus: 250 };
    case 5:
      return { perCritter: 100, clearBonus: 350 };
    case 6:
      return { perCritter: 120, clearBonus: 450 };
    case 7:
      return { perCritter: 140, clearBonus: 550 };
    case 8:
      return { perCritter: 165, clearBonus: 700 };
    case 9:
      return { perCritter: 190, clearBonus: 850 };
    case 10:
    default:
      return { perCritter: 220, clearBonus: 1050 };
  }
}

/** Multiplier for the NEXT completed game given current consecutive win streak (0 -> 1x, 1 -> 2x ... 4+ -> 5x) */
export function getMultiplierForStreak(currentWinStreakBeforeWin: number): number {
  return Math.min(MAX_MULTIPLIER, Math.max(1, currentWinStreakBeforeWin + 1));
}

export function calculateWinScore(params: {
  size: number;
  placedByPlayer: number;
  livesRemaining: number;
  hintsUsed: number;
  winStreakBeforeWin: number;
  cleanSolveHintProgressBeforeWin?: number;
  dailyStreakAfterWin?: number;
  isDaily?: boolean;
}): ScoreBreakdown {
  const { perCritter, clearBonus } = getSizeScoreConfig(params.size);
  const basePoints = params.placedByPlayer * perCritter + clearBonus;

  const isFlawless = params.livesRemaining === 3;
  const isPureLogic = params.hintsUsed === 0;
  const isCleanSolve = isFlawless && isPureLogic;

  const flawlessBonus = isFlawless ? Math.round(basePoints * 0.5) : 0;
  const pureLogicBonus = isPureLogic ? Math.round(basePoints * 0.25) : 0;
  const subtotal = basePoints + flawlessBonus + pureLogicBonus;

  const multiplier = getMultiplierForStreak(params.winStreakBeforeWin);
  const totalPoints = subtotal * multiplier;

  const newWinStreak = params.winStreakBeforeWin + 1;

  // Tighter earned hint economy:
  // - Clean Daily Challenge earns +1 hint directly
  // - Otherwise every 5th Clean Solve earns +1 hint
  let nextCleanProgress = params.cleanSolveHintProgressBeforeWin ?? 0;
  let earnedHint = false;
  let earnedHintReason: string | null = null;

  if (isCleanSolve) {
    if (params.isDaily) {
      earnedHint = true;
      earnedHintReason = 'Clean Daily Solve';
    } else {
      nextCleanProgress += 1;
      if (nextCleanProgress >= CLEAN_SOLVES_PER_HINT) {
        earnedHint = true;
        earnedHintReason = `${CLEAN_SOLVES_PER_HINT} Clean Solves`;
        nextCleanProgress = 0;
      }
    }
  }

  // Earn a Streak Shield every 5 consecutive wins OR every 5-day Daily Streak
  const earnedShield =
    newWinStreak % 5 === 0 ||
    (Boolean(params.isDaily) &&
      (params.dailyStreakAfterWin ?? 0) > 0 &&
      (params.dailyStreakAfterWin ?? 0) % 5 === 0);

  return {
    basePoints,
    flawlessBonus,
    pureLogicBonus,
    subtotal,
    multiplier,
    totalPoints,
    isFlawless,
    isPureLogic,
    isCleanSolve,
    earnedHint,
    earnedHintReason,
    nextCleanSolveHintProgress: nextCleanProgress,
    earnedShield,
  };
}
