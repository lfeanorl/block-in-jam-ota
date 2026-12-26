import type {
  GateEntryCheck,
  GateFootprint,
  GateState,
  GridCoord,
  Pillar,
  PlacedPiece,
  PressurePlate,
  ShapeId,
  Wall,
} from './types';
import { PILLAR_CELL_TOKEN, buildOccupancyGrid, getShape } from './GridEngine';

/**
 * Returns a map from pressurePlateId -> whether any placed piece currently covers it.
 */
export function getPlateActivationMap(
  placedPieces: ReadonlyArray<PlacedPiece>,
  pressurePlates?: ReadonlyArray<PressurePlate>
): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  if (!pressurePlates || pressurePlates.length === 0) return map;

  const occupied = new Set<string>();
  for (const p of placedPieces) {
    const shape = getShape(p.shapeId);
    for (const c of shape.cells) {
      occupied.add(`${p.y + c.dy},${p.x + c.dx}`);
    }
  }

  for (const plate of pressurePlates) {
    map[plate.id] = occupied.has(`${plate.row},${plate.col}`);
  }
  return map;
}

/**
 * Returns true iff `gate` has a linked pressure plate that is currently NOT pressed.
 */
export function isGateLockedByPlate(
  gate: GateState,
  placedPieces: ReadonlyArray<PlacedPiece>,
  pressurePlates?: ReadonlyArray<PressurePlate>
): boolean {
  if (!gate.lockedByPlateId || gate.queue.length === 0) return false;
  if (!pressurePlates) return false;
  const plate = pressurePlates.find((p) => p.id === gate.lockedByPlateId);
  if (!plate) return false;
  const activeMap = getPlateActivationMap(placedPieces, [plate]);
  return !activeMap[plate.id];
}

/**
 * Computes the top-left grid coordinate where a block from `wall` at `spanStart`
 * settles inside the board immediately upon exiting its drawer gate.
 */
export function getGateEntryPos(
  gridSize: number,
  wall: Wall,
  spanStart: number,
  shapeId: ShapeId
): GridCoord {
  const shape = getShape(shapeId);
  switch (wall) {
    case 'top':
      return { x: spanStart, y: 0 };
    case 'bottom':
      return { x: spanStart, y: gridSize - shape.height };
    case 'left':
      return { x: 0, y: spanStart };
    case 'right':
      return { x: gridSize - shape.width, y: spanStart };
  }
}

/**
 * Computes both the piece's final entry footprint cells and any cells swept
 * between the gate wall and the piece (crucial for concave L/T shapes).
 */
export function getGateEntryFootprint(
  gridSize: number,
  gate: GateState
): GateFootprint | null {
  const nextBlock = gate.queue[0];
  if (!nextBlock) return null;

  const shape = getShape(nextBlock.shapeId);
  const entryPos = getGateEntryPos(gridSize, gate.wall, gate.spanStart, nextBlock.shapeId);
  const pieceCells: GridCoord[] = [];
  const sweptMap = new Map<string, GridCoord>();

  const addSwept = (x: number, y: number) => {
    const k = `${x},${y}`;
    if (!sweptMap.has(k)) {
      sweptMap.set(k, { x, y });
    }
  };

  for (const c of shape.cells) {
    const gx = entryPos.x + c.dx;
    const gy = entryPos.y + c.dy;
    pieceCells.push({ x: gx, y: gy });

    if (gate.wall === 'top') {
      for (let y = 0; y < gy; y++) addSwept(gx, y);
    } else if (gate.wall === 'bottom') {
      for (let y = gy + 1; y < gridSize; y++) addSwept(gx, y);
    } else if (gate.wall === 'left') {
      for (let x = 0; x < gx; x++) addSwept(x, gy);
    } else {
      for (let x = gx + 1; x < gridSize; x++) addSwept(x, gy);
    }
  }

  return {
    entryPos,
    pieceCells,
    sweptCells: Array.from(sweptMap.values()),
  };
}

/**
 * Checks whether the gate's front block can cleanly enter the board.
 * Enforces pressure plate locks, fixed pillars, and reports exact `blockingPieceIds`.
 */
export function checkGateEntry(
  gridSize: number,
  gate: GateState,
  placedPieces: ReadonlyArray<PlacedPiece>,
  pillars?: ReadonlyArray<Pillar>,
  pressurePlates?: ReadonlyArray<PressurePlate>
): GateEntryCheck {
  const footprint = getGateEntryFootprint(gridSize, gate);
  if (!footprint) {
    return {
      canEnter: false,
      blockingPieceIds: [],
      entryPos: { x: 0, y: 0 },
      footprintCells: [],
      sweptCells: [],
    };
  }

  if ((gate.counterLock ?? 0) > 0) {
    return {
      canEnter: false,
      blockingPieceIds: [],
      lockedByCounter: gate.counterLock,
      entryPos: footprint.entryPos,
      footprintCells: footprint.pieceCells,
      sweptCells: footprint.sweptCells,
    };
  }

  if (isGateLockedByPlate(gate, placedPieces, pressurePlates)) {
    return {
      canEnter: false,
      blockingPieceIds: [],
      lockedByPlateId: gate.lockedByPlateId,
      entryPos: footprint.entryPos,
      footprintCells: footprint.pieceCells,
      sweptCells: footprint.sweptCells,
    };
  }

  const occupancy = buildOccupancyGrid(gridSize, placedPieces, undefined, pillars);
  const blockers = new Set<string>();
  let outOfBounds = false;
  let blockedByPillar = false;

  const checkCell = (cell: GridCoord) => {
    if (cell.x < 0 || cell.x >= gridSize || cell.y < 0 || cell.y >= gridSize) {
      outOfBounds = true;
      return;
    }
    const occupant = occupancy[cell.y][cell.x];
    if (occupant === PILLAR_CELL_TOKEN) {
      blockedByPillar = true;
    } else if (occupant !== null) {
      blockers.add(occupant);
    }
  };

  for (const c of footprint.pieceCells) checkCell(c);
  for (const c of footprint.sweptCells) checkCell(c);

  return {
    canEnter: !outOfBounds && !blockedByPillar && blockers.size === 0,
    blockingPieceIds: Array.from(blockers),
    entryPos: footprint.entryPos,
    footprintCells: footprint.pieceCells,
    sweptCells: footprint.sweptCells,
  };
}

/**
 * One-way latch commit: pops the front block from `gate.queue` and places it onto
 * the board. Preserves `axisLock` for rail blocks and enforces plate locks & pillars.
 */
export function commitGateEntry(
  gridSize: number,
  gates: ReadonlyArray<GateState>,
  gateId: string,
  placedPieces: ReadonlyArray<PlacedPiece>,
  pillars?: ReadonlyArray<Pillar>,
  pressurePlates?: ReadonlyArray<PressurePlate>
): {
  ok: boolean;
  gates: GateState[];
  placedPieces: PlacedPiece[];
  spawnedPiece: PlacedPiece | null;
  blockingPieceIds: string[];
  lockedByPlateId?: string;
  lockedByCounter?: number;
  unlockedGateIds: string[];
  thawedPieceIds: string[];
} {
  const targetGate = gates.find((g) => g.id === gateId);
  if (!targetGate || targetGate.queue.length === 0) {
    return {
      ok: false,
      gates: gates.map((g) => ({ ...g, queue: [...g.queue] })),
      placedPieces: [...placedPieces],
      spawnedPiece: null,
      blockingPieceIds: [],
      unlockedGateIds: [],
      thawedPieceIds: [],
    };
  }

  const check = checkGateEntry(gridSize, targetGate, placedPieces, pillars, pressurePlates);
  if (!check.canEnter) {
    return {
      ok: false,
      gates: gates.map((g) => ({ ...g, queue: [...g.queue] })),
      placedPieces: [...placedPieces],
      spawnedPiece: null,
      blockingPieceIds: check.blockingPieceIds,
      lockedByPlateId: check.lockedByPlateId,
      lockedByCounter: check.lockedByCounter,
      unlockedGateIds: [],
      thawedPieceIds: [],
    };
  }

  const nextBlock = targetGate.queue[0];
  const spawnedPiece: PlacedPiece = {
    id: nextBlock.id,
    shapeId: nextBlock.shapeId,
    colorKey: nextBlock.colorKey,
    x: check.entryPos.x,
    y: check.entryPos.y,
    ...(nextBlock.axisLock ? { axisLock: nextBlock.axisLock } : {}),
    ...(nextBlock.iceCount && nextBlock.iceCount > 0 ? { iceCount: nextBlock.iceCount } : {}),
  };

  // Decrement counterLock on all OTHER gates with active counterLock
  const unlockedGateIds: string[] = [];
  const nextGates: GateState[] = gates.map((g) => {
    if (g.id === gateId) {
      return { ...g, queue: g.queue.slice(1) };
    }
    if ((g.counterLock ?? 0) > 0) {
      const nextCount = (g.counterLock ?? 0) - 1;
      if (nextCount <= 0) {
        unlockedGateIds.push(g.id);
        return { ...g, queue: [...g.queue], counterLock: undefined };
      }
      return { ...g, queue: [...g.queue], counterLock: nextCount };
    }
    return { ...g, queue: [...g.queue] };
  });

  // Thaw iceCount by 1 on all PREVIOUSLY-placed frozen pieces
  const thawedPieceIds: string[] = [];
  const updatedExisting: PlacedPiece[] = placedPieces.map((p) => {
    if ((p.iceCount ?? 0) > 0) {
      const nextIce = (p.iceCount ?? 0) - 1;
      if (nextIce <= 0) {
        thawedPieceIds.push(p.id);
        const { iceCount: _removed, ...rest } = p;
        return rest;
      }
      return { ...p, iceCount: nextIce };
    }
    return p;
  });

  const nextPlaced: PlacedPiece[] = [...updatedExisting, spawnedPiece];

  return {
    ok: true,
    gates: nextGates,
    placedPieces: nextPlaced,
    spawnedPiece,
    blockingPieceIds: [],
    unlockedGateIds,
    thawedPieceIds,
  };
}

/**
 * Checks whether a piece currently on the board could be extracted out through `wall`
 * (used by the Reverse-Solver in LevelGenerator).
 */
export function getValidExtractionWalls(
  gridSize: number,
  piece: PlacedPiece,
  placedPieces: ReadonlyArray<PlacedPiece>,
  pillars?: ReadonlyArray<Pillar>
): Array<{ wall: Wall; spanStart: number; spanLength: number }> {
  const shape = getShape(piece.shapeId);
  const occupancy = buildOccupancyGrid(gridSize, placedPieces, piece.id, pillars);
  const results: Array<{ wall: Wall; spanStart: number; spanLength: number }> = [];

  const checkExit = (wall: Wall): boolean => {
    // Must be flush against the wall
    if (wall === 'top' && piece.y !== 0) return false;
    if (wall === 'bottom' && piece.y + shape.height !== gridSize) return false;
    if (wall === 'left' && piece.x !== 0) return false;
    if (wall === 'right' && piece.x + shape.width !== gridSize) return false;

    // Swept path between every cell of the piece and the exit wall must be empty
    for (const c of shape.cells) {
      const gx = piece.x + c.dx;
      const gy = piece.y + c.dy;
      if (wall === 'top') {
        for (let y = 0; y < gy; y++) {
          if (occupancy[y][gx] !== null) return false;
        }
      } else if (wall === 'bottom') {
        for (let y = gy + 1; y < gridSize; y++) {
          if (occupancy[y][gx] !== null) return false;
        }
      } else if (wall === 'left') {
        for (let x = 0; x < gx; x++) {
          if (occupancy[gy][x] !== null) return false;
        }
      } else {
        for (let x = gx + 1; x < gridSize; x++) {
          if (occupancy[gy][x] !== null) return false;
        }
      }
    }
    return true;
  };

  if (checkExit('top')) results.push({ wall: 'top', spanStart: piece.x, spanLength: shape.width });
  if (checkExit('bottom'))
    results.push({ wall: 'bottom', spanStart: piece.x, spanLength: shape.width });
  if (checkExit('left')) results.push({ wall: 'left', spanStart: piece.y, spanLength: shape.height });
  if (checkExit('right'))
    results.push({ wall: 'right', spanStart: piece.y, spanLength: shape.height });

  return results;
}

export function gatesOverlapOnWall(
  aStart: number,
  aLen: number,
  bStart: number,
  bLen: number
): boolean {
  return aStart < bStart + bLen && bStart < aStart + aLen;
}

export function cloneGates(gates: ReadonlyArray<GateState>): GateState[] {
  return gates.map((g) => ({
    ...g,
    queue: g.queue.map((b) => ({ ...b })),
  }));
}

export function clonePieces(pieces: ReadonlyArray<PlacedPiece>): PlacedPiece[] {
  return pieces.map((p) => ({ ...p }));
}

export function totalRemainingGateBlocks(gates: ReadonlyArray<GateState>): number {
  let total = 0;
  for (const g of gates) total += g.queue.length;
  return total;
}

export function getGateInwardVector(wall: Wall): { dx: number; dy: number } {
  switch (wall) {
    case 'top':
      return { dx: 0, dy: 1 };
    case 'bottom':
      return { dx: 0, dy: -1 };
    case 'left':
      return { dx: 1, dy: 0 };
    case 'right':
      return { dx: -1, dy: 0 };
  }
}
