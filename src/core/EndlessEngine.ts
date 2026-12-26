import type { AxisLock, BlockColorKey, CellOffset, GridCoord, Wall } from './types';
import { BLOCK_COLOR_ORDER } from './ThemeConfig';

export const ENDLESS_GRID_SIZE = 9;
export const ENDLESS_RESCUE_COST = 150;

export interface EndlessPiece {
  id: string;
  cells: ReadonlyArray<CellOffset>;
  width: number;
  height: number;
  x: number;
  y: number;
  colorKey: BlockColorKey;
  axisLock?: AxisLock;
  iceCount?: number;
}

export interface EndlessGateSpec {
  id: string;
  wall: Wall;
  spanStart: number;
  spanLength: number;
  piece: Omit<EndlessPiece, 'x' | 'y'> | null;
}

export interface EndlessSnapshot {
  pieces: EndlessPiece[];
  gates: EndlessGateSpec[];
  heldPiece: EndlessPiece | null;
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
}

export interface LineClearPreview {
  rows: number[];
  cols: number[];
}

export interface EndlessState {
  pieces: EndlessPiece[];
  gates: EndlessGateSpec[];
  heldPiece: EndlessPiece | null;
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
  lastPointsPopup: { text: string; combo: number; nonce: number } | null;
  undoStack: EndlessSnapshot[];
}

// Balanced 9×9 polyomino set (1×2, 2×1, 1×3, 3×1, 2×2, 1×4, 4×1, L3, L4, T4, Z4 + occasional 1×1 savior)
const SAVIOR_TEMPLATE: { cells: ReadonlyArray<CellOffset>; w: number; h: number } = {
  cells: [{ dx: 0, dy: 0 }],
  w: 1,
  h: 1,
};

const SHAPE_TEMPLATES: ReadonlyArray<{ cells: ReadonlyArray<CellOffset>; w: number; h: number }> = [
  // Bars (1×2, 2×1, 1×3, 3×1, 1×4, 4×1)
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }], w: 2, h: 1 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }], w: 1, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }], w: 3, h: 1 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: 2 }], w: 1, h: 3 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 3, dy: 0 }], w: 4, h: 1 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: 2 }, { dx: 0, dy: 3 }], w: 1, h: 4 },
  // 2×2 square
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  // L-3 (4 orientations)
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  // L-4 (4 orientations)
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: 2 }, { dx: 1, dy: 2 }], w: 2, h: 3 },
  { cells: [{ dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 1, dy: 2 }, { dx: 0, dy: 2 }], w: 2, h: 3 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 0, dy: 1 }], w: 3, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 2, dy: 1 }], w: 3, h: 2 },
  // T-4 (2 orientations)
  { cells: [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }], w: 3, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 1, dy: 1 }], w: 3, h: 2 },
  // Z-4 / S-4
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }], w: 3, h: 2 },
  { cells: [{ dx: 1, dy: 0 }, { dx: 2, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 3, h: 2 },
];

let pieceUidCounter = 1;
function nextUid(prefix = 'ep'): string {
  return `${prefix}_${pieceUidCounter++}`;
}

export function buildEndlessOccupancy(
  pieces: ReadonlyArray<EndlessPiece>,
  ignoreId?: string
): (string | null)[][] {
  const grid: (string | null)[][] = Array.from({ length: ENDLESS_GRID_SIZE }, () =>
    Array<string | null>(ENDLESS_GRID_SIZE).fill(null)
  );
  for (const p of pieces) {
    if (p.id === ignoreId) continue;
    for (const c of p.cells) {
      const gx = p.x + c.dx;
      const gy = p.y + c.dy;
      if (gx >= 0 && gx < ENDLESS_GRID_SIZE && gy >= 0 && gy < ENDLESS_GRID_SIZE) {
        grid[gy][gx] = p.id;
      }
    }
  }
  return grid;
}

export function getEndlessEntryPos(gate: EndlessGateSpec): GridCoord {
  if (!gate.piece) return { x: 0, y: 0 };
  switch (gate.wall) {
    case 'top':
      return { x: gate.spanStart, y: 0 };
    case 'bottom':
      return { x: gate.spanStart, y: ENDLESS_GRID_SIZE - gate.piece.height };
    case 'left':
      return { x: 0, y: gate.spanStart };
    case 'right':
      return { x: ENDLESS_GRID_SIZE - gate.piece.width, y: gate.spanStart };
  }
}

export function checkEndlessGateEntry(
  gate: EndlessGateSpec,
  pieces: ReadonlyArray<EndlessPiece>,
  prebuiltOcc?: (string | null)[][]
): { canEnter: boolean; entryPos: GridCoord; blockingIds: string[]; footprint: GridCoord[] } {
  if (!gate.piece) {
    return { canEnter: false, entryPos: { x: 0, y: 0 }, blockingIds: [], footprint: [] };
  }
  const entryPos = getEndlessEntryPos(gate);
  const occ = prebuiltOcc ?? buildEndlessOccupancy(pieces);
  const blockers = new Set<string>();
  const footprint: GridCoord[] = [];
  let out = false;

  for (const c of gate.piece.cells) {
    const gx = entryPos.x + c.dx;
    const gy = entryPos.y + c.dy;
    footprint.push({ x: gx, y: gy });
    if (gx < 0 || gx >= ENDLESS_GRID_SIZE || gy < 0 || gy >= ENDLESS_GRID_SIZE) {
      out = true;
      continue;
    }
    const id = occ[gy][gx];
    if (id !== null) blockers.add(id);

    // Check swept cells between wall edge and target cell (handles concave L/T/Z shapes)
    if (gate.wall === 'top') {
      for (let y = 0; y < gy; y++) if (occ[y][gx]) blockers.add(occ[y][gx]!);
    } else if (gate.wall === 'bottom') {
      for (let y = gy + 1; y < ENDLESS_GRID_SIZE; y++) if (occ[y][gx]) blockers.add(occ[y][gx]!);
    } else if (gate.wall === 'left') {
      for (let x = 0; x < gx; x++) if (occ[gy][x]) blockers.add(occ[gy][x]!);
    } else {
      for (let x = gx + 1; x < ENDLESS_GRID_SIZE; x++) if (occ[gy][x]) blockers.add(occ[gy][x]!);
    }
  }

  return {
    canEnter: !out && blockers.size === 0,
    entryPos,
    blockingIds: Array.from(blockers),
    footprint,
  };
}

function canPlaceInt(
  piece: Pick<EndlessPiece, 'cells' | 'width' | 'height'>,
  x: number,
  y: number,
  occ: (string | null)[][]
): boolean {
  if (x < 0 || y < 0 || x + piece.width > ENDLESS_GRID_SIZE || y + piece.height > ENDLESS_GRID_SIZE) {
    return false;
  }
  for (const c of piece.cells) {
    if (occ[y + c.dy][x + c.dx] !== null) return false;
  }
  return true;
}

function canPlaceFloat(
  piece: Pick<EndlessPiece, 'cells' | 'width' | 'height'>,
  fx: number,
  fy: number,
  occ: (string | null)[][]
): boolean {
  const EPS = 1e-4;
  if (
    fx < -EPS ||
    fy < -EPS ||
    fx + piece.width > ENDLESS_GRID_SIZE + EPS ||
    fy + piece.height > ENDLESS_GRID_SIZE + EPS
  ) {
    return false;
  }
  for (const c of piece.cells) {
    const cx = fx + c.dx;
    const cy = fy + c.dy;
    const minC = Math.max(0, Math.floor(cx + EPS));
    const maxC = Math.min(ENDLESS_GRID_SIZE - 1, Math.ceil(cx - EPS));
    const minR = Math.max(0, Math.floor(cy + EPS));
    const maxR = Math.min(ENDLESS_GRID_SIZE - 1, Math.ceil(cy - EPS));
    for (let r = minR; r <= maxR; r++) {
      for (let col = minC; col <= maxC; col++) {
        if (occ[r][col] !== null) return false;
      }
    }
  }
  return true;
}

/**
 * Low-friction continuous drag with L-corner assist:
 * Diagonal drags smoothly glide along whichever axis is open instead of snagging,
 * and nudge toward nearby open lanes (<= 0.36 cell) when turning corners.
 */
export function stepEndlessDrag(
  piece: EndlessPiece,
  curFx: number,
  curFy: number,
  targetFx: number,
  targetFy: number,
  pieces: ReadonlyArray<EndlessPiece>
): { fx: number; fy: number; hit: boolean; iceBlocked?: boolean; axisBlocked?: boolean } {
  if ((piece.iceCount ?? 0) > 0) {
    return { fx: piece.x, fy: piece.y, hit: false, iceBlocked: true };
  }
  const occ = buildEndlessOccupancy(pieces, piece.id);
  const maxFx = ENDLESS_GRID_SIZE - piece.width;
  const maxFy = ENDLESS_GRID_SIZE - piece.height;

  let tx = targetFx;
  let ty = targetFy;
  let axisBlocked = false;
  if (piece.axisLock === 'horizontal') {
    if (Math.abs(targetFy - piece.y) > 0.16) axisBlocked = true;
    ty = piece.y;
  } else if (piece.axisLock === 'vertical') {
    if (Math.abs(targetFx - piece.x) > 0.16) axisBlocked = true;
    tx = piece.x;
  }

  tx = Math.max(0, Math.min(maxFx, tx));
  ty = Math.max(0, Math.min(maxFy, ty));

  let fx = Math.max(0, Math.min(maxFx, piece.axisLock === 'vertical' ? piece.x : curFx));
  let fy = Math.max(0, Math.min(maxFy, piece.axisLock === 'horizontal' ? piece.y : curFy));

  const dist = Math.hypot(tx - fx, ty - fy);
  if (dist < 1e-4) return { fx, fy, hit: false, axisBlocked };

  const steps = Math.max(1, Math.ceil(dist / 0.06));
  const dx = (tx - fx) / steps;
  const dy = (ty - fy) / steps;
  let hit = false;
  const CORNER_ASSIST = 0.36;

  for (let i = 0; i < steps; i++) {
    const px = fx;
    const py = fy;
    let movedX = false;
    let movedY = false;

    if (Math.abs(dx) > 1e-6 && piece.axisLock !== 'vertical') {
      const nx = Math.max(0, Math.min(maxFx, fx + dx));
      if (canPlaceFloat(piece, nx, fy, occ)) {
        fx = nx;
        movedX = Math.abs(fx - px) > 1e-6;
      } else {
        hit = true;
        // Corner-assist: snap Y toward nearest open integer row when turning a corner
        if (piece.axisLock !== 'horizontal') {
          const nearY = Math.round(fy);
          if (
            Math.abs(fy - nearY) <= CORNER_ASSIST &&
            nearY >= 0 &&
            nearY <= maxFy &&
            canPlaceFloat(piece, nx, nearY, occ)
          ) {
            fy = nearY;
            fx = nx;
            movedX = true;
            movedY = true;
          }
        }
      }
    }

    if (Math.abs(dy) > 1e-6 && piece.axisLock !== 'horizontal') {
      const ny = Math.max(0, Math.min(maxFy, fy + dy));
      if (canPlaceFloat(piece, fx, ny, occ)) {
        fy = ny;
        movedY = Math.abs(fy - py) > 1e-6;
      } else {
        hit = true;
        // Corner-assist: snap X toward nearest open integer column when turning a corner
        if (piece.axisLock !== 'vertical') {
          const nearX = Math.round(fx);
          if (
            Math.abs(fx - nearX) <= CORNER_ASSIST &&
            nearX >= 0 &&
            nearX <= maxFx &&
            canPlaceFloat(piece, nearX, ny, occ)
          ) {
            fx = nearX;
            fy = ny;
            movedX = true;
            movedY = true;
          }
        }
      }
    }

    if (!movedX && !movedY) break;
  }

  return { fx, fy, hit, axisBlocked };
}

export function snapEndlessPiece(
  piece: EndlessPiece,
  fx: number,
  fy: number,
  pieces: ReadonlyArray<EndlessPiece>
): GridCoord {
  const occ = buildEndlessOccupancy(pieces, piece.id);
  const minX = piece.axisLock === 'vertical' ? piece.x : Math.max(0, Math.floor(fx) - 1);
  const maxX =
    piece.axisLock === 'vertical' ? piece.x : Math.min(ENDLESS_GRID_SIZE - piece.width, Math.ceil(fx) + 1);
  const minY = piece.axisLock === 'horizontal' ? piece.y : Math.max(0, Math.floor(fy) - 1);
  const maxY =
    piece.axisLock === 'horizontal'
      ? piece.y
      : Math.min(ENDLESS_GRID_SIZE - piece.height, Math.ceil(fy) + 1);

  let best: GridCoord = { x: piece.x, y: piece.y };
  let bestDist = Infinity;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (canPlaceInt(piece, x, y, occ)) {
        const d = (x - fx) ** 2 + (y - fy) ** 2;
        if (d < bestDist) {
          bestDist = d;
          best = { x, y };
        }
      }
    }
  }
  return best;
}

/**
 * Live Row/Column Clear Preview: returns all 9-cell rows and columns that would
 * complete and blast if `piece` were placed at `(snapX, snapY)`.
 */
export function previewEndlessLineClears(
  piece: Pick<EndlessPiece, 'cells' | 'width' | 'height'> & { id?: string },
  snapX: number,
  snapY: number,
  pieces: ReadonlyArray<EndlessPiece>
): LineClearPreview {
  const occ = buildEndlessOccupancy(pieces, piece.id);
  if (!canPlaceInt(piece, snapX, snapY, occ)) {
    return { rows: [], cols: [] };
  }

  for (const c of piece.cells) {
    occ[snapY + c.dy][snapX + c.dx] = piece.id ?? '__preview__';
  }

  const rows: number[] = [];
  const cols: number[] = [];
  for (let r = 0; r < ENDLESS_GRID_SIZE; r++) {
    let full = true;
    for (let c = 0; c < ENDLESS_GRID_SIZE; c++) {
      if (occ[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }
  for (let c = 0; c < ENDLESS_GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < ENDLESS_GRID_SIZE; r++) {
      if (occ[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }
  return { rows, cols };
}

/**
 * Connected-Components Split:
 * Simultaneously clears all full 9/9 rows and 9/9 columns (or forced rows for Sweep Rescue).
 * Surviving cells of any sliced piece are grouped by 4-neighbor BFS into independent pieces.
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
      if (occ[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) clearedRowsSet.add(r);
  }

  for (let c = 0; c < ENDLESS_GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < ENDLESS_GRID_SIZE; r++) {
      if (occ[r][c] === null) {
        full = false;
        break;
      }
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
    };
  }

  let clearedCellsCount = 0;
  let splitCount = 0;
  const nextPieces: EndlessPiece[] = [];

  for (const piece of pieces) {
    const surviving: GridCoord[] = [];
    for (const c of piece.cells) {
      const gx = piece.x + c.dx;
      const gy = piece.y + c.dy;
      if (clearedRowsSet.has(gy) || clearedColsSet.has(gx)) {
        clearedCellsCount++;
      } else {
        surviving.push({ x: gx, y: gy });
      }
    }

    if (surviving.length === 0) continue;

    if (surviving.length === piece.cells.length) {
      nextPieces.push({ ...piece, cells: [...piece.cells] });
      continue;
    }

    const survivingMap = new Map<string, GridCoord>();
    for (const cell of surviving) {
      survivingMap.set(`${cell.x},${cell.y}`, cell);
    }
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
        const neighbors = [
          { x: cur.x + 1, y: cur.y },
          { x: cur.x - 1, y: cur.y },
          { x: cur.x, y: cur.y + 1 },
          { x: cur.x, y: cur.y - 1 },
        ];
        for (const nb of neighbors) {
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

    islands.forEach((island, idx) => {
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
      const normCells: CellOffset[] = island.map((pt) => ({
        dx: pt.x - minX,
        dy: pt.y - minY,
      }));
      nextPieces.push({
        id: idx === 0 && islands.length === 1 ? piece.id : nextUid('sp'),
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
  };
}

/**
 * Generates a fair 4-gate wave for the 9×9 board.
 * Each gate's `spanLength` STRICTLY matches the waiting block's wall projection.
 */
export function generateEndlessWave(
  pieces: ReadonlyArray<EndlessPiece>,
  score: number,
  rng: () => number = Math.random
): EndlessGateSpec[] {
  const walls: Wall[] = ['top', 'right', 'bottom', 'left'];
  const gates: EndlessGateSpec[] = [];
  const occ = buildEndlessOccupancy(pieces);
  let guaranteedFits = 0;

  for (let wi = 0; wi < walls.length; wi++) {
    const wall = walls[wi];
    const isHoriz = wall === 'top' || wall === 'bottom';
    let chosenTemplate =
      rng() < 0.08
        ? SAVIOR_TEMPLATE
        : SHAPE_TEMPLATES[Math.floor(rng() * SHAPE_TEMPLATES.length)];
    let chosenSpan = 0;
    let foundFit = false;

    const maxTries = guaranteedFits < 2 ? 26 : 10;
    for (let t = 0; t < maxTries; t++) {
      const tpl =
        guaranteedFits < 2 && t >= 18
          ? SAVIOR_TEMPLATE
          : SHAPE_TEMPLATES[Math.floor(rng() * SHAPE_TEMPLATES.length)];
      const spanLen = isHoriz ? tpl.w : tpl.h;
      const maxStart = ENDLESS_GRID_SIZE - spanLen;
      const starts = Array.from({ length: maxStart + 1 }, (_, i) => i).sort(
        () => rng() - 0.5
      );

      for (const st of starts) {
        const testGate: EndlessGateSpec = {
          id: `ew_${wall}`,
          wall,
          spanStart: st,
          spanLength: spanLen,
          piece: {
            id: 'test',
            cells: tpl.cells,
            width: tpl.w,
            height: tpl.h,
            colorKey: 'coral',
          },
        };
        if (checkEndlessGateEntry(testGate, pieces, occ).canEnter) {
          chosenTemplate = tpl;
          chosenSpan = st;
          foundFit = true;
          break;
        }
      }
      if (foundFit) break;
    }

    const spanLength = isHoriz ? chosenTemplate.w : chosenTemplate.h;
    if (!foundFit) {
      chosenSpan = Math.floor(rng() * (ENDLESS_GRID_SIZE - spanLength + 1));
    } else {
      guaranteedFits++;
    }

    const colorKey = BLOCK_COLOR_ORDER[Math.floor(rng() * 6)];
    const axisLock: AxisLock | undefined =
      score >= 800 && chosenTemplate.cells.length >= 2 && rng() < 0.15
        ? chosenTemplate.w >= chosenTemplate.h
          ? 'horizontal'
          : 'vertical'
        : undefined;
    const iceCount: number | undefined =
      score >= 1800 && rng() < 0.15 ? 1 : undefined;

    gates.push({
      id: `ew_${wall}`,
      wall,
      spanStart: chosenSpan,
      spanLength,
      piece: {
        id: nextUid('eb'),
        cells: chosenTemplate.cells,
        width: chosenTemplate.w,
        height: chosenTemplate.h,
        colorKey,
        ...(axisLock ? { axisLock } : {}),
        ...(iceCount ? { iceCount } : {}),
      },
    });
  }

  return gates;
}

/**
 * FIXED DEADLOCK DETECTION (Zero False "Kasa Doldu!" Triggers):
 * 1. Immediately returns `false` if ANY remaining gate can enter the current 9×9 board.
 * 2. Performs BFS using full multi-step orthogonal slides (prioritizing pieces blocking gates).
 * 3. Returns `true` ONLY if the BFS search space genuinely exhausts with NO way to open any gate.
 *    If `maxStates` is hit while the board still has open maneuver space, returns `false`!
 */
export function detectEndlessDeadlock(
  pieces: ReadonlyArray<EndlessPiece>,
  gates: ReadonlyArray<EndlessGateSpec>,
  maxStates = 600
): boolean {
  const active = gates.filter((g) => g.piece !== null);
  if (active.length === 0) return false;

  const baseOcc = buildEndlessOccupancy(pieces);
  const directBlockerIds = new Set<string>();
  for (const g of active) {
    const check = checkEndlessGateEntry(g, pieces, baseOcc);
    if (check.canEnter) return false;
    for (const bid of check.blockingIds) directBlockerIds.add(bid);
  }

  const encode = (ps: ReadonlyArray<EndlessPiece>) =>
    [...ps]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((p) => `${p.x},${p.y}`)
      .join('|');

  const visited = new Set<string>([encode(pieces)]);
  const queue: EndlessPiece[][] = [pieces.map((p) => ({ ...p, cells: [...p.cells] }))];
  let head = 0;
  let explored = 0;

  const dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];

  while (head < queue.length && explored < maxStates) {
    const cur = queue[head++];
    explored++;

    // Prioritize pieces currently blocking gate footprints
    const orderedPieces = [...cur].sort(
      (a, b) => (directBlockerIds.has(b.id) ? 1 : 0) - (directBlockerIds.has(a.id) ? 1 : 0)
    );

    for (const p of orderedPieces) {
      if ((p.iceCount ?? 0) > 0) continue;
      const occ = buildEndlessOccupancy(cur, p.id);
      for (const dir of dirs) {
        if (p.axisLock === 'horizontal' && dir.dy !== 0) continue;
        if (p.axisLock === 'vertical' && dir.dx !== 0) continue;

        // Explore full multi-step orthogonal slides along this direction
        for (let step = 1; step < ENDLESS_GRID_SIZE; step++) {
          const nx = p.x + dir.dx * step;
          const ny = p.y + dir.dy * step;
          if (!canPlaceInt(p, nx, ny, occ)) break;

          const nextPs = cur.map((x) => (x.id === p.id ? { ...x, x: nx, y: ny } : x));
          const key = encode(nextPs);
          if (visited.has(key)) continue;
          visited.add(key);

          const nextOcc = buildEndlessOccupancy(nextPs);
          for (const g of active) {
            if (checkEndlessGateEntry(g, nextPs, nextOcc).canEnter) return false;
          }
          queue.push(nextPs);
        }
      }
    }
  }

  // Only declare deadlock if the entire reachable state space was exhausted!
  return head >= queue.length;
}

export function createInitialEndlessState(): EndlessState {
  return {
    pieces: [],
    gates: generateEndlessWave([], 0),
    heldPiece: null,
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

/**
 * 9×9 Coin Payout: +5 Coins per 300 pts (max +100/session; min +5 consolation if >=1 line cleared).
 */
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

export function findEndlessDropPos(
  piece: Pick<EndlessPiece, 'cells' | 'width' | 'height'>,
  pieces: ReadonlyArray<EndlessPiece>
): GridCoord | null {
  const occ = buildEndlessOccupancy(pieces);
  for (let y = 0; y <= ENDLESS_GRID_SIZE - piece.height; y++) {
    for (let x = 0; x <= ENDLESS_GRID_SIZE - piece.width; x++) {
      if (canPlaceInt(piece, x, y, occ)) return { x, y };
    }
  }
  return null;
}
