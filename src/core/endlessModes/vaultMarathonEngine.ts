import type {
  ActiveHint,
  BoosterMode,
  GateState,
  LevelConfig,
  PlacedPiece,
  TargetCell,
} from '../types';
import {
  buildOccupancyGrid,
  canPlaceAtInt,
  checkTargetCells,
  detectDeadlock,
  findValidDropPositions,
  getShape,
  isGridFull,
} from '../GridEngine';
import {
  cloneGates,
  clonePieces,
  commitGateEntry,
  getPlateActivationMap,
} from '../GateSystem';
import { computeNextHint, generateLevelFromSeed } from '../LevelGenerator';

export const MARATHON_INITIAL_MOVES = 25;
export const MARATHON_MAX_MOVES = 35;
export const MARATHON_RESCUE_MOVES = 8;
export const MARATHON_RESCUE_COST = 150;
export const GOLDEN_VAULT_BONUS_COINS = 40;
export const GOLDEN_VAULT_EXTRA_MOVES = 4;

export type MarathonPerkId =
  | 'instant_moves'
  | 'bonus_per_vault'
  | 'mult_boost'
  | 'free_override';

const PERK_POOL: ReadonlyArray<MarathonPerkId> = [
  'instant_moves',
  'bonus_per_vault',
  'mult_boost',
  'free_override',
];

export function isGoldenVaultIndex(vaultIndex: number): boolean {
  return vaultIndex > 0 && vaultIndex % 5 === 0;
}

export interface MarathonSnapshot {
  placedPieces: PlacedPiece[];
  gates: GateState[];
  heldPiece: PlacedPiece | null;
  movesPool: number;
  vaultMovesUsed: number;
}

export interface VaultClearBanner {
  vaultNumber: number;
  bonusMoves: number;
  points: number;
  isPerfect: boolean;
  isGolden?: boolean;
  bonusCoins?: number;
  nonce: number;
}

export interface VaultMarathonState {
  runSeed: number;
  vaultIndex: number;
  level: LevelConfig;
  isGoldenVault: boolean;
  bonusMovesPerVault: number;
  pendingPerkChoices: [MarathonPerkId, MarathonPerkId] | null;
  placedPieces: PlacedPiece[];
  gates: GateState[];
  heldPiece: PlacedPiece | null;
  boosterMode: BoosterMode;
  movesPool: number;
  vaultMovesUsed: number;
  multiplier: number;
  score: number;
  maxMultiplier: number;
  rescueUsed: boolean;
  isGameOver: boolean;
  isNewRecord: boolean;
  isDeadlocked: boolean;
  activeHint: ActiveHint | null;
  hintMessage: boolean;
  targetMismatchCells: TargetCell[];
  targetMismatchNonce: number;
  winWaveActive: boolean;
  lastBanner: VaultClearBanner | null;
  undoStack: MarathonSnapshot[];
}

export function generateMarathonVault(vaultIndex: number, runSeed: number): LevelConfig {
  const seed = (runSeed + vaultIndex * 7919) >>> 0;
  if (isGoldenVaultIndex(vaultIndex)) {
    return generateLevelFromSeed(
      {
        gridSize: 4,
        seed,
        minRequiredSlides: 1,
        requireQueue: false,
        shapePool: 'clean',
        preferredPiecesMin: 4,
        preferredPiecesMax: 5,
      },
      {
        id: vaultIndex,
        name: `Altın Kasa #${vaultIndex}`,
        mode: 'moves',
        difficulty: 'normal',
        coinReward: GOLDEN_VAULT_BONUS_COINS,
      }
    );
  }
  if (vaultIndex <= 3) {
    return generateLevelFromSeed(
      {
        gridSize: 5,
        seed,
        minRequiredSlides: vaultIndex === 1 ? 1 : 2,
        requireQueue: vaultIndex >= 2,
        shapePool: 'withL',
      },
      { id: vaultIndex, name: `Kasa #${vaultIndex}`, mode: 'moves', difficulty: 'normal', coinReward: 25 }
    );
  }
  if (vaultIndex <= 8) {
    const slot = (vaultIndex - 4) % 4;
    return generateLevelFromSeed(
      {
        gridSize: 6,
        seed,
        minRequiredSlides: 2,
        shapePool: 'withL',
        targetCount: slot === 0 ? 2 : 0,
        railCount: slot === 1 ? 2 : 0,
        pillarCount: slot === 2 ? 2 : 0,
        counterCount: slot === 3 ? 1 : 0,
      },
      { id: vaultIndex, name: `Kasa #${vaultIndex}`, mode: 'moves', difficulty: slot === 3 ? 'hard' : 'normal', coinReward: 50 }
    );
  }
  const use7 = vaultIndex % 3 === 0;
  const combo = vaultIndex % 4;
  return generateLevelFromSeed(
    {
      gridSize: use7 ? 7 : 6,
      seed,
      minRequiredSlides: 2,
      shapePool: 'withL',
      pillarCount: use7 ? 3 : combo === 2 ? 2 : 1,
      railCount: combo === 0 || combo === 3 ? 2 : 0,
      iceCount: combo === 1 ? 1 : 0,
      counterCount: combo === 2 ? 1 : 0,
      plateCount: combo === 3 ? 1 : 0,
    },
    { id: vaultIndex, name: `Kasa #${vaultIndex}`, mode: 'moves', difficulty: use7 ? 'boss' : 'hard', coinReward: 75 }
  );
}

export function createInitialMarathonState(runSeed = Math.floor(Math.random() * 1_000_000)): VaultMarathonState {
  const level = generateMarathonVault(1, runSeed);
  return {
    runSeed,
    vaultIndex: 1,
    level,
    isGoldenVault: isGoldenVaultIndex(1),
    bonusMovesPerVault: 0,
    pendingPerkChoices: null,
    placedPieces: [],
    gates: cloneGates(level.gates),
    heldPiece: null,
    boosterMode: 'none',
    movesPool: MARATHON_INITIAL_MOVES,
    vaultMovesUsed: 0,
    multiplier: 1.0,
    score: 0,
    maxMultiplier: 1.0,
    rescueUsed: false,
    isGameOver: false,
    isNewRecord: false,
    isDeadlocked: false,
    activeHint: null,
    hintMessage: false,
    targetMismatchCells: [],
    targetMismatchNonce: 0,
    winWaveActive: false,
    lastBanner: null,
    undoStack: [],
  };
}

function makeSnap(s: VaultMarathonState): MarathonSnapshot {
  return {
    placedPieces: clonePieces(s.placedPieces),
    gates: cloneGates(s.gates),
    heldPiece: s.heldPiece ? { ...s.heldPiece } : null,
    movesPool: s.movesPool,
    vaultMovesUsed: s.vaultMovesUsed,
  };
}

function evalOutcome(level: LevelConfig, placed: PlacedPiece[], gates: GateState[], held: PlacedPiece | null, movesPool: number) {
  const remaining = gates.reduce((sum, g) => sum + g.queue.length, 0) + (held ? 1 : 0);
  if (remaining === 0 && placed.length === 0) {
    return { won: false, mismatch: [] as TargetCell[], deadlocked: false };
  }
  const full = remaining === 0 && isGridFull(level.gridSize, placed, level.pillars);
  if (full) {
    const tc = checkTargetCells(placed, level.targetCells);
    if (tc.allMatched) return { won: true, mismatch: [] as TargetCell[], deadlocked: false };
    return { won: false, mismatch: tc.mismatchedCells, deadlocked: movesPool > 0 };
  }
  if (held !== null || movesPool <= 0) {
    return { won: false, mismatch: [] as TargetCell[], deadlocked: false };
  }
  const deadlocked = detectDeadlock(level.gridSize, placed, gates, 800, level.pillars, level.pressurePlates, level.targetCells).isDeadlocked;
  return { won: false, mismatch: [] as TargetCell[], deadlocked };
}

export function pullMarathonGate(s: VaultMarathonState, gateId: string) {
  if (s.isGameOver || s.winWaveActive) return { next: s, ok: false, spawnedPieceId: null as string | null, blockingPieceIds: [] as string[], lockedByPlateId: undefined as string | undefined, plateActivated: false, won: false };
  const prevPlates = getPlateActivationMap(s.placedPieces, s.level.pressurePlates);
  const res = commitGateEntry(s.level.gridSize, s.gates, gateId, s.placedPieces, s.level.pillars, s.level.pressurePlates);
  if (!res.ok || !res.spawnedPiece) {
    return { next: s, ok: false, spawnedPieceId: null, blockingPieceIds: res.blockingPieceIds, lockedByPlateId: res.lockedByPlateId, plateActivated: false, won: false };
  }
  const nextPlates = getPlateActivationMap(res.placedPieces, s.level.pressurePlates);
  const plateActivated = Object.keys(nextPlates).some((k) => nextPlates[k] && !prevPlates[k]);
  const movesPool = Math.max(0, s.movesPool - 1);
  const out = evalOutcome(s.level, res.placedPieces, res.gates, s.heldPiece, movesPool);
  return {
    ok: true,
    spawnedPieceId: res.spawnedPiece.id,
    blockingPieceIds: [],
    lockedByPlateId: undefined,
    plateActivated,
    won: out.won,
    next: {
      ...s,
      placedPieces: res.placedPieces,
      gates: res.gates,
      movesPool,
      vaultMovesUsed: s.vaultMovesUsed + 1,
      activeHint: null,
      hintMessage: false,
      targetMismatchCells: out.mismatch,
      targetMismatchNonce: out.mismatch.length ? Date.now() : s.targetMismatchNonce,
      isDeadlocked: out.deadlocked,
      winWaveActive: out.won,
      isGameOver: !out.won && movesPool <= 0,
      undoStack: [...s.undoStack.slice(-14), makeSnap(s)],
    },
  };
}

export function commitMarathonSlide(s: VaultMarathonState, pieceId: string, newX: number, newY: number) {
  if (s.isGameOver || s.winWaveActive) return { next: s, ok: false, moved: false, plateActivated: false, won: false };
  const piece = s.placedPieces.find((p) => p.id === pieceId);
  if (!piece || (piece.iceCount ?? 0) > 0 || (piece.x === newX && piece.y === newY)) {
    return { next: s, ok: false, moved: false, plateActivated: false, won: false };
  }
  const occ = buildOccupancyGrid(s.level.gridSize, s.placedPieces, pieceId, s.level.pillars);
  if (!canPlaceAtInt(s.level.gridSize, getShape(piece.shapeId), newX, newY, occ)) {
    return { next: s, ok: false, moved: false, plateActivated: false, won: false };
  }
  const prevPlates = getPlateActivationMap(s.placedPieces, s.level.pressurePlates);
  const nextPlaced = s.placedPieces.map((p) => {
    if (p.id === pieceId) return { ...p, x: newX, y: newY };
    if ((p.iceCount ?? 0) > 0) {
      const nextIce = (p.iceCount ?? 0) - 1;
      if (nextIce <= 0) { const { iceCount: _rm, ...rest } = p; return rest; }
      return { ...p, iceCount: nextIce };
    }
    return p;
  });
  const nextPlates = getPlateActivationMap(nextPlaced, s.level.pressurePlates);
  const plateActivated = Object.keys(nextPlates).some((k) => nextPlates[k] && !prevPlates[k]);
  const movesPool = Math.max(0, s.movesPool - 1);
  const out = evalOutcome(s.level, nextPlaced, s.gates, s.heldPiece, movesPool);
  return {
    ok: true, moved: true, plateActivated, won: out.won,
    next: {
      ...s,
      placedPieces: nextPlaced,
      movesPool,
      vaultMovesUsed: s.vaultMovesUsed + 1,
      activeHint: null,
      hintMessage: false,
      targetMismatchCells: out.mismatch,
      targetMismatchNonce: out.mismatch.length ? Date.now() : s.targetMismatchNonce,
      isDeadlocked: out.deadlocked,
      winWaveActive: out.won,
      isGameOver: !out.won && movesPool <= 0,
      undoStack: [...s.undoStack.slice(-14), makeSnap(s)],
    },
  };
}

export function advanceMarathonVault(
  s: VaultMarathonState,
  rng: () => number = Math.random
): { next: VaultMarathonState; gained: number; bonusMoves: number; isPerfect: boolean; goldenCoins: number } {
  const wasGolden = s.isGoldenVault;
  const isPerfect = s.vaultMovesUsed <= s.level.optimalMoves + 1;
  const gained = Math.round((s.level.gridSize * 40 + (isPerfect ? 150 : 0) + (wasGolden ? 200 : 0)) * s.multiplier);
  const bonusMoves =
    Math.max(4, s.level.optimalMoves + 3) +
    s.bonusMovesPerVault +
    (wasGolden ? GOLDEN_VAULT_EXTRA_MOVES : 0);
  const goldenCoins = wasGolden ? GOLDEN_VAULT_BONUS_COINS : 0;
  const nextPool = Math.min(MARATHON_MAX_MOVES, s.movesPool + bonusMoves);
  const nextVault = s.vaultIndex + 1;
  const nextMult = Number((s.multiplier + 0.5).toFixed(1));
  const nextLevel = generateMarathonVault(nextVault, s.runSeed);

  let pendingPerkChoices: [MarathonPerkId, MarathonPerkId] | null = null;
  if (s.vaultIndex % 3 === 0) {
    const pool = [...PERK_POOL];
    const i1 = Math.floor(rng() * pool.length);
    const p1 = pool.splice(i1, 1)[0];
    const i2 = Math.floor(rng() * pool.length);
    const p2 = pool[i2];
    pendingPerkChoices = [p1, p2];
  }

  return {
    gained,
    bonusMoves,
    isPerfect,
    goldenCoins,
    next: {
      ...s,
      vaultIndex: nextVault,
      level: nextLevel,
      isGoldenVault: isGoldenVaultIndex(nextVault),
      pendingPerkChoices,
      placedPieces: [],
      gates: cloneGates(nextLevel.gates),
      heldPiece: null,
      boosterMode: 'none',
      movesPool: nextPool,
      vaultMovesUsed: 0,
      multiplier: nextMult,
      maxMultiplier: Math.max(s.maxMultiplier, nextMult),
      score: s.score + gained,
      activeHint: null,
      hintMessage: false,
      targetMismatchCells: [],
      isDeadlocked: false,
      winWaveActive: false,
      lastBanner: {
        vaultNumber: s.vaultIndex,
        bonusMoves,
        points: gained,
        isPerfect,
        isGolden: wasGolden,
        bonusCoins: goldenCoins,
        nonce: Date.now(),
      },
      undoStack: [],
    },
  };
}

export function applyMarathonPerk(
  s: VaultMarathonState,
  perk: MarathonPerkId
): { next: VaultMarathonState; grantOverrideBooster: boolean } {
  let movesPool = s.movesPool;
  let bonusMovesPerVault = s.bonusMovesPerVault;
  let multiplier = s.multiplier;
  let grantOverrideBooster = false;

  if (perk === 'instant_moves') {
    movesPool = Math.min(MARATHON_MAX_MOVES, movesPool + 5);
  } else if (perk === 'bonus_per_vault') {
    bonusMovesPerVault += 1;
  } else if (perk === 'mult_boost') {
    multiplier = Number((multiplier + 0.5).toFixed(1));
  } else if (perk === 'free_override') {
    grantOverrideBooster = true;
  }

  return {
    grantOverrideBooster,
    next: {
      ...s,
      movesPool,
      bonusMovesPerVault,
      multiplier,
      maxMultiplier: Math.max(s.maxMultiplier, multiplier),
      pendingPerkChoices: null,
    },
  };
}

export function marathonHoldPickup(s: VaultMarathonState, pieceId: string): VaultMarathonState | null {
  const piece = s.placedPieces.find((p) => p.id === pieceId);
  if (!piece || s.heldPiece || (piece.iceCount ?? 0) > 0) return null;
  return { ...s, placedPieces: s.placedPieces.filter((p) => p.id !== pieceId), heldPiece: piece, boosterMode: 'none', isDeadlocked: false, undoStack: [...s.undoStack.slice(-14), makeSnap(s)] };
}

export function marathonHoldDrop(s: VaultMarathonState, preferX?: number, preferY?: number): VaultMarathonState | null {
  if (!s.heldPiece) return null;
  const valid = findValidDropPositions(s.level.gridSize, s.heldPiece.shapeId, s.placedPieces, s.level.pillars);
  if (valid.length === 0) return null;
  const pick = preferX !== undefined && preferY !== undefined
    ? [...valid].sort((a, b) => (a.x - preferX) ** 2 + (a.y - preferY) ** 2 - ((b.x - preferX) ** 2 + (b.y - preferY) ** 2))[0]
    : valid[0];
  const placed = [...s.placedPieces, { ...s.heldPiece, x: pick.x, y: pick.y }];
  const out = evalOutcome(s.level, placed, s.gates, null, s.movesPool);
  return { ...s, placedPieces: placed, heldPiece: null, boosterMode: 'none', winWaveActive: out.won, isDeadlocked: out.deadlocked, undoStack: [...s.undoStack.slice(-14), makeSnap(s)] };
}

export function marathonOverrideGate(s: VaultMarathonState, gateId: string): VaultMarathonState | null {
  const g = s.gates.find((x) => x.id === gateId);
  if (!g || (!g.lockedByPlateId && !(g.counterLock && g.counterLock > 0))) return null;
  const nextGates = s.gates.map((x) => (x.id === gateId ? { ...x, lockedByPlateId: undefined, counterLock: undefined } : x));
  const out = evalOutcome(s.level, s.placedPieces, nextGates, s.heldPiece, s.movesPool);
  return { ...s, gates: nextGates, boosterMode: 'none', isDeadlocked: out.deadlocked, undoStack: [...s.undoStack.slice(-14), makeSnap(s)] };
}

export function marathonOverridePiece(s: VaultMarathonState, pieceId: string): VaultMarathonState | null {
  const p = s.placedPieces.find((x) => x.id === pieceId);
  if (!p || (!p.axisLock && !(p.iceCount && p.iceCount > 0))) return null;
  const nextPlaced = s.placedPieces.map((x) => (x.id === pieceId ? { ...x, axisLock: undefined, iceCount: undefined } : x));
  const out = evalOutcome(s.level, nextPlaced, s.gates, s.heldPiece, s.movesPool);
  return { ...s, placedPieces: nextPlaced, boosterMode: 'none', isDeadlocked: out.deadlocked, undoStack: [...s.undoStack.slice(-14), makeSnap(s)] };
}

export function getMarathonHint(s: VaultMarathonState) {
  return computeNextHint(s.level, s.placedPieces, s.gates, 1400);
}
