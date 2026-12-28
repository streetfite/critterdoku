import {
  generateCampaignPuzzle,
  generateDailyPuzzle,
  generateFreePlayPuzzle,
  getDailySizeForDate,
  getTutorialPuzzle,
} from '../engine/generator';
import { computeTeachingHint } from '../engine/hints';
import { formatDateKey, parseDateKey } from '../engine/prng';
import type { CellState, DifficultyId, GameMode, Puzzle, TeachingHint } from '../engine/types';
import { DIFFICULTIES } from '../engine/types';
import {
  LEAGUES,
  buildWeeklyLeaderboard,
  getDaysLeftInWeek,
  getPlayerLeagueRank,
} from '../game/leagues';
import {
  MAX_HINTS,
  MAX_SHIELDS,
  calculateWinScore,
  getMultiplierForStreak,
  getSizeScoreConfig,
  type ScoreBreakdown,
} from '../game/scoring';
import { buildDailyShareText, formatDuration, shareOrCopyText } from '../game/share';
import { sound } from '../game/sound';
import {
  exportSyncCode,
  importSyncCode,
  reconcileCalendarAndUnlocks,
  saveState,
  type DailyRecord,
  type SaveState,
} from '../game/storage';
import { THEMES, getTheme, type ThemeId } from '../game/themes';
import { BoardView } from './board';
import { launchConfetti } from './confetti';

type TabId = 'play' | 'daily' | 'leagues' | 'themes';

interface ActiveSession {
  mode: GameMode;
  puzzle: Puzzle;
  title: string;
  board: CellState[][];
  lives: number;
  hintsUsed: number;
  placedByPlayer: number;
  startedAt: number;
  difficulty?: DifficultyId;
  dailyDateKey?: string;
  isArchiveDaily?: boolean;
  activeHint: TeachingHint | null;
  status: 'playing' | 'won' | 'lost';
  tutorialStep: number;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class CritterdokuApp {
  private root: HTMLElement;
  private save: SaveState;
  private tab: TabId = 'play';
  private session: ActiveSession | null = null;
  private boardView: BoardView | null = null;
  private calendarMonth: Date;
  private modalHtml: string | null = null;
  private toastTimer: number | null = null;

  constructor(root: HTMLElement, initialSave: SaveState) {
    this.root = root;
    this.save = initialSave;
    const now = new Date();
    this.calendarMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    sound.enabled = this.save.settings.soundEnabled;
    this.applyThemeVars();

    // Offer guided tutorial on very first visit
    if (!this.save.tutorialDone && this.save.totalSolved === 0) {
      this.startTutorial();
    } else {
      this.render();
    }
  }

  private applyThemeVars(): void {
    const t = getTheme(this.save.activeTheme);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--accent', t.accent);
    rootStyle.setProperty('--accent-dark', t.accentDark);
    rootStyle.setProperty('--accent-soft', t.accentSoft);
  }

  private persist(): void {
    saveState(this.save);
  }

  private showToast(message: string): void {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    if (this.toastTimer) window.clearTimeout(this.toastTimer);

    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    document.body.appendChild(el);
    this.toastTimer = window.setTimeout(() => el.remove(), 2600);
  }

  // ========== Session Launchers ==========
  private createInitialBoard(puzzle: Puzzle, useStarter: boolean): CellState[][] {
    const board: CellState[][] = Array.from({ length: puzzle.size }, () =>
      Array<CellState>(puzzle.size).fill('empty')
    );
    if (useStarter) {
      for (const r of puzzle.starterRows) {
        const c = puzzle.solution[r];
        if (c !== undefined) board[r][c] = 'critter';
      }
    }
    return board;
  }

  public startCampaign(): void {
    const level = this.save.campaignLevel;
    const puzzle = generateCampaignPuzzle(level);
    const useStarter = this.save.settings.preplacedStarter;
    this.session = {
      mode: 'campaign',
      puzzle,
      title: `Level ${level}`,
      board: this.createInitialBoard(puzzle, useStarter),
      lives: 3,
      hintsUsed: 0,
      placedByPlayer: 0,
      startedAt: Date.now(),
      activeHint: null,
      status: 'playing',
      tutorialStep: 0,
    };
    this.render();
  }

  public startDaily(dateKey: string = formatDateKey()): void {
    const today = formatDateKey();
    const existing = this.save.dailyRecords[dateKey];
    if (existing) {
      this.openDailyRecordModal(existing);
      return;
    }
    const puzzle = generateDailyPuzzle(dateKey);
    const d = parseDateKey(dateKey);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    this.session = {
      mode: 'daily',
      puzzle,
      title: dateKey === today ? `Daily · ${label}` : `Archive · ${label}`,
      board: this.createInitialBoard(puzzle, false),
      lives: 3,
      hintsUsed: 0,
      placedByPlayer: 0,
      startedAt: Date.now(),
      dailyDateKey: dateKey,
      isArchiveDaily: dateKey !== today,
      activeHint: null,
      status: 'playing',
      tutorialStep: 0,
    };
    this.render();
  }

  public startFreePlay(difficulty: DifficultyId): void {
    const nonce = this.save.freePlayCount++;
    this.persist();
    const puzzle = generateFreePlayPuzzle(difficulty, nonce);
    const def = DIFFICULTIES.find((d) => d.id === difficulty) || DIFFICULTIES[1];
    this.session = {
      mode: 'freeplay',
      puzzle,
      title: `${def.label} ${def.size}×${def.size}`,
      board: this.createInitialBoard(puzzle, this.save.settings.preplacedStarter),
      lives: 3,
      hintsUsed: 0,
      placedByPlayer: 0,
      startedAt: Date.now(),
      difficulty,
      activeHint: null,
      status: 'playing',
      tutorialStep: 0,
    };
    this.render();
  }

  public startTutorial(): void {
    const puzzle = getTutorialPuzzle();
    this.session = {
      mode: 'tutorial',
      puzzle,
      title: 'Quick Tutorial',
      board: this.createInitialBoard(puzzle, false),
      lives: 3,
      hintsUsed: 0,
      placedByPlayer: 0,
      startedAt: Date.now(),
      activeHint: null,
      status: 'playing',
      tutorialStep: 0,
    };
    this.render();
  }

  // ========== Gameplay Actions ==========
  private countPlacedCritters(board: CellState[][]): number {
    let count = 0;
    for (const row of board) {
      for (const cell of row) if (cell === 'critter') count++;
    }
    return count;
  }

  private getLiveBoardScore(): number {
    if (!this.session) return 0;
    const { perCritter } = getSizeScoreConfig(this.session.puzzle.size);
    return this.session.placedByPlayer * perCritter;
  }

  private handleToggleX(r: number, c: number, nextState: 'x' | 'empty'): void {
    if (!this.session || this.session.status !== 'playing') return;
    if (this.session.board[r][c] === 'critter') return;
    this.session.board[r][c] = nextState;
    if (nextState === 'x') sound.markX();
    else sound.eraseX();

    if (this.session.mode === 'tutorial' && this.session.tutorialStep === 0 && nextState === 'x') {
      this.session.tutorialStep = 1;
      this.updateTutorialCoach();
    }

    // Clear hint highlight if the player acted on it
    if (this.session.activeHint) {
      this.session.activeHint = null;
      this.boardView?.setHint(null);
      this.renderGameFooter();
    }
    this.boardView?.renderCell(r, c, nextState === 'x' ? 'pop' : undefined);
  }

  private handleAttemptPlaceCritter(r: number, c: number): void {
    if (!this.session || this.session.status !== 'playing') return;
    if (this.session.board[r][c] === 'critter') return;

    const isCorrect = this.session.puzzle.solution[r] === c;
    if (isCorrect) {
      this.session.board[r][c] = 'critter';
      this.session.placedByPlayer++;
      sound.placeCritter();
      this.boardView?.renderCell(r, c, 'pop');

      if (this.session.activeHint) {
        this.session.activeHint = null;
        this.boardView?.setHint(null);
        this.renderGameFooter();
      }

      if (this.session.mode === 'tutorial' && this.session.tutorialStep < 2) {
        this.session.tutorialStep = 2;
        this.updateTutorialCoach();
      }

      this.updateGameHud();

      if (this.countPlacedCritters(this.session.board) === this.session.puzzle.size) {
        this.handleWin();
      }
    } else {
      // Mistake!
      this.session.lives = Math.max(0, this.session.lives - 1);
      sound.mistake();
      this.boardView?.renderCell(r, c, 'mistake');
      this.updateGameHud();

      if (this.session.lives === 0) {
        this.handleLose();
      }
    }
  }

  private handleRequestHint(): void {
    if (!this.session || this.session.status !== 'playing') return;
    const isTutorial = this.session.mode === 'tutorial';
    if (!isTutorial && this.save.hints <= 0) {
      this.showToast('Earn hints by completing clean solves (no mistakes & no hints)!');
      return;
    }

    const theme = getTheme(this.save.activeTheme);
    const hint = computeTeachingHint(
      this.session.puzzle,
      this.session.board,
      theme.critterSingular
    );
    if (!hint) return;

    if (!isTutorial) {
      this.save.hints = Math.max(0, this.save.hints - 1);
      this.session.hintsUsed++;
      this.persist();
    } else if (this.session.tutorialStep === 2) {
      this.session.tutorialStep = 3;
      this.updateTutorialCoach();
    }

    sound.hint();
    this.session.activeHint = hint;
    this.boardView?.setHint(hint);
    this.renderGameFooter();
  }

  private handleApplyHintAction(): void {
    if (!this.session || !this.session.activeHint) return;
    const hint = this.session.activeHint;
    if (hint.kind === 'wrong_x') {
      for (const p of hint.actionCells) {
        if (this.session.board[p.r][p.c] === 'x') {
          this.session.board[p.r][p.c] = 'empty';
          this.boardView?.renderCell(p.r, p.c);
        }
      }
      sound.eraseX();
    } else {
      for (const p of hint.actionCells) {
        if (this.session.board[p.r][p.c] === 'empty') {
          this.session.board[p.r][p.c] = 'x';
          this.boardView?.renderCell(p.r, p.c, 'pop');
        }
      }
      sound.markX();
    }
    this.session.activeHint = null;
    this.boardView?.setHint(null);
    this.renderGameFooter();
  }

  private handleWin(): void {
    if (!this.session) return;
    this.session.status = 'won';
    const theme = getTheme(this.save.activeTheme);
    sound.win();
    launchConfetti(theme.accent);

    if (this.session.mode === 'tutorial') {
      this.save.tutorialDone = true;
      this.persist();
      this.openTutorialCompleteModal();
      return;
    }

    const timeSeconds = Math.max(1, Math.round((Date.now() - this.session.startedAt) / 1000));
    const isTodayDaily =
      this.session.mode === 'daily' && !this.session.isArchiveDaily && Boolean(this.session.dailyDateKey);

    // Compute updated daily streak before scoring so 5-day shield milestones trigger accurately
    let newDailyStreak = this.save.dailyStreak;
    if (isTodayDaily && this.session.dailyDateKey) {
      const todayKey = this.session.dailyDateKey;
      if (this.save.lastDailyDate !== todayKey) {
        newDailyStreak = this.save.dailyStreak + 1;
        this.save.dailyStreak = newDailyStreak;
        this.save.bestDailyStreak = Math.max(this.save.bestDailyStreak, newDailyStreak);
        this.save.lastDailyDate = todayKey;
      }
    }

    const breakdown = calculateWinScore({
      size: this.session.puzzle.size,
      placedByPlayer: Math.max(1, this.session.placedByPlayer),
      livesRemaining: this.session.lives,
      hintsUsed: this.session.hintsUsed,
      winStreakBeforeWin: this.save.currentWinStreak,
      dailyStreakAfterWin: newDailyStreak,
      isDaily: isTodayDaily,
    });

    // Apply stats & rewards
    this.save.totalSolved += 1;
    if (breakdown.isCleanSolve) this.save.cleanSolves += 1;
    this.save.currentWinStreak += 1;
    this.save.bestWinStreak = Math.max(this.save.bestWinStreak, this.save.currentWinStreak);
    this.save.lifetimePoints += breakdown.totalPoints;
    this.save.weeklyPoints += breakdown.totalPoints;

    if (breakdown.earnedHint) {
      this.save.hints = Math.min(MAX_HINTS, this.save.hints + 1);
    }
    if (breakdown.earnedShield) {
      this.save.streakShields = Math.min(MAX_SHIELDS, this.save.streakShields + 1);
    }
    if (this.session.mode === 'campaign') {
      this.save.campaignLevel += 1;
    }

    let dailyRecord: DailyRecord | null = null;
    if (this.session.mode === 'daily' && this.session.dailyDateKey) {
      dailyRecord = {
        dateKey: this.session.dailyDateKey,
        size: this.session.puzzle.size,
        score: breakdown.totalPoints,
        livesRemaining: this.session.lives,
        hintsUsed: this.session.hintsUsed,
        multiplier: breakdown.multiplier,
        timeSeconds,
      };
      this.save.dailyRecords[this.session.dailyDateKey] = dailyRecord;
    }

    const { newlyUnlocked } = reconcileCalendarAndUnlocks(this.save);
    this.persist();

    this.openWinModal(breakdown, timeSeconds, dailyRecord, newlyUnlocked);
  }

  private handleLose(): void {
    if (!this.session) return;
    this.session.status = 'lost';
    sound.lose();

    if (this.session.mode === 'tutorial') {
      this.openLoseModal(false);
      return;
    }

    const canShield = this.save.streakShields > 0 && this.save.currentWinStreak > 0;
    this.openLoseModal(canShield);
  }

  private restartCurrentBoard(useShield: boolean): void {
    if (!this.session) return;
    if (this.session.mode !== 'tutorial') {
      if (useShield && this.save.streakShields > 0) {
        this.save.streakShields -= 1;
        this.showToast(`🛡️ Streak Shield kept your ${getMultiplierForStreak(this.save.currentWinStreak)}× multiplier!`);
      } else {
        this.save.currentWinStreak = 0;
      }
      this.persist();
    }

    const useStarter =
      this.session.mode !== 'daily' &&
      this.session.mode !== 'tutorial' &&
      this.save.settings.preplacedStarter;

    this.session.board = this.createInitialBoard(this.session.puzzle, useStarter);
    this.session.lives = 3;
    this.session.placedByPlayer = 0;
    this.session.activeHint = null;
    this.session.status = 'playing';
    this.session.startedAt = Date.now();
    this.modalHtml = null;
    this.render();
  }

  // ========== Modals ==========
  private openWinModal(
    b: ScoreBreakdown,
    timeSeconds: number,
    dailyRecord: DailyRecord | null,
    newlyUnlocked: ThemeId[]
  ): void {
    const theme = getTheme(this.save.activeTheme);
    const nextMult = getMultiplierForStreak(this.save.currentWinStreak);
    const lb = buildWeeklyLeaderboard({
      weekKey: this.save.weekKey,
      leagueIndex: this.save.leagueIndex,
      playerName: this.save.playerName,
      playerTheme: this.save.activeTheme,
      playerWeeklyPoints: this.save.weeklyPoints,
    });
    const leagueRank = getPlayerLeagueRank(lb);

    const shareText = dailyRecord
      ? buildDailyShareText({
          record: dailyRecord,
          themeId: this.save.activeTheme,
          dailyStreak: this.save.dailyStreak,
          leagueIndex: this.save.leagueIndex,
          leagueRank,
        })
      : null;

    const rewards: string[] = [];
    if (b.earnedHint) rewards.push('💡 +1 Hint earned');
    if (b.earnedShield) rewards.push('🛡️ +1 Streak Shield earned');
    for (const tid of newlyUnlocked) {
      const ut = getTheme(tid);
      rewards.push(`${ut.critterEmoji} Unlocked ${ut.name}!`);
    }

    const primaryAction =
      this.session?.mode === 'campaign'
        ? `<button class="btn-primary" data-action="win-next-campaign">Play Level ${this.save.campaignLevel}</button>`
        : this.session?.mode === 'freeplay' && this.session.difficulty
          ? `<button class="btn-primary" data-action="win-next-freeplay">Play Another ${this.session.puzzle.size}×${this.session.puzzle.size}</button>`
          : `<button class="btn-primary" data-action="go-home">Back to Home</button>`;

    this.modalHtml = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-hero">
            <div class="modal-mascot">${theme.critterSvg}</div>
            <h2 class="modal-title">Nice work!</h2>
            <p class="modal-sub">${escapeHtml(theme.winLine)}</p>
            <div class="home-stats-strip" style="margin-top:4px;">
              <span class="pill accent">🔥 ${b.multiplier}× Applied</span>
              <span class="pill">⏱ ${formatDuration(timeSeconds)}</span>
              ${b.isCleanSolve ? '<span class="pill green">✨ Clean Solve</span>' : ''}
            </div>
          </div>

          <div class="score-table">
            <div class="score-row"><span>Base puzzle</span><span>+${b.basePoints.toLocaleString()}</span></div>
            ${b.flawlessBonus > 0 ? `<div class="score-row"><span>Flawless (${theme.treatEmoji}×3)</span><span>+${b.flawlessBonus.toLocaleString()}</span></div>` : ''}
            ${b.pureLogicBonus > 0 ? `<div class="score-row"><span>Pure Logic (0 hints)</span><span>+${b.pureLogicBonus.toLocaleString()}</span></div>` : ''}
            <div class="score-row"><span>Win Streak Multiplier</span><span>×${b.multiplier}</span></div>
            <div class="score-row total"><span>Total Earned</span><span>+${b.totalPoints.toLocaleString()} pts</span></div>
          </div>

          ${
            rewards.length > 0
              ? `<div class="home-stats-strip">${rewards.map((r) => `<span class="pill gold">${escapeHtml(r)}</span>`).join('')}</div>`
              : ''
          }

          <div style="text-align:center;font-size:13px;font-weight:700;color:var(--ink-muted);">
            Next game multiplier: <strong style="color:var(--accent-dark)">${nextMult}×</strong> (${this.save.currentWinStreak} win streak)
          </div>

          ${
            shareText
              ? `<div class="share-preview">${escapeHtml(shareText)}</div>
                 <button class="btn-secondary" data-action="share-daily" data-share="${escapeHtml(shareText)}">📤 Share Daily Result</button>`
              : ''
          }

          ${primaryAction}
          ${this.session?.mode !== 'daily' ? `<button class="btn-secondary" data-action="go-home">Home</button>` : ''}
        </div>
      </div>
    `;
    this.renderModal();
  }

  private openLoseModal(canShield: boolean): void {
    const theme = getTheme(this.save.activeTheme);
    const missing = this.session
      ? this.session.puzzle.size - this.countPlacedCritters(this.session.board)
      : 0;
    const mult = getMultiplierForStreak(this.save.currentWinStreak);

    this.modalHtml = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-hero">
            <div class="modal-mascot" style="filter:grayscale(0.35)">${theme.critterSvg}</div>
            <h2 class="modal-title">${escapeHtml(theme.strikeTitle)}</h2>
            <p class="modal-sub">${escapeHtml(theme.strikeLine)}</p>
            <span class="pill" style="margin-top:4px;">${theme.critterPlural} still missing: ${missing}</span>
          </div>

          ${
            canShield
              ? `<button class="btn-primary" data-action="retry-shield">🛡️ Use Streak Shield & Retry (Keep ${mult}×)</button>
                 <button class="btn-secondary" data-action="retry-reset">Start Over (Reset to 1×)</button>`
              : `<button class="btn-primary" data-action="retry-reset">Start Over</button>`
          }
          <button class="btn-secondary" data-action="go-home">Back to Home</button>
        </div>
      </div>
    `;
    this.renderModal();
  }

  private openTutorialCompleteModal(): void {
    const theme = getTheme(this.save.activeTheme);
    this.modalHtml = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-hero">
            <div class="modal-mascot">${theme.critterSvg}</div>
            <h2 class="modal-title">You've got it!</h2>
            <p class="modal-sub">Every puzzle is 100% solvable with pure logic — no guessing needed.</p>
          </div>
          <div class="score-table">
            <div class="score-row"><span>Clean solves</span><span>Earn 💡 Hints + Bonus pts</span></div>
            <div class="score-row"><span>Win streaks</span><span>Build up to 🔥 5× Multiplier</span></div>
            <div class="score-row"><span>Points & streaks</span><span>Unlock 8 cozy critter themes</span></div>
          </div>
          <button class="btn-primary" data-action="start-campaign">Play Level ${this.save.campaignLevel}</button>
          <button class="btn-secondary" data-action="go-home">Go to Home</button>
        </div>
      </div>
    `;
    this.renderModal();
  }

  private openDailyRecordModal(record: DailyRecord): void {
    const lb = buildWeeklyLeaderboard({
      weekKey: this.save.weekKey,
      leagueIndex: this.save.leagueIndex,
      playerName: this.save.playerName,
      playerTheme: this.save.activeTheme,
      playerWeeklyPoints: this.save.weeklyPoints,
    });
    const shareText = buildDailyShareText({
      record,
      themeId: this.save.activeTheme,
      dailyStreak: this.save.dailyStreak,
      leagueIndex: this.save.leagueIndex,
      leagueRank: getPlayerLeagueRank(lb),
    });
    this.modalHtml = `
      <div class="modal-backdrop" data-action="close-modal-bg">
        <div class="modal-card">
          <div class="modal-hero">
            <h2 class="modal-title">Daily Completed!</h2>
            <p class="modal-sub">Already solved — share your result card below.</p>
          </div>
          <div class="share-preview">${escapeHtml(shareText)}</div>
          <button class="btn-primary" data-action="share-daily" data-share="${escapeHtml(shareText)}">📤 Share Result Card</button>
          <button class="btn-secondary" data-action="close-modal">Close</button>
        </div>
      </div>
    `;
    this.renderModal();
  }

  private openRulesModal(): void {
    const theme = getTheme(this.save.activeTheme);
    this.modalHtml = `
      <div class="modal-backdrop" data-action="close-modal-bg">
        <div class="modal-card">
          <h2 class="modal-title" style="text-align:center;">How to Play</h2>
          <div class="score-table" style="gap:10px;">
            <div><strong>1. One per color patch:</strong> Every colored region holds exactly one ${theme.critterSingular}.</div>
            <div><strong>2. One per row & column:</strong> No two ${theme.critterPlural} share a row or column.</div>
            <div><strong>3. No touching:</strong> ${theme.critterPlural} can't touch side-by-side or diagonally.</div>
            <div><strong>Controls:</strong> Tap once (or drag) to mark <strong>×</strong>. Tap an <strong>×</strong> to clear. <strong>Double-tap</strong> to place a ${theme.critterSingular}.</div>
            <div><strong>Lives & Hints:</strong> You have 3 ${theme.treatPlural}. Clean solves earn extra Teaching Hints!</div>
          </div>
          <button class="btn-primary" data-action="start-tutorial">Play Interactive Tutorial</button>
          <button class="btn-secondary" data-action="close-modal">Got it</button>
        </div>
      </div>
    `;
    this.renderModal();
  }

  private openProfileModal(): void {
    const theme = getTheme(this.save.activeTheme);
    const league = LEAGUES[this.save.leagueIndex];
    const cleanRate =
      this.save.totalSolved > 0
        ? Math.round((this.save.cleanSolves / this.save.totalSolved) * 100)
        : 0;

    this.modalHtml = `
      <div class="modal-backdrop" data-action="close-modal-bg">
        <div class="modal-card">
          <div class="modal-hero">
            <div class="modal-mascot">${theme.critterSvg}</div>
            <h2 class="modal-title">${escapeHtml(this.save.playerName)}</h2>
            <span class="pill gold">${league.badge} ${league.name}</span>
          </div>

          <label style="font-size:12px;font-weight:800;color:var(--ink-muted);">
            NICKNAME (SHOWN ON LEADERBOARD)
            <input id="nickname-input" class="text-input" maxlength="20" value="${escapeHtml(this.save.playerName)}" style="margin-top:4px;" />
          </label>

          <div class="score-table">
            <div class="score-row"><span>Lifetime Points</span><strong>${this.save.lifetimePoints.toLocaleString()}</strong></div>
            <div class="score-row"><span>Puzzles Solved</span><strong>${this.save.totalSolved}</strong></div>
            <div class="score-row"><span>Clean Solve Rate</span><strong>${cleanRate}%</strong></div>
            <div class="score-row"><span>Win Streak (Best)</span><strong>${this.save.currentWinStreak} (${this.save.bestWinStreak})</strong></div>
            <div class="score-row"><span>Daily Streak (Best)</span><strong>${this.save.dailyStreak} (${this.save.bestDailyStreak})</strong></div>
            <div class="score-row"><span>Streak Shields</span><strong>🛡️ ${this.save.streakShields}/${MAX_SHIELDS}</strong></div>
          </div>

          <button class="btn-primary" data-action="save-profile">Save & Close</button>
        </div>
      </div>
    `;
    this.renderModal();
  }

  private openSettingsModal(): void {
    const s = this.save.settings;
    this.modalHtml = `
      <div class="modal-backdrop" data-action="close-modal-bg">
        <div class="modal-card">
          <h2 class="modal-title" style="text-align:center;">Settings</h2>
          <div>
            <div class="setting-row">
              <div>
                <div class="setting-label">Sound Effects</div>
                <div class="setting-desc">Soft pops, chimes & win fanfare</div>
              </div>
              <button class="switch ${s.soundEnabled ? 'on' : ''}" role="switch" aria-checked="${s.soundEnabled}" data-action="toggle-sound" aria-label="Toggle sound"></button>
            </div>
            <div class="setting-row">
              <div>
                <div class="setting-label">Colorblind-Safe Regions</div>
                <div class="setting-desc">Overlay distinct patterns on color patches</div>
              </div>
              <button class="switch ${s.colorblindPatterns ? 'on' : ''}" role="switch" aria-checked="${s.colorblindPatterns}" data-action="toggle-colorblind" aria-label="Toggle colorblind patterns"></button>
            </div>
            <div class="setting-row">
              <div>
                <div class="setting-label">Pre-placed Starter Critter</div>
                <div class="setting-desc">Start Campaign & Free Play boards with 1 critter placed</div>
              </div>
              <button class="switch ${s.preplacedStarter ? 'on' : ''}" role="switch" aria-checked="${s.preplacedStarter}" data-action="toggle-starter" aria-label="Toggle pre-placed starter"></button>
            </div>
          </div>

          <div style="border-top:1.5px solid var(--border);padding-top:12px;display:flex;flex-direction:column;gap:8px;">
            <div class="setting-label">Device Backup / Sync Code</div>
            <div class="setting-desc">Copy your save code to back up or transfer to another device.</div>
            <div style="display:flex;gap:8px;">
              <button class="btn-small" style="flex:1;padding:10px;" data-action="copy-sync">📋 Copy Sync Code</button>
              <button class="btn-small secondary" style="flex:1;padding:10px;" data-action="toggle-import">📥 Restore Code</button>
            </div>
            <div id="import-box" style="display:none;flex-direction:column;gap:6px;">
              <textarea id="sync-input" class="sync-textarea" placeholder="Paste CD1:... sync code here"></textarea>
              <button class="btn-primary" style="padding:10px;" data-action="apply-sync">Restore Progress</button>
            </div>
          </div>

          <button class="btn-secondary" data-action="start-tutorial">Replay Interactive Tutorial</button>
          <button class="btn-primary" data-action="close-modal">Done</button>
        </div>
      </div>
    `;
    this.renderModal();
  }

  private renderModal(): void {
    const existing = document.querySelector('.modal-backdrop');
    if (existing) existing.remove();
    if (!this.modalHtml) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = this.modalHtml;
    const backdrop = wrapper.firstElementChild as HTMLElement;
    document.body.appendChild(backdrop);
    this.bindActions(backdrop);
  }

  private closeModal(): void {
    this.modalHtml = null;
    const existing = document.querySelector('.modal-backdrop');
    if (existing) existing.remove();
  }

  // ========== Rendering Screens ==========
  public render(): void {
    this.applyThemeVars();
    this.closeModal();
    window.scrollTo(0, 0);

    if (this.session) {
      this.renderGameScreen();
      return;
    }

    let content = '';
    if (this.tab === 'play') content = this.buildHomeHtml();
    else if (this.tab === 'daily') content = this.buildDailyHtml();
    else if (this.tab === 'leagues') content = this.buildLeaguesHtml();
    else content = this.buildThemesHtml();

    this.root.innerHTML = `${content}${this.buildBottomNavHtml()}`;
    this.bindActions(this.root);
  }

  private buildTopBarHtml(title?: string): string {
    const theme = getTheme(this.save.activeTheme);
    return `
      <div class="top-bar">
        <button class="icon-btn avatar-btn" data-action="open-profile" aria-label="Profile">${theme.critterSvg}</button>
        ${title ? `<strong style="font-size:17px;">${escapeHtml(title)}</strong>` : `<div class="pill gold">${LEAGUES[this.save.leagueIndex].badge} ${this.save.lifetimePoints.toLocaleString()} pts</div>`}
        <button class="icon-btn" data-action="open-settings" aria-label="Settings">⚙️</button>
      </div>
    `;
  }

  private buildHomeHtml(): string {
    const theme = getTheme(this.save.activeTheme);
    const today = new Date();
    const todayKey = formatDateKey(today);
    const dailyDone = Boolean(this.save.dailyRecords[todayKey]);
    const dailySize = getDailySizeForDate(todayKey);
    const monthShort = today.toLocaleDateString('en-US', { month: 'short' });
    const mult = getMultiplierForStreak(this.save.currentWinStreak);

    return `
      <main class="screen">
        ${this.buildTopBarHtml()}

        ${
          this.save.lastWeekPromotionBanner
            ? `<div class="promo-banner">
                 <span>🎉 ${escapeHtml(this.save.lastWeekPromotionBanner)}</span>
                 <button data-action="dismiss-promo" style="font-weight:900;padding:2px 6px;">✕</button>
               </div>`
            : ''
        }

        <button class="daily-banner ${dailyDone ? 'done' : ''}" data-action="start-today-daily">
          <div class="date-badge">
            <span class="month">${monthShort}</span>
            <span class="day">${today.getDate()}</span>
          </div>
          <div class="daily-banner-text">
            <div class="daily-banner-title">Daily Challenge · ${dailySize}×${dailySize}</div>
            <div class="daily-banner-sub">${dailyDone ? 'Done for today! Tap to share result card.' : 'One board, same for everyone'}</div>
          </div>
          <span style="font-size:20px;">${dailyDone ? '✅' : '›'}</span>
        </button>

        <div class="home-stats-strip">
          <span class="pill accent">🔥 ${mult}× Next</span>
          <span class="pill">📅 ${this.save.dailyStreak}d Streak</span>
          <span class="pill gold">💡 ${this.save.hints} Hints</span>
          ${this.save.streakShields > 0 ? `<span class="pill green">🛡️ ${this.save.streakShields}</span>` : ''}
        </div>

        <div class="hero-brand">
          <div class="hero-mascot">${theme.critterSvg}</div>
          <h1 class="hero-title">Critter<span>doku</span></h1>
          <p class="hero-tagline">${escapeHtml(theme.tagline)}</p>
        </div>

        <div class="home-actions">
          <button class="btn-primary" data-action="start-campaign">
            Play Level ${this.save.campaignLevel}
          </button>

          <div class="card" style="padding:12px;">
            <div style="font-size:12px;font-weight:800;color:var(--ink-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;">
              Free Play — Pick Your Size
            </div>
            <div class="freeplay-row">
              ${DIFFICULTIES.map(
                (d) => `
                  <button class="diff-chip" data-action="start-freeplay" data-diff="${d.id}">
                    <strong>${d.label}</strong>
                    <span>${d.size}×${d.size}</span>
                  </button>`
              ).join('')}
            </div>
          </div>
        </div>
      </main>
    `;
  }

  private buildDailyHtml(): string {
    const today = new Date();
    const todayKey = formatDateKey(today);
    const year = this.calendarMonth.getFullYear();
    const month = this.calendarMonth.getMonth();
    const monthLabel = this.calendarMonth.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();

    const cells: string[] = [];
    for (let i = 0; i < firstDow; i++) cells.push('<div></div>');

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const key = formatDateKey(d);
      const isFuture = d > today && key !== todayKey;
      const rec = this.save.dailyRecords[key];
      const isToday = key === todayKey;

      cells.push(`
        <button
          class="cal-day ${rec ? 'done' : ''} ${isToday ? 'today' : ''} ${isFuture ? 'future' : ''}"
          ${isFuture ? 'disabled' : `data-action="open-daily-date" data-date="${key}"`}
        >
          <span>${day}</span>
          <span class="cal-mark">${rec ? '✓' : isToday ? '★' : ''}</span>
        </button>
      `);
    }

    const totalDailies = Object.keys(this.save.dailyRecords).length;

    return `
      <main class="screen">
        ${this.buildTopBarHtml('Daily Archive')}

        <div class="home-stats-strip">
          <span class="pill accent">📅 ${this.save.dailyStreak}-Day Streak</span>
          <span class="pill">🏆 Best: ${this.save.bestDailyStreak}d</span>
          <span class="pill green">✅ ${totalDailies} Solved</span>
        </div>

        <div class="card">
          <div class="calendar-header">
            <button class="icon-btn" data-action="cal-prev" aria-label="Previous month">‹</button>
            <strong style="font-size:16px;">${monthLabel}</strong>
            <button class="icon-btn" data-action="cal-next" ${isCurrentMonth ? 'disabled style="opacity:0.35"' : ''} aria-label="Next month">›</button>
          </div>
          <div class="calendar-grid">
            ${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<div class="cal-dow">${d}</div>`).join('')}
            ${cells.join('')}
          </div>
        </div>

        <div class="card" style="font-size:13px;color:var(--ink-muted);line-height:1.45;">
          <strong>Daily Schedule:</strong> Boards gently ramp across the week — Mon/Tue <strong>6×6</strong>, Wed/Thu <strong>7×7</strong>, Fri/Sat <strong>8×8</strong>, and Sunday <strong>9×9</strong>. Tap any past date to play it or share your result card!
        </div>
      </main>
    `;
  }

  private buildLeaguesHtml(): string {
    const league = LEAGUES[this.save.leagueIndex];
    const entries = buildWeeklyLeaderboard({
      weekKey: this.save.weekKey,
      leagueIndex: this.save.leagueIndex,
      playerName: this.save.playerName,
      playerTheme: this.save.activeTheme,
      playerWeeklyPoints: this.save.weeklyPoints,
    });
    const playerRank = getPlayerLeagueRank(entries);
    const canPromote = this.save.leagueIndex < LEAGUES.length - 1;

    const rowsHtml = entries
      .map((e, idx) => {
        const t = getTheme(e.themeId);
        const divider =
          canPromote && idx === 5
            ? `<div class="promo-divider">▲ Top 5 Promote to ${LEAGUES[this.save.leagueIndex + 1].name} ▲</div>`
            : '';
        const medal = e.rank === 1 ? '🥇' : e.rank === 2 ? '🥈' : e.rank === 3 ? '🥉' : `#${e.rank}`;
        return `
          ${divider}
          <div class="lb-row ${e.isPlayer ? 'is-player' : ''}">
            <div class="lb-rank">${medal}</div>
            <div class="lb-avatar">${t.critterSvg}</div>
            <div class="lb-name">${escapeHtml(e.name)}${e.isPlayer ? ' (You)' : ''}</div>
            <div class="lb-pts">${e.points.toLocaleString()}</div>
          </div>
        `;
      })
      .join('');

    return `
      <main class="screen">
        ${this.buildTopBarHtml('Weekly League')}

        <div class="card league-hero">
          <div class="league-badge-big">${league.badge}</div>
          <strong style="font-size:20px;">${league.name}</strong>
          <div class="home-stats-strip" style="margin-top:4px;">
            <span class="pill accent">Rank #${playerRank}</span>
            <span class="pill gold">${this.save.weeklyPoints.toLocaleString()} pts this week</span>
            <span class="pill">⏳ ${getDaysLeftInWeek()}</span>
          </div>
          ${
            canPromote
              ? `<div style="font-size:12px;color:var(--ink-muted);margin-top:4px;">
                   Instant promote at <strong>${league.instantPromotePoints.toLocaleString()} pts</strong> or finish Top 5 on Sunday!
                 </div>`
              : `<div style="font-size:12px;color:var(--ink-muted);margin-top:4px;">Highest league reached — defend your crown!</div>`
          }
        </div>

        <div class="league-list">${rowsHtml}</div>
      </main>
    `;
  }

  private buildThemesHtml(): string {
    return `
      <main class="screen">
        ${this.buildTopBarHtml('Critter Themes')}

        <div class="home-stats-strip">
          <span class="pill gold">⭐ ${this.save.lifetimePoints.toLocaleString()} lifetime pts</span>
          <span class="pill">📅 Best Daily Streak: ${this.save.bestDailyStreak}d</span>
        </div>

        <div class="theme-grid">
          ${THEMES.map((t) => {
            const unlocked = this.save.unlockedThemes.includes(t.id);
            const active = this.save.activeTheme === t.id;
            return `
              <button
                class="theme-card ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}"
                ${unlocked ? `data-action="select-theme" data-theme="${t.id}"` : 'disabled'}
              >
                <div class="theme-preview-row">
                  <div class="theme-preview-critter">${t.critterSvg}</div>
                  <div class="theme-preview-treat">${t.treatSvg}</div>
                </div>
                <div class="theme-card-name">${escapeHtml(t.name)}</div>
                <div class="theme-card-meta">Lives: ${escapeHtml(t.treatPlural)}</div>
                ${
                  active
                    ? `<span class="pill accent" style="font-size:11px;padding:3px 9px;">Equipped</span>`
                    : unlocked
                      ? `<span class="pill green" style="font-size:11px;padding:3px 9px;">Tap to Equip</span>`
                      : `<span class="pill" style="font-size:11px;padding:3px 9px;">🔒 ${escapeHtml(t.unlock.label)}</span>`
                }
              </button>
            `;
          }).join('')}
        </div>
      </main>
    `;
  }

  private buildBottomNavHtml(): string {
    const items: Array<{ id: TabId; icon: string; label: string }> = [
      { id: 'play', icon: '🎮', label: 'Play' },
      { id: 'daily', icon: '📅', label: 'Daily' },
      { id: 'leagues', icon: '🏆', label: 'Leagues' },
      { id: 'themes', icon: '🎨', label: 'Themes' },
    ];
    return `
      <nav class="bottom-nav" aria-label="Main navigation">
        ${items
          .map(
            (item) => `
              <button class="nav-item ${this.tab === item.id ? 'active' : ''}" data-action="switch-tab" data-tab="${item.id}">
                <span class="nav-icon">${item.icon}</span>
                <span>${item.label}</span>
              </button>`
          )
          .join('')}
      </nav>
    `;
  }

  // ========== Game Screen Rendering ==========
  private renderGameScreen(): void {
    if (!this.session) return;
    const theme = getTheme(this.save.activeTheme);
    const mult = getMultiplierForStreak(this.save.currentWinStreak);

    this.root.innerHTML = `
      <main class="screen game-screen ${this.session.mode === 'tutorial' ? 'tutorial-mode' : ''}">
        <div class="top-bar">
          <button class="icon-btn" data-action="go-home" aria-label="Back to Home">‹</button>
          <div class="game-header-center">
            <span class="game-level-label">${escapeHtml(this.session.title)}</span>
            <span class="game-score-line">
              <span id="hud-score">SCORE ${this.getLiveBoardScore()}</span>
              ${this.session.mode !== 'tutorial' ? `<span class="mult-chip">🔥 ${mult}×</span>` : ''}
            </span>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="icon-btn" data-action="open-rules" aria-label="How to play">?</button>
            <button class="icon-btn" data-action="open-settings" aria-label="Settings">⚙️</button>
          </div>
        </div>

        <div class="hud-row">
          <div class="progress-pill">
            ${theme.critterSvg}
            <span id="hud-progress">${this.countPlacedCritters(this.session.board)}/${this.session.puzzle.size}</span>
          </div>
          <div class="lives-pill" id="hud-lives" aria-label="Remaining lives">
            ${this.buildLivesHtml()}
          </div>
        </div>

        <div class="rules-strip">
          <div class="rule-chip">1 ${theme.critterSingular} per patch</div>
          <div class="rule-chip">1 per row & col</div>
          <div class="rule-chip">Can't touch</div>
        </div>

        ${this.session.mode === 'tutorial' ? `<div class="tutorial-coach" id="tutorial-coach"></div>` : ''}

        <div class="board-wrap" id="board-mount"></div>

        <div class="game-footer" id="game-footer"></div>
      </main>
    `;

    this.bindActions(this.root);
    this.updateTutorialCoach();
    this.renderGameFooter();

    const mount = document.getElementById('board-mount')!;
    this.boardView = new BoardView(
      mount,
      this.session.puzzle,
      this.session.board,
      theme,
      this.save.settings.colorblindPatterns,
      {
        onToggleX: (r, c, nextState) => this.handleToggleX(r, c, nextState),
        onAttemptPlaceCritter: (r, c) => this.handleAttemptPlaceCritter(r, c),
      }
    );
    if (this.session.activeHint) {
      this.boardView.setHint(this.session.activeHint);
    }
  }

  private buildLivesHtml(): string {
    const theme = getTheme(this.save.activeTheme);
    const lives = this.session?.lives ?? 3;
    return [0, 1, 2]
      .map(
        (i) =>
          `<span class="treat-life ${i >= lives ? 'lost' : ''}">${theme.treatSvg}</span>`
      )
      .join('');
  }

  private updateGameHud(): void {
    if (!this.session) return;
    const scoreEl = document.getElementById('hud-score');
    const progEl = document.getElementById('hud-progress');
    const livesEl = document.getElementById('hud-lives');
    if (scoreEl) scoreEl.textContent = `SCORE ${this.getLiveBoardScore()}`;
    if (progEl) {
      progEl.textContent = `${this.countPlacedCritters(this.session.board)}/${this.session.puzzle.size}`;
    }
    if (livesEl) livesEl.innerHTML = this.buildLivesHtml();
  }

  private updateTutorialCoach(): void {
    if (!this.session || this.session.mode !== 'tutorial') return;
    const el = document.getElementById('tutorial-coach');
    if (!el) return;
    const theme = getTheme(this.save.activeTheme);
    const messages = [
      `<strong>Step 1:</strong> Tap (or swipe across) squares to mark <strong>×</strong> where no ${theme.critterSingular} can go. Try tapping any square!`,
      `<strong>Step 2:</strong> Great! Now <strong>double-tap</strong> Row 1, Column 2 (top-center coral patch) to place your first ${theme.critterSingular}.`,
      `<strong>Step 3:</strong> Nice! Now tap <strong>💡 Teaching Hint</strong> below — it teaches the next strategic move instead of just giving away answers.`,
      `<strong>Step 4:</strong> Awesome! Finish placing all 4 ${theme.critterPlural} — one per patch, row, and column, and none touching!`,
    ];
    el.innerHTML = messages[Math.min(messages.length - 1, this.session.tutorialStep)];
  }

  private renderGameFooter(): void {
    if (!this.session) return;
    const footer = document.getElementById('game-footer');
    if (!footer) return;
    const hint = this.session.activeHint;

    if (hint) {
      footer.innerHTML = `
        <div class="hint-card">
          <div class="hint-card-title">💡 ${escapeHtml(hint.title)}</div>
          <p class="hint-card-body">${escapeHtml(hint.explanation)}</p>
          <div class="hint-card-actions">
            ${
              hint.actionLabel && hint.actionCells.length > 0
                ? `<button class="btn-primary" style="padding:11px 16px;font-size:15px;" data-action="apply-hint">${escapeHtml(hint.actionLabel)}</button>`
                : ''
            }
            <button class="btn-secondary" style="padding:11px 16px;font-size:15px;${hint.actionLabel ? 'flex:0 0 auto;width:auto;' : ''}" data-action="dismiss-hint">Got it</button>
          </div>
        </div>
      `;
    } else {
      const isTut = this.session.mode === 'tutorial';
      const theme = getTheme(this.save.activeTheme);
      footer.innerHTML = `
        <div class="hint-bar">
          <button
            class="hint-trigger-btn"
            data-action="request-hint"
            ${!isTut && this.save.hints <= 0 ? 'disabled' : ''}
          >
            <span>💡 Teaching Hint</span>
            <span class="hint-count-badge">${isTut ? 'Free' : this.save.hints}</span>
          </button>
          ${isTut ? `<button class="btn-small secondary" style="padding:12px 14px;" data-action="skip-tutorial">Skip</button>` : ''}
        </div>
        <div class="controls-caption">Tap or swipe for × · Double-tap to place ${theme.critterSingular}</div>
      `;
    }
    this.bindActions(footer);
  }

  // ========== Event Delegation ==========
  private bindActions(scope: HTMLElement): void {
    scope.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
      if (el.dataset.bound === '1') return;
      el.dataset.bound = '1';
      el.addEventListener('click', async (ev) => {
        const action = el.dataset.action;
        if (action === 'close-modal-bg') {
          if (ev.target === el) this.closeModal();
          return;
        }
        ev.stopPropagation();

        switch (action) {
          case 'switch-tab':
            this.tab = (el.dataset.tab as TabId) || 'play';
            this.render();
            break;
          case 'start-campaign':
          case 'win-next-campaign':
            this.startCampaign();
            break;
          case 'start-today-daily':
            this.startDaily(formatDateKey());
            break;
          case 'open-daily-date':
            if (el.dataset.date) this.startDaily(el.dataset.date);
            break;
          case 'start-freeplay':
            if (el.dataset.diff) this.startFreePlay(el.dataset.diff as DifficultyId);
            break;
          case 'win-next-freeplay':
            if (this.session?.difficulty) this.startFreePlay(this.session.difficulty);
            break;
          case 'start-tutorial':
            this.closeModal();
            this.startTutorial();
            break;
          case 'skip-tutorial':
            this.save.tutorialDone = true;
            this.persist();
            this.session = null;
            this.render();
            break;
          case 'go-home':
            this.session = null;
            this.boardView = null;
            this.render();
            break;
          case 'request-hint':
            this.handleRequestHint();
            break;
          case 'apply-hint':
            this.handleApplyHintAction();
            break;
          case 'dismiss-hint':
            if (this.session) {
              this.session.activeHint = null;
              this.boardView?.setHint(null);
              this.renderGameFooter();
            }
            break;
          case 'retry-shield':
            this.restartCurrentBoard(true);
            break;
          case 'retry-reset':
            this.restartCurrentBoard(false);
            break;
          case 'open-rules':
            this.openRulesModal();
            break;
          case 'open-profile':
            this.openProfileModal();
            break;
          case 'open-settings':
            this.openSettingsModal();
            break;
          case 'close-modal':
            this.closeModal();
            break;
          case 'dismiss-promo':
            this.save.lastWeekPromotionBanner = null;
            this.persist();
            this.render();
            break;
          case 'save-profile': {
            const input = document.getElementById('nickname-input') as HTMLInputElement | null;
            const trimmed = input?.value.trim();
            if (trimmed) this.save.playerName = trimmed.slice(0, 20);
            this.persist();
            this.closeModal();
            if (!this.session) this.render();
            break;
          }
          case 'select-theme': {
            const tid = el.dataset.theme as ThemeId;
            if (this.save.unlockedThemes.includes(tid)) {
              this.save.activeTheme = tid;
              this.persist();
              this.applyThemeVars();
              this.showToast(`Switched to ${getTheme(tid).name}!`);
              this.render();
            }
            break;
          }
          case 'toggle-sound':
            this.save.settings.soundEnabled = !this.save.settings.soundEnabled;
            sound.enabled = this.save.settings.soundEnabled;
            this.persist();
            el.classList.toggle('on', this.save.settings.soundEnabled);
            el.setAttribute('aria-checked', String(this.save.settings.soundEnabled));
            break;
          case 'toggle-colorblind':
            this.save.settings.colorblindPatterns = !this.save.settings.colorblindPatterns;
            this.persist();
            el.classList.toggle('on', this.save.settings.colorblindPatterns);
            el.setAttribute('aria-checked', String(this.save.settings.colorblindPatterns));
            this.boardView?.setColorblind(this.save.settings.colorblindPatterns);
            break;
          case 'toggle-starter':
            this.save.settings.preplacedStarter = !this.save.settings.preplacedStarter;
            this.persist();
            el.classList.toggle('on', this.save.settings.preplacedStarter);
            el.setAttribute('aria-checked', String(this.save.settings.preplacedStarter));
            this.showToast(
              this.save.settings.preplacedStarter
                ? 'Next Campaign / Free Play board will start with 1 critter placed.'
                : 'Boards will start completely empty.'
            );
            break;
          case 'copy-sync': {
            const code = exportSyncCode(this.save);
            const res = await shareOrCopyText(code);
            this.showToast(res === 'failed' ? 'Could not copy sync code.' : '📋 Sync code copied!');
            break;
          }
          case 'toggle-import': {
            const box = document.getElementById('import-box');
            if (box) box.style.display = box.style.display === 'none' ? 'flex' : 'none';
            break;
          }
          case 'apply-sync': {
            const ta = document.getElementById('sync-input') as HTMLTextAreaElement | null;
            try {
              const restored = importSyncCode(ta?.value || '');
              this.save = restored;
              sound.enabled = this.save.settings.soundEnabled;
              this.persist();
              this.closeModal();
              this.session = null;
              this.showToast('✅ Progress restored!');
              this.render();
            } catch (err) {
              this.showToast(err instanceof Error ? err.message : 'Invalid sync code.');
            }
            break;
          }
          case 'share-daily': {
            const txt = el.dataset.share || '';
            const res = await shareOrCopyText(txt);
            this.showToast(res === 'shared' ? 'Shared!' : res === 'copied' ? '📋 Daily card copied!' : 'Copy failed');
            break;
          }
          case 'cal-prev':
            this.calendarMonth = new Date(
              this.calendarMonth.getFullYear(),
              this.calendarMonth.getMonth() - 1,
              1
            );
            this.render();
            break;
          case 'cal-next':
            this.calendarMonth = new Date(
              this.calendarMonth.getFullYear(),
              this.calendarMonth.getMonth() + 1,
              1
            );
            this.render();
            break;
        }
      });
    });
  }
}
