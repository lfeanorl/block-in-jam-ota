const activePointers = new Set<number>();
let lastInteractionMs = 0;

export function markBoardInteractionStart(pointerId = -1): void {
  activePointers.add(pointerId);
  lastInteractionMs = Date.now();
}

export function markBoardTouch(): void {
  lastInteractionMs = Date.now();
}

export function markBoardInteractionEnd(pointerId = -1): void {
  activePointers.delete(pointerId);
  lastInteractionMs = Date.now();
}

export function clearBoardInteractions(): void {
  activePointers.clear();
}

/**
 * Returns true if a pointer is actively dragging on the board or a board/gate
 * interaction happened within the last `windowMs` (default 450ms).
 * Used to suppress accidental Android edge-swipe back button events mid-move.
 */
export function shouldIgnoreBackButton(windowMs = 450): boolean {
  if (activePointers.size > 0) return true;
  return Date.now() - lastInteractionMs < windowMs;
}
