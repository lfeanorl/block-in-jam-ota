import { getShape } from './GridEngine';
import type { CellOffset, PlacedPiece } from './types';

export interface CellHitPiece {
  id: string;
  x: number;
  y: number;
  cells: ReadonlyArray<CellOffset>;
}

/**
 * Pixel-accurate two-pass grid hit-tester.
 *
 * Pass 1 (Exact Cell): Converts floating-point grid coords `(fx, fy)` to integer `(col, row)`.
 * If that exact cell is occupied by a piece, that piece is returned immediately (100% deterministic,
 * never stolen by a neighboring piece or a concave L/T/U bounding box).
 *
 * Pass 2 (Empty Cell / Seam Fallback): Runs ONLY when the touched cell is empty. Returns the
 * closest occupied cell within `edgeTolerance` (default 18% of a cell width).
 */
export function hitTestCellPieces<T extends CellHitPiece>(
  gridSize: number,
  pieces: ReadonlyArray<T>,
  fx: number,
  fy: number,
  edgeTolerance = 0.18
): T | null {
  if (pieces.length === 0 || gridSize <= 0) return null;

  const col = Math.floor(fx);
  const row = Math.floor(fy);

  // Pass 1: exact occupied cell match — zero neighbor stealing
  if (col >= 0 && col < gridSize && row >= 0 && row < gridSize) {
    for (let i = 0; i < pieces.length; i++) {
      const piece = pieces[i];
      for (let j = 0; j < piece.cells.length; j++) {
        const c = piece.cells[j];
        if (piece.x + c.dx === col && piece.y + c.dy === row) {
          return piece;
        }
      }
    }
  }

  // Pass 2: touched point is empty / seam — snap only within tight edge tolerance
  if (edgeTolerance <= 0) return null;

  let bestPiece: T | null = null;
  let bestDist = edgeTolerance + 1e-6;

  for (let i = 0; i < pieces.length; i++) {
    const piece = pieces[i];
    for (let j = 0; j < piece.cells.length; j++) {
      const c = piece.cells[j];
      const gx = piece.x + c.dx;
      const gy = piece.y + c.dy;
      const dx = fx < gx ? gx - fx : fx > gx + 1 ? fx - (gx + 1) : 0;
      const dy = fy < gy ? gy - fy : fy > gy + 1 ? fy - (gy + 1) : 0;
      const dist = Math.hypot(dx, dy);
      if (dist <= edgeTolerance && dist < bestDist) {
        bestDist = dist;
        bestPiece = piece;
      }
    }
  }

  return bestPiece;
}

/**
 * Campaign wrapper that resolves `PlacedPiece` shapes via `GridEngine.getShape`.
 */
export function hitTestGridPiece(
  gridSize: number,
  placedPieces: ReadonlyArray<PlacedPiece>,
  fx: number,
  fy: number,
  edgeTolerance = 0.18
): PlacedPiece | null {
  if (placedPieces.length === 0 || gridSize <= 0) return null;

  const col = Math.floor(fx);
  const row = Math.floor(fy);

  // Pass 1: exact occupied cell match
  if (col >= 0 && col < gridSize && row >= 0 && row < gridSize) {
    for (let i = 0; i < placedPieces.length; i++) {
      const piece = placedPieces[i];
      const cells = getShape(piece.shapeId).cells;
      for (let j = 0; j < cells.length; j++) {
        const c = cells[j];
        if (piece.x + c.dx === col && piece.y + c.dy === row) {
          return piece;
        }
      }
    }
  }

  // Pass 2: tight empty-seam tolerance
  if (edgeTolerance <= 0) return null;

  let bestPiece: PlacedPiece | null = null;
  let bestDist = edgeTolerance + 1e-6;

  for (let i = 0; i < placedPieces.length; i++) {
    const piece = placedPieces[i];
    const cells = getShape(piece.shapeId).cells;
    for (let j = 0; j < cells.length; j++) {
      const c = cells[j];
      const gx = piece.x + c.dx;
      const gy = piece.y + c.dy;
      const dx = fx < gx ? gx - fx : fx > gx + 1 ? fx - (gx + 1) : 0;
      const dy = fy < gy ? gy - fy : fy > gy + 1 ? fy - (gy + 1) : 0;
      const dist = Math.hypot(dx, dy);
      if (dist <= edgeTolerance && dist < bestDist) {
        bestDist = dist;
        bestPiece = piece;
      }
    }
  }

  return bestPiece;
}
