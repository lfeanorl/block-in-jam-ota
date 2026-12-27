import type { TileDirection } from './colorTilesTypes';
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
    out += v < 0 ? 'X' : v === 0 ? '.' : String(v);
  }
  return out;
}

/**
 * Calculates the minimum starting move budget required to play `path`
 * (every non-clearing step costs 1 move; clearing steps refund +1 move).
 */
export function computeMinMovesForPath(
  initialGrid: Int8Array,
  size: number,
  path: ReadonlyArray<TileDirection>
): number {
  let grid: Int8Array = new Int8Array(initialGrid);
  let nonClearingBeforeFinal = 0;

  for (let i = 0; i < path.length; i++) {
    const slide = slideGrid1Step(grid, size, path[i]);
    if (!slide.moved) continue;
    const cleared = clearMergedColorsInGrid(slide.next, size);
    grid = cleared.next;
    const remaining = countRemainingTiles(grid);
    if (remaining === 0) {
      return nonClearingBeforeFinal + 1;
    }
    if (cleared.clearedColors.length === 0) {
      nonClearingBeforeFinal += 1;
    }
  }
  return nonClearingBeforeFinal + 1;
}

/**
 * Shortest-path BFS solver for Color Tiles.
 * Uses flat Int8Array nodes + parent index reconstruction for low GC & <15ms mobile hints.
 */
export function solveColorTilesBFS(
  initialGrid: Int8Array,
  size: number,
  maxStates = 14000
): SolveResult {
  if (countRemainingTiles(initialGrid) === 0) {
    return { solvable: true, path: [], minMovesNeeded: 0, visitedCount: 1 };
  }

  const visited = new Set<string>();
  const states: Int8Array[] = [new Int8Array(initialGrid)];
  const parentIdx: number[] = [-1];
  const parentDir: (TileDirection | null)[] = [null];
  visited.add(encodeGridKey(initialGrid));

  let head = 0;
  while (head < states.length && states.length <= maxStates) {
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

export function getHintDirection(
  grid: Int8Array,
  size: number,
  maxStates = 14000
): TileDirection | null {
  const res = solveColorTilesBFS(grid, size, maxStates);
  return res.solvable && res.path.length > 0 ? res.path[0] : null;
}
