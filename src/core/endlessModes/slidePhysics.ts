import type { Wall } from '../types';
import {
  MODE_GRID_SIZE,
  buildGridOccupancy,
  canPlaceGridFloat,
  canPlaceGridInt,
  type ModePiece,
} from './modeCommon';

export interface VelocitySample {
  x: number;
  y: number;
  t: number;
}

export interface FlickVector {
  dx: -1 | 0 | 1;
  dy: -1 | 0 | 1;
  axis: 'x' | 'y';
  speed: number;
}

export interface FlickDestination {
  x: number;
  y: number;
  stepsMoved: number;
  hitWall: Wall | null;
}

const SAMPLE_WINDOW_MS = 110;
const MAX_SAMPLES = 8;

const clampF = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v);

export function recordVelocitySample(
  samples: VelocitySample[],
  x: number,
  y: number,
  t: number
): void {
  samples.push({ x, y, t });
  const cutoff = t - SAMPLE_WINDOW_MS;
  while (samples.length > 0 && samples[0].t < cutoff) {
    samples.shift();
  }
  while (samples.length > MAX_SAMPLES) {
    samples.shift();
  }
}

/**
 * Detects a brisk swipe/flick release from recent pointer samples.
 * Returns null if the player paused >75ms before lifting so deliberate drags never misfire.
 */
export function detectFlickDirection(
  samples: ReadonlyArray<VelocitySample>,
  cellSize: number,
  nowMs: number
): FlickVector | null {
  const recent = samples.filter((s) => nowMs - s.t <= 100);
  if (recent.length < 2) return null;
  const first = recent[0];
  const last = recent[recent.length - 1];
  if (nowMs - last.t > 75) return null;

  const dt = Math.max(12, last.t - first.t);
  const dxPx = last.x - first.x;
  const dyPx = last.y - first.y;
  const dist = Math.hypot(dxPx, dyPx);
  const speed = dist / dt;

  const minDist = Math.max(14, cellSize * 0.28);
  const minSpeed = Math.max(0.55, cellSize * 0.011);
  if (dist < minDist || speed < minSpeed) return null;

  if (Math.abs(dxPx) >= Math.abs(dyPx)) {
    return { dx: dxPx > 0 ? 1 : -1, dy: 0, axis: 'x', speed };
  }
  return { dx: 0, dy: dyPx > 0 ? 1 : -1, axis: 'y', speed };
}

/**
 * Smooth independent-axis drag physics with 0.52-cell lane-magnet corner assist
 * so slight diagonal drags glide into open narrow corridors instead of snagging.
 */
export function stepSmoothSlide(
  piece: ModePiece,
  curFx: number,
  curFy: number,
  targetFx: number,
  targetFy: number,
  pieces: ReadonlyArray<ModePiece>,
  gridSize = MODE_GRID_SIZE
): { fx: number; fy: number; hitX: boolean; hitY: boolean } {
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
  if (dist < 1e-4) return { fx, fy, hitX: false, hitY: false };

  const EPS = 1e-4;
  const ASSIST = 0.52;
  const steps = Math.max(1, Math.ceil(dist / 0.05));
  const dx = totalDx / steps;
  const dy = totalDy / steps;
  const xFirst = Math.abs(totalDx) >= Math.abs(totalDy);
  let hitX = false;
  let hitY = false;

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
      if (canPlaceGridFloat(piece, nx, fy, occ, gridSize)) {
        fx = nx;
        return;
      }
      for (const cy of laneCands(fy, maxFy)) {
        const off = Math.abs(fy - cy);
        if (off <= EPS) continue;
        if (
          canPlaceGridFloat(piece, fx, cy, occ, gridSize) &&
          canPlaceGridFloat(piece, nx, cy, occ, gridSize)
        ) {
          const nudge = off <= 0.16 ? off : Math.min(off, Math.max(Math.abs(dx) * 1.9, 0.14));
          const ny = fy + Math.sign(cy - fy) * nudge;
          if (canPlaceGridFloat(piece, fx, ny, occ, gridSize)) {
            fy = ny;
            assistY = true;
            if (Math.abs(fy - cy) <= EPS) {
              fy = cy;
              if (canPlaceGridFloat(piece, nx, fy, occ, gridSize)) fx = nx;
            }
            return;
          }
        }
      }
      hitX = true;
    };

    const tryY = () => {
      if (Math.abs(dy) < 1e-6) return;
      const ny = clampF(fy + dy, 0, maxFy);
      if (canPlaceGridFloat(piece, fx, ny, occ, gridSize)) {
        fy = ny;
        return;
      }
      for (const cx of laneCands(fx, maxFx)) {
        const off = Math.abs(fx - cx);
        if (off <= EPS) continue;
        if (
          canPlaceGridFloat(piece, cx, fy, occ, gridSize) &&
          canPlaceGridFloat(piece, cx, ny, occ, gridSize)
        ) {
          const nudge = off <= 0.16 ? off : Math.min(off, Math.max(Math.abs(dy) * 1.9, 0.14));
          const nx = fx + Math.sign(cx - fx) * nudge;
          if (canPlaceGridFloat(piece, nx, fy, occ, gridSize)) {
            fx = nx;
            assistX = true;
            if (Math.abs(fx - cx) <= EPS) {
              fx = cx;
              if (canPlaceGridFloat(piece, fx, ny, occ, gridSize)) fy = ny;
            }
            return;
          }
        }
      }
      hitY = true;
    };

    if (xFirst) {
      tryX();
      if (!assistY) tryY();
    } else {
      tryY();
      if (!assistX) tryX();
    }
    if (Math.abs(fx - px) < 1e-6 && Math.abs(fy - py) < 1e-6) break;
  }

  return { fx, fy, hitX, hitY };
}

/**
 * Raycasts a piece orthogonally in (dirX, dirY) until hitting another piece or board boundary.
 */
export function computeFlickDestination(
  piece: ModePiece,
  startX: number,
  startY: number,
  dirX: -1 | 0 | 1,
  dirY: -1 | 0 | 1,
  pieces: ReadonlyArray<ModePiece>,
  gridSize = MODE_GRID_SIZE
): FlickDestination {
  const occ = buildGridOccupancy(pieces, piece.id, gridSize);
  let cx = startX;
  let cy = startY;
  let stepsMoved = 0;

  while (true) {
    const nx = cx + dirX;
    const ny = cy + dirY;
    if (nx < 0) return { x: cx, y: cy, stepsMoved, hitWall: 'left' };
    if (nx + piece.width > gridSize) return { x: cx, y: cy, stepsMoved, hitWall: 'right' };
    if (ny < 0) return { x: cx, y: cy, stepsMoved, hitWall: 'top' };
    if (ny + piece.height > gridSize) return { x: cx, y: cy, stepsMoved, hitWall: 'bottom' };
    if (!canPlaceGridInt(piece, nx, ny, occ, gridSize)) {
      return { x: cx, y: cy, stepsMoved, hitWall: null };
    }
    cx = nx;
    cy = ny;
    stepsMoved += 1;
  }
}
