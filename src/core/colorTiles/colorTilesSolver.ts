import { LOCKED_TILE_OFFSET, type TileDirection } from './colorTilesTypes';
import {
  ALL_DIRECTIONS,
  clearMergedColorsInGrid,
  countRemainingTiles,
  slideGrid1Step,
} from './colorTilesEngine';

export interface SolveResult {
  solvable: boolean;
  path: TileDirection[];
  minMovesNeeded: number;
  visitedCount: number;
}

export function encodeGridKey(grid: Int8Array): string {
  let out = '';
  for (let i = 0; i < grid.length; i++) {
    const v = grid[i];
    if (v < 0) out += 'X';
    else if (v === 0) out += '.';
    else if (v > LOCKED_TILE_OFFSET) out += String.fromCharCode(64 + (v - LOCKED_TILE_OFFSET));
    else out += String(v);
  }
  return out;
}

/**
 * Calculates the exact minimum starting move budget required to play `path`
 * using the exact engine rule: valid slide costs 1 move, each cleared color
 * refunds +1 move, and clearing the last tiles wins even if movesLeft hits 0.
 */
export function computeMinMovesForPath(
  initialGrid: Int8Array,
  size: number,
  path: ReadonlyArray<TileDirection>
): number {
  let grid: Int8Array = new Int8Array(initialGrid);
  let delta = 0;
  let required = 1;

  for (let i = 0; i < path.length; i++) {
    const slide = slideGrid1Step(grid, size, path[i]);
    if (!slide.moved) continue;
    // Before this step executes, movesLeft must be >= 1
    if (1 - delta > required) required = 1 - delta;
    delta -= 1;
    const cleared = clearMergedColorsInGrid(slide.next, size);
    grid = cleared.next;
    delta += cleared.clearedColors.length;
    if (countRemainingTiles(grid) === 0) {
      return Math.max(1, required);
    }
    // Since tiles remain, movesLeft after refund must still be >= 1
    if (1 - delta > required) required = 1 - delta;
  }
  return Math.max(1, required);
}

/**
 * Shortest-path BFS solver for Prism Shift.
 * Uses flat Int8Array nodes + parent index reconstruction + node & wall-clock guards
 * for low GC and freeze-free mobile hints.
 */
export function solveColorTilesBFS(
  initialGrid: Int8Array,
  size: number,
  maxStates = 14000,
  maxMs = 40
): SolveResult {
  if (countRemainingTiles(initialGrid) === 0) {
    return { solvable: true, path: [], minMovesNeeded: 0, visitedCount: 1 };
  }

  const startMs = maxMs > 0 ? performance.now() : 0;
  const visited = new Set<string>();
  const states: Int8Array[] = [new Int8Array(initialGrid)];
  const parentIdx: number[] = [-1];
  const parentDir: (TileDirection | null)[] = [null];
  visited.add(encodeGridKey(initialGrid));

  let head = 0;
  while (head < states.length && states.length <= maxStates) {
    if (maxMs > 0 && (head & 255) === 0 && head > 0 && performance.now() - startMs >= maxMs) {
      break;
    }
    const cur = states[head];
    for (const dir of ALL_DIRECTIONS) {
      const slide = slideGrid1Step(cur, size, dir);
      if (!slide.moved) continue;
      const cleared = clearMergedColorsInGrid(slide.next, size);
      const nextGrid = cleared.next;

      if (countRemainingTiles(nextGrid) === 0) {
        const path: TileDirection[] = [dir];
        let p = head;
        while (p > 0) {
          path.push(parentDir[p]!);
          p = parentIdx[p];
        }
        path.reverse();
        const minMovesNeeded = computeMinMovesForPath(initialGrid, size, path);
        return {
          solvable: true,
          path,
          minMovesNeeded,
          visitedCount: visited.size,
        };
      }

      const key = encodeGridKey(nextGrid);
      if (visited.has(key)) continue;
      visited.add(key);
      states.push(nextGrid);
      parentIdx.push(head);
      parentDir.push(dir);
    }
    head += 1;
  }

  return {
    solvable: false,
    path: [],
    minMovesNeeded: 0,
    visitedCount: visited.size,
  };
}

export function getHintAnalysis(
  grid: Int8Array,
  size: number,
  maxStates = 14000,
  maxMs = 35
): SolveResult {
  return solveColorTilesBFS(grid, size, maxStates, maxMs);
}

export function getHintDirection(
  grid: Int8Array,
  size: number,
  maxStates = 14000,
  maxMs = 35
): TileDirection | null {
  const res = solveColorTilesBFS(grid, size, maxStates, maxMs);
  return res.solvable && res.path.length > 0 ? res.path[0] : null;
}
