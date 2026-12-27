import {
  EMPTY_CELL,
  OBSTACLE_CELL,
  type ColorTile,
  type ColorTilesLevel,
  type TileColorId,
  type TileDirection,
} from './colorTilesTypes';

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
    if (val <= 0) return;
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
      for (let c = size - 1; c >= 0; c--) tryMove(r, c);
    }
  } else if (dir === 'left') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) tryMove(r, c);
    }
  } else if (dir === 'down') {
    for (let c = 0; c < size; c++) {
      for (let r = size - 1; r >= 0; r--) tryMove(r, c);
    }
  } else {
    for (let c = 0; c < size; c++) {
      for (let r = 0; r < size; r++) tryMove(r, c);
    }
  }

  return { next, moved };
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
    const v = grid[i];
    if (v > 0) {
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
        if (!visited[up] && grid[up] === color) { visited[up] = 1; queue[tail++] = up; }
      }
      if (r + 1 < size) {
        const dn = idx + size;
        if (!visited[dn] && grid[dn] === color) { visited[dn] = 1; queue[tail++] = dn; }
      }
      if (c > 0) {
        const lt = idx - 1;
        if (!visited[lt] && grid[lt] === color) { visited[lt] = 1; queue[tail++] = lt; }
      }
      if (c + 1 < size) {
        const rt = idx + 1;
        if (!visited[rt] && grid[rt] === color) { visited[rt] = 1; queue[tail++] = rt; }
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
}

export interface ClearedTileBurst {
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
        tiles.push({ id: `t_${seq++}`, color: val as TileColorId, row: r, col: c });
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
  for (const t of tiles) grid[t.row * size + t.col] = t.color;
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
  const nextTiles: ColorTile[] = state.tiles.map((t) => {
    const clone = { ...t };
    const idx = clone.row * size + clone.col;
    occ[idx] = clone.color;
    byCell.set(idx, clone);
    return clone;
  });

  const { dr, dc } = DIR_DELTAS[dir];
  let moved = false;

  const tryMoveCell = (r: number, c: number) => {
    const idx = r * size + c;
    const tile = byCell.get(idx);
    if (!tile) return;
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return;
    const nIdx = nr * size + nc;
    if (occ[nIdx] === EMPTY_CELL) {
      occ[nIdx] = tile.color;
      occ[idx] = EMPTY_CELL;
      byCell.delete(idx);
      tile.row = nr;
      tile.col = nc;
      byCell.set(nIdx, tile);
      moved = true;
    }
  };

  if (dir === 'right') {
    for (let r = 0; r < size; r++) for (let c = size - 1; c >= 0; c--) tryMoveCell(r, c);
  } else if (dir === 'left') {
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) tryMoveCell(r, c);
  } else if (dir === 'down') {
    for (let c = 0; c < size; c++) for (let r = size - 1; r >= 0; r--) tryMoveCell(r, c);
  } else {
    for (let c = 0; c < size; c++) for (let r = 0; r < size; r++) tryMoveCell(r, c);
  }

  if (!moved) {
    return { next: state, moved: false, clearedColors: [], won: false, lost: false };
  }

  const snap: ColorTilesSnapshot = {
    tiles: state.tiles.map((t) => ({ ...t })),
    movesLeft: state.movesLeft,
    movesUsed: state.movesUsed,
  };

  const { clearedColors } = clearMergedColorsInGrid(occ, size);
  const clearSet = new Set<TileColorId>(clearedColors);
  const nonce = Date.now() + Math.random();
  const lastCleared: ClearedTileBurst[] = [];
  const survivors: ColorTile[] = [];

  for (const t of nextTiles) {
    if (clearSet.has(t.color)) {
      lastCleared.push({ row: t.row, col: t.col, color: t.color, nonce });
    } else {
      survivors.push(t);
    }
  }

  const hadClear = clearedColors.length > 0;
  const movesLeft = state.movesLeft - 1 + (hadClear ? 1 : 0);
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
      lastClearCount: clearedColors.length,
      lastRefundNonce: hadClear ? nonce : state.lastRefundNonce,
      comboCount: hadClear ? state.comboCount + clearedColors.length : 0,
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
    comboCount: 0,
  };
}
