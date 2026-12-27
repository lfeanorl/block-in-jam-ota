import type { AxisLock, BlockColorKey, CellOffset, GridCoord } from './types';
import { BLOCK_COLOR_ORDER } from './ThemeConfig';
import {
  ENDLESS_GRID_SIZE,
  buildEndlessOccupancy,
  canPlaceAnywhereOnBoard,
  canPlaceEndlessInt,
  findEndlessDropPos,
  findNearestValidDrop,
  previewEndlessLineClears,
  snapEndlessPiece,
  stepEndlessDrag,
  type EndlessPiece,
  type LineClearPreview,
} from './EndlessPhysics';

export {
  ENDLESS_GRID_SIZE,
  buildEndlessOccupancy,
  canPlaceAnywhereOnBoard,
  canPlaceEndlessInt,
  findEndlessDropPos,
  findNearestValidDrop,
  previewEndlessLineClears,
  snapEndlessPiece,
  stepEndlessDrag,
  type EndlessPiece,
  type LineClearPreview,
};

export const ENDLESS_RESCUE_COST = 150;
export const TRAY_SIZE = 3;
export const INITIAL_TACTICAL_SLIDES = 2;
export const MAX_TACTICAL_SLIDES = 3;
export const CRUMB_CLEAN_BONUS = 15;

export type EndlessTrayPiece = Omit<EndlessPiece, 'x' | 'y'>;

export interface CrumbBurst {
  x: number;
  y: number;
  colorKey: BlockColorKey;
  nonce: number;
}

export interface EndlessSnapshot {
  pieces: EndlessPiece[];
  tray: (EndlessTrayPiece | null)[];
  heldPiece: EndlessPiece | null;
  tacticalSlides: number;
  score: number;
  wave: number;
  combo: number;
  movesSinceClear: number;
  totalLinesCleared: number;
  maxCombo: number;
}

export interface LineClearResult {
  pieces: EndlessPiece[];
  clearedRows: number[];
  clearedCols: number[];
  clearedCellsCount: number;
  splitCount: number;
  crumbsClearedCount: number;
  crumbBursts: CrumbBurst[];
}

export interface EndlessState {
  pieces: EndlessPiece[];
  tray: (EndlessTrayPiece | null)[];
  heldPiece: EndlessPiece | null;
  tacticalSlides: number;
  score: number;
  wave: number;
  combo: number;
  movesSinceClear: number;
  totalLinesCleared: number;
  maxCombo: number;
  rescueUsed: boolean;
  isGameOver: boolean;
  isNewRecord: boolean;
  lastClearedRows: number[];
  lastClearedCols: number[];
  lastCrumbBursts: CrumbBurst[];
  lastCrumbsCleared: number;
  lastPointsPopup: { text: string; combo: number; nonce: number } | null;
  undoStack: EndlessSnapshot[];
}

const SAVIOR_TEMPLATE: { cells: ReadonlyArray<CellOffset>; w: number; h: number } = {
  cells: [{ dx: 0, dy: 0 }],
  w: 1,
  h: 1,
};

const SHAPE_TEMPLATES: ReadonlyArray<{ cells: ReadonlyArray<CellOffset>; w: number; h: number }> = [
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }], w: 2, h: 1 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }], w: 1, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }], w: 3, h: 1 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: 2 }], w: 1, h: 3 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 3, dy: 0 }], w: 4, h: 1 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: 2 }, { dx: 0, dy: 3 }], w: 1, h: 4 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: 2 }, { dx: 1, dy: 2 }], w: 2, h: 3 },
  { cells: [{ dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 1, dy: 2 }, { dx: 0, dy: 2 }], w: 2, h: 3 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 0, dy: 1 }], w: 3, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 2, dy: 1 }], w: 3, h: 2 },
  { cells: [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }], w: 3, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 1, dy: 1 }], w: 3, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }], w: 3, h: 2 },
  { cells: [{ dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 3, h: 2 },
];

let pieceUidCounter = 1;
function nextUid(prefix = 'ep'): string {
  return `${prefix}_${pieceUidCounter++}`;
}

/**
 * Clears full 9/9 rows & columns (plus optional forced rows for Sweep Rescue).
 * Any sliced multi-cell block splits by 4-neighbor connectivity; isolated 1×1 crumbs
 * left over from slicing are IMMEDIATELY popped with a burst & +15 "Temiz Kırış" bonus.
 */
export function clearLinesAndSplit(
  pieces: ReadonlyArray<EndlessPiece>,
  forceRows: number[] = []
): LineClearResult {
  const occ = buildEndlessOccupancy(pieces);
  const clearedRowsSet = new Set<number>(forceRows);
  const clearedColsSet = new Set<number>();

  for (let r = 0; r < ENDLESS_GRID_SIZE; r++) {
    let full = true;
    for (let c = 0; c < ENDLESS_GRID_SIZE; c++) {
      if (occ[r][c] === null) { full = false; break; }
    }
    if (full) clearedRowsSet.add(r);
  }
  for (let c = 0; c < ENDLESS_GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < ENDLESS_GRID_SIZE; r++) {
      if (occ[r][c] === null) { full = false; break; }
    }
    if (full) clearedColsSet.add(c);
  }

  if (clearedRowsSet.size === 0 && clearedColsSet.size === 0) {
    return {
      pieces: pieces.map((p) => ({ ...p, cells: [...p.cells] })),
      clearedRows: [],
      clearedCols: [],
      clearedCellsCount: 0,
      splitCount: 0,
      crumbsClearedCount: 0,
      crumbBursts: [],
    };
  }

  let clearedCellsCount = 0;
  let splitCount = 0;
  let crumbsClearedCount = 0;
  const crumbBursts: CrumbBurst[] = [];
  const nextPieces: EndlessPiece[] = [];
  const burstNonce = Date.now() + Math.random();

  for (const piece of pieces) {
    const surviving: GridCoord[] = [];
    for (const c of piece.cells) {
      const gx = piece.x + c.dx;
      const gy = piece.y + c.dy;
      if (clearedRowsSet.has(gy) || clearedColsSet.has(gx)) clearedCellsCount++;
      else surviving.push({ x: gx, y: gy });
    }
    if (surviving.length === 0) continue;
    if (surviving.length === piece.cells.length) {
      nextPieces.push({ ...piece, cells: [...piece.cells] });
      continue;
    }

    const survivingMap = new Map<string, GridCoord>();
    for (const cell of surviving) survivingMap.set(`${cell.x},${cell.y}`, cell);
    const visited = new Set<string>();
    const islands: GridCoord[][] = [];

    for (const cell of surviving) {
      const startKey = `${cell.x},${cell.y}`;
      if (visited.has(startKey)) continue;
      const island: GridCoord[] = [];
      const queue: GridCoord[] = [cell];
      visited.add(startKey);
      while (queue.length > 0) {
        const cur = queue.shift()!;
        island.push(cur);
        for (const nb of [
          { x: cur.x + 1, y: cur.y },
          { x: cur.x - 1, y: cur.y },
          { x: cur.x, y: cur.y + 1 },
          { x: cur.x, y: cur.y - 1 },
        ]) {
          const nk = `${nb.x},${nb.y}`;
          if (survivingMap.has(nk) && !visited.has(nk)) {
            visited.add(nk);
            queue.push(nb);
          }
        }
      }
      islands.push(island);
    }

    if (islands.length > 1) splitCount += islands.length - 1;

    islands.forEach((island) => {
      if (island.length === 1) {
        // Auto-pop isolated 1x1 crumb with mini sparkle & bonus
        crumbsClearedCount++;
        clearedCellsCount++;
        crumbBursts.push({ x: island[0].x, y: island[0].y, colorKey: piece.colorKey, nonce: burstNonce });
        return;
      }
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const pt of island) {
        if (pt.x < minX) minX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      }
      const normCells: CellOffset[] = island.map((pt) => ({ dx: pt.x - minX, dy: pt.y - minY }));
      nextPieces.push({
        id: nextUid('sp'),
        cells: normCells,
        width: maxX - minX + 1,
        height: maxY - minY + 1,
        x: minX,
        y: minY,
        colorKey: piece.colorKey,
        ...(piece.axisLock && normCells.length > 1 ? { axisLock: piece.axisLock } : {}),
        ...(piece.iceCount && piece.iceCount > 0 ? { iceCount: piece.iceCount } : {}),
      });
    });
  }

  return {
    pieces: nextPieces,
    clearedRows: Array.from(clearedRowsSet).sort((a, b) => a - b),
    clearedCols: Array.from(clearedColsSet).sort((a, b) => a - b),
    clearedCellsCount,
    splitCount,
    crumbsClearedCount,
    crumbBursts,
  };
}

/**
 * Generates a balanced 3-piece tray for the Bottom Vault Dock.
 * Guarantees at least 1 piece can fit on the current board whenever any space exists.
 */
export function generateEndlessTray(
  pieces: ReadonlyArray<EndlessPiece>,
  score: number,
  rng: () => number = Math.random
): (EndlessTrayPiece | null)[] {
  const occ = buildEndlessOccupancy(pieces);
  const tray: EndlessTrayPiece[] = [];
  let hasFit = false;

  for (let i = 0; i < TRAY_SIZE; i++) {
    let tpl = rng() < 0.08 ? SAVIOR_TEMPLATE : SHAPE_TEMPLATES[Math.floor(rng() * SHAPE_TEMPLATES.length)];
    if (!hasFit && i === TRAY_SIZE - 1) {
      let found = canPlaceAnywhereOnBoard({ cells: tpl.cells, width: tpl.w, height: tpl.h }, pieces, occ);
      for (let t = 0; !found && t < 24; t++) {
        tpl = t >= 18 ? SAVIOR_TEMPLATE : SHAPE_TEMPLATES[Math.floor(rng() * SHAPE_TEMPLATES.length)];
        found = canPlaceAnywhereOnBoard({ cells: tpl.cells, width: tpl.w, height: tpl.h }, pieces, occ);
      }
      hasFit = found;
    } else if (canPlaceAnywhereOnBoard({ cells: tpl.cells, width: tpl.w, height: tpl.h }, pieces, occ)) {
      hasFit = true;
    }

    const colorKey = BLOCK_COLOR_ORDER[Math.floor(rng() * 6)];
    const axisLock: AxisLock | undefined =
      score >= 1200 && tpl.cells.length >= 2 && rng() < 0.12
        ? tpl.w >= tpl.h ? 'horizontal' : 'vertical'
        : undefined;
    const iceCount: number | undefined = score >= 2400 && rng() < 0.12 ? 1 : undefined;

    tray.push({
      id: nextUid('tr'),
      cells: tpl.cells,
      width: tpl.w,
      height: tpl.h,
      colorKey,
      ...(axisLock ? { axisLock } : {}),
      ...(iceCount ? { iceCount } : {}),
    });
  }
  return tray;
}

/**
 * Fair deadlock check: false if any tray/held piece fits now, or if spending
 * available tactical slides (up to `tacticalSlides`) can open space for any tray piece.
 */
export function detectEndlessDeadlock(
  pieces: ReadonlyArray<EndlessPiece>,
  tray: ReadonlyArray<EndlessTrayPiece | null>,
  tacticalSlides: number,
  heldPiece: EndlessPiece | null = null
): boolean {
  const activeTray = tray.filter((p): p is EndlessTrayPiece => p !== null);
  if (activeTray.length === 0) return false;

  const baseOcc = buildEndlessOccupancy(pieces);
  if (heldPiece && canPlaceAnywhereOnBoard(heldPiece, pieces, baseOcc)) return false;
  for (const tp of activeTray) {
    if (canPlaceAnywhereOnBoard(tp, pieces, baseOcc)) return false;
  }
  if (tacticalSlides <= 0) return true;

  const maxDepth = Math.min(tacticalSlides, MAX_TACTICAL_SLIDES);
  const encode = (ps: ReadonlyArray<EndlessPiece>) =>
    [...ps].sort((a, b) => a.id.localeCompare(b.id)).map((p) => `${p.x},${p.y}`).join('|');

  const visited = new Set<string>([encode(pieces)]);
  const queue: Array<{ ps: EndlessPiece[]; depth: number }> = [
    { ps: pieces.map((p) => ({ ...p, cells: [...p.cells] })), depth: 0 },
  ];
  let head = 0;
  let explored = 0;
  const dirs = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }];

  while (head < queue.length && explored < 280) {
    const cur = queue[head++];
    explored++;
    if (cur.depth >= maxDepth) continue;

    for (const p of cur.ps) {
      if ((p.iceCount ?? 0) > 0) continue;
      const occ = buildEndlessOccupancy(cur.ps, p.id);
      for (const dir of dirs) {
        if (p.axisLock === 'horizontal' && dir.dy !== 0) continue;
        if (p.axisLock === 'vertical' && dir.dx !== 0) continue;
        for (let step = 1; step < ENDLESS_GRID_SIZE; step++) {
          const nx = p.x + dir.dx * step;
          const ny = p.y + dir.dy * step;
          if (!canPlaceEndlessInt(p, nx, ny, occ)) break;
          const nextPs = cur.ps.map((x) => (x.id === p.id ? { ...x, x: nx, y: ny } : x));
          const key = encode(nextPs);
          if (visited.has(key)) continue;
          visited.add(key);
          const nextOcc = buildEndlessOccupancy(nextPs);
          for (const tp of activeTray) {
            if (canPlaceAnywhereOnBoard(tp, nextPs, nextOcc)) return false;
          }
          if (cur.depth + 1 < maxDepth) queue.push({ ps: nextPs, depth: cur.depth + 1 });
        }
      }
    }
  }
  return head >= queue.length;
}

export function createInitialEndlessState(): EndlessState {
  return {
    pieces: [],
    tray: generateEndlessTray([], 0),
    heldPiece: null,
    tacticalSlides: INITIAL_TACTICAL_SLIDES,
    score: 0,
    wave: 1,
    combo: 0,
    movesSinceClear: 99,
    totalLinesCleared: 0,
    maxCombo: 0,
    rescueUsed: false,
    isGameOver: false,
    isNewRecord: false,
    lastClearedRows: [],
    lastClearedCols: [],
    lastCrumbBursts: [],
    lastCrumbsCleared: 0,
    lastPointsPopup: null,
    undoStack: [],
  };
}

export function thawEndlessIce(pieces: ReadonlyArray<EndlessPiece>, excludeId?: string): EndlessPiece[] {
  return pieces.map((p) => {
    if (p.id === excludeId || !(p.iceCount && p.iceCount > 0)) return p;
    const nextIce = p.iceCount - 1;
    if (nextIce <= 0) {
      const { iceCount: _removed, ...rest } = p;
      return rest;
    }
    return { ...p, iceCount: nextIce };
  });
}

export function calculateEndlessCoinReward(score: number, linesCleared = 0): number {
  const scaled = Math.min(100, Math.floor(Math.max(0, score) / 300) * 5);
  if (linesCleared > 0 && scaled < 5) return 5;
  return scaled;
}

export function calculateLineClearPoints(
  clearedCellsCount: number,
  linesCount: number,
  combo: number
): number {
  if (linesCount <= 0) return 0;
  return clearedCellsCount * 15 + 100 * linesCount * linesCount * combo;
}
