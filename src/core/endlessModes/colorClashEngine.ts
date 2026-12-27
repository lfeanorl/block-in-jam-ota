import type { BlockColorKey } from '../types';
import {
  MODE_GRID_SIZE,
  buildGridOccupancy,
  canPlaceGridInt,
  findRandomPlacement,
  isHeavyShape,
  materializePendingSpawns,
  pickWeightedShape,
  type ModePiece,
  type ShapeTemplate,
  type SpawnPreview,
} from './modeCommon';

const CLASH_COLORS_BASE: ReadonlyArray<BlockColorKey> = ['coral', 'cyan', 'amber', 'emerald'];
const CLASH_COLORS_EXT: ReadonlyArray<BlockColorKey> = ['coral', 'cyan', 'amber', 'emerald', 'violet'];

export interface PoppedCellBurst {
  x: number;
  y: number;
  colorKey: BlockColorKey;
  nonce: number;
}

export interface LightningBeam {
  row: number;
  col: number;
  colorKey: BlockColorKey;
  nonce: number;
}

export interface NearMatchPair {
  idA: string;
  idB: string;
  colorKey: BlockColorKey;
  midX: number;
  midY: number;
  orientation: 'h' | 'v';
}

export interface ColorClashSnapshot {
  pieces: ModePiece[];
  pendingSpawns: SpawnPreview[];
  movesTaken: number;
  score: number;
  combo: number;
  matchedBlocksTotal: number;
  maxCombo: number;
}

export interface ColorClashState {
  pieces: ModePiece[];
  pendingSpawns: SpawnPreview[];
  movesTaken: number;
  score: number;
  combo: number;
  matchedBlocksTotal: number;
  maxCombo: number;
  rescueUsed: boolean;
  isGameOver: boolean;
  isNewRecord: boolean;
  lastPoppedCells: PoppedCellBurst[];
  lastLightningBeams: LightningBeam[];
  lastShakeNonce: number;
  lastPopup: {
    text: string;
    kind?: 'normal' | 'lightning_spawn' | 'prism_spawn' | 'lightning_blast' | 'prism_sweep';
    nonce: number;
  } | null;
  undoStack: ColorClashSnapshot[];
}

let uid = 1;
const nextId = (p = 'cc') => `${p}_${uid++}`;

function buildSameColorAdjacency(pieces: ReadonlyArray<ModePiece>) {
  const occ = buildGridOccupancy(pieces);
  const byId = new Map<string, ModePiece>();
  const adj = new Map<string, Set<string>>();
  for (const p of pieces) {
    byId.set(p.id, p);
    adj.set(p.id, new Set());
  }

  for (let y = 0; y < MODE_GRID_SIZE; y++) {
    for (let x = 0; x < MODE_GRID_SIZE; x++) {
      const a = occ[y][x];
      if (!a) continue;
      const pa = byId.get(a)!;
      if (pa.specialKind === 'prism') continue;
      if (x + 1 < MODE_GRID_SIZE) {
        const b = occ[y][x + 1];
        if (b && b !== a) {
          const pb = byId.get(b)!;
          if (pb.specialKind !== 'prism' && pb.colorKey === pa.colorKey) {
            adj.get(a)!.add(b);
            adj.get(b)!.add(a);
          }
        }
      }
      if (y + 1 < MODE_GRID_SIZE) {
        const b = occ[y + 1][x];
        if (b && b !== a) {
          const pb = byId.get(b)!;
          if (pb.specialKind !== 'prism' && pb.colorKey === pa.colorKey) {
            adj.get(a)!.add(b);
            adj.get(b)!.add(a);
          }
        }
      }
    }
  }
  return { occ, byId, adj };
}

/**
 * Finds all connected clusters of >= 3 DISTINCT non-prism blocks sharing the same color
 * and touching orthogonally.
 */
export function findColorClashGroups(pieces: ReadonlyArray<ModePiece>): string[][] {
  const { adj } = buildSameColorAdjacency(pieces);
  const visited = new Set<string>();
  const groups: string[][] = [];
  for (const p of pieces) {
    if (p.specialKind === 'prism' || visited.has(p.id)) continue;
    const comp: string[] = [];
    const queue = [p.id];
    visited.add(p.id);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      comp.push(cur);
      for (const nb of adj.get(cur)!) {
        if (!visited.has(nb)) { visited.add(nb); queue.push(nb); }
      }
    }
    if (comp.length >= 3) groups.push(comp);
  }
  return groups;
}

/**
 * Finds pairs of EXACTLY 2 distinct touching same-color blocks to show live "2/3" indicators.
 */
export function findNearMatchPairs(pieces: ReadonlyArray<ModePiece>): NearMatchPair[] {
  const { occ, byId, adj } = buildSameColorAdjacency(pieces);
  const visited = new Set<string>();
  const pairs: NearMatchPair[] = [];

  for (const p of pieces) {
    if (p.specialKind === 'prism' || visited.has(p.id)) continue;
    const comp: string[] = [];
    const queue = [p.id];
    visited.add(p.id);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      comp.push(cur);
      for (const nb of adj.get(cur)!) {
        if (!visited.has(nb)) { visited.add(nb); queue.push(nb); }
      }
    }
    if (comp.length !== 2) continue;
    const [idA, idB] = comp;
    let found: NearMatchPair | null = null;
    for (let y = 0; y < MODE_GRID_SIZE && !found; y++) {
      for (let x = 0; x < MODE_GRID_SIZE && !found; x++) {
        const cur = occ[y][x];
        if (cur !== idA && cur !== idB) continue;
        if (x + 1 < MODE_GRID_SIZE) {
          const r = occ[y][x + 1];
          if ((cur === idA && r === idB) || (cur === idB && r === idA)) {
            found = { idA, idB, colorKey: byId.get(idA)!.colorKey, midX: x + 1, midY: y + 0.5, orientation: 'h' };
          }
        }
        if (!found && y + 1 < MODE_GRID_SIZE) {
          const d = occ[y + 1][x];
          if ((cur === idA && d === idB) || (cur === idB && d === idA)) {
            found = { idA, idB, colorKey: byId.get(idA)!.colorKey, midX: x + 0.5, midY: y + 1, orientation: 'v' };
          }
        }
      }
    }
    if (found) pairs.push(found);
  }
  return pairs;
}

/**
 * Checks if a moved Prism Cube touches a colored block, or a moved colored block touches a Prism Cube.
 */
export function findPrismTargets(
  pieces: ReadonlyArray<ModePiece>,
  movedPieceId: string
): { prismId: string; targetColor: BlockColorKey; targetIds: string[] } | null {
  const moved = pieces.find((p) => p.id === movedPieceId);
  if (!moved) return null;
  const occ = buildGridOccupancy(pieces);
  const byId = new Map(pieces.map((p) => [p.id, p]));

  const adjacentNeighbors = (piece: ModePiece): ModePiece[] => {
    const seen = new Set<string>();
    const out: ModePiece[] = [];
    for (const c of piece.cells) {
      const gx = piece.x + c.dx;
      const gy = piece.y + c.dy;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx < 0 || nx >= MODE_GRID_SIZE || ny < 0 || ny >= MODE_GRID_SIZE) continue;
        const nid = occ[ny][nx];
        if (!nid || nid === piece.id || seen.has(nid)) continue;
        seen.add(nid);
        const nb = byId.get(nid);
        if (nb) out.push(nb);
      }
    }
    return out;
  };

  if (moved.specialKind === 'prism') {
    const colored = adjacentNeighbors(moved).filter((n) => n.specialKind !== 'prism');
    if (colored.length === 0) return null;
    // Choose the adjacent color that clears the most blocks on board
    let bestColor: BlockColorKey = colored[0].colorKey;
    let bestCount = -1;
    for (const nb of colored) {
      const cnt = pieces.filter((p) => p.specialKind !== 'prism' && p.colorKey === nb.colorKey).length;
      if (cnt > bestCount) { bestCount = cnt; bestColor = nb.colorKey; }
    }
    const targetIds = pieces
      .filter((p) => p.specialKind !== 'prism' && p.colorKey === bestColor)
      .map((p) => p.id);
    return { prismId: moved.id, targetColor: bestColor, targetIds };
  }

  const adjPrism = adjacentNeighbors(moved).find((n) => n.specialKind === 'prism');
  if (adjPrism) {
    const targetIds = pieces
      .filter((p) => p.specialKind !== 'prism' && p.colorKey === moved.colorKey)
      .map((p) => p.id);
    return { prismId: adjPrism.id, targetColor: moved.colorKey, targetIds };
  }
  return null;
}

export function previewColorClash(
  pieces: ReadonlyArray<ModePiece>,
  movedPieceId: string,
  snapX: number,
  snapY: number
): Set<string> {
  const virtual = pieces.map((p) => (p.id === movedPieceId ? { ...p, x: snapX, y: snapY } : p));
  const ids = new Set<string>();
  const prism = findPrismTargets(virtual, movedPieceId);
  if (prism) {
    ids.add(prism.prismId);
    for (const tid of prism.targetIds) ids.add(tid);
    return ids;
  }
  for (const g of findColorClashGroups(virtual)) for (const id of g) ids.add(id);
  return ids;
}

function generateClashSpawns(
  pieces: ReadonlyArray<ModePiece>,
  score: number,
  count: number,
  rng: () => number = Math.random
): SpawnPreview[] {
  const palette = score >= 600 ? CLASH_COLORS_EXT : CLASH_COLORS_BASE;
  const occ = buildGridOccupancy(pieces);
  const out: SpawnPreview[] = [];
  for (let i = 0; i < count; i++) {
    const tpl = pickWeightedShape(rng, true);
    const colorKey = palette[Math.floor(rng() * palette.length)];
    const pos = findRandomPlacement(tpl, occ, rng);
    if (!pos) break;
    const sp: SpawnPreview = {
      id: nextId(),
      cells: tpl.cells,
      width: tpl.w,
      height: tpl.h,
      x: pos.x,
      y: pos.y,
      colorKey,
    };
    out.push(sp);
    for (const c of sp.cells) occ[sp.y + c.dy][sp.x + c.dx] = sp.id;
  }
  return out;
}

export function createInitialColorClashState(rng: () => number = Math.random): ColorClashState {
  const pieces: ModePiece[] = [];
  const occ = buildGridOccupancy(pieces);
  // Seed 3 separated agile coral blocks first so 2/3 & 3+ clashes are immediately intuitive
  const starterColors: BlockColorKey[] = ['coral', 'coral', 'coral', 'cyan', 'amber', 'emerald'];
  const starterShapes: ShapeTemplate[] = [
    { cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }], w: 2, h: 1 },
    { cells: [{ dx: 0, dy: 0 }], w: 1, h: 1 },
    { cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }], w: 1, h: 2 },
    pickWeightedShape(rng, true),
    pickWeightedShape(rng, true),
    pickWeightedShape(rng, true),
  ];

  for (let i = 0; i < starterColors.length; i++) {
    const colorKey = starterColors[i];
    const tpl = starterShapes[i];
    let pos = findRandomPlacement(tpl, occ, rng, (x, y) => {
      if (colorKey !== 'coral') return true;
      return pieces
        .filter((p) => p.colorKey === 'coral')
        .every((p) => Math.abs(p.x - x) >= 2 || Math.abs(p.y - y) >= 2);
    });
    if (!pos) pos = findRandomPlacement(tpl, occ, rng);
    if (!pos) continue;
    const p: ModePiece = {
      id: nextId(),
      cells: tpl.cells,
      width: tpl.w,
      height: tpl.h,
      x: pos.x,
      y: pos.y,
      colorKey,
    };
    pieces.push(p);
    for (const c of p.cells) occ[p.y + c.dy][p.x + c.dx] = p.id;
  }

  return {
    pieces,
    pendingSpawns: generateClashSpawns(pieces, 0, 2, rng),
    movesTaken: 0,
    score: 0,
    combo: 0,
    matchedBlocksTotal: 0,
    maxCombo: 0,
    rescueUsed: false,
    isGameOver: false,
    isNewRecord: false,
    lastPoppedCells: [],
    lastLightningBeams: [],
    lastShakeNonce: 0,
    lastPopup: null,
    undoStack: [],
  };
}

export function makeColorClashSnapshot(s: ColorClashState): ColorClashSnapshot {
  return {
    pieces: s.pieces.map((p) => ({ ...p, cells: [...p.cells] })),
    pendingSpawns: s.pendingSpawns.map((sp) => ({ ...sp, cells: [...sp.cells] })),
    movesTaken: s.movesTaken,
    score: s.score,
    combo: s.combo,
    matchedBlocksTotal: s.matchedBlocksTotal,
    maxCombo: s.maxCombo,
  };
}

function expandLightningChain(
  pieces: ReadonlyArray<ModePiece>,
  seedLightningIds: ReadonlyArray<string>,
  targetSet: Set<string>,
  beams: LightningBeam[],
  nonce: number
): void {
  const byId = new Map(pieces.map((p) => [p.id, p]));
  const triggered = new Set<string>();
  const queue = [...seedLightningIds];

  while (queue.length > 0) {
    const lid = queue.shift()!;
    if (triggered.has(lid)) continue;
    const lp = byId.get(lid);
    if (!lp) continue;
    triggered.add(lid);
    targetSet.add(lid);
    const row = lp.y;
    const col = lp.x;
    beams.push({ row, col, colorKey: lp.colorKey, nonce });

    for (const other of pieces) {
      if (targetSet.has(other.id) && other.specialKind !== 'lightning') continue;
      const hitsLine = other.cells.some(
        (c) => other.y + c.dy === row || other.x + c.dx === col
      );
      if (hitsLine) {
        targetSet.add(other.id);
        if (other.specialKind === 'lightning' && !triggered.has(other.id)) {
          queue.push(other.id);
        }
      }
    }
  }
}

export function triggerLightningBlock(
  state: ColorClashState,
  lightningId: string,
  rng: () => number = Math.random
): { next: ColorClashState; clearedCount: number; gained: number; combo: number } {
  const lp = state.pieces.find((p) => p.id === lightningId && p.specialKind === 'lightning');
  if (!lp) return { next: state, clearedCount: 0, gained: 0, combo: state.combo };

  const snap = makeColorClashSnapshot(state);
  const nonce = Date.now() + Math.random();
  const clearSet = new Set<string>();
  const beams: LightningBeam[] = [];
  expandLightningChain(state.pieces, [lightningId], clearSet, beams, nonce);

  const poppedCells: PoppedCellBurst[] = [];
  let totalCells = 0;
  let survivors: ModePiece[] = [];
  for (const p of state.pieces) {
    if (clearSet.has(p.id)) {
      totalCells += p.cells.length;
      for (const c of p.cells) poppedCells.push({ x: p.x + c.dx, y: p.y + c.dy, colorKey: p.colorKey, nonce });
    } else {
      survivors.push(p);
    }
  }

  const combo = state.combo + 1;
  const gained = totalCells * 30 + clearSet.size * 60 * combo;
  let pendingSpawns = state.pendingSpawns;
  let blocked = false;
  if (survivors.length < 3) {
    const mat = materializePendingSpawns(survivors, generateClashSpawns(survivors, state.score + gained, 2, rng), rng);
    survivors = mat.pieces;
    blocked = mat.blocked;
    pendingSpawns = generateClashSpawns(survivors, state.score + gained, 2, rng);
  }

  const score = state.score + gained;
  return {
    clearedCount: clearSet.size,
    gained,
    combo,
    next: {
      ...state,
      pieces: survivors,
      pendingSpawns,
      movesTaken: state.movesTaken + 1,
      score,
      combo,
      matchedBlocksTotal: state.matchedBlocksTotal + clearSet.size,
      maxCombo: Math.max(state.maxCombo, combo),
      isGameOver: blocked,
      lastPoppedCells: poppedCells,
      lastLightningBeams: beams,
      lastShakeNonce: nonce,
      lastPopup: { text: `+${gained}`, kind: 'lightning_blast', nonce },
      undoStack: [...state.undoStack.slice(-14), snap],
    },
  };
}

export function resolveColorClashMove(
  state: ColorClashState,
  pieceId: string,
  snappedX: number,
  snappedY: number,
  rng: () => number = Math.random
): {
  next: ColorClashState;
  matchedCount: number;
  gained: number;
  combo: number;
  spawnedSpecial: 'lightning' | 'prism' | null;
  specialTriggered: 'lightning' | 'prism' | null;
} {
  const piece = state.pieces.find((p) => p.id === pieceId);
  if (!piece || (snappedX === piece.x && snappedY === piece.y)) {
    return {
      next: state,
      matchedCount: 0,
      gained: 0,
      combo: state.combo,
      spawnedSpecial: null,
      specialTriggered: null,
    };
  }

  const snap = makeColorClashSnapshot(state);
  let nextPieces = state.pieces.map((p) =>
    p.id === pieceId ? { ...p, x: snappedX, y: snappedY } : p
  );
  const nonce = Date.now() + Math.random();

  // Priority 1: Prism Cube touch sweeps all blocks of target color
  const prismHit = findPrismTargets(nextPieces, pieceId);
  if (prismHit && prismHit.targetIds.length > 0) {
    const dropSet = new Set<string>([prismHit.prismId, ...prismHit.targetIds]);
    const poppedCells: PoppedCellBurst[] = [];
    let totalCells = 0;
    let survivors: ModePiece[] = [];
    for (const p of nextPieces) {
      if (dropSet.has(p.id)) {
        totalCells += p.cells.length;
        for (const c of p.cells) poppedCells.push({ x: p.x + c.dx, y: p.y + c.dy, colorKey: p.colorKey, nonce });
      } else {
        survivors.push(p);
      }
    }
    const combo = state.combo + 1;
    const gained = totalCells * 35 + dropSet.size * 75 * combo;
    let pendingSpawns = state.pendingSpawns;
    let blocked = false;
    if (survivors.length < 3) {
      const mat = materializePendingSpawns(survivors, generateClashSpawns(survivors, state.score + gained, 2, rng), rng);
      survivors = mat.pieces;
      blocked = mat.blocked;
      pendingSpawns = generateClashSpawns(survivors, state.score + gained, 2, rng);
    }
    return {
      matchedCount: dropSet.size,
      gained,
      combo,
      spawnedSpecial: null,
      specialTriggered: 'prism',
      next: {
        ...state,
        pieces: survivors,
        pendingSpawns,
        movesTaken: state.movesTaken + 1,
        score: state.score + gained,
        combo,
        matchedBlocksTotal: state.matchedBlocksTotal + dropSet.size,
        maxCombo: Math.max(state.maxCombo, combo),
        isGameOver: blocked,
        lastPoppedCells: poppedCells,
        lastLightningBeams: [],
        lastShakeNonce: nonce,
        lastPopup: { text: `+${gained}`, kind: 'prism_sweep', nonce },
        undoStack: [...state.undoStack.slice(-14), snap],
      },
    };
  }

  // Priority 2: Standard 3+ same-color clash (with Lightning chain & 4/5+ special spawning)
  const groups = findColorClashGroups(nextPieces);
  const matchedIds = new Set<string>();
  for (const g of groups) for (const id of g) matchedIds.add(id);

  let combo = 0;
  let gained = 0;
  let matchedBlocksTotal = state.matchedBlocksTotal;
  let pendingSpawns = state.pendingSpawns;
  let poppedCells: PoppedCellBurst[] = [];
  let lightningBeams: LightningBeam[] = [];
  let lastShakeNonce = state.lastShakeNonce;
  let popup = state.lastPopup;
  let blocked = false;
  let spawnedSpecial: 'lightning' | 'prism' | null = null;
  let specialTriggered: 'lightning' | 'prism' | null = null;

  if (matchedIds.size >= 3) {
    const byId = new Map(nextPieces.map((p) => [p.id, p]));
    const chainSeeds = Array.from(matchedIds).filter((id) => byId.get(id)?.specialKind === 'lightning');
    if (chainSeeds.length > 0) {
      expandLightningChain(nextPieces, chainSeeds, matchedIds, lightningBeams, nonce);
      specialTriggered = 'lightning';
    }

    // Decide special blocks to spawn for 4-block (Lightning) or 5+ (Prism) groups
    const pendingSpecials: Array<{ kind: 'lightning' | 'prism'; colorKey: BlockColorKey; x: number; y: number }> = [];
    for (const g of groups) {
      if (g.length < 4) continue;
      const anchorPiece = g.includes(pieceId) ? byId.get(pieceId)! : byId.get(g[0])!;
      const kind: 'lightning' | 'prism' = g.length >= 5 ? 'prism' : 'lightning';
      pendingSpecials.push({
        kind,
        colorKey: kind === 'prism' ? 'violet' : anchorPiece.colorKey,
        x: anchorPiece.x,
        y: anchorPiece.y,
      });
      if (kind === 'prism') spawnedSpecial = 'prism';
      else if (spawnedSpecial !== 'prism') spawnedSpecial = 'lightning';
    }

    let totalCells = 0;
    let heavyBonus = 0;
    let survivors: ModePiece[] = [];
    for (const p of nextPieces) {
      if (matchedIds.has(p.id)) {
        totalCells += p.cells.length;
        if (isHeavyShape(p)) heavyBonus += 25;
        for (const c of p.cells) {
          poppedCells.push({ x: p.x + c.dx, y: p.y + c.dy, colorKey: p.colorKey, nonce });
        }
      } else {
        survivors.push(p);
      }
    }

    // Place spawned special 1x1 pieces at merge coordinates
    if (pendingSpecials.length > 0) {
      const occ = buildGridOccupancy(survivors);
      const singleTpl = { cells: [{ dx: 0, dy: 0 }], width: 1, height: 1 };
      for (const spec of pendingSpecials) {
        const pos = canPlaceGridInt(singleTpl, spec.x, spec.y, occ)
          ? { x: spec.x, y: spec.y }
          : findRandomPlacement({ cells: singleTpl.cells, w: 1, h: 1 }, occ, rng);
        if (!pos) continue;
        const created: ModePiece = {
          id: nextId(spec.kind === 'prism' ? 'pr' : 'lt'),
          cells: singleTpl.cells,
          width: 1,
          height: 1,
          x: pos.x,
          y: pos.y,
          colorKey: spec.colorKey,
          specialKind: spec.kind,
        };
        survivors.push(created);
        occ[pos.y][pos.x] = created.id;
      }
    }

    nextPieces = survivors;
    combo = state.combo + 1;
    gained = totalCells * 25 + heavyBonus + matchedIds.size * 50 * combo;
    matchedBlocksTotal += matchedIds.size;

    if (matchedIds.size >= 4 || spawnedSpecial || specialTriggered) {
      lastShakeNonce = nonce;
    }

    popup = {
      text: combo > 1 ? `+${gained} · x${combo}` : `+${gained}`,
      kind:
        spawnedSpecial === 'prism'
          ? 'prism_spawn'
          : spawnedSpecial === 'lightning'
            ? 'lightning_spawn'
            : specialTriggered === 'lightning'
              ? 'lightning_blast'
              : 'normal',
      nonce,
    };

    if (nextPieces.length < 3) {
      const mat = materializePendingSpawns(nextPieces, generateClashSpawns(nextPieces, state.score + gained, 2, rng), rng);
      nextPieces = mat.pieces;
      blocked = mat.blocked;
      pendingSpawns = generateClashSpawns(nextPieces, state.score + gained, 2, rng);
    }
  } else {
    const mat = materializePendingSpawns(nextPieces, pendingSpawns, rng);
    nextPieces = mat.pieces;
    blocked = mat.blocked;
    const count = nextPieces.length <= 5 ? 2 : 1;
    pendingSpawns = generateClashSpawns(nextPieces, state.score, count, rng);
  }

  const score = state.score + gained;
  const maxCombo = Math.max(state.maxCombo, combo);

  return {
    matchedCount: matchedIds.size,
    gained,
    combo,
    spawnedSpecial,
    specialTriggered,
    next: {
      ...state,
      pieces: nextPieces,
      pendingSpawns,
      movesTaken: state.movesTaken + 1,
      score,
      combo,
      matchedBlocksTotal,
      maxCombo,
      isGameOver: blocked,
      lastPoppedCells: poppedCells,
      lastLightningBeams: lightningBeams,
      lastShakeNonce,
      lastPopup: popup,
      undoStack: [...state.undoStack.slice(-14), snap],
    },
  };
}

export function applyColorClashRescue(state: ColorClashState): ColorClashState {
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
    pendingSpawns: generateClashSpawns(nextPieces, state.score, 2),
    rescueUsed: true,
    isGameOver: false,
  };
}
