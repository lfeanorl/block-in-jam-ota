import type { AxisLock, BlockColorKey, CellOffset, GridCoord } from './types';

export const ENDLESS_GRID_SIZE = 9;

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

export interface LineClearPreview {
  rows: number[];
  cols: number[];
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

export function canPlaceEndlessInt(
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

export function canPlaceEndlessFloat(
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

function clampF(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Independent-axis continuous drag with 0.48-cell lane-magnet & dominant-motion protection
 * so pieces glide smoothly through tight 1-cell corridors without snagging on diagonal drift.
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

  tx = clampF(tx, 0, maxFx);
  ty = clampF(ty, 0, maxFy);
  let fx = clampF(piece.axisLock === 'vertical' ? piece.x : curFx, 0, maxFx);
  let fy = clampF(piece.axisLock === 'horizontal' ? piece.y : curFy, 0, maxFy);

  const totalDx = tx - fx;
  const totalDy = ty - fy;
  const dist = Math.hypot(totalDx, totalDy);
  if (dist < 1e-4) return { fx, fy, hit: false, axisBlocked };

  const EPS = 1e-4;
  const CORNER_ASSIST = 0.48;
  const steps = Math.max(1, Math.ceil(dist / 0.06));
  const dx = totalDx / steps;
  const dy = totalDy / steps;
  const primarilyHoriz = Math.abs(totalDx) > Math.abs(totalDy) * 1.35;
  const primarilyVert = Math.abs(totalDy) > Math.abs(totalDx) * 1.35;
  let hit = false;

  const candidates = (val: number, maxVal: number): number[] => {
    const raw = [Math.round(val), Math.floor(val), Math.ceil(val)];
    const seen = new Set<number>();
    const out: number[] = [];
    for (const c of raw) {
      const cl = clampF(c, 0, maxVal);
      if (!seen.has(cl) && Math.abs(cl - val) <= CORNER_ASSIST) {
        seen.add(cl);
        out.push(cl);
      }
    }
    return out.sort((a, b) => Math.abs(a - val) - Math.abs(b - val));
  };

  const xFirst = Math.abs(totalDx) >= Math.abs(totalDy);

  for (let i = 0; i < steps; i++) {
    const px = fx;
    const py = fy;
    let laneAssistedX = false;
    let laneAssistedY = false;

    const tryX = () => {
      if (Math.abs(dx) < 1e-6 || piece.axisLock === 'vertical') return;
      const nx = clampF(fx + dx, 0, maxFx);
      if (canPlaceEndlessFloat(piece, nx, fy, occ)) {
        fx = nx;
        return;
      }
      if (!piece.axisLock) {
        for (const candY of candidates(fy, maxFy)) {
          const yOff = Math.abs(fy - candY);
          if (yOff <= EPS) continue;
          if (
            canPlaceEndlessFloat(piece, fx, candY, occ) &&
            canPlaceEndlessFloat(piece, nx, candY, occ)
          ) {
            const nudge = yOff <= 0.14 ? yOff : Math.min(yOff, Math.max(Math.abs(dx) * 1.8, 0.12));
            const nudgedY = fy + Math.sign(candY - fy) * nudge;
            if (canPlaceEndlessFloat(piece, fx, nudgedY, occ)) {
              fy = nudgedY;
              laneAssistedY = true;
              if (Math.abs(fy - candY) <= EPS) {
                fy = candY;
                if (canPlaceEndlessFloat(piece, nx, fy, occ)) fx = nx;
              }
              return;
            }
          }
        }
      }
      hit = true;
    };

    const tryY = () => {
      if (Math.abs(dy) < 1e-6 || piece.axisLock === 'horizontal') return;
      const ny = clampF(fy + dy, 0, maxFy);
      if (canPlaceEndlessFloat(piece, fx, ny, occ)) {
        fy = ny;
        return;
      }
      if (!piece.axisLock) {
        for (const candX of candidates(fx, maxFx)) {
          const xOff = Math.abs(fx - candX);
          if (xOff <= EPS) continue;
          if (
            canPlaceEndlessFloat(piece, candX, fy, occ) &&
            canPlaceEndlessFloat(piece, candX, ny, occ)
          ) {
            const nudge = xOff <= 0.14 ? xOff : Math.min(xOff, Math.max(Math.abs(dy) * 1.8, 0.12));
            const nudgedX = fx + Math.sign(candX - fx) * nudge;
            if (canPlaceEndlessFloat(piece, nudgedX, fy, occ)) {
              fx = nudgedX;
              laneAssistedX = true;
              if (Math.abs(fx - candX) <= EPS) {
                fx = candX;
                if (canPlaceEndlessFloat(piece, fx, ny, occ)) fy = ny;
              }
              return;
            }
          }
        }
      }
      hit = true;
    };

    const suppressY =
      primarilyHoriz &&
      !piece.axisLock &&
      Math.abs(fy - Math.round(fy)) <= 0.16 &&
      canPlaceEndlessFloat(piece, clampF(fx + dx, 0, maxFx), clampF(Math.round(fy), 0, maxFy), occ) &&
      !canPlaceEndlessFloat(piece, clampF(fx + dx, 0, maxFx), clampF(fy + dy, 0, maxFy), occ);

    const suppressX =
      primarilyVert &&
      !piece.axisLock &&
      Math.abs(fx - Math.round(fx)) <= 0.16 &&
      canPlaceEndlessFloat(piece, clampF(Math.round(fx), 0, maxFx), clampF(fy + dy, 0, maxFy), occ) &&
      !canPlaceEndlessFloat(piece, clampF(fx + dx, 0, maxFx), clampF(fy + dy, 0, maxFy), occ);

    if (xFirst) {
      tryX();
      if (!laneAssistedY && !suppressY) tryY();
    } else {
      tryY();
      if (!laneAssistedX && !suppressX) tryX();
    }
    if (Math.abs(fx - px) < 1e-6 && Math.abs(fy - py) < 1e-6) break;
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
    piece.axisLock === 'horizontal' ? piece.y : Math.min(ENDLESS_GRID_SIZE - piece.height, Math.ceil(fy) + 1);

  let best: GridCoord = { x: piece.x, y: piece.y };
  let bestDist = Infinity;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (canPlaceEndlessInt(piece, x, y, occ)) {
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

export function previewEndlessLineClears(
  piece: Pick<EndlessPiece, 'cells' | 'width' | 'height'> & { id?: string },
  snapX: number,
  snapY: number,
  pieces: ReadonlyArray<EndlessPiece>
): LineClearPreview {
  const occ = buildEndlessOccupancy(pieces, piece.id);
  if (!canPlaceEndlessInt(piece, snapX, snapY, occ)) {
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
      if (occ[r][c] === null) { full = false; break; }
    }
    if (full) rows.push(r);
  }
  for (let c = 0; c < ENDLESS_GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < ENDLESS_GRID_SIZE; r++) {
      if (occ[r][c] === null) { full = false; break; }
    }
    if (full) cols.push(c);
  }
  return { rows, cols };
}

export function findEndlessDropPos(
  piece: Pick<EndlessPiece, 'cells' | 'width' | 'height'>,
  pieces: ReadonlyArray<EndlessPiece>
): GridCoord | null {
  const occ = buildEndlessOccupancy(pieces);
  for (let y = 0; y <= ENDLESS_GRID_SIZE - piece.height; y++) {
    for (let x = 0; x <= ENDLESS_GRID_SIZE - piece.width; x++) {
      if (canPlaceEndlessInt(piece, x, y, occ)) return { x, y };
    }
  }
  return null;
}

export function canPlaceAnywhereOnBoard(
  piece: Pick<EndlessPiece, 'cells' | 'width' | 'height'>,
  pieces: ReadonlyArray<EndlessPiece>,
  prebuiltOcc?: (string | null)[][]
): boolean {
  const occ = prebuiltOcc ?? buildEndlessOccupancy(pieces);
  for (let y = 0; y <= ENDLESS_GRID_SIZE - piece.height; y++) {
    for (let x = 0; x <= ENDLESS_GRID_SIZE - piece.width; x++) {
      if (canPlaceEndlessInt(piece, x, y, occ)) return true;
    }
  }
  return false;
}

/**
 * Magnetic drop snap for Vault Dock drags: finds the closest valid grid cell
 * within `maxSnapDist` (cells) so dropping into tight 3x1 corridors feels effortless.
 */
export function findNearestValidDrop(
  piece: Pick<EndlessPiece, 'cells' | 'width' | 'height'>,
  floatX: number,
  floatY: number,
  pieces: ReadonlyArray<EndlessPiece>,
  maxSnapDist = 0.72
): GridCoord | null {
  const occ = buildEndlessOccupancy(pieces);
  const minX = Math.max(0, Math.floor(floatX) - 1);
  const maxX = Math.min(ENDLESS_GRID_SIZE - piece.width, Math.ceil(floatX) + 1);
  const minY = Math.max(0, Math.floor(floatY) - 1);
  const maxY = Math.min(ENDLESS_GRID_SIZE - piece.height, Math.ceil(floatY) + 1);

  let best: GridCoord | null = null;
  let bestDist = maxSnapDist;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (canPlaceEndlessInt(piece, x, y, occ)) {
        const d = Math.hypot(x - floatX, y - floatY);
        if (d <= bestDist) {
          bestDist = d;
          best = { x, y };
        }
      }
    }
  }
  return best;
}
