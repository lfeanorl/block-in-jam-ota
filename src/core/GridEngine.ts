import type {
  AxisLock,
  ContinuousDragResult,
  DeadlockResult,
  GateState,
  GridCoord,
  Pillar,
  PlacedPiece,
  PolyominoShape,
  PressurePlate,
  ShapeId,
  TargetCell,
  Wall,
} from './types';
import { checkGateEntry } from './GateSystem';

export const PILLAR_CELL_TOKEN = '__PILLAR__';

export const SHAPES: Record<ShapeId, PolyominoShape> = {
  '1x2': {
    id: '1x2',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 1 },
    ],
    width: 1,
    height: 2,
    category: 'bar',
  },
  '2x1': {
    id: '2x1',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 1, dy: 0 },
    ],
    width: 2,
    height: 1,
    category: 'bar',
  },
  '2x2': {
    id: '2x2',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 1, dy: 1 },
    ],
    width: 2,
    height: 2,
    category: 'square',
  },
  '1x3': {
    id: '1x3',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: 2 },
    ],
    width: 1,
    height: 3,
    category: 'bar',
  },
  '3x1': {
    id: '3x1',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 2, dy: 0 },
    ],
    width: 3,
    height: 1,
    category: 'bar',
  },
  // L-trominoes (3 cells)
  L3_0: {
    id: 'L3_0',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 1, dy: 1 },
    ],
    width: 2,
    height: 2,
    category: 'L',
  },
  L3_90: {
    id: 'L3_90',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
    ],
    width: 2,
    height: 2,
    category: 'L',
  },
  L3_180: {
    id: 'L3_180',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 1, dy: 1 },
    ],
    width: 2,
    height: 2,
    category: 'L',
  },
  L3_270: {
    id: 'L3_270',
    cells: [
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 1, dy: 1 },
    ],
    width: 2,
    height: 2,
    category: 'L',
  },
  // L-tetrominoes (4 cells)
  L4_0: {
    id: 'L4_0',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: 2 },
      { dx: 1, dy: 2 },
    ],
    width: 2,
    height: 3,
    category: 'L',
  },
  L4_90: {
    id: 'L4_90',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 2, dy: 0 },
      { dx: 0, dy: 1 },
    ],
    width: 3,
    height: 2,
    category: 'L',
  },
  L4_180: {
    id: 'L4_180',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 1, dy: 1 },
      { dx: 1, dy: 2 },
    ],
    width: 2,
    height: 3,
    category: 'L',
  },
  L4_270: {
    id: 'L4_270',
    cells: [
      { dx: 2, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 1, dy: 1 },
      { dx: 2, dy: 1 },
    ],
    width: 3,
    height: 2,
    category: 'L',
  },
  // T-tetrominoes (4 cells)
  T4_UP: {
    id: 'T4_UP',
    cells: [
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 1, dy: 1 },
      { dx: 2, dy: 1 },
    ],
    width: 3,
    height: 2,
    category: 'T',
  },
  T4_DOWN: {
    id: 'T4_DOWN',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 2, dy: 0 },
      { dx: 1, dy: 1 },
    ],
    width: 3,
    height: 2,
    category: 'T',
  },
  T4_LEFT: {
    id: 'T4_LEFT',
    cells: [
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 1, dy: 1 },
      { dx: 1, dy: 2 },
    ],
    width: 2,
    height: 3,
    category: 'T',
  },
  T4_RIGHT: {
    id: 'T4_RIGHT',
    cells: [
      { dx: 0, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 1, dy: 1 },
      { dx: 0, dy: 2 },
    ],
    width: 2,
    height: 3,
    category: 'T',
  },
};

export function getShape(shapeId: ShapeId): PolyominoShape {
  return SHAPES[shapeId];
}

export function getSpanForWall(shapeId: ShapeId, wall: Wall): number {
  const shape = SHAPES[shapeId];
  return wall === 'top' || wall === 'bottom' ? shape.width : shape.height;
}

export function getPieceCells(piece: {
  shapeId: ShapeId;
  x: number;
  y: number;
}): GridCoord[] {
  const shape = SHAPES[piece.shapeId];
  return shape.cells.map((c) => ({ x: piece.x + c.dx, y: piece.y + c.dy }));
}

export function buildOccupancyGrid(
  gridSize: number,
  placedPieces: ReadonlyArray<PlacedPiece>,
  ignorePieceId?: string,
  pillars?: ReadonlyArray<Pillar>
): (string | null)[][] {
  const grid: (string | null)[][] = Array.from({ length: gridSize }, () =>
    Array<string | null>(gridSize).fill(null)
  );
  if (pillars) {
    for (const pil of pillars) {
      if (pil.col >= 0 && pil.col < gridSize && pil.row >= 0 && pil.row < gridSize) {
        grid[pil.row][pil.col] = PILLAR_CELL_TOKEN;
      }
    }
  }
  for (const piece of placedPieces) {
    if (piece.id === ignorePieceId) continue;
    const shape = SHAPES[piece.shapeId];
    for (const c of shape.cells) {
      const gx = piece.x + c.dx;
      const gy = piece.y + c.dy;
      if (gx >= 0 && gx < gridSize && gy >= 0 && gy < gridSize) {
        grid[gy][gx] = piece.id;
      }
    }
  }
  return grid;
}

export function canPlaceAtInt(
  gridSize: number,
  shape: PolyominoShape,
  x: number,
  y: number,
  occupancy: (string | null)[][]
): boolean {
  if (x < 0 || y < 0 || x + shape.width > gridSize || y + shape.height > gridSize) {
    return false;
  }
  for (const c of shape.cells) {
    if (occupancy[y + c.dy][x + c.dx] !== null) {
      return false;
    }
  }
  return true;
}

const FLOAT_EPS = 1e-4;

/**
 * Zero-tunneling continuous collision check for a floating-point piece position.
 * Every cell swept/overlapped by the piece at (fx, fy) must be inside [0, gridSize]
 * and empty in `occupancy`.
 */
export function canPlaceAtFloat(
  gridSize: number,
  shape: PolyominoShape,
  fx: number,
  fy: number,
  occupancy: (string | null)[][]
): boolean {
  if (
    fx < -FLOAT_EPS ||
    fy < -FLOAT_EPS ||
    fx + shape.width > gridSize + FLOAT_EPS ||
    fy + shape.height > gridSize + FLOAT_EPS
  ) {
    return false;
  }

  for (const c of shape.cells) {
    const cx = fx + c.dx;
    const cy = fy + c.dy;
    const minCol = Math.max(0, Math.floor(cx + FLOAT_EPS));
    const maxCol = Math.min(gridSize - 1, Math.ceil(cx - FLOAT_EPS));
    const minRow = Math.max(0, Math.floor(cy + FLOAT_EPS));
    const maxRow = Math.min(gridSize - 1, Math.ceil(cy - FLOAT_EPS));
    for (let r = minRow; r <= maxRow; r++) {
      for (let col = minCol; col <= maxCol; col++) {
        if (occupancy[r][col] !== null) {
          return false;
        }
      }
    }
  }
  return true;
}

function clampFloat(val: number, min: number, max: number): number {
  if (val < min) return min;
  if (val > max) return max;
  return val;
}

/**
 * Sub-stepped continuous drag with axis-separated collision detection and
 * L-corner lane assist so pieces glide smoothly around tight corners
 * without ever tunneling through obstacles or outer walls.
 */
export function stepContinuousDrag(
  gridSize: number,
  piece: PlacedPiece,
  currentFx: number,
  currentFy: number,
  targetFx: number,
  targetFy: number,
  placedPieces: ReadonlyArray<PlacedPiece>,
  pillars?: ReadonlyArray<Pillar>
): ContinuousDragResult {
  const shape = SHAPES[piece.shapeId];
  const occupancy = buildOccupancyGrid(gridSize, placedPieces, piece.id, pillars);
  const maxFx = gridSize - shape.width;
  const maxFy = gridSize - shape.height;

  // Enforce Ice Block freeze before drag
  if ((piece.iceCount ?? 0) > 0) {
    return {
      fx: piece.x,
      fy: piece.y,
      hitObstacleX: false,
      hitObstacleY: false,
      iceBlocked: true,
    };
  }

  // Enforce Rail Block axisLock before clamping
  let axisBlocked: AxisLock | undefined;
  let effectiveTargetX = targetFx;
  let effectiveTargetY = targetFy;
  if (piece.axisLock === 'horizontal') {
    if (Math.abs(targetFy - piece.y) > 0.16) {
      axisBlocked = 'vertical';
    }
    effectiveTargetY = piece.y;
  } else if (piece.axisLock === 'vertical') {
    if (Math.abs(targetFx - piece.x) > 0.16) {
      axisBlocked = 'horizontal';
    }
    effectiveTargetX = piece.x;
  }

  const clampedTargetX = clampFloat(effectiveTargetX, 0, maxFx);
  const clampedTargetY = clampFloat(effectiveTargetY, 0, maxFy);

  let fx = clampFloat(
    piece.axisLock === 'vertical' ? piece.x : currentFx,
    0,
    maxFx
  );
  let fy = clampFloat(
    piece.axisLock === 'horizontal' ? piece.y : currentFy,
    0,
    maxFy
  );

  const totalDx = clampedTargetX - fx;
  const totalDy = clampedTargetY - fy;
  const distance = Math.hypot(totalDx, totalDy);

  if (distance < 1e-5) {
    return { fx, fy, hitObstacleX: false, hitObstacleY: false, axisBlocked };
  }

  const MAX_STEP = 0.08;
  const CORNER_ASSIST_THRESHOLD = 0.48;
  const steps = Math.max(1, Math.ceil(distance / MAX_STEP));
  const stepDx = totalDx / steps;
  const stepDy = totalDy / steps;
  const primarilyHoriz = Math.abs(totalDx) > Math.abs(totalDy) * 1.35;
  const primarilyVert = Math.abs(totalDy) > Math.abs(totalDx) * 1.35;

  let hitObstacleX = false;
  let hitObstacleY = false;
  let laneAssistedX = false;
  let laneAssistedY = false;

  const findLaneCandidates = (val: number, maxVal: number): number[] => {
    const raw = [Math.round(val), Math.floor(val), Math.ceil(val)];
    const seen = new Set<number>();
    const out: number[] = [];
    for (const c of raw) {
      const clamped = clampFloat(c, 0, maxVal);
      if (!seen.has(clamped) && Math.abs(clamped - val) <= CORNER_ASSIST_THRESHOLD) {
        seen.add(clamped);
        out.push(clamped);
      }
    }
    out.sort((a, b) => Math.abs(a - val) - Math.abs(b - val));
    return out;
  };

  const tryMoveX = (dx: number): boolean => {
    if (Math.abs(dx) < 1e-6 || piece.axisLock === 'vertical') return false;
    const nextX = clampFloat(fx + dx, 0, maxFx);
    if (canPlaceAtFloat(gridSize, shape, nextX, fy, occupancy)) {
      fx = nextX;
      return true;
    }
    // Check hitting boundary or blocker: snap tightly up to exact boundary
    const dir = Math.sign(dx);
    const snapEdge = dir > 0 ? Math.floor(fx + 1 - FLOAT_EPS) : Math.ceil(fx - 1 + FLOAT_EPS);
    const boundedEdge = clampFloat(snapEdge, 0, maxFx);
    if (
      (dir > 0 && boundedEdge > fx && boundedEdge <= nextX) ||
      (dir < 0 && boundedEdge < fx && boundedEdge >= nextX)
    ) {
      if (canPlaceAtFloat(gridSize, shape, boundedEdge, fy, occupancy)) {
        fx = boundedEdge;
      }
    }
    // Lane-magnet / L-corner assist (skip for axis-locked rails)
    if (!piece.axisLock) {
      for (const candY of findLaneCandidates(fy, maxFy)) {
        const yOffset = Math.abs(fy - candY);
        if (yOffset <= FLOAT_EPS) continue;
        if (
          canPlaceAtFloat(gridSize, shape, fx, candY, occupancy) &&
          canPlaceAtFloat(gridSize, shape, nextX, candY, occupancy)
        ) {
          const nudge =
            yOffset <= 0.14 ? yOffset : Math.min(yOffset, Math.max(Math.abs(dx) * 1.8, 0.12));
          const nudgedY = fy + Math.sign(candY - fy) * nudge;
          if (canPlaceAtFloat(gridSize, shape, fx, nudgedY, occupancy)) {
            fy = nudgedY;
            laneAssistedY = true;
            if (Math.abs(fy - candY) <= FLOAT_EPS) {
              fy = candY;
              if (canPlaceAtFloat(gridSize, shape, nextX, fy, occupancy)) {
                fx = nextX;
                return true;
              }
            }
            return true;
          }
        }
      }
    }
    hitObstacleX = true;
    return false;
  };

  const tryMoveY = (dy: number): boolean => {
    if (Math.abs(dy) < 1e-6 || piece.axisLock === 'horizontal') return false;
    const nextY = clampFloat(fy + dy, 0, maxFy);
    if (canPlaceAtFloat(gridSize, shape, fx, nextY, occupancy)) {
      fy = nextY;
      return true;
    }
    const dir = Math.sign(dy);
    const snapEdge = dir > 0 ? Math.floor(fy + 1 - FLOAT_EPS) : Math.ceil(fy - 1 + FLOAT_EPS);
    const boundedEdge = clampFloat(snapEdge, 0, maxFy);
    if (
      (dir > 0 && boundedEdge > fy && boundedEdge <= nextY) ||
      (dir < 0 && boundedEdge < fy && boundedEdge >= nextY)
    ) {
      if (canPlaceAtFloat(gridSize, shape, fx, boundedEdge, occupancy)) {
        fy = boundedEdge;
      }
    }
    // Lane-magnet / L-corner assist (skip for axis-locked rails)
    if (!piece.axisLock) {
      for (const candX of findLaneCandidates(fx, maxFx)) {
        const xOffset = Math.abs(fx - candX);
        if (xOffset <= FLOAT_EPS) continue;
        if (
          canPlaceAtFloat(gridSize, shape, candX, fy, occupancy) &&
          canPlaceAtFloat(gridSize, shape, candX, nextY, occupancy)
        ) {
          const nudge =
            xOffset <= 0.14 ? xOffset : Math.min(xOffset, Math.max(Math.abs(dy) * 1.8, 0.12));
          const nudgedX = fx + Math.sign(candX - fx) * nudge;
          if (canPlaceAtFloat(gridSize, shape, nudgedX, fy, occupancy)) {
            fx = nudgedX;
            laneAssistedX = true;
            if (Math.abs(fx - candX) <= FLOAT_EPS) {
              fx = candX;
              if (canPlaceAtFloat(gridSize, shape, fx, nextY, occupancy)) {
                fy = nextY;
                return true;
              }
            }
            return true;
          }
        }
      }
    }
    hitObstacleY = true;
    return false;
  };

  const xFirst = Math.abs(totalDx) >= Math.abs(totalDy);

  for (let i = 0; i < steps; i++) {
    const prevX = fx;
    const prevY = fy;
    laneAssistedX = false;
    laneAssistedY = false;

    const suppressYForLane =
      primarilyHoriz &&
      !piece.axisLock &&
      Math.abs(fy - Math.round(fy)) <= 0.16 &&
      canPlaceAtFloat(
        gridSize,
        shape,
        clampFloat(fx + stepDx, 0, maxFx),
        clampFloat(Math.round(fy), 0, maxFy),
        occupancy
      ) &&
      !canPlaceAtFloat(
        gridSize,
        shape,
        clampFloat(fx + stepDx, 0, maxFx),
        clampFloat(fy + stepDy, 0, maxFy),
        occupancy
      );

    const suppressXForLane =
      primarilyVert &&
      !piece.axisLock &&
      Math.abs(fx - Math.round(fx)) <= 0.16 &&
      canPlaceAtFloat(
        gridSize,
        shape,
        clampFloat(Math.round(fx), 0, maxFx),
        clampFloat(fy + stepDy, 0, maxFy),
        occupancy
      ) &&
      !canPlaceAtFloat(
        gridSize,
        shape,
        clampFloat(fx + stepDx, 0, maxFx),
        clampFloat(fy + stepDy, 0, maxFy),
        occupancy
      );

    if (xFirst) {
      tryMoveX(stepDx);
      if (!laneAssistedY && !suppressYForLane) tryMoveY(stepDy);
    } else {
      tryMoveY(stepDy);
      if (!laneAssistedX && !suppressXForLane) tryMoveX(stepDx);
    }
    if (Math.abs(fx - prevX) < 1e-6 && Math.abs(fy - prevY) < 1e-6) {
      break;
    }
  }

  return {
    fx: clampFloat(fx, 0, maxFx),
    fy: clampFloat(fy, 0, maxFy),
    hitObstacleX,
    hitObstacleY,
    axisBlocked,
  };
}

/**
 * Snap a floating-point piece coordinate to the nearest valid integer grid cell.
 */
export function snapToNearestValidCell(
  gridSize: number,
  piece: PlacedPiece,
  fx: number,
  fy: number,
  placedPieces: ReadonlyArray<PlacedPiece>,
  pillars?: ReadonlyArray<Pillar>
): GridCoord {
  const shape = SHAPES[piece.shapeId];
  const occupancy = buildOccupancyGrid(gridSize, placedPieces, piece.id, pillars);
  const candidates: Array<{ x: number; y: number; distSq: number }> = [];

  const minX =
    piece.axisLock === 'vertical' ? piece.x : Math.max(0, Math.floor(fx) - 1);
  const maxX =
    piece.axisLock === 'vertical'
      ? piece.x
      : Math.min(gridSize - shape.width, Math.ceil(fx) + 1);
  const minY =
    piece.axisLock === 'horizontal' ? piece.y : Math.max(0, Math.floor(fy) - 1);
  const maxY =
    piece.axisLock === 'horizontal'
      ? piece.y
      : Math.min(gridSize - shape.height, Math.ceil(fy) + 1);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (canPlaceAtInt(gridSize, shape, x, y, occupancy)) {
        const distSq = (x - fx) * (x - fx) + (y - fy) * (y - fy);
        candidates.push({ x, y, distSq });
      }
    }
  }

  if (candidates.length === 0) {
    return { x: piece.x, y: piece.y };
  }
  candidates.sort((a, b) => a.distSq - b.distSq);
  return { x: candidates[0].x, y: candidates[0].y };
}

/**
 * Returns true iff the pieces + fixed pillars cleanly cover 100% of the N x N grid.
 */
export function isGridFull(
  gridSize: number,
  placedPieces: ReadonlyArray<PlacedPiece>,
  pillars?: ReadonlyArray<Pillar>
): boolean {
  let count = 0;
  const seen = new Set<number>();
  if (pillars) {
    for (const pil of pillars) {
      if (pil.col < 0 || pil.col >= gridSize || pil.row < 0 || pil.row >= gridSize) {
        return false;
      }
      const key = pil.row * gridSize + pil.col;
      if (seen.has(key)) return false;
      seen.add(key);
      count++;
    }
  }
  for (const piece of placedPieces) {
    const shape = SHAPES[piece.shapeId];
    for (const c of shape.cells) {
      const gx = piece.x + c.dx;
      const gy = piece.y + c.dy;
      if (gx < 0 || gx >= gridSize || gy < 0 || gy >= gridSize) return false;
      const key = gy * gridSize + gx;
      if (seen.has(key)) return false;
      seen.add(key);
      count++;
    }
  }
  return count === gridSize * gridSize;
}

/**
 * Checks whether all target floor cells are covered by blocks of their required color.
 */
export function checkTargetCells(
  placedPieces: ReadonlyArray<PlacedPiece>,
  targetCells?: ReadonlyArray<TargetCell>
): {
  allMatched: boolean;
  matchedKeys: Set<string>;
  mismatchedCells: TargetCell[];
} {
  const matchedKeys = new Set<string>();
  const mismatchedCells: TargetCell[] = [];
  if (!targetCells || targetCells.length === 0) {
    return { allMatched: true, matchedKeys, mismatchedCells };
  }

  const colorAt = new Map<string, string>();
  for (const piece of placedPieces) {
    const shape = SHAPES[piece.shapeId];
    for (const c of shape.cells) {
      colorAt.set(`${piece.y + c.dy},${piece.x + c.dx}`, piece.colorKey);
    }
  }

  for (const tc of targetCells) {
    const key = `${tc.row},${tc.col}`;
    const occupantColor = colorAt.get(key);
    if (occupantColor === tc.color) {
      matchedKeys.add(key);
    } else {
      mismatchedCells.push(tc);
    }
  }

  return {
    allMatched: mismatchedCells.length === 0,
    matchedKeys,
    mismatchedCells,
  };
}

/**
 * Compute all straight orthogonal single-piece slide targets reachable from `state`,
 * respecting fixed pillars and rail block axis locks.
 */
export function getValidSlidesForBoard(
  gridSize: number,
  placedPieces: ReadonlyArray<PlacedPiece>,
  pillars?: ReadonlyArray<Pillar>
): Array<{ pieceId: string; toX: number; toY: number }> {
  const moves: Array<{ pieceId: string; toX: number; toY: number }> = [];
  const allDirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];
  const hDirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
  ];
  const vDirs = [
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];

  for (const piece of placedPieces) {
    if ((piece.iceCount ?? 0) > 0) continue;
    const shape = SHAPES[piece.shapeId];
    const occupancy = buildOccupancyGrid(gridSize, placedPieces, piece.id, pillars);
    const dirs =
      piece.axisLock === 'horizontal'
        ? hDirs
        : piece.axisLock === 'vertical'
          ? vDirs
          : allDirs;

    for (const dir of dirs) {
      let step = 1;
      while (true) {
        const nx = piece.x + dir.dx * step;
        const ny = piece.y + dir.dy * step;
        if (!canPlaceAtInt(gridSize, shape, nx, ny, occupancy)) {
          break;
        }
        moves.push({ pieceId: piece.id, toX: nx, toY: ny });
        step++;
      }
    }
  }
  return moves;
}

/**
 * Finds all valid integer board coordinates where a held polyomino can be dropped back.
 */
export function findValidDropPositions(
  gridSize: number,
  shapeId: ShapeId,
  placedPieces: ReadonlyArray<PlacedPiece>,
  pillars?: ReadonlyArray<Pillar>
): GridCoord[] {
  const shape = SHAPES[shapeId];
  const occupancy = buildOccupancyGrid(gridSize, placedPieces, undefined, pillars);
  const positions: GridCoord[] = [];
  for (let y = 0; y <= gridSize - shape.height; y++) {
    for (let x = 0; x <= gridSize - shape.width; x++) {
      if (canPlaceAtInt(gridSize, shape, x, y, occupancy)) {
        positions.push({ x, y });
      }
    }
  }
  return positions;
}

function encodeBoardPieces(pieces: ReadonlyArray<PlacedPiece>): string {
  const parts: string[] = new Array(pieces.length);
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    parts[i] = `${p.x},${p.y},${p.iceCount ?? 0}`;
  }
  return parts.join('|');
}

/**
 * Lightweight bounded BFS deadlock detector (max 800 states).
 * Supports pillars, rail axisLocks, pressure-plate locked gates, ice thawing, and target cells.
 * Never emits a false positive when the state budget is hit before exhausting the search space.
 */
export function detectDeadlock(
  gridSize: number,
  placedPieces: ReadonlyArray<PlacedPiece>,
  gates: ReadonlyArray<GateState>,
  maxStates = 800,
  pillars?: ReadonlyArray<Pillar>,
  pressurePlates?: ReadonlyArray<PressurePlate>,
  targetCells?: ReadonlyArray<TargetCell>
): DeadlockResult {
  const activeGates = gates.filter((g) => g.queue.length > 0);
  if (activeGates.length === 0) {
    if (placedPieces.length === 0) {
      return { isDeadlocked: false, statesExplored: 0 };
    }
    if (isGridFull(gridSize, placedPieces, pillars)) {
      const targetCheck = checkTargetCells(placedPieces, targetCells);
      return { isDeadlocked: !targetCheck.allMatched, statesExplored: 0 };
    }
    return { isDeadlocked: false, statesExplored: 0 };
  }

  for (const gate of activeGates) {
    if (checkGateEntry(gridSize, gate, placedPieces, pillars, pressurePlates).canEnter) {
      return { isDeadlocked: false, statesExplored: 0 };
    }
  }

  const sortedBase = [...placedPieces].sort((a, b) => a.id.localeCompare(b.id));
  const visited = new Set<string>([encodeBoardPieces(sortedBase)]);
  const queue: PlacedPiece[][] = [sortedBase];
  let head = 0;
  let explored = 0;

  while (head < queue.length && explored < maxStates) {
    const current = queue[head++];
    explored++;

    const slides = getValidSlidesForBoard(gridSize, current, pillars);
    for (const slide of slides) {
      const nextPieces = current.map((p) => {
        if (p.id === slide.pieceId) {
          return { ...p, x: slide.toX, y: slide.toY };
        }
        if ((p.iceCount ?? 0) > 0) {
          const nextIce = (p.iceCount ?? 0) - 1;
          if (nextIce <= 0) {
            const { iceCount: _removed, ...rest } = p;
            return rest;
          }
          return { ...p, iceCount: nextIce };
        }
        return p;
      });
      const key = encodeBoardPieces(nextPieces);
      if (visited.has(key)) continue;
      visited.add(key);

      for (const gate of activeGates) {
        if (checkGateEntry(gridSize, gate, nextPieces, pillars, pressurePlates).canEnter) {
          return { isDeadlocked: false, statesExplored: explored };
        }
      }
      queue.push(nextPieces);
    }
  }

  const exhausted = head >= queue.length;
  return {
    isDeadlocked: exhausted,
    statesExplored: explored,
  };
}
