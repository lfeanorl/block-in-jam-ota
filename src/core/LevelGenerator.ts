import type {
  ActiveHint,
  AxisLock,
  BlockColorKey,
  DifficultyTier,
  GateState,
  LevelConfig,
  LevelMeta,
  MechanicTag,
  Pillar,
  PlacedPiece,
  PressurePlate,
  RuleMode,
  ShapeId,
  SolutionStep,
  TargetCell,
  Wall,
} from './types';
import { BLOCK_COLOR_ORDER } from './ThemeConfig';
import {
  SHAPES,
  buildOccupancyGrid,
  canPlaceAtInt,
  checkTargetCells,
  getShape,
  getValidSlidesForBoard,
  isGridFull,
} from './GridEngine';
import {
  commitGateEntry,
  gatesOverlapOnWall,
  getPlateActivationMap,
  getValidExtractionWalls,
} from './GateSystem';

export const TOTAL_LEVELS = 200;

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

const SHAPE_POOL_CLEAN: ReadonlyArray<ShapeId> = ['2x2', '1x2', '2x1', '1x3', '3x1'];
const SHAPE_POOL_WITH_L: ReadonlyArray<ShapeId> = [
  '2x2',
  '1x2',
  '2x1',
  '1x3',
  '3x1',
  'L3_0',
  'L3_90',
  'L3_180',
  'L3_270',
];
const SHAPE_POOL_FULL: ReadonlyArray<ShapeId> = [
  '2x2',
  '1x2',
  '2x1',
  '1x3',
  '3x1',
  'L3_0',
  'L3_90',
  'L3_180',
  'L3_270',
  'L4_0',
  'L4_90',
  'L4_180',
  'L4_270',
  'T4_UP',
  'T4_DOWN',
  'T4_LEFT',
  'T4_RIGHT',
];

export function getDifficultyForLevel(id: number): DifficultyTier {
  if (id % 10 === 0) return 'boss';
  if (id % 10 === 5) return 'hard';
  return 'normal';
}

export function getCoinRewardForDifficulty(difficulty: DifficultyTier): number {
  if (difficulty === 'boss') return 100;
  if (difficulty === 'hard') return 50;
  return 25;
}

export interface GeneratorOptions {
  gridSize: 3 | 4 | 5 | 6 | 7 | 8;
  seed: number;
  minRequiredSlides: number;
  maxQueueDepth?: number;
  requireQueue?: boolean;
  shapePool?: 'clean' | 'withL' | 'full';
  preferredPiecesMin?: number;
  preferredPiecesMax?: number;
  targetCount?: number;
  railCount?: number;
  plateCount?: number;
  pillarCount?: number;
  counterCount?: number;
  iceCount?: number;
}

interface TiledPiece {
  id: string;
  shapeId: ShapeId;
  x: number;
  y: number;
  colorKey: BlockColorKey;
  axisLock?: AxisLock;
}

function pickPillarPositions(
  gridSize: number,
  count: number,
  rng: () => number
): Pillar[] {
  if (count <= 0) return [];
  const candidates: Pillar[] = [];
  for (let row = 1; row <= gridSize - 2; row++) {
    for (let col = 1; col <= gridSize - 2; col++) {
      candidates.push({ row, col });
    }
  }
  shuffleInPlace(candidates, rng);
  const picked: Pillar[] = [];
  for (const c of candidates) {
    if (picked.length >= count) break;
    const adj = picked.some((p) => Math.abs(p.row - c.row) + Math.abs(p.col - c.col) <= 1);
    if (!adj || count >= 3) picked.push(c);
  }
  return picked;
}

function generateFullTiling(
  gridSize: number,
  rng: () => number,
  pool: ReadonlyArray<ShapeId>,
  pillars: ReadonlyArray<Pillar> = [],
  maxBacktracks = 160
): TiledPiece[] | null {
  const grid: boolean[][] = Array.from({ length: gridSize }, () =>
    Array<boolean>(gridSize).fill(false)
  );
  for (const pil of pillars) {
    if (pil.row >= 0 && pil.row < gridSize && pil.col >= 0 && pil.col < gridSize) {
      grid[pil.row][pil.col] = true;
    }
  }

  const placed: Array<{ shapeId: ShapeId; x: number; y: number }> = [];
  let backtracks = 0;

  const findFirstEmpty = (): { x: number; y: number } | null => {
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        if (!grid[y][x]) return { x, y };
      }
    }
    return null;
  };

  const canPlaceBool = (shapeId: ShapeId, x: number, y: number): boolean => {
    const shape = SHAPES[shapeId];
    if (x < 0 || y < 0 || x + shape.width > gridSize || y + shape.height > gridSize) {
      return false;
    }
    for (const c of shape.cells) {
      if (grid[y + c.dy][x + c.dx]) return false;
    }
    return true;
  };

  const setCells = (shapeId: ShapeId, x: number, y: number, value: boolean) => {
    for (const c of SHAPES[shapeId].cells) {
      grid[y + c.dy][x + c.dx] = value;
    }
  };

  const solve = (): boolean => {
    const empty = findFirstEmpty();
    if (!empty) return true;
    if (backtracks >= maxBacktracks) return false;

    const candidates: Array<{ shapeId: ShapeId; x: number; y: number }> = [];
    for (const shapeId of pool) {
      for (const c of SHAPES[shapeId].cells) {
        const px = empty.x - c.dx;
        const py = empty.y - c.dy;
        if (canPlaceBool(shapeId, px, py)) candidates.push({ shapeId, x: px, y: py });
      }
    }

    shuffleInPlace(candidates, rng);
    candidates.sort((a, b) => {
      const diff = SHAPES[b.shapeId].cells.length - SHAPES[a.shapeId].cells.length;
      if (diff !== 0 && rng() < 0.65) return diff;
      return 0;
    });

    for (const cand of candidates) {
      setCells(cand.shapeId, cand.x, cand.y, true);
      placed.push(cand);
      if (solve()) return true;
      placed.pop();
      setCells(cand.shapeId, cand.x, cand.y, false);
      backtracks++;
      if (backtracks >= maxBacktracks) return false;
    }
    return false;
  };

  if (!solve()) return null;

  // Graph coloring so adjacent blocks have distinct high-contrast acrylic colors
  const idList = placed.map((_, i) => `b${i + 1}`);
  const cellOwner: number[][] = Array.from({ length: gridSize }, () =>
    Array<number>(gridSize).fill(-1)
  );
  placed.forEach((p, idx) => {
    for (const c of SHAPES[p.shapeId].cells) {
      cellOwner[p.y + c.dy][p.x + c.dx] = idx;
    }
  });

  const adjacency: Set<number>[] = placed.map(() => new Set<number>());
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const cur = cellOwner[y][x];
      if (cur < 0) continue;
      if (x + 1 < gridSize) {
        const right = cellOwner[y][x + 1];
        if (right >= 0 && right !== cur) {
          adjacency[cur].add(right);
          adjacency[right].add(cur);
        }
      }
      if (y + 1 < gridSize) {
        const down = cellOwner[y + 1][x];
        if (down >= 0 && down !== cur) {
          adjacency[cur].add(down);
          adjacency[down].add(cur);
        }
      }
    }
  }

  const palette = shuffleInPlace([...BLOCK_COLOR_ORDER], rng);
  const assignedColors: BlockColorKey[] = new Array(placed.length).fill(palette[0]);
  const order = placed.map((_, i) => i).sort((a, b) => adjacency[b].size - adjacency[a].size);
  for (const idx of order) {
    const usedByNeighbors = new Set<BlockColorKey>();
    for (const n of adjacency[idx]) {
      if (n !== idx) usedByNeighbors.add(assignedColors[n]);
    }
    assignedColors[idx] = palette.find((col) => !usedByNeighbors.has(col)) ?? palette[idx % palette.length];
  }

  return placed.map((p, i) => ({
    id: idList[i],
    shapeId: p.shapeId,
    x: p.x,
    y: p.y,
    colorKey: assignedColors[i],
  }));
}

interface ReverseAttemptResult {
  gates: GateState[];
  pressurePlates: PressurePlate[];
  targetCells: TargetCell[];
  solutionSteps: SolutionStep[];
  optimalMoves: number;
  hasQueue: boolean;
  railApplied: number;
  counterApplied: number;
  iceApplied: number;
}

function reverseExtract(
  gridSize: number,
  tiling: TiledPiece[],
  rng: () => number,
  maxQueueDepth: number,
  pillars: ReadonlyArray<Pillar>,
  railCount: number,
  plateCount: number,
  targetCount: number,
  counterCount: number,
  iceTargetCount: number
): ReverseAttemptResult | null {
  const boardWorking: PlacedPiece[] = tiling.map((t) => ({
    id: t.id,
    shapeId: t.shapeId,
    colorKey: t.colorKey,
    x: t.x,
    y: t.y,
  }));

  let railApplied = 0;
  if (railCount > 0) {
    const indices = shuffleInPlace(boardWorking.map((_, i) => i), rng);
    for (const idx of indices) {
      if (railApplied >= railCount) break;
      const p = boardWorking[idx];
      const sh = getShape(p.shapeId);
      let axis: AxisLock;
      if (sh.width > sh.height) axis = 'horizontal';
      else if (sh.height > sh.width) axis = 'vertical';
      else axis = rng() < 0.5 ? 'horizontal' : 'vertical';
      p.axisLock = axis;
      railApplied++;
    }
  }

  let board: PlacedPiece[] = boardWorking;
  const homePos = new Map<string, { x: number; y: number }>();
  const movedPiecesSet = new Set<string>();
  tiling.forEach((t) => homePos.set(t.id, { x: t.x, y: t.y }));

  const gates: GateState[] = [];
  const pressurePlates: PressurePlate[] = [];
  const reverseSteps: SolutionStep[] = [];
  let gateCounter = 1;
  let plateCounter = 1;
  let lastExtracted = 0;

  while (board.length > 0) {
    if (lastExtracted >= 1) {
      const slideCount = 1 + Math.floor(rng() * (gridSize >= 5 ? 3 : 2));
      for (let s = 0; s < slideCount; s++) {
        const slides = getValidSlidesForBoard(gridSize, board, pillars);
        if (slides.length === 0) break;

        const scoredSlides = slides.map((mv) => {
          const piece = board.find((p) => p.id === mv.pieceId)!;
          const home = homePos.get(mv.pieceId)!;
          const distBefore = Math.abs(piece.x - home.x) + Math.abs(piece.y - home.y);
          const distAfter = Math.abs(mv.toX - home.x) + Math.abs(mv.toY - home.y);
          return { mv, piece, score: (distAfter - distBefore) * 3 + rng() * 2.5 };
        });
        scoredSlides.sort((a, b) => b.score - a.score);
        const pick = scoredSlides[Math.floor(rng() * Math.min(3, scoredSlides.length))];

        reverseSteps.push({
          kind: 'slide',
          pieceId: pick.piece.id,
          fromX: pick.mv.toX,
          fromY: pick.mv.toY,
          toX: pick.piece.x,
          toY: pick.piece.y,
        });
        movedPiecesSet.add(pick.piece.id);
        board = board.map((p) =>
          p.id === pick.piece.id ? { ...p, x: pick.mv.toX, y: pick.mv.toY } : p
        );
      }
    }

    const plateActiveMap = getPlateActivationMap(board, pressurePlates);

    interface ExtractionCand {
      piece: PlacedPiece;
      wall: Wall;
      spanStart: number;
      spanLength: number;
      reuseGateId: string | null;
      score: number;
    }

    const candidates: ExtractionCand[] = [];
    for (const piece of board) {
      const exits = getValidExtractionWalls(gridSize, piece, board, pillars);
      const home = homePos.get(piece.id)!;
      const movedDist = Math.abs(piece.x - home.x) + Math.abs(piece.y - home.y);

      for (const ex of exits) {
        const wallGates = gates.filter((g) => g.wall === ex.wall);
        const exactMatch = wallGates.find(
          (g) => g.spanStart === ex.spanStart && g.spanLength === ex.spanLength
        );
        const overlapping = wallGates.some(
          (g) =>
            g !== exactMatch &&
            gatesOverlapOnWall(ex.spanStart, ex.spanLength, g.spanStart, g.spanLength)
        );
        if (overlapping) continue;
        if (exactMatch && exactMatch.queue.length >= maxQueueDepth) continue;

        if (exactMatch && exactMatch.lockedByPlateId) {
          const plate = pressurePlates.find((pl) => pl.id === exactMatch.lockedByPlateId);
          if (!plate || !plateActiveMap[plate.id]) continue;
          const selfCovers = getShape(piece.shapeId).cells.some(
            (c) => piece.x + c.dx === plate.col && piece.y + c.dy === plate.row
          );
          if (selfCovers) continue;
        }

        let score = rng() * 3;
        if (exactMatch) score += 5.0;
        if (movedDist > 0) score += movedDist * 2.2;
        if (!exactMatch && wallGates.length === 0) score += 1.4;

        candidates.push({
          piece,
          wall: ex.wall,
          spanStart: ex.spanStart,
          spanLength: ex.spanLength,
          reuseGateId: exactMatch ? exactMatch.id : null,
          score,
        });
      }
    }

    if (candidates.length === 0) return null;

    candidates.sort((a, b) => b.score - a.score);
    const chosen = candidates[Math.floor(rng() * Math.min(3, candidates.length))];

    let gateId: string;
    let targetGate: GateState;
    const blockSpec = {
      id: chosen.piece.id,
      shapeId: chosen.piece.shapeId,
      colorKey: chosen.piece.colorKey,
      ...(chosen.piece.axisLock ? { axisLock: chosen.piece.axisLock } : {}),
    };

    if (chosen.reuseGateId) {
      targetGate = gates.find((g) => g.id === chosen.reuseGateId)!;
      targetGate.queue.unshift(blockSpec);
      gateId = targetGate.id;
    } else {
      gateId = `g${gateCounter++}`;
      targetGate = {
        id: gateId,
        wall: chosen.wall,
        spanStart: chosen.spanStart,
        spanLength: chosen.spanLength,
        queue: [blockSpec],
      };
      gates.push(targetGate);
    }

    const remainingOthers = board.filter((p) => p.id !== chosen.piece.id);
    if (
      pressurePlates.length < plateCount &&
      !targetGate.lockedByPlateId &&
      remainingOthers.length > 0 &&
      lastExtracted <= 2
    ) {
      const existingPlateKeys = new Set(pressurePlates.map((pl) => `${pl.row},${pl.col}`));
      const pillarKeys = new Set(pillars.map((pi) => `${pi.row},${pi.col}`));
      const possibleCells: Array<{ row: number; col: number }> = [];

      for (const other of remainingOthers) {
        for (const c of getShape(other.shapeId).cells) {
          const row = other.y + c.dy;
          const col = other.x + c.dx;
          const key = `${row},${col}`;
          if (!existingPlateKeys.has(key) && !pillarKeys.has(key)) {
            possibleCells.push({ row, col });
          }
        }
      }
      if (possibleCells.length > 0) {
        const chosenCell = possibleCells[Math.floor(rng() * possibleCells.length)];
        const plateId = `p${plateCounter++}`;
        pressurePlates.push({
          id: plateId,
          row: chosenCell.row,
          col: chosenCell.col,
          linkedGateId: gateId,
          accentColor: chosen.piece.colorKey,
        });
        targetGate.lockedByPlateId = plateId;
      }
    }

    reverseSteps.push({ kind: 'pull', gateId, blockId: chosen.piece.id });
    board = remainingOthers;
    lastExtracted++;
  }

  if (plateCount > 0 && pressurePlates.length < plateCount) return null;

  const solutionSteps = reverseSteps.reverse();

  // GUARANTEED Counter-Lock Gate assignment:
  // If a gate's FIRST pull happens after at least K pulls from OTHER gates,
  // assign counterLock = Math.min(3, K). 100% mathematically guaranteed solvable!
  let counterApplied = 0;
  if (counterCount > 0) {
    const firstPullIndex = new Map<string, number>();
    let totalPullsSoFar = 0;
    for (const step of solutionSteps) {
      if (step.kind === 'pull') {
        if (!firstPullIndex.has(step.gateId)) {
          firstPullIndex.set(step.gateId, totalPullsSoFar);
        }
        totalPullsSoFar++;
      }
    }

    const eligibleGates = gates
      .filter(
        (g) =>
          !g.lockedByPlateId &&
          (firstPullIndex.get(g.id) ?? 0) >= 1
      )
      .sort((a, b) => (firstPullIndex.get(b.id) ?? 0) - (firstPullIndex.get(a.id) ?? 0));

    for (const g of eligibleGates) {
      if (counterApplied >= counterCount) break;
      const priorPulls = firstPullIndex.get(g.id) ?? 0;
      g.counterLock = Math.min(3, Math.max(1, priorPulls));
      counterApplied++;
    }
  }

  // GUARANTEED Ice Block assignment:
  // Track entry step `e` and first slide step `s` of each block in `solutionSteps`.
  // If `s - e >= 2`, assign iceCount = Math.min(2, s - e - 1);
  // if a block is NEVER slid after entry, assign iceCount = 1!
  let iceApplied = 0;
  if (iceTargetCount > 0) {
    const entryStep = new Map<string, number>();
    const firstSlideStep = new Map<string, number>();
    solutionSteps.forEach((st, idx) => {
      if (st.kind === 'pull') {
        entryStep.set(st.blockId, idx);
      } else if (!firstSlideStep.has(st.pieceId)) {
        firstSlideStep.set(st.pieceId, idx);
      }
    });

    const specCandidates: Array<{
      spec: GateState['queue'][number];
      ice: number;
      score: number;
    }> = [];

    for (const g of gates) {
      for (const spec of g.queue) {
        const e = entryStep.get(spec.id);
        if (e === undefined) continue;
        const s = firstSlideStep.get(spec.id);
        if (s === undefined) {
          specCandidates.push({ spec, ice: 1, score: 1 + rng() });
        } else if (s - e >= 2) {
          specCandidates.push({
            spec,
            ice: Math.min(2, s - e - 1),
            score: 3 + (s - e) * 0.2 + rng(),
          });
        }
      }
    }

    specCandidates.sort((a, b) => b.score - a.score);
    for (const cand of specCandidates) {
      if (iceApplied >= iceTargetCount) break;
      cand.spec.iceCount = cand.ice;
      iceApplied++;
    }
  }

  // Target Cells from solved home positions
  const targetCells: TargetCell[] = [];
  if (targetCount > 0) {
    const pieceCandidates = [...tiling].sort((a, b) => {
      const aMoved = movedPiecesSet.has(a.id) ? 1 : 0;
      const bMoved = movedPiecesSet.has(b.id) ? 1 : 0;
      return bMoved - aMoved || rng() - 0.5;
    });
    const usedColors = new Set<BlockColorKey>();
    const plateKeys = new Set(pressurePlates.map((pl) => `${pl.row},${pl.col}`));

    for (const p of pieceCandidates) {
      if (targetCells.length >= targetCount) break;
      if (usedColors.has(p.colorKey) && pieceCandidates.length > targetCount) continue;
      const cells = getShape(p.shapeId).cells
        .map((c) => ({ row: p.y + c.dy, col: p.x + c.dx }))
        .filter((cell) => !plateKeys.has(`${cell.row},${cell.col}`));
      if (cells.length === 0) continue;
      const cell = cells[Math.floor(rng() * cells.length)];
      targetCells.push({ row: cell.row, col: cell.col, color: p.colorKey });
      usedColors.add(p.colorKey);
    }
  }

  const hasQueue = gates.some((g) => g.queue.length >= 2);
  return {
    gates,
    pressurePlates,
    targetCells,
    solutionSteps,
    optimalMoves: solutionSteps.length,
    hasQueue,
    railApplied,
    counterApplied,
    iceApplied,
  };
}

/**
 * Full forward replay verifier enforcing ALL 6 mechanics:
 * pillars, rail axisLocks, pressure plates, target cells, counter-lock gates, and ice thawing.
 */
export function verifySolutionReplay(
  gridSize: number,
  initialGates: ReadonlyArray<GateState>,
  solutionSteps: ReadonlyArray<SolutionStep>,
  pillars?: ReadonlyArray<Pillar>,
  pressurePlates?: ReadonlyArray<PressurePlate>,
  targetCells?: ReadonlyArray<TargetCell>
): boolean {
  let gates: GateState[] = initialGates.map((g) => ({
    ...g,
    queue: g.queue.map((b) => ({ ...b })),
  }));
  let placed: PlacedPiece[] = [];

  for (const step of solutionSteps) {
    if (step.kind === 'pull') {
      const res = commitGateEntry(gridSize, gates, step.gateId, placed, pillars, pressurePlates);
      if (!res.ok || !res.spawnedPiece || res.spawnedPiece.id !== step.blockId) {
        return false;
      }
      gates = res.gates;
      placed = res.placedPieces;
    } else {
      const piece = placed.find((p) => p.id === step.pieceId);
      if (!piece || piece.x !== step.fromX || piece.y !== step.fromY) return false;
      if ((piece.iceCount ?? 0) > 0) return false;
      if (piece.axisLock === 'horizontal' && step.toY !== step.fromY) return false;
      if (piece.axisLock === 'vertical' && step.toX !== step.fromX) return false;
      if (step.toX !== step.fromX && step.toY !== step.fromY) return false;

      const shape = getShape(piece.shapeId);
      const occ = buildOccupancyGrid(gridSize, placed, piece.id, pillars);
      const dx = Math.sign(step.toX - step.fromX);
      const dy = Math.sign(step.toY - step.fromY);
      const steps = Math.max(Math.abs(step.toX - step.fromX), Math.abs(step.toY - step.fromY));
      for (let i = 1; i <= steps; i++) {
        if (!canPlaceAtInt(gridSize, shape, step.fromX + dx * i, step.fromY + dy * i, occ)) {
          return false;
        }
      }

      // Move piece and thaw all OTHER frozen pieces by 1
      placed = placed.map((p) => {
        if (p.id === step.pieceId) {
          return { ...p, x: step.toX, y: step.toY };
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
    }
  }

  const remaining = gates.reduce((sum, g) => sum + g.queue.length, 0);
  if (remaining !== 0) return false;
  if (!isGridFull(gridSize, placed, pillars)) return false;
  if (!checkTargetCells(placed, targetCells).allMatched) return false;
  return true;
}

export function generateLevelFromSeed(
  opts: GeneratorOptions,
  meta: {
    id: number;
    name: string;
    mode: RuleMode;
    difficulty: DifficultyTier;
    coinReward: number;
    moveBuffer?: number;
    timeLimitSec?: number;
    hint?: string;
    mechanicBanner?: string;
    mechanics?: MechanicTag[];
  }
): LevelConfig {
  const pool =
    opts.shapePool === 'clean'
      ? SHAPE_POOL_CLEAN
      : opts.shapePool === 'withL'
        ? SHAPE_POOL_WITH_L
        : SHAPE_POOL_FULL;

  const maxQueue = opts.maxQueueDepth ?? (opts.gridSize >= 8 ? 4 : opts.gridSize >= 5 ? 3 : 2);
  const maxAttempts = opts.gridSize >= 8 ? 900 : opts.gridSize >= 6 ? 700 : 500;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const attemptRng = createRng(opts.seed + attempt * 7919);
    const pillars = pickPillarPositions(opts.gridSize, opts.pillarCount ?? 0, attemptRng);
    if ((opts.pillarCount ?? 0) > 0 && pillars.length < (opts.pillarCount ?? 0)) continue;

    const tiling = generateFullTiling(
      opts.gridSize,
      attemptRng,
      pool,
      pillars,
      opts.gridSize >= 8 ? 320 : 160
    );
    if (!tiling) continue;

    if (opts.preferredPiecesMin && tiling.length < opts.preferredPiecesMin) continue;
    if (opts.preferredPiecesMax && tiling.length > opts.preferredPiecesMax) continue;

    const extracted = reverseExtract(
      opts.gridSize,
      tiling,
      attemptRng,
      maxQueue,
      pillars,
      opts.railCount ?? 0,
      opts.plateCount ?? 0,
      opts.targetCount ?? 0,
      opts.counterCount ?? 0,
      opts.iceCount ?? 0
    );
    if (!extracted) continue;

    if (opts.requireQueue && !extracted.hasQueue) continue;
    if ((opts.targetCount ?? 0) > 0 && extracted.targetCells.length < (opts.targetCount ?? 0)) continue;
    if ((opts.counterCount ?? 0) > 0 && extracted.counterApplied < 1) continue;
    if ((opts.iceCount ?? 0) > 0 && extracted.iceApplied < 1) continue;

    const solutionSlides = extracted.solutionSteps.filter((s) => s.kind === 'slide').length;
    if (solutionSlides < opts.minRequiredSlides) continue;

    const usedWalls = new Set(extracted.gates.map((g) => g.wall));
    if (usedWalls.size < 3) continue;

    if (
      !verifySolutionReplay(
        opts.gridSize,
        extracted.gates,
        extracted.solutionSteps,
        pillars,
        extracted.pressurePlates,
        extracted.targetCells
      )
    ) {
      continue;
    }

    const optimalMoves = extracted.optimalMoves;
    const tags = new Set<MechanicTag>(meta.mechanics ?? []);
    if (extracted.hasQueue) tags.add('queue');
    if (extracted.targetCells.length > 0) tags.add('target');
    if (extracted.railApplied > 0) tags.add('rail');
    if (extracted.pressurePlates.length > 0) tags.add('plate');
    if (pillars.length > 0) tags.add('pillar');
    if (extracted.counterApplied > 0) tags.add('counter');
    if (extracted.iceApplied > 0) tags.add('ice');

    return {
      id: meta.id,
      name: meta.name,
      gridSize: opts.gridSize,
      mode: meta.mode,
      difficulty: meta.difficulty,
      coinReward: meta.coinReward,
      moveLimit: optimalMoves + (meta.moveBuffer ?? 4),
      gates: extracted.gates,
      ...(extracted.targetCells.length > 0 ? { targetCells: extracted.targetCells } : {}),
      ...(extracted.pressurePlates.length > 0 ? { pressurePlates: extracted.pressurePlates } : {}),
      ...(pillars.length > 0 ? { pillars } : {}),
      ...(meta.mechanicBanner ? { mechanicBanner: meta.mechanicBanner } : {}),
      mechanics: Array.from(tags),
      minRequiredSlides: opts.minRequiredSlides,
      optimalMoves,
      hint: meta.hint,
      solutionSteps: extracted.solutionSteps,
    };
  }

  // Fallback with slightly relaxed constraints so generation NEVER fails
  const fallbackRng = createRng(opts.seed + 99991);
  for (let a = 0; a < 400; a++) {
    const r = createRng(Math.floor(fallbackRng() * 1e9) + a * 3571);
    const pillars = pickPillarPositions(opts.gridSize, Math.min(2, opts.pillarCount ?? 0), r);
    const tiling = generateFullTiling(opts.gridSize, r, SHAPE_POOL_WITH_L, pillars, 220);
    if (!tiling) continue;
    const ext = reverseExtract(
      opts.gridSize,
      tiling,
      r,
      3,
      pillars,
      opts.railCount ? 1 : 0,
      opts.plateCount ? 1 : 0,
      opts.targetCount ? Math.min(2, opts.targetCount) : 0,
      opts.counterCount ? 1 : 0,
      opts.iceCount ? 1 : 0
    );
    if (!ext) continue;
    if (
      !verifySolutionReplay(
        opts.gridSize,
        ext.gates,
        ext.solutionSteps,
        pillars,
        ext.pressurePlates,
        ext.targetCells
      )
    ) {
      continue;
    }
    const tags = new Set<MechanicTag>(meta.mechanics ?? []);
    if (ext.hasQueue) tags.add('queue');
    if (ext.targetCells.length > 0) tags.add('target');
    if (ext.railApplied > 0) tags.add('rail');
    if (ext.pressurePlates.length > 0) tags.add('plate');
    if (pillars.length > 0) tags.add('pillar');
    if (ext.counterApplied > 0) tags.add('counter');
    if (ext.iceApplied > 0) tags.add('ice');

    return {
      id: meta.id,
      name: meta.name,
      gridSize: opts.gridSize,
      mode: meta.mode,
      difficulty: meta.difficulty,
      coinReward: meta.coinReward,
      moveLimit: ext.optimalMoves + (meta.moveBuffer ?? 5),
      gates: ext.gates,
      ...(ext.targetCells.length > 0 ? { targetCells: ext.targetCells } : {}),
      ...(ext.pressurePlates.length > 0 ? { pressurePlates: ext.pressurePlates } : {}),
      ...(pillars.length > 0 ? { pillars } : {}),
      ...(meta.mechanicBanner ? { mechanicBanner: meta.mechanicBanner } : {}),
      mechanics: Array.from(tags),
      minRequiredSlides: opts.minRequiredSlides,
      optimalMoves: ext.optimalMoves,
      hint: meta.hint,
      solutionSteps: ext.solutionSteps,
    };
  }

  throw new Error(`LevelGenerator failed for id=${meta.id}`);
}

function encodeDynamicState(
  placedPieces: ReadonlyArray<PlacedPiece>,
  gates: ReadonlyArray<GateState>
): string {
  const gateKey = gates
    .map((g) => `${g.id}:${g.queue.length}:${g.counterLock ?? 0}`)
    .join(',');
  const pieceKey = [...placedPieces]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((p) => `${p.id}@${p.x},${p.y}:${p.iceCount ?? 0}:${p.axisLock ?? ''}`)
    .join('|');
  return `${gateKey};${pieceKey}`;
}

/**
 * Smart Hint Solver supporting all 6 mechanics (pillars, rails, plates, targets, counterLock, ice).
 */
export function computeNextHint(
  level: LevelConfig,
  placedPieces: ReadonlyArray<PlacedPiece>,
  gates: ReadonlyArray<GateState>,
  maxNodes = 1800
): { hint: ActiveHint | null; needsUndo: boolean } {
  const currentKey = encodeDynamicState(placedPieces, gates);

  // Fast path: match verified solutionSteps
  if (level.solutionSteps && level.solutionSteps.length > 0) {
    let simGates: GateState[] = level.gates.map((g) => ({
      ...g,
      queue: g.queue.map((b) => ({ ...b })),
    }));
    let simPlaced: PlacedPiece[] = [];

    for (let i = 0; i < level.solutionSteps.length; i++) {
      if (encodeDynamicState(simPlaced, simGates) === currentKey) {
        const nextStep = level.solutionSteps[i];
        if (nextStep.kind === 'pull') {
          return { hint: { kind: 'pull', gateId: nextStep.gateId }, needsUndo: false };
        }
        return {
          hint: {
            kind: 'slide',
            pieceId: nextStep.pieceId,
            fromX: nextStep.fromX,
            fromY: nextStep.fromY,
            toX: nextStep.toX,
            toY: nextStep.toY,
          },
          needsUndo: false,
        };
      }

      const st = level.solutionSteps[i];
      if (st.kind === 'pull') {
        const r = commitGateEntry(
          level.gridSize,
          simGates,
          st.gateId,
          simPlaced,
          level.pillars,
          level.pressurePlates
        );
        if (!r.ok) break;
        simGates = r.gates;
        simPlaced = r.placedPieces;
      } else {
        simPlaced = simPlaced.map((p) => {
          if (p.id === st.pieceId) return { ...p, x: st.toX, y: st.toY };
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
      }
    }
  }

  // Fallback: bounded forward BFS from current state
  interface HintNode {
    placed: PlacedPiece[];
    gates: GateState[];
    firstAction: ActiveHint | null;
  }

  const visited = new Set<string>([currentKey]);
  const queue: HintNode[] = [
    {
      placed: placedPieces.map((p) => ({ ...p })),
      gates: gates.map((g) => ({ ...g, queue: g.queue.map((b) => ({ ...b })) })),
      firstAction: null,
    },
  ];
  let head = 0;
  let explored = 0;

  while (head < queue.length && explored < maxNodes) {
    const cur = queue[head++];
    explored++;

    const remaining = cur.gates.reduce((s, g) => s + g.queue.length, 0);
    if (
      remaining === 0 &&
      isGridFull(level.gridSize, cur.placed, level.pillars) &&
      checkTargetCells(cur.placed, level.targetCells).allMatched
    ) {
      return cur.firstAction
        ? { hint: cur.firstAction, needsUndo: false }
        : { hint: null, needsUndo: false };
    }

    for (const g of cur.gates) {
      if (g.queue.length === 0) continue;
      const res = commitGateEntry(
        level.gridSize,
        cur.gates,
        g.id,
        cur.placed,
        level.pillars,
        level.pressurePlates
      );
      if (!res.ok) continue;
      const nk = encodeDynamicState(res.placedPieces, res.gates);
      if (visited.has(nk)) continue;
      visited.add(nk);
      queue.push({
        placed: res.placedPieces,
        gates: res.gates,
        firstAction: cur.firstAction ?? { kind: 'pull', gateId: g.id },
      });
    }

    const slides = getValidSlidesForBoard(level.gridSize, cur.placed, level.pillars);
    for (const mv of slides) {
      const piece = cur.placed.find((p) => p.id === mv.pieceId)!;
      const nextPlaced = cur.placed.map((p) => {
        if (p.id === mv.pieceId) return { ...p, x: mv.toX, y: mv.toY };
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
      const nk = encodeDynamicState(nextPlaced, cur.gates);
      if (visited.has(nk)) continue;
      visited.add(nk);
      queue.push({
        placed: nextPlaced,
        gates: cur.gates,
        firstAction:
          cur.firstAction ?? {
            kind: 'slide',
            pieceId: mv.pieceId,
            fromX: piece.x,
            fromY: piece.y,
            toX: mv.toX,
            toY: mv.toY,
          },
      });
    }
  }

  return { hint: null, needsUndo: true };
}

/**
 * Level 1 Tutorial (3x3, `moves` mode — generous limit: optimal 4 + 6 = 10 moves).
 */
export function buildTutorialLevel1(): LevelConfig {
  const gates: GateState[] = [
    {
      id: 'g_right',
      wall: 'right',
      spanStart: 0,
      spanLength: 2,
      queue: [{ id: 't_sq', shapeId: '2x2', colorKey: 'coral' }],
    },
    {
      id: 'g_top',
      wall: 'top',
      spanStart: 2,
      spanLength: 1,
      queue: [{ id: 't_vert', shapeId: '1x2', colorKey: 'cyan' }],
    },
    {
      id: 'g_bottom',
      wall: 'bottom',
      spanStart: 0,
      spanLength: 3,
      queue: [{ id: 't_bar', shapeId: '3x1', colorKey: 'amber' }],
    },
  ];

  const solutionSteps: SolutionStep[] = [
    { kind: 'pull', gateId: 'g_right', blockId: 't_sq' },
    { kind: 'slide', pieceId: 't_sq', fromX: 1, fromY: 0, toX: 0, toY: 0 },
    { kind: 'pull', gateId: 'g_top', blockId: 't_vert' },
    { kind: 'pull', gateId: 'g_bottom', blockId: 't_bar' },
  ];

  return {
    id: 1,
    name: 'İlk Adım',
    gridSize: 3,
    mode: 'moves',
    difficulty: 'normal',
    coinReward: 25,
    moveLimit: 10,
    gates,
    mechanics: [],
    minRequiredSlides: 1,
    optimalMoves: 4,
    hint: 'Önce sağdaki 2×2 bloğu çekip sola kaydır, sonra üst ve alt kapıları aç!',
    solutionSteps,
  };
}

interface CampaignBlueprint {
  id: number;
  name: string;
  gridSize: 4 | 5 | 6 | 7 | 8;
  mode: RuleMode;
  difficulty: DifficultyTier;
  coinReward: number;
  seed: number;
  minRequiredSlides: number;
  moveBuffer: number;
  requireQueue?: boolean;
  shapePool: 'clean' | 'withL' | 'full';
  targetCount?: number;
  railCount?: number;
  plateCount?: number;
  pillarCount?: number;
  counterCount?: number;
  iceCount?: number;
  mechanicBanner?: string;
  mechanics: MechanicTag[];
  hint?: string;
}

const GROUP_TITLES: Record<number, string[]> = {
  1: ['İlk Adım', 'Sıra Önemli', 'Çift Çekmece', 'Hassas Hesap', 'Hız Testi', 'Dar Koridor', 'Kısa Sprint', 'Büyük Kutu', 'Köşe Oyunu', 'İlk Kasa'],
  2: ['Hedef Zemin', 'Renk Uyumu', 'Hızlı Hedef', 'Çifte İşaret', 'Renk Koşusu', 'Hedef Ustası'],
  3: ['Raylı Bloklar', 'Tek Eksen', 'Ray Sprinti', 'Çapraz Hat', 'Hızlı Ray', 'Ray Ustası'],
  4: ['Basınç Düğmesi', 'Mekanik Kilit', 'Kilit Yarışı', 'Çift Düğme', 'Düğme & Ray', 'Kilit Ustası'],
  5: ['Sabit Sütunlar', 'Sütun & Hedef', 'Sütun & Ray', 'Büyük Kasa', 'Çelik Labirent', 'Usta Kasa'],
  6: ['Sayaçlı Kapı', 'Zamanlı Kilit', 'Geri Sayım', 'Kilit Sırası'],
  7: ['Buzlu Bloklar', 'Soğuk Hamle', 'Buz Çözücü', 'Kristal Kutu'],
  8: ['Ustalık Kasası', 'Hibrit Zekâ', 'Çelik Akış', 'Büyük Sınav'],
  9: ['Raylı Sütunlar', 'Çelik Raylar', 'Akıcı Labirent', 'Kombine Hat'],
  10: ['Buzul Kilitleri', 'Çift Renk Taktik', 'Soğuk Sayaç', 'Donmuş Kasa'],
  11: ['Usta Kasa Serisi', 'Büyük Mimari', 'Zirve Sınavı', 'Efsane Kasa'],
};

/**
 * Deterministic blueprint builder for Levels 2–100 across 8 mechanic chapters
 * with balanced ~65% `moves` / ~35% `time` distribution and sawtooth difficulty.
 */
function getBlueprint(id: number): CampaignBlueprint {
  const difficulty = getDifficultyForLevel(id);
  const coinReward = getCoinRewardForDifficulty(difficulty);
  const isBoss = difficulty === 'boss';
  const isHard = difficulty === 'hard';
  const pos = id % 10;
  const isRelief = pos === 1 || pos === 6;

  // All 100 campaign levels are strictly `moves` mode (no timers)
  const mode: RuleMode = 'moves';

  // Sawtooth difficulty buffer: generous on relief levels (pos 1, 6), tighter on hard/boss
  const moveBuffer = isBoss
    ? 4
    : isHard
      ? id === 25
        ? 4
        : 3
      : isRelief
        ? id <= 36
          ? 6
          : 5
        : id <= 18
          ? 5
          : 4;
  const seed = id * 1009 + 733;

  // Chapter 1: 1–12 Core & Queues
  if (id <= 12) {
    const gridSize: 4 | 5 | 6 = isBoss ? 6 : id <= 7 || isRelief ? 4 : 5;
    return {
      id,
      name: GROUP_TITLES[1][(id - 1) % GROUP_TITLES[1].length],
      gridSize,
      mode,
      difficulty,
      coinReward,
      seed,
      minRequiredSlides: isBoss ? 3 : 2,
      moveBuffer,
      requireQueue: id >= 3,
      shapePool: id <= 3 ? 'clean' : id <= 7 ? 'withL' : 'full',
      mechanics: id >= 3 ? ['queue'] : [],
      hint: id === 3 ? 'x2 rozetli kapılardan iki blok art arda çıkar.' : undefined,
    };
  }

  // Chapter 2: 13–18 Target Cells
  if (id <= 18) {
    const gridSize: 4 | 5 | 6 = id <= 15 || isRelief ? 4 : 5;
    return {
      id,
      name: GROUP_TITLES[2][(id - 13) % GROUP_TITLES[2].length],
      gridSize,
      mode,
      difficulty,
      coinReward,
      seed,
      minRequiredSlides: 2,
      moveBuffer,
      shapePool: id <= 14 ? 'clean' : 'withL',
      targetCount: id <= 14 || isRelief ? 2 : 3,
      mechanicBanner: id === 13 ? 'Renkli hedef kareleri aynı renkteki bloklarla doldur!' : undefined,
      mechanics: ['target'],
    };
  }

  // Chapter 3: 19–24 Rail Blocks
  if (id <= 24) {
    const gridSize: 4 | 5 | 6 = isBoss ? 6 : 5;
    return {
      id,
      name: GROUP_TITLES[3][(id - 19) % GROUP_TITLES[3].length],
      gridSize,
      mode,
      difficulty,
      coinReward,
      seed,
      minRequiredSlides: 2,
      moveBuffer,
      shapePool: id <= 20 || isRelief ? 'clean' : 'withL',
      railCount: id <= 21 || isRelief ? 2 : 3,
      targetCount: id >= 23 && !isRelief ? 2 : 0,
      mechanicBanner: id === 19 ? 'Ok işaretli raylı bloklar kutuda yalnızca kendi ekseninde kayar.' : undefined,
      mechanics: id >= 23 && !isRelief ? ['rail', 'target'] : ['rail'],
    };
  }

  // Chapter 4: 25–30 Pressure Plate Locked Gates
  if (id <= 30) {
    const gridSize: 4 | 5 | 6 = isBoss ? 6 : 5;
    return {
      id,
      name: GROUP_TITLES[4][(id - 25) % GROUP_TITLES[4].length],
      gridSize,
      mode,
      difficulty,
      coinReward,
      seed,
      minRequiredSlides: 2,
      moveBuffer,
      shapePool: id <= 26 || isRelief ? 'clean' : 'withL',
      plateCount: id === 28 || id === 30 ? 2 : 1,
      railCount: id === 29 ? 2 : 0,
      mechanicBanner: id === 25 ? 'Kilitli kapıyı açmak için düğmenin üstüne bir blok park et.' : undefined,
      mechanics: id === 29 ? ['plate', 'rail'] : ['plate'],
    };
  }

  // Chapter 5: 31–36 Fixed Pillars
  if (id <= 36) {
    const gridSize: 4 | 5 | 6 = id >= 34 && !isRelief ? 6 : 5;
    return {
      id,
      name: GROUP_TITLES[5][(id - 31) % GROUP_TITLES[5].length],
      gridSize,
      mode,
      difficulty,
      coinReward,
      seed,
      minRequiredSlides: 2,
      moveBuffer,
      shapePool: id <= 32 || isRelief ? 'clean' : 'withL',
      pillarCount: id >= 36 && !isRelief ? 3 : 2,
      targetCount: !isRelief && (id === 32 || id === 34) ? 2 : 0,
      railCount: !isRelief && (id === 33 || id === 35) ? 2 : 0,
      mechanicBanner: id === 31 ? 'Koyu titanyum sütunlar sabittir; etrafından dolaşarak kutuyu doldur.' : undefined,
      mechanics: ['pillar'],
    };
  }

  // Chapter 6: 37–48 NEW Counter-Lock Gates
  if (id <= 48) {
    const gridSize: 4 | 5 | 6 = isBoss || (id >= 45 && !isRelief) ? 6 : 5;
    return {
      id,
      name: GROUP_TITLES[6][(id - 37) % GROUP_TITLES[6].length],
      gridSize,
      mode,
      difficulty,
      coinReward,
      seed,
      minRequiredSlides: 2,
      moveBuffer,
      shapePool: id <= 40 || isRelief ? 'clean' : 'withL',
      counterCount: isBoss || (id >= 44 && !isRelief) ? 2 : 1,
      targetCount: !isRelief && id % 4 === 0 ? 2 : 0,
      railCount: !isRelief && id >= 42 && id % 3 === 0 ? 1 : 0,
      mechanicBanner: id === 37 ? 'Sayaçlı kapılar, başka bloklar kutuya girdikçe geri sayıp açılır!' : undefined,
      mechanics: ['counter'],
    };
  }

  // Chapter 7: 49–64 NEW Ice Blocks
  if (id <= 64) {
    const gridSize: 4 | 5 | 6 = isBoss || (id >= 58 && !isRelief) ? 6 : 5;
    return {
      id,
      name: GROUP_TITLES[7][(id - 49) % GROUP_TITLES[7].length],
      gridSize,
      mode,
      difficulty,
      coinReward,
      seed,
      minRequiredSlides: 2,
      moveBuffer,
      shapePool: id <= 54 || isRelief ? 'clean' : 'withL',
      iceCount: (id >= 56 && !isRelief) || isBoss ? 2 : 1,
      counterCount: id >= 58 && !isRelief ? 1 : 0,
      pillarCount: id >= 60 && !isRelief ? 2 : 0,
      mechanicBanner: id === 49 ? 'Buzlu bloklar başka hamleler yaptıkça çözülüp hareket eder!' : undefined,
      mechanics: id >= 58 && !isRelief ? ['ice', 'counter'] : ['ice'],
    };
  }

  // Chapter 8: 65–100 Mastery & Hybrids (5x5 relief breathers, 6x6 tactical & boss vaults)
  if (id <= 100) {
    const gridSize: 4 | 5 | 6 = isBoss ? 6 : isRelief ? 5 : id >= 80 || id % 2 === 0 ? 6 : 5;
    const combo = id % 4;
    return {
      id,
      name: isBoss ? `Boss Kasa ${id}` : GROUP_TITLES[8][(id - 65) % GROUP_TITLES[8].length],
      gridSize,
      mode,
      difficulty,
      coinReward,
      seed,
      minRequiredSlides: 2,
      moveBuffer,
      shapePool: id >= 85 && !isRelief ? 'full' : 'withL',
      targetCount: isBoss || (!isRelief && combo === 0) ? 2 : 0,
      railCount: isBoss || (!isRelief && combo === 1) ? 2 : 0,
      plateCount: isBoss || (!isRelief && combo === 2) ? 1 : 0,
      pillarCount: isBoss || (!isRelief && id >= 75) ? 2 : combo === 3 ? 1 : 0,
      counterCount: isBoss || (!isRelief && (combo === 0 || combo === 2)) ? 1 : 0,
      iceCount: isBoss || combo === 1 || combo === 3 ? 1 : 0,
      mechanics: isBoss
        ? ['pillar', 'counter', 'ice', 'plate']
        : combo === 0
          ? ['target', 'counter']
          : combo === 1
            ? ['rail', 'ice']
            : combo === 2
              ? ['plate', 'counter']
              : ['pillar', 'ice'],
    };
  }

  // Chapter 9: 101–130 Combined Rail + Fixed Pillar Vaults (6x6 & 7x7)
  if (id <= 130) {
    const gridSize: 6 | 7 = isBoss || (id >= 115 && !isRelief) ? 7 : 6;
    const railCount = isBoss ? 3 : isRelief ? 1 : 2;
    const pillarCount = gridSize === 7 ? 3 : 2;
    const targetCount = !isRelief && id % 3 === 0 ? 2 : 0;
    return {
      id,
      name: isBoss ? `Boss Kasa ${id}` : GROUP_TITLES[9][(id - 101) % GROUP_TITLES[9].length],
      gridSize,
      mode,
      difficulty,
      coinReward,
      seed,
      minRequiredSlides: 2,
      moveBuffer: isBoss ? 5 : isHard ? 4 : 6,
      shapePool: isRelief ? 'withL' : 'full',
      railCount,
      pillarCount,
      targetCount,
      mechanics: targetCount > 0 ? ['rail', 'pillar', 'target'] : ['rail', 'pillar'],
    };
  }

  // Chapter 10: 131–170 Ice + Counter-Lock + Dual-Color Tactical Vaults (7x7)
  if (id <= 170) {
    const gridSize: 6 | 7 = isRelief ? 6 : 7;
    const iceCount = isBoss ? 2 : 1;
    const counterCount = isBoss || id % 2 === 0 ? 2 : 1;
    const targetCount = isBoss || !isRelief ? 2 : 0;
    const pillarCount = gridSize === 7 ? 2 : 1;
    return {
      id,
      name: isBoss ? `Boss Kasa ${id}` : GROUP_TITLES[10][(id - 131) % GROUP_TITLES[10].length],
      gridSize,
      mode,
      difficulty,
      coinReward,
      seed,
      minRequiredSlides: 2,
      moveBuffer: isBoss ? 5 : isHard ? 4 : 6,
      shapePool: 'withL',
      iceCount,
      counterCount,
      targetCount,
      pillarCount,
      mechanics: targetCount > 0 ? ['ice', 'counter', 'target'] : ['ice', 'counter', 'pillar'],
    };
  }

  // Chapter 11: 171–200 Master Vault Series (7x7 & 8x8, high-reward Bosses)
  const gridSize: 7 | 8 = isBoss || (!isRelief && id >= 182 && id % 2 === 0) ? 8 : 7;
  const masterReward = isBoss ? 150 : isHard ? 75 : 35;
  const railCount = isBoss || id % 3 === 0 ? 2 : 1;
  const counterCount = isBoss || id % 2 === 1 ? 1 : 0;
  const iceCount = isBoss || id % 2 === 0 ? 1 : 0;
  const targetCount = isBoss || id % 4 === 0 ? 2 : 0;
  const plateCount = isBoss ? 1 : 0;
  const mechanics: MechanicTag[] = isBoss
    ? ['pillar', 'rail', 'counter', 'ice']
    : ['pillar', 'rail', iceCount > 0 ? 'ice' : 'counter'];
  return {
    id,
    name: isBoss ? `Usta Boss ${id}` : GROUP_TITLES[11][(id - 171) % GROUP_TITLES[11].length],
    gridSize,
    mode,
    difficulty,
    coinReward: masterReward,
    seed,
    minRequiredSlides: 2,
    moveBuffer: gridSize === 8 ? 6 : isBoss ? 5 : isHard ? 4 : 5,
    shapePool: gridSize === 8 ? 'withL' : 'full',
    pillarCount: gridSize === 8 ? 4 : 3,
    railCount,
    counterCount,
    iceCount,
    targetCount,
    plateCount,
    mechanics,
  };
}

const levelCache = new Map<number, LevelConfig>();
let cachedMetaList: LevelMeta[] | null = null;

/**
 * Instant (0ms) metadata list for all 100 levels — never runs the Reverse-Solver upfront.
 */
export function getCampaignMetaList(): LevelMeta[] {
  if (cachedMetaList) return cachedMetaList;
  const list: LevelMeta[] = [
    {
      id: 1,
      name: 'İlk Adım',
      gridSize: 3,
      mode: 'moves',
      difficulty: 'normal',
      coinReward: 25,
      mechanics: [],
    },
  ];
  for (let id = 2; id <= TOTAL_LEVELS; id++) {
    const bp = getBlueprint(id);
    list.push({
      id: bp.id,
      name: bp.name,
      gridSize: bp.gridSize,
      mode: bp.mode,
      difficulty: bp.difficulty,
      coinReward: bp.coinReward,
      mechanics: bp.mechanics,
    });
  }
  cachedMetaList = list;
  return list;
}

/**
 * Lazy + memory-cached deterministic level generator for Levels 1–100.
 */
export function getLevelById(id: number): LevelConfig {
  const safeId = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(id)));
  const cached = levelCache.get(safeId);
  if (cached) return cached;

  let built: LevelConfig;
  if (safeId === 1) {
    built = buildTutorialLevel1();
  } else {
    const bp = getBlueprint(safeId);
    built = generateLevelFromSeed(
      {
        gridSize: bp.gridSize,
        seed: bp.seed,
        minRequiredSlides: bp.minRequiredSlides,
        requireQueue: bp.requireQueue,
        shapePool: bp.shapePool,
        targetCount: bp.targetCount,
        railCount: bp.railCount,
        plateCount: bp.plateCount,
        pillarCount: bp.pillarCount,
        counterCount: bp.counterCount,
        iceCount: bp.iceCount,
      },
      {
        id: bp.id,
        name: bp.name,
        mode: bp.mode,
        difficulty: bp.difficulty,
        coinReward: bp.coinReward,
        moveBuffer: bp.moveBuffer,
        mechanicBanner: bp.mechanicBanner,
        mechanics: bp.mechanics,
        hint: bp.hint,
      }
    );
  }

  levelCache.set(safeId, built);
  return built;
}

/**
 * Used by automated verification scripts (not called on initial app render!).
 */
export function getCampaignLevels(): LevelConfig[] {
  const all: LevelConfig[] = [];
  for (let id = 1; id <= TOTAL_LEVELS; id++) {
    all.push(getLevelById(id));
  }
  return all;
}
