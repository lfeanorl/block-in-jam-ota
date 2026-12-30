import {
  EMPTY_CELL,
  LOCKED_TILE_OFFSET,
  OBSTACLE_CELL,
  type ColorTile,
  type ColorTilesLevel,
  type TileColorId,
  type TileDirection,
} from './colorTilesTypes';

export function isLockedGridVal(v: number): boolean {
  return v > LOCKED_TILE_OFFSET;
}

export function getGridBaseColor(v: number): TileColorId {
  return (v > LOCKED_TILE_OFFSET ? v - LOCKED_TILE_OFFSET : v) as TileColorId;
}

export function encodeTileGridVal(color: TileColorId, locked?: boolean): number {
  return locked ? color + LOCKED_TILE_OFFSET : color;
}

export function countLevelColors(grid: Int8Array): number {
  const seen = new Set<number>();
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] > 0) seen.add(getGridBaseColor(grid[i]));
  }
  return seen.size;
}

export function calculateColorTilesStars(level: ColorTilesLevel, movesLeft: number): 1 | 2 | 3 {
  const colorCount = countLevelColors(level.grid);
  const optimalRemaining = Math.max(1, level.moveBudget - level.optimalSteps + colorCount);
  if (movesLeft >= optimalRemaining) return 3;
  if (movesLeft >= Math.max(1, optimalRemaining - 1)) return 2;
  return 1;
}

export const DIR_DELTAS: Record<TileDirection, { dr: number; dc: number }> = {
  up: { dr: -1, dc: 0 },
  down: { dr: 1, dc: 0 },
  left: { dr: 0, dc: -1 },
  right: { dr: 0, dc: 1 },
};

export const ALL_DIRECTIONS: ReadonlyArray<TileDirection> = ['up', 'down', 'left', 'right'];

export function countRemainingTiles(grid: Int8Array): number {
  let count = 0;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] > 0) count += 1;
  }
  return count;
}

/**
 * Slides every movable tile in `dir` by EXACTLY 1 cell, iterating leading-to-trailing
 * so chained adjacent tiles move together without overlapping.
 */
export function slideGrid1Step(
  grid: Int8Array,
  size: number,
  dir: TileDirection
): { next: Int8Array; moved: boolean } {
  const next = new Int8Array(grid);
  const { dr, dc } = DIR_DELTAS[dir];
  let moved = false;

  const tryMove = (r: number, c: number) => {
    const idx = r * size + c;
    const val = next[idx];
    if (val <= 0 || val > LOCKED_TILE_OFFSET) return;
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return;
    const nIdx = nr * size + nc;
    if (next[nIdx] === EMPTY_CELL) {
      next[nIdx] = val;
      next[idx] = EMPTY_CELL;
      moved = true;
    }
  };

  if (dir === 'right') {
    for (let r = 0; r < size; r++) {
      for (let c = size - 2; c >= 0; c--) tryMove(r, c);
    }
  } else if (dir === 'left') {
    for (let r = 0; r < size; r++) {
      for (let c = 1; c < size; c++) tryMove(r, c);
    }
  } else if (dir === 'down') {
    for (let c = 0; c < size; c++) {
      for (let r = size - 2; r >= 0; r--) tryMove(r, c);
    }
  } else {
    for (let c = 0; c < size; c++) {
      for (let r = 1; r < size; r++) tryMove(r, c);
    }
  }

  return { next, moved };
}

/**
 * Counts how many 4-connected components each color present in `grid` currently forms.
 */
export function countColorComponents(grid: Int8Array, size: number): Map<number, number> {
  const counts = new Map<number, number>();
  const visited = new Uint8Array(grid.length);
  const queue = new Int32Array(grid.length);

  for (let i = 0; i < grid.length; i++) {
    const rawVal = grid[i];
    if (rawVal <= 0 || visited[i]) continue;
    const color = getGridBaseColor(rawVal);
    counts.set(color, (counts.get(color) ?? 0) + 1);
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    visited[i] = 1;
    while (head < tail) {
      const idx = queue[head++];
      const r = Math.floor(idx / size);
      const c = idx % size;
      if (r > 0) {
        const up = idx - size;
        if (!visited[up] && grid[up] > 0 && getGridBaseColor(grid[up]) === color) { visited[up] = 1; queue[tail++] = up; }
      }
      if (r + 1 < size) {
        const dn = idx + size;
        if (!visited[dn] && grid[dn] > 0 && getGridBaseColor(grid[dn]) === color) { visited[dn] = 1; queue[tail++] = dn; }
      }
      if (c > 0) {
        const lt = idx - 1;
        if (!visited[lt] && grid[lt] > 0 && getGridBaseColor(grid[lt]) === color) { visited[lt] = 1; queue[tail++] = lt; }
      }
      if (c + 1 < size) {
        const rt = idx + 1;
        if (!visited[rt] && grid[rt] > 0 && getGridBaseColor(grid[rt]) === color) { visited[rt] = 1; queue[tail++] = rt; }
      }
    }
  }

  return counts;
}

/**
 * Counts how many of the 4 cardinal directions cause at least 1 tile to move.
 */
export function countValidDirections(grid: Int8Array, size: number): number {
  let valid = 0;
  for (const dir of ALL_DIRECTIONS) {
    if (slideGrid1Step(grid, size, dir).moved) valid += 1;
  }
  return valid;
}

/**
 * Clears every color whose remaining tiles ALL form a single 4-connected component.
 */
export function clearMergedColorsInGrid(
  grid: Int8Array,
  size: number
): { next: Int8Array; clearedColors: TileColorId[] } {
  const byColor = new Map<number, number[]>();
  for (let i = 0; i < grid.length; i++) {
    const rawVal = grid[i];
    if (rawVal > 0) {
      const v = getGridBaseColor(rawVal);
      let arr = byColor.get(v);
      if (!arr) {
        arr = [];
        byColor.set(v, arr);
      }
      arr.push(i);
    }
  }

  const next = new Int8Array(grid);
  const clearedColors: TileColorId[] = [];
  const visited = new Uint8Array(grid.length);
  const queue = new Int32Array(grid.length);

  for (const [color, indices] of byColor.entries()) {
    if (indices.length === 0) continue;
    visited.fill(0);
    let head = 0;
    let tail = 0;
    queue[tail++] = indices[0];
    visited[indices[0]] = 1;

    while (head < tail) {
      const idx = queue[head++];
      const r = Math.floor(idx / size);
      const c = idx % size;
      if (r > 0) {
        const up = idx - size;
        if (!visited[up] && grid[up] > 0 && getGridBaseColor(grid[up]) === color) { visited[up] = 1; queue[tail++] = up; }
      }
      if (r + 1 < size) {
        const dn = idx + size;
        if (!visited[dn] && grid[dn] > 0 && getGridBaseColor(grid[dn]) === color) { visited[dn] = 1; queue[tail++] = dn; }
      }
      if (c > 0) {
        const lt = idx - 1;
        if (!visited[lt] && grid[lt] > 0 && getGridBaseColor(grid[lt]) === color) { visited[lt] = 1; queue[tail++] = lt; }
      }
      if (c + 1 < size) {
        const rt = idx + 1;
        if (!visited[rt] && grid[rt] > 0 && getGridBaseColor(grid[rt]) === color) { visited[rt] = 1; queue[tail++] = rt; }
      }
    }

    if (tail === indices.length) {
      for (const idx of indices) next[idx] = EMPTY_CELL;
      clearedColors.push(color as TileColorId);
    }
  }

  return { next, clearedColors };
}

export interface ColorTilesSnapshot {
  tiles: ColorTile[];
  movesLeft: number;
  movesUsed: number;
  comboCount: number;
}

export interface ClearedTileBurst {
  id: string;
  fromRow: number;
  fromCol: number;
  row: number;
  col: number;
  color: TileColorId;
  nonce: number;
}

export interface ColorTilesPlayState {
  level: ColorTilesLevel;
  obstacles: Array<{ row: number; col: number }>;
  tiles: ColorTile[];
  movesLeft: number;
  movesUsed: number;
  status: 'playing' | 'won' | 'lost';
  undoStack: ColorTilesSnapshot[];
  lastCleared: ClearedTileBurst[];
  lastClearCount: number;
  lastRefundAmount: number;
  lastRefundNonce: number;
  comboCount: number;
}

export function createColorTilesPlayState(level: ColorTilesLevel): ColorTilesPlayState {
  const obstacles: Array<{ row: number; col: number }> = [];
  const tiles: ColorTile[] = [];
  let seq = 0;

  for (let r = 0; r < level.size; r++) {
    for (let c = 0; c < level.size; c++) {
      const val = level.grid[r * level.size + c];
      if (val === OBSTACLE_CELL) {
        obstacles.push({ row: r, col: c });
      } else if (val > 0) {
        const locked = isLockedGridVal(val);
        tiles.push({
          id: `t_${seq++}`,
          color: getGridBaseColor(val),
          row: r,
          col: c,
          ...(locked ? { locked: true } : {}),
        });
      }
    }
  }

  return {
    level,
    obstacles,
    tiles,
    movesLeft: level.moveBudget,
    movesUsed: 0,
    status: 'playing',
    undoStack: [],
    lastCleared: [],
    lastClearCount: 0,
    lastRefundAmount: 0,
    lastRefundNonce: 0,
    comboCount: 0,
  };
}

export function tilesToGrid(
  tiles: ReadonlyArray<ColorTile>,
  obstacles: ReadonlyArray<{ row: number; col: number }>,
  size: number
): Int8Array {
  const grid = new Int8Array(size * size);
  for (const obs of obstacles) grid[obs.row * size + obs.col] = OBSTACLE_CELL;
  for (const t of tiles) grid[t.row * size + t.col] = encodeTileGridVal(t.color, t.locked);
  return grid;
}

export function applyColorTilesSwipe(
  state: ColorTilesPlayState,
  dir: TileDirection
): {
  next: ColorTilesPlayState;
  moved: boolean;
  clearedColors: TileColorId[];
  won: boolean;
  lost: boolean;
} {
  if (state.status !== 'playing') {
    return { next: state, moved: false, clearedColors: [], won: false, lost: false };
  }

  const size = state.level.size;
  const occ = new Int8Array(size * size);
  for (const obs of state.obstacles) occ[obs.row * size + obs.col] = OBSTACLE_CELL;
  const byCell = new Map<number, ColorTile>();
  const originById = new Map<string, { row: number; col: number }>();
  const nextTiles: ColorTile[] = state.tiles.map((t) => {
    const clone = { ...t };
    originById.set(clone.id, { row: clone.row, col: clone.col });
    const idx = clone.row * size + clone.col;
    occ[idx] = encodeTileGridVal(clone.color, clone.locked);
    byCell.set(idx, clone);
    return clone;
  });

  const { dr, dc } = DIR_DELTAS[dir];
  let moved = false;

  const tryMoveCell = (r: number, c: number) => {
    const idx = r * size + c;
    const tile = byCell.get(idx);
    if (!tile || tile.locked) return;
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return;
    const nIdx = nr * size + nc;
    if (occ[nIdx] === EMPTY_CELL) {
      occ[nIdx] = encodeTileGridVal(tile.color, tile.locked);
      occ[idx] = EMPTY_CELL;
      byCell.delete(idx);
      tile.row = nr;
      tile.col = nc;
      byCell.set(nIdx, tile);
      moved = true;
    }
  };

  if (dir === 'right') {
    for (let r = 0; r < size; r++) for (let c = size - 2; c >= 0; c--) tryMoveCell(r, c);
  } else if (dir === 'left') {
    for (let r = 0; r < size; r++) for (let c = 1; c < size; c++) tryMoveCell(r, c);
  } else if (dir === 'down') {
    for (let c = 0; c < size; c++) for (let r = size - 2; r >= 0; r--) tryMoveCell(r, c);
  } else {
    for (let c = 0; c < size; c++) for (let r = 1; r < size; r++) tryMoveCell(r, c);
  }

  if (!moved) {
    return { next: state, moved: false, clearedColors: [], won: false, lost: false };
  }

  const snap: ColorTilesSnapshot = {
    tiles: state.tiles.map((t) => ({ ...t })),
    movesLeft: state.movesLeft,
    movesUsed: state.movesUsed,
    comboCount: state.comboCount,
  };

  // Strict ordered rule:
  // 1. Valid slide spends 1 move
  // 2. Check 4-connected components for every color and clear fully-connected colors
  // 3. Refund +1 move for EACH cleared color
  // 4. Win immediately if no tiles remain (even if movesLeft dropped to 0)
  // 5. Lose only if tiles remain AND movesLeft <= 0
  let movesLeft = state.movesLeft - 1;
  const { clearedColors } = clearMergedColorsInGrid(occ, size);
  const clearSet = new Set<TileColorId>(clearedColors);
  const nonce = Date.now() + Math.random();
  const lastCleared: ClearedTileBurst[] = [];
  const survivors: ColorTile[] = [];

  for (const t of nextTiles) {
    if (clearSet.has(t.color)) {
      const origin = originById.get(t.id) ?? { row: t.row, col: t.col };
      lastCleared.push({
        id: t.id,
        fromRow: origin.row,
        fromCol: origin.col,
        row: t.row,
        col: t.col,
        color: t.color,
        nonce,
      });
    } else {
      survivors.push(t);
    }
  }

  const refund = clearedColors.length;
  movesLeft += refund;
  const movesUsed = state.movesUsed + 1;
  const won = survivors.length === 0;
  const lost = !won && movesLeft <= 0;

  return {
    moved: true,
    clearedColors,
    won,
    lost,
    next: {
      ...state,
      tiles: survivors,
      movesLeft,
      movesUsed,
      status: won ? 'won' : lost ? 'lost' : 'playing',
      undoStack: [...state.undoStack, snap],
      lastCleared,
      lastClearCount: refund,
      lastRefundAmount: refund,
      lastRefundNonce: refund > 0 ? nonce : state.lastRefundNonce,
      comboCount: refund > 0 ? state.comboCount + refund : 0,
    },
  };
}

export function undoColorTilesMove(state: ColorTilesPlayState): ColorTilesPlayState {
  if (state.undoStack.length === 0) return state;
  const snap = state.undoStack[state.undoStack.length - 1];
  return {
    ...state,
    tiles: snap.tiles.map((t) => ({ ...t })),
    movesLeft: snap.movesLeft,
    movesUsed: snap.movesUsed,
    status: 'playing',
    undoStack: state.undoStack.slice(0, -1),
    lastCleared: [],
    lastClearCount: 0,
    lastRefundAmount: 0,
    comboCount: snap.comboCount,
  };
}

/**
 * Adds extra moves to the current Prism Shift game without spending a move.
 * Works both during active play and from the out-of-moves state.
 */
export function applyColorTilesExtraMoves(
  state: ColorTilesPlayState,
  amount = 3
): ColorTilesPlayState {
  const safeAdd = Math.max(1, Math.floor(amount));
  const nonce = Date.now() + Math.random();
  return {
    ...state,
    movesLeft: state.movesLeft + safeAdd,
    status: state.tiles.length === 0 ? 'won' : 'playing',
    lastRefundAmount: safeAdd,
    lastRefundNonce: nonce,
  };
}

/**
 * Swaps the positions of two distinct tiles without spending a move.
 * Preserves tile IDs so the UI smoothly glides them into their new cells.
 * Immediately clears any color that becomes fully 4-connected (no +1 move refund).
 */
export function applyColorTilesSwap(
  state: ColorTilesPlayState,
  tileIdA: string,
  tileIdB: string
): {
  next: ColorTilesPlayState;
  swapped: boolean;
  clearedColors: TileColorId[];
  won: boolean;
} {
  if (state.status !== 'playing' || tileIdA === tileIdB) {
    return { next: state, swapped: false, clearedColors: [], won: false };
  }

  const idxA = state.tiles.findIndex((t) => t.id === tileIdA);
  const idxB = state.tiles.findIndex((t) => t.id === tileIdB);
  if (idxA === -1 || idxB === -1) {
    return { next: state, swapped: false, clearedColors: [], won: false };
  }
  if (state.tiles[idxA].locked || state.tiles[idxB].locked) {
    return { next: state, swapped: false, clearedColors: [], won: false };
  }

  const snap: ColorTilesSnapshot = {
    tiles: state.tiles.map((t) => ({ ...t })),
    movesLeft: state.movesLeft,
    movesUsed: state.movesUsed,
    comboCount: state.comboCount,
  };

  const nextTiles = state.tiles.map((t) => ({ ...t }));
  const originById = new Map<string, { row: number; col: number }>();
  for (const t of nextTiles) originById.set(t.id, { row: t.row, col: t.col });

  const tileA = nextTiles[idxA];
  const tileB = nextTiles[idxB];
  const tmpRow = tileA.row;
  const tmpCol = tileA.col;
  tileA.row = tileB.row;
  tileA.col = tileB.col;
  tileB.row = tmpRow;
  tileB.col = tmpCol;

  const size = state.level.size;
  const occ = tilesToGrid(nextTiles, state.obstacles, size);
  const { clearedColors } = clearMergedColorsInGrid(occ, size);
  const clearSet = new Set<TileColorId>(clearedColors);
  const nonce = Date.now() + Math.random();
  const lastCleared: ClearedTileBurst[] = [];
  const survivors: ColorTile[] = [];

  for (const t of nextTiles) {
    if (clearSet.has(t.color)) {
      const origin = originById.get(t.id) ?? { row: t.row, col: t.col };
      lastCleared.push({
        id: t.id,
        fromRow: origin.row,
        fromCol: origin.col,
        row: t.row,
        col: t.col,
        color: t.color,
        nonce,
      });
    } else {
      survivors.push(t);
    }
  }

  const won = survivors.length === 0;
  return {
    swapped: true,
    clearedColors,
    won,
    next: {
      ...state,
      tiles: survivors,
      status: won ? 'won' : 'playing',
      undoStack: [...state.undoStack, snap],
      lastCleared,
      lastClearCount: clearedColors.length,
      lastRefundAmount: 0,
      lastRefundNonce: clearedColors.length > 0 ? nonce : state.lastRefundNonce,
      comboCount: clearedColors.length > 0 ? state.comboCount + clearedColors.length : state.comboCount,
    },
  };
}

/**
 * Removes every tile matching `targetColor` from the board immediately.
 * Does NOT spend a move and does NOT grant a +1 move refund.
 */
export function applyColorTilesColorMagnet(
  state: ColorTilesPlayState,
  targetColor: TileColorId
): {
  next: ColorTilesPlayState;
  cleared: boolean;
  clearedCount: number;
  won: boolean;
} {
  if (state.status !== 'playing') {
    return { next: state, cleared: false, clearedCount: 0, won: false };
  }

  const targets = state.tiles.filter((t) => t.color === targetColor);
  if (targets.length === 0) {
    return { next: state, cleared: false, clearedCount: 0, won: false };
  }

  const snap: ColorTilesSnapshot = {
    tiles: state.tiles.map((t) => ({ ...t })),
    movesLeft: state.movesLeft,
    movesUsed: state.movesUsed,
    comboCount: state.comboCount,
  };

  const nonce = Date.now() + Math.random();
  const lastCleared: ClearedTileBurst[] = targets.map((t) => ({
    id: t.id,
    fromRow: t.row,
    fromCol: t.col,
    row: t.row,
    col: t.col,
    color: t.color,
    nonce,
  }));
  const survivors = state.tiles.filter((t) => t.color !== targetColor);
  const won = survivors.length === 0;

  return {
    cleared: true,
    clearedCount: targets.length,
    won,
    next: {
      ...state,
      tiles: survivors,
      status: won ? 'won' : 'playing',
      undoStack: [...state.undoStack, snap],
      lastCleared,
      lastClearCount: 1,
      lastRefundAmount: 0,
      lastRefundNonce: nonce,
    },
  };
}
