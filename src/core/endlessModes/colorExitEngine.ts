import type { BlockColorKey, Wall } from '../types';
import {
  AGILE_SHAPES,
  MODE_GRID_SIZE,
  buildGridOccupancy,
  canPlaceGridInt,
  findRandomPlacement,
  isHeavyShape,
  materializePendingSpawns,
  pickWeightedShape,
  type ModePiece,
  type SpawnPreview,
} from './modeCommon';

export const COLOR_EXIT_WALLS: Record<Wall, BlockColorKey> = {
  top: 'cyan',
  right: 'coral',
  bottom: 'amber',
  left: 'emerald',
};

export const COLOR_EXIT_COLORS: ReadonlyArray<BlockColorKey> = [
  'cyan',
  'coral',
  'amber',
  'emerald',
];

export const COLOR_EXIT_WALL_BY_COLOR: Partial<Record<BlockColorKey, Wall>> = {
  cyan: 'top',
  coral: 'right',
  amber: 'bottom',
  emerald: 'left',
};

export const OVERDRIVE_THRESHOLD = 4;
export const OVERDRIVE_DURATION_TURNS = 2;
export const RISK_COUNTDOWN_START = 5;
export const PETRIFIED_DURATION_TURNS = 3;

export interface ExitAnim {
  piece: ModePiece;
  wall: Wall;
  nonce: number;
}

export interface VacuumBurstCell {
  x: number;
  y: number;
  colorKey: BlockColorKey;
  nonce: number;
}

export interface ColorExitSnapshot {
  pieces: ModePiece[];
  pendingSpawns: SpawnPreview[];
  movesUntilSpawn: number;
  movesTaken: number;
  waveCount: number;
  overdriveCharge: number;
  overdriveTurns: number;
  score: number;
  combo: number;
  exitsCount: number;
  maxCombo: number;
}

export interface ColorExitState {
  pieces: ModePiece[];
  pendingSpawns: SpawnPreview[];
  movesUntilSpawn: number;
  movesTaken: number;
  waveCount: number;
  overdriveCharge: number;
  overdriveTurns: number;
  score: number;
  combo: number;
  exitsCount: number;
  maxCombo: number;
  rescueUsed: boolean;
  isGameOver: boolean;
  isNewRecord: boolean;
  lastExitAnim: ExitAnim | null;
  lastVacuumCells: VacuumBurstCell[];
  lastShakeNonce: number;
  lastPopup: { text: string; kind?: 'normal' | 'vacuum' | 'overdrive'; nonce: number } | null;
  undoStack: ColorExitSnapshot[];
}

let uid = 1;
const nextId = (p = 'cx') => `${p}_${uid++}`;

function notTouchingOwnWall(color: BlockColorKey, x: number, y: number, w: number, h: number): boolean {
  const wall = COLOR_EXIT_WALL_BY_COLOR[color];
  if (wall === 'top') return y >= 1;
  if (wall === 'bottom') return y + h <= MODE_GRID_SIZE - 1;
  if (wall === 'left') return x >= 1;
  if (wall === 'right') return x + w <= MODE_GRID_SIZE - 1;
  return true;
}

function generatePendingSpawns(
  pieces: ReadonlyArray<ModePiece>,
  count: number,
  waveCount: number,
  rng: () => number = Math.random
): SpawnPreview[] {
  const occ = buildGridOccupancy(pieces);
  const out: SpawnPreview[] = [];
  const hasRiskOnBoard = pieces.some(
    (p) => (p.riskCountdown ?? 0) > 0 || (p.petrifiedTurns ?? 0) > 0
  );
  let wantRisk =
    waveCount >= 3 &&
    !hasRiskOnBoard &&
    (waveCount === 3 || waveCount % 3 === 0 || rng() < 0.42);

  for (let i = 0; i < count; i++) {
    const isRiskSpawn = wantRisk && i === 0;
    const tpl = isRiskSpawn
      ? AGILE_SHAPES[Math.floor(rng() * 3)] // crisp 1x1, 1x2, or 2x1 risk block
      : pickWeightedShape(rng, true);
    const colorKey = COLOR_EXIT_COLORS[Math.floor(rng() * COLOR_EXIT_COLORS.length)];
    let pos = findRandomPlacement(tpl, occ, rng, (x, y) =>
      notTouchingOwnWall(colorKey, x, y, tpl.w, tpl.h)
    );
    if (!pos) pos = findRandomPlacement(tpl, occ, rng);
    if (!pos) break;
    const sp: SpawnPreview = {
      id: nextId(),
      cells: tpl.cells,
      width: tpl.w,
      height: tpl.h,
      x: pos.x,
      y: pos.y,
      colorKey,
      ...(isRiskSpawn ? { riskCountdown: RISK_COUNTDOWN_START } : {}),
    };
    if (isRiskSpawn) wantRisk = false;
    out.push(sp);
    for (const c of sp.cells) occ[sp.y + c.dy][sp.x + c.dx] = sp.id;
  }
  return out;
}

export function canPieceExitMatchingWall(
  piece: ModePiece,
  x: number,
  y: number,
  rawTargetFx?: number,
  rawTargetFy?: number,
  isOverdrive = false
): Wall | null {
  if ((piece.petrifiedTurns ?? 0) > 0) return null;

  const checkWall = (wall: Wall): boolean => {
    if (wall === 'top') return y === 0;
    if (wall === 'bottom') return y + piece.height === MODE_GRID_SIZE;
    if (wall === 'left') return x === 0;
    return x + piece.width === MODE_GRID_SIZE;
  };

  if (isOverdrive) {
    const pushes: Array<{ wall: Wall; score: number }> = [];
    if (checkWall('top')) pushes.push({ wall: 'top', score: rawTargetFy !== undefined ? -rawTargetFy : 0.1 });
    if (checkWall('bottom')) {
      pushes.push({
        wall: 'bottom',
        score: rawTargetFy !== undefined ? rawTargetFy - (MODE_GRID_SIZE - piece.height) : 0.1,
      });
    }
    if (checkWall('left')) pushes.push({ wall: 'left', score: rawTargetFx !== undefined ? -rawTargetFx : 0.1 });
    if (checkWall('right')) {
      pushes.push({
        wall: 'right',
        score: rawTargetFx !== undefined ? rawTargetFx - (MODE_GRID_SIZE - piece.width) : 0.1,
      });
    }
    if (pushes.length === 0) return null;
    pushes.sort((a, b) => b.score - a.score);
    return pushes[0].wall;
  }

  const wall = COLOR_EXIT_WALL_BY_COLOR[piece.colorKey];
  if (!wall) return null;
  if (wall === 'top' && (y === 0 || (rawTargetFy !== undefined && rawTargetFy <= -0.22 && y <= 1))) {
    return y === 0 ? 'top' : null;
  }
  if (
    wall === 'bottom' &&
    (y + piece.height === MODE_GRID_SIZE ||
      (rawTargetFy !== undefined && rawTargetFy >= MODE_GRID_SIZE - piece.height + 0.22 && y + piece.height >= MODE_GRID_SIZE - 1))
  ) {
    return y + piece.height === MODE_GRID_SIZE ? 'bottom' : null;
  }
  if (wall === 'left' && (x === 0 || (rawTargetFx !== undefined && rawTargetFx <= -0.22 && x <= 1))) {
    return x === 0 ? 'left' : null;
  }
  if (
    wall === 'right' &&
    (x + piece.width === MODE_GRID_SIZE ||
      (rawTargetFx !== undefined && rawTargetFx >= MODE_GRID_SIZE - piece.width + 0.22 && x + piece.width >= MODE_GRID_SIZE - 1))
  ) {
    return x + piece.width === MODE_GRID_SIZE ? 'right' : null;
  }
  return null;
}

function hasAnyValidMoveOrExit(pieces: ReadonlyArray<ModePiece>, isOverdrive: boolean): boolean {
  for (const p of pieces) {
    if ((p.petrifiedTurns ?? 0) > 0) continue;
    if (canPieceExitMatchingWall(p, p.x, p.y, undefined, undefined, isOverdrive)) return true;
    const occ = buildGridOccupancy(pieces, p.id);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (canPlaceGridInt(p, p.x + dx, p.y + dy, occ)) return true;
    }
  }
  return false;
}

export function createInitialColorExitState(rng: () => number = Math.random): ColorExitState {
  const pieces: ModePiece[] = [];
  const occ = buildGridOccupancy(pieces);
  const startColors: BlockColorKey[] = ['cyan', 'coral', 'amber', 'emerald', COLOR_EXIT_COLORS[Math.floor(rng() * 4)]];

  for (let i = 0; i < 5; i++) {
    const tpl = pickWeightedShape(rng, true);
    const colorKey = startColors[i];
    const pos =
      findRandomPlacement(tpl, occ, rng, (x, y) =>
        notTouchingOwnWall(colorKey, x, y, tpl.w, tpl.h)
      ) ?? findRandomPlacement(tpl, occ, rng);
    if (!pos) continue;
    const piece: ModePiece = {
      id: nextId(),
      cells: tpl.cells,
      width: tpl.w,
      height: tpl.h,
      x: pos.x,
      y: pos.y,
      colorKey,
    };
    pieces.push(piece);
    for (const c of piece.cells) occ[piece.y + c.dy][piece.x + c.dx] = piece.id;
  }

  return {
    pieces,
    pendingSpawns: generatePendingSpawns(pieces, 2, 1, rng),
    movesUntilSpawn: 2,
    movesTaken: 0,
    waveCount: 1,
    overdriveCharge: 0,
    overdriveTurns: 0,
    score: 0,
    combo: 0,
    exitsCount: 0,
    maxCombo: 0,
    rescueUsed: false,
    isGameOver: false,
    isNewRecord: false,
    lastExitAnim: null,
    lastVacuumCells: [],
    lastShakeNonce: 0,
    lastPopup: null,
    undoStack: [],
  };
}

export function makeColorExitSnapshot(s: ColorExitState): ColorExitSnapshot {
  return {
    pieces: s.pieces.map((p) => ({ ...p, cells: [...p.cells] })),
    pendingSpawns: s.pendingSpawns.map((sp) => ({ ...sp, cells: [...sp.cells] })),
    movesUntilSpawn: s.movesUntilSpawn,
    movesTaken: s.movesTaken,
    waveCount: s.waveCount,
    overdriveCharge: s.overdriveCharge,
    overdriveTurns: s.overdriveTurns,
    score: s.score,
    combo: s.combo,
    exitsCount: s.exitsCount,
    maxCombo: s.maxCombo,
  };
}

export function resolveColorExitMove(
  state: ColorExitState,
  pieceId: string,
  snappedX: number,
  snappedY: number,
  rawTargetFx?: number,
  rawTargetFy?: number,
  rng: () => number = Math.random,
  forcedExitWall?: Wall | null
): {
  next: ColorExitState;
  exited: boolean;
  gained: number;
  combo: number;
  triggeredVacuum: boolean;
  triggeredOverdrive: boolean;
  isHeavy: boolean;
} {
  const piece = state.pieces.find((p) => p.id === pieceId);
  if (!piece || (piece.petrifiedTurns ?? 0) > 0) {
    return {
      next: state,
      exited: false,
      gained: 0,
      combo: state.combo,
      triggeredVacuum: false,
      triggeredOverdrive: false,
      isHeavy: false,
    };
  }

  const wasOverdrive = state.overdriveTurns > 0;
  const computedExit = canPieceExitMatchingWall(
    piece,
    snappedX,
    snappedY,
    rawTargetFx,
    rawTargetFy,
    wasOverdrive
  );
  const exitWall = forcedExitWall ?? computedExit;

  if (!exitWall && snappedX === piece.x && snappedY === piece.y) {
    return {
      next: state,
      exited: false,
      gained: 0,
      combo: state.combo,
      triggeredVacuum: false,
      triggeredOverdrive: false,
      isHeavy: false,
    };
  }

  const snap = makeColorExitSnapshot(state);
  const nonce = Date.now() + Math.random();
  const isHeavy = isHeavyShape(piece);

  let nextPieces: ModePiece[];
  let combo = 0;
  let gained = 0;
  let exitsCount = state.exitsCount;
  let overdriveCharge = state.overdriveCharge;
  let overdriveTurns = wasOverdrive ? Math.max(0, state.overdriveTurns - 1) : 0;
  let triggeredVacuum = false;
  let triggeredOverdrive = false;
  let lastVacuumCells: VacuumBurstCell[] = [];
  let lastShakeNonce = state.lastShakeNonce;
  let exitAnim: ExitAnim | null = null;
  let popup = state.lastPopup;

  if (exitWall) {
    nextPieces = state.pieces.filter((p) => p.id !== pieceId);
    combo = state.combo + 1;
    gained = piece.cells.length * 25 + (isHeavy ? 30 : 0) + 60 * combo;
    if (wasOverdrive) gained *= 2;
    exitsCount += 1;

    // Color Vacuum when a Risk Block exits before its timer hits 0
    if ((piece.riskCountdown ?? 0) > 0) {
      const sameColor = nextPieces.filter(
        (p) => p.colorKey === piece.colorKey && (p.petrifiedTurns ?? 0) === 0
      );
      if (sameColor.length > 0) {
        const dropIds = new Set(sameColor.map((p) => p.id));
        for (const vp of sameColor) {
          for (const c of vp.cells) {
            lastVacuumCells.push({ x: vp.x + c.dx, y: vp.y + c.dy, colorKey: vp.colorKey, nonce });
          }
        }
        nextPieces = nextPieces.filter((p) => !dropIds.has(p.id));
        gained += sameColor.length * 80;
        exitsCount += sameColor.length;
      }
      triggeredVacuum = true;
      lastShakeNonce = nonce;
    }

    if (!wasOverdrive) {
      overdriveCharge = state.overdriveCharge + 1;
      if (overdriveCharge >= OVERDRIVE_THRESHOLD) {
        overdriveTurns = OVERDRIVE_DURATION_TURNS;
        overdriveCharge = 0;
        triggeredOverdrive = true;
        lastShakeNonce = nonce;
      }
    }

    exitAnim = { piece: { ...piece, x: snappedX, y: snappedY }, wall: exitWall, nonce };
    popup = {
      text: triggeredVacuum
        ? `✦ +${gained}`
        : triggeredOverdrive
          ? `OVERDRIVE! +${gained}`
          : wasOverdrive
            ? `2x +${gained}`
            : combo > 1
              ? `+${gained} · x${combo}`
              : `+${gained}`,
      kind: triggeredVacuum ? 'vacuum' : triggeredOverdrive ? 'overdrive' : 'normal',
      nonce,
    };
  } else {
    nextPieces = state.pieces.map((p) =>
      p.id === pieceId ? { ...p, x: snappedX, y: snappedY } : p
    );
    if (!wasOverdrive) {
      overdriveCharge = 0;
    }
  }

  // Tick petrified & risk block timers on surviving pieces
  nextPieces = nextPieces.map((p) => {
    if ((p.petrifiedTurns ?? 0) > 0) {
      const rem = (p.petrifiedTurns ?? 0) - 1;
      if (rem <= 0) {
        const { petrifiedTurns: _rm, ...rest } = p;
        return rest;
      }
      return { ...p, petrifiedTurns: rem };
    }
    if ((p.riskCountdown ?? 0) > 0) {
      const rem = (p.riskCountdown ?? 0) - 1;
      if (rem <= 0) {
        const { riskCountdown: _rm, ...rest } = p;
        return { ...rest, petrifiedTurns: PETRIFIED_DURATION_TURNS };
      }
      return { ...p, riskCountdown: rem };
    }
    return p;
  });

  let movesUntilSpawn = state.movesUntilSpawn - 1;
  let waveCount = state.waveCount;
  let pendingSpawns = state.pendingSpawns;
  let blocked = false;

  if (movesUntilSpawn <= 0 || nextPieces.length < 3) {
    const mat = materializePendingSpawns(nextPieces, pendingSpawns, rng);
    nextPieces = mat.pieces;
    blocked = mat.blocked;
    waveCount += 1;
    movesUntilSpawn = 2;
    const spawnCount = state.score >= 500 || nextPieces.length <= 4 ? 2 : 1;
    pendingSpawns = generatePendingSpawns(nextPieces, spawnCount, waveCount, rng);
  }

  const score = state.score + gained;
  const maxCombo = Math.max(state.maxCombo, combo);
  const isGameOver =
    blocked || (!hasAnyValidMoveOrExit(nextPieces, overdriveTurns > 0) && nextPieces.length > 0);

  return {
    exited: Boolean(exitWall),
    gained,
    combo,
    triggeredVacuum,
    triggeredOverdrive,
    isHeavy,
    next: {
      ...state,
      pieces: nextPieces,
      pendingSpawns,
      movesUntilSpawn,
      movesTaken: state.movesTaken + 1,
      waveCount,
      overdriveCharge,
      overdriveTurns,
      score,
      combo,
      exitsCount,
      maxCombo,
      isGameOver,
      lastExitAnim: exitAnim,
      lastVacuumCells,
      lastShakeNonce,
      lastPopup: popup,
      undoStack: [...state.undoStack.slice(-14), snap],
    },
  };
}

export function applyColorExitRescue(state: ColorExitState): ColorExitState {
  const ranked = [...state.pieces].sort(
    (a, b) =>
      Math.hypot(a.x + a.width / 2 - 3.5, a.y + a.height / 2 - 3.5) -
      Math.hypot(b.x + b.width / 2 - 3.5, b.y + b.height / 2 - 3.5)
  );
  const dropIds = new Set(ranked.slice(0, 4).map((p) => p.id));
  const nextPieces = state.pieces.filter((p) => !dropIds.has(p.id));
  return {
    ...state,
    pieces: nextPieces,
    pendingSpawns: generatePendingSpawns(nextPieces, 1, state.waveCount),
    movesUntilSpawn: 2,
    rescueUsed: true,
    isGameOver: false,
  };
}
