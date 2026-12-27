import type { BlockColorKey, CellOffset, GridCoord } from '../types';
import { notifyLocalSaveWrite } from '../../services/persistenceService';

export const MODE_GRID_SIZE = 7;

export type EndlessModeId = 'classic' | 'color_exit' | 'color_clash' | 'vault_marathon';

export interface ModePiece {
  id: string;
  cells: ReadonlyArray<CellOffset>;
  width: number;
  height: number;
  x: number;
  y: number;
  colorKey: BlockColorKey;
  riskCountdown?: number;
  petrifiedTurns?: number;
  specialKind?: 'lightning' | 'prism';
}

export interface SpawnPreview {
  id: string;
  cells: ReadonlyArray<CellOffset>;
  width: number;
  height: number;
  x: number;
  y: number;
  colorKey: BlockColorKey;
  riskCountdown?: number;
}

export interface ShapeTemplate {
  readonly cells: ReadonlyArray<CellOffset>;
  readonly w: number;
  readonly h: number;
}

export const AGILE_SHAPES: ReadonlyArray<ShapeTemplate> = [
  { cells: [{ dx: 0, dy: 0 }], w: 1, h: 1 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }], w: 2, h: 1 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }], w: 1, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }], w: 3, h: 1 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: 2 }], w: 1, h: 3 },
];

export const HEAVY_SHAPES: ReadonlyArray<ShapeTemplate> = [
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
  { cells: [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }], w: 2, h: 2 },
];

/**
 * Weighted shape picker: ~78% agile (1x1, 1x2, 2x1, 1x3, 3x1) and ~22% heavy (2x2, small L).
 */
export function pickWeightedShape(
  rng: () => number = Math.random,
  includeSingle = true
): ShapeTemplate {
  const isAgile = rng() < 0.78;
  if (isAgile) {
    const pool = includeSingle ? AGILE_SHAPES : AGILE_SHAPES.slice(1);
    return pool[Math.floor(rng() * pool.length)];
  }
  return HEAVY_SHAPES[Math.floor(rng() * HEAVY_SHAPES.length)];
}

export function isHeavyShape(piece: Pick<ModePiece, 'cells' | 'width' | 'height'>): boolean {
  return piece.width >= 2 && piece.height >= 2;
}

const BEST_SCORE_KEYS: Record<Exclude<EndlessModeId, 'classic'>, string> = {
  color_exit: 'block_in_jam_best_color_exit_v1',
  color_clash: 'block_in_jam_best_color_clash_v1',
  vault_marathon: 'block_in_jam_best_marathon_v1',
};

export function getModeBestScore(mode: Exclude<EndlessModeId, 'classic'>): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(BEST_SCORE_KEYS[mode]);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function recordModeBestScore(
  mode: Exclude<EndlessModeId, 'classic'>,
  score: number
): boolean {
  const clean = Math.floor(Math.max(0, score));
  if (clean <= 0) return false;
  const prev = getModeBestScore(mode);
  if (clean <= prev) return false;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(BEST_SCORE_KEYS[mode], String(clean));
      notifyLocalSaveWrite();
    }
  } catch {
    // Ignore storage issues
  }
  return true;
}

export function buildGridOccupancy(
  pieces: ReadonlyArray<ModePiece>,
  ignoreId?: string,
  gridSize = MODE_GRID_SIZE
): (string | null)[][] {
  const grid: (string | null)[][] = Array.from({ length: gridSize }, () =>
    Array<string | null>(gridSize).fill(null)
  );
  for (const p of pieces) {
    if (p.id === ignoreId) continue;
    for (const c of p.cells) {
      const gx = p.x + c.dx;
      const gy = p.y + c.dy;
      if (gx >= 0 && gx < gridSize && gy >= 0 && gy < gridSize) {
        grid[gy][gx] = p.id;
      }
    }
  }
  return grid;
}

export function canPlaceGridInt(
  piece: Pick<ModePiece, 'cells' | 'width' | 'height'>,
  x: number,
  y: number,
  occ: (string | null)[][],
  gridSize = MODE_GRID_SIZE
): boolean {
  if (x < 0 || y < 0 || x + piece.width > gridSize || y + piece.height > gridSize) {
    return false;
  }
  for (const c of piece.cells) {
    if (occ[y + c.dy][x + c.dx] !== null) return false;
  }
  return true;
}

export function canPlaceGridFloat(
  piece: Pick<ModePiece, 'cells' | 'width' | 'height'>,
  fx: number,
  fy: number,
  occ: (string | null)[][],
  gridSize = MODE_GRID_SIZE
): boolean {
  const EPS = 1e-4;
  if (fx < -EPS || fy < -EPS || fx + piece.width > gridSize + EPS || fy + piece.height > gridSize + EPS) {
    return false;
  }
  for (const c of piece.cells) {
    const cx = fx + c.dx;
    const cy = fy + c.dy;
    const minC = Math.max(0, Math.floor(cx + EPS));
    const maxC = Math.min(gridSize - 1, Math.ceil(cx - EPS));
    const minR = Math.max(0, Math.floor(cy + EPS));
    const maxR = Math.min(gridSize - 1, Math.ceil(cy - EPS));
    for (let r = minR; r <= maxR; r++) {
      for (let col = minC; col <= maxC; col++) {
        if (occ[r][col] !== null) return false;
      }
    }
  }
  return true;
}

const clampF = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v);

/**
 * Smooth independent-axis drag physics with 0.48-cell lane-magnet corner assist
 * shared across the 7x7 Endless sub-modes.
 */
export function stepGridDrag(
  piece: ModePiece,
  curFx: number,
  curFy: number,
  targetFx: number,
  targetFy: number,
  pieces: ReadonlyArray<ModePiece>,
  gridSize = MODE_GRID_SIZE
): { fx: number; fy: number; hit: boolean } {
  const occ = buildGridOccupancy(pieces, piece.id, gridSize);
  const maxFx = gridSize - piece.width;
  const maxFy = gridSize - piece.height;
  const tx = clampF(targetFx, 0, maxFx);
  const ty = clampF(targetFy, 0, maxFy);
  let fx = clampF(curFx, 0, maxFx);
  let fy = clampF(curFy, 0, maxFy);

  const totalDx = tx - fx;
  const totalDy = ty - fy;
  const dist = Math.hypot(totalDx, totalDy);
  if (dist < 1e-4) return { fx, fy, hit: false };

  const EPS = 1e-4;
  const ASSIST = 0.48;
  const steps = Math.max(1, Math.ceil(dist / 0.06));
  const dx = totalDx / steps;
  const dy = totalDy / steps;
  const xFirst = Math.abs(totalDx) >= Math.abs(totalDy);
  let hit = false;

  const laneCands = (val: number, maxVal: number) => {
    const out: number[] = [];
    for (const c of [Math.round(val), Math.floor(val), Math.ceil(val)]) {
      const cl = clampF(c, 0, maxVal);
      if (!out.includes(cl) && Math.abs(cl - val) <= ASSIST) out.push(cl);
    }
    return out.sort((a, b) => Math.abs(a - val) - Math.abs(b - val));
  };

  for (let i = 0; i < steps; i++) {
    const px = fx;
    const py = fy;
    let assistX = false;
    let assistY = false;

    const tryX = () => {
      if (Math.abs(dx) < 1e-6) return;
      const nx = clampF(fx + dx, 0, maxFx);
      if (canPlaceGridFloat(piece, nx, fy, occ, gridSize)) { fx = nx; return; }
      for (const cy of laneCands(fy, maxFy)) {
        const off = Math.abs(fy - cy);
        if (off <= EPS) continue;
        if (canPlaceGridFloat(piece, fx, cy, occ, gridSize) && canPlaceGridFloat(piece, nx, cy, occ, gridSize)) {
          const nudge = off <= 0.14 ? off : Math.min(off, Math.max(Math.abs(dx) * 1.8, 0.12));
          const ny = fy + Math.sign(cy - fy) * nudge;
          if (canPlaceGridFloat(piece, fx, ny, occ, gridSize)) {
            fy = ny;
            assistY = true;
            if (Math.abs(fy - cy) <= EPS) { fy = cy; if (canPlaceGridFloat(piece, nx, fy, occ, gridSize)) fx = nx; }
            return;
          }
        }
      }
      hit = true;
    };

    const tryY = () => {
      if (Math.abs(dy) < 1e-6) return;
      const ny = clampF(fy + dy, 0, maxFy);
      if (canPlaceGridFloat(piece, fx, ny, occ, gridSize)) { fy = ny; return; }
      for (const cx of laneCands(fx, maxFx)) {
        const off = Math.abs(fx - cx);
        if (off <= EPS) continue;
        if (canPlaceGridFloat(piece, cx, fy, occ, gridSize) && canPlaceGridFloat(piece, cx, ny, occ, gridSize)) {
          const nudge = off <= 0.14 ? off : Math.min(off, Math.max(Math.abs(dy) * 1.8, 0.12));
          const nx = fx + Math.sign(cx - fx) * nudge;
          if (canPlaceGridFloat(piece, nx, fy, occ, gridSize)) {
            fx = nx;
            assistX = true;
            if (Math.abs(fx - cx) <= EPS) { fx = cx; if (canPlaceGridFloat(piece, fx, ny, occ, gridSize)) fy = ny; }
            return;
          }
        }
      }
      hit = true;
    };

    if (xFirst) { tryX(); if (!assistY) tryY(); } else { tryY(); if (!assistX) tryX(); }
    if (Math.abs(fx - px) < 1e-6 && Math.abs(fy - py) < 1e-6) break;
  }

  return { fx, fy, hit };
}

export function snapGridPiece(
  piece: ModePiece,
  fx: number,
  fy: number,
  pieces: ReadonlyArray<ModePiece>,
  gridSize = MODE_GRID_SIZE
): GridCoord {
  const occ = buildGridOccupancy(pieces, piece.id, gridSize);
  let best: GridCoord = { x: piece.x, y: piece.y };
  let bestDist = Infinity;
  for (let y = Math.max(0, Math.floor(fy) - 1); y <= Math.min(gridSize - piece.height, Math.ceil(fy) + 1); y++) {
    for (let x = Math.max(0, Math.floor(fx) - 1); x <= Math.min(gridSize - piece.width, Math.ceil(fx) + 1); x++) {
      if (canPlaceGridInt(piece, x, y, occ, gridSize)) {
        const d = (x - fx) ** 2 + (y - fy) ** 2;
        if (d < bestDist) { bestDist = d; best = { x, y }; }
      }
    }
  }
  return best;
}

export function findRandomPlacement(
  tpl: ShapeTemplate,
  occ: (string | null)[][],
  rng: () => number,
  filter?: (x: number, y: number) => boolean,
  gridSize = MODE_GRID_SIZE
): GridCoord | null {
  const cands: GridCoord[] = [];
  for (let y = 0; y <= gridSize - tpl.h; y++) {
    for (let x = 0; x <= gridSize - tpl.w; x++) {
      if (filter && !filter(x, y)) continue;
      if (canPlaceGridInt({ cells: tpl.cells, width: tpl.w, height: tpl.h }, x, y, occ, gridSize)) {
        cands.push({ x, y });
      }
    }
  }
  if (cands.length === 0) return null;
  return cands[Math.floor(rng() * cands.length)];
}

export function materializePendingSpawns(
  currentPieces: ModePiece[],
  pending: ReadonlyArray<SpawnPreview>,
  rng: () => number = Math.random
): { pieces: ModePiece[]; blocked: boolean } {
  const next: ModePiece[] = currentPieces.map((p) => ({ ...p, cells: [...p.cells] }));
  const occ = buildGridOccupancy(next);
  for (const sp of pending) {
    let pos: GridCoord | null = canPlaceGridInt(sp, sp.x, sp.y, occ) ? { x: sp.x, y: sp.y } : null;
    if (!pos) pos = findRandomPlacement({ cells: sp.cells, w: sp.width, h: sp.height }, occ, rng);
    if (!pos) return { pieces: next, blocked: true };
    const created: ModePiece = {
      id: sp.id,
      cells: sp.cells,
      width: sp.width,
      height: sp.height,
      x: pos.x,
      y: pos.y,
      colorKey: sp.colorKey,
      ...(sp.riskCountdown !== undefined ? { riskCountdown: sp.riskCountdown } : {}),
    };
    next.push(created);
    for (const c of created.cells) occ[created.y + c.dy][created.x + c.dx] = created.id;
  }
  return { pieces: next, blocked: false };
}
