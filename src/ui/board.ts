import type { CellCoord, CellState, Puzzle, TeachingHint } from '../engine/types';
import { REGION_PALETTE } from '../engine/types';
import type { CritterTheme } from '../game/themes';

export interface BoardControllerCallbacks {
  onToggleX: (r: number, c: number, nextState: 'x' | 'empty') => void;
  onAttemptPlaceCritter: (r: number, c: number) => void;
}

const DOUBLE_TAP_WINDOW_MS = 340;
const DRAG_THRESHOLD_PX = 10;

export class BoardView {
  private container: HTMLElement;
  private puzzle: Puzzle;
  private board: CellState[][];
  private theme: CritterTheme;
  private activeHint: TeachingHint | null = null;
  private callbacks: BoardControllerCallbacks;

  private gridEl: HTMLDivElement;
  private cellEls: HTMLButtonElement[][] = [];

  // Pointer & gesture state
  private activePointerId: number | null = null;
  private pointerDownPos: { x: number; y: number } | null = null;
  private startCell: CellCoord | null = null;
  private isDragging = false;
  private dragTargetState: 'x' | 'empty' = 'x';
  private draggedCells = new Set<string>();
  private lastTap: { r: number; c: number; time: number } | null = null;

  constructor(
    container: HTMLElement,
    puzzle: Puzzle,
    board: CellState[][],
    theme: CritterTheme,
    colorblind: boolean,
    callbacks: BoardControllerCallbacks
  ) {
    this.container = container;
    this.puzzle = puzzle;
    this.board = board;
    this.theme = theme;
    this.callbacks = callbacks;

    this.gridEl = document.createElement('div');
    this.gridEl.className = 'puzzle-grid';
    this.gridEl.style.setProperty('--grid-size', String(puzzle.size));
    if (colorblind) this.gridEl.classList.add('colorblind-on');

    this.buildGrid();
    this.bindPointerEvents();
    this.container.innerHTML = '';
    this.container.appendChild(this.gridEl);
  }

  private buildGrid(): void {
    const n = this.puzzle.size;
    const { regions } = this.puzzle;
    this.cellEls = Array.from({ length: n }, () => new Array<HTMLButtonElement>(n));

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const reg = regions[r][c];
        const color = REGION_PALETTE[reg % REGION_PALETTE.length];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `grid-cell pattern-${color.pattern}`;
        btn.dataset.r = String(r);
        btn.dataset.c = String(c);
        btn.style.backgroundColor = color.fill;
        btn.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}, ${color.name} patch`);

        // Thick region borders where adjacent cells belong to different regions
        if (r === 0 || regions[r - 1][c] !== reg) btn.classList.add('b-top');
        if (r === n - 1 || regions[r + 1][c] !== reg) btn.classList.add('b-bottom');
        if (c === 0 || regions[r][c - 1] !== reg) btn.classList.add('b-left');
        if (c === n - 1 || regions[r][c + 1] !== reg) btn.classList.add('b-right');

        this.cellEls[r][c] = btn;
        this.gridEl.appendChild(btn);
        this.renderCell(r, c);
      }
    }
  }

  public setTheme(theme: CritterTheme): void {
    this.theme = theme;
    this.renderAll();
  }

  public setColorblind(enabled: boolean): void {
    this.gridEl.classList.toggle('colorblind-on', enabled);
  }

  public setHint(hint: TeachingHint | null): void {
    this.activeHint = hint;
    this.renderHintClasses();
  }

  public renderAll(): void {
    const n = this.puzzle.size;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        this.renderCell(r, c);
      }
    }
    this.renderHintClasses();
  }

  public renderCell(r: number, c: number, animate?: 'pop' | 'mistake'): void {
    const el = this.cellEls[r]?.[c];
    if (!el) return;
    const state = this.board[r][c];
    el.classList.remove('state-empty', 'state-x', 'state-critter', 'anim-pop', 'anim-mistake');
    el.classList.add(`state-${state}`);

    if (state === 'critter') {
      el.innerHTML = `<span class="cell-critter">${this.theme.critterSvg}</span>`;
    } else if (state === 'x') {
      el.innerHTML = `<span class="cell-x" aria-hidden="true">×</span>`;
    } else {
      el.innerHTML = '';
    }

    if (animate === 'pop') {
      void el.offsetWidth;
      el.classList.add('anim-pop');
    } else if (animate === 'mistake') {
      el.innerHTML = `<span class="cell-mistake-x" aria-hidden="true">×</span>`;
      void el.offsetWidth;
      el.classList.add('anim-mistake');
      window.setTimeout(() => {
        if (this.board[r][c] !== 'critter') {
          this.renderCell(r, c);
        }
      }, 480);
    }
  }

  private renderHintClasses(): void {
    const n = this.puzzle.size;
    const hint = this.activeHint;
    this.gridEl.classList.toggle('hint-active', Boolean(hint));

    const focusSet = new Set<string>();
    const actionSet = new Set<string>();
    const targetKey = hint?.targetCell ? `${hint.targetCell.r},${hint.targetCell.c}` : null;

    if (hint) {
      for (const p of hint.focusCells) focusSet.add(`${p.r},${p.c}`);
      for (const p of hint.actionCells) actionSet.add(`${p.r},${p.c}`);
    }

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const el = this.cellEls[r][c];
        const key = `${r},${c}`;
        el.classList.toggle('hint-focus', focusSet.has(key));
        el.classList.toggle('hint-action', actionSet.has(key));
        el.classList.toggle('hint-target', key === targetKey);
      }
    }
  }

  private getCellFromPoint(clientX: number, clientY: number): CellCoord | null {
    const hit = document.elementFromPoint(clientX, clientY);
    const cellEl = hit?.closest('.grid-cell') as HTMLElement | null;
    if (!cellEl || !this.gridEl.contains(cellEl)) return null;
    const r = Number(cellEl.dataset.r);
    const c = Number(cellEl.dataset.c);
    if (Number.isNaN(r) || Number.isNaN(c)) return null;
    return { r, c };
  }

  private applyDragToCell(cell: CellCoord): void {
    const key = `${cell.r},${cell.c}`;
    if (this.draggedCells.has(key)) return;
    if (this.board[cell.r][cell.c] === 'critter') return;
    this.draggedCells.add(key);

    if (this.board[cell.r][cell.c] !== this.dragTargetState) {
      this.callbacks.onToggleX(cell.r, cell.c, this.dragTargetState);
    }
  }

  private bindPointerEvents(): void {
    // Prevent iOS Safari native double-tap zoom on rapid taps inside the puzzle grid
    let lastTouchEnd = 0;
    this.gridEl.addEventListener(
      'touchend',
      (e) => {
        const now = performance.now();
        if (now - lastTouchEnd <= 420) {
          e.preventDefault();
        }
        lastTouchEnd = now;
      },
      { passive: false }
    );
    this.gridEl.addEventListener('dblclick', (e) => {
      e.preventDefault();
    });

    this.gridEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const cell = this.getCellFromPoint(e.clientX, e.clientY);
      if (!cell) return;
      if (this.board[cell.r][cell.c] === 'critter') return;

      e.preventDefault();
      this.activePointerId = e.pointerId;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.startCell = cell;
      this.isDragging = false;
      this.draggedCells.clear();
      this.dragTargetState = this.board[cell.r][cell.c] === 'empty' ? 'x' : 'empty';

      try {
        this.gridEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture unsupported
      }
    });

    this.gridEl.addEventListener('pointermove', (e) => {
      if (this.activePointerId !== e.pointerId || !this.pointerDownPos || !this.startCell) return;
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      const cell = this.getCellFromPoint(e.clientX, e.clientY);

      if (!this.isDragging) {
        const movedCell =
          cell && (cell.r !== this.startCell.r || cell.c !== this.startCell.c);
        if (movedCell || Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
          this.isDragging = true;
          this.lastTap = null;
          this.applyDragToCell(this.startCell);
        }
      }

      if (this.isDragging && cell) {
        this.applyDragToCell(cell);
      }
    });

    const endGesture = (e: PointerEvent, canceled: boolean) => {
      if (this.activePointerId !== e.pointerId) return;
      const wasDragging = this.isDragging;
      const cell = this.startCell;

      this.activePointerId = null;
      this.pointerDownPos = null;
      this.startCell = null;
      this.isDragging = false;
      this.draggedCells.clear();

      if (canceled || wasDragging || !cell) return;
      if (this.board[cell.r][cell.c] === 'critter') return;

      const now = performance.now();
      const isDoubleTap =
        this.lastTap !== null &&
        this.lastTap.r === cell.r &&
        this.lastTap.c === cell.c &&
        now - this.lastTap.time <= DOUBLE_TAP_WINDOW_MS;

      if (isDoubleTap) {
        this.lastTap = null;
        this.callbacks.onAttemptPlaceCritter(cell.r, cell.c);
      } else {
        this.lastTap = { r: cell.r, c: cell.c, time: now };
        const next: 'x' | 'empty' = this.board[cell.r][cell.c] === 'empty' ? 'x' : 'empty';
        this.callbacks.onToggleX(cell.r, cell.c, next);
      }
    };

    this.gridEl.addEventListener('pointerup', (e) => endGesture(e, false));
    this.gridEl.addEventListener('pointercancel', (e) => endGesture(e, true));
  }
}
