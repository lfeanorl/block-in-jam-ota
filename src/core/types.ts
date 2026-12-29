export type Wall = 'top' | 'right' | 'bottom' | 'left';

export type RuleMode = 'moves';

export type DifficultyTier = 'normal' | 'hard' | 'boss';

export type BoosterType = 'undo' | 'hold' | 'override' | 'hint';

export type BoosterMode = 'none' | 'hold_pick' | 'hold_place' | 'override_pick';

export type ShapeId =
  | '1x2'
  | '2x1'
  | '2x2'
  | '1x3'
  | '3x1'
  | 'L3_0'
  | 'L3_90'
  | 'L3_180'
  | 'L3_270'
  | 'L4_0'
  | 'L4_90'
  | 'L4_180'
  | 'L4_270'
  | 'T4_UP'
  | 'T4_DOWN'
  | 'T4_LEFT'
  | 'T4_RIGHT';

export type BlockColorKey =
  | 'coral'
  | 'cyan'
  | 'amber'
  | 'emerald'
  | 'violet'
  | 'cobalt'
  | 'tangerine'
  | 'rose'
  | 'lime';

export interface CellOffset {
  readonly dx: number;
  readonly dy: number;
}

export interface GridCoord {
  x: number;
  y: number;
}

export interface PolyominoShape {
  readonly id: ShapeId;
  readonly cells: ReadonlyArray<CellOffset>;
  readonly width: number;
  readonly height: number;
  readonly category: 'bar' | 'square' | 'L' | 'T';
}

export type AxisLock = 'horizontal' | 'vertical';

export type MechanicTag =
  | 'queue'
  | 'target'
  | 'rail'
  | 'plate'
  | 'pillar'
  | 'counter'
  | 'ice';

export interface TargetCell {
  row: number;
  col: number;
  color: BlockColorKey;
}

export interface PressurePlate {
  id: string;
  row: number;
  col: number;
  linkedGateId: string;
  accentColor: BlockColorKey;
}

export interface Pillar {
  row: number;
  col: number;
}

export type ActiveHint =
  | {
      kind: 'pull';
      gateId: string;
    }
  | {
      kind: 'slide';
      pieceId: string;
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
    };

export interface PlacedPiece {
  id: string;
  shapeId: ShapeId;
  colorKey: BlockColorKey;
  x: number;
  y: number;
  axisLock?: AxisLock;
  iceCount?: number;
}

export interface GateBlockSpec {
  id: string;
  shapeId: ShapeId;
  colorKey: BlockColorKey;
  axisLock?: AxisLock;
  iceCount?: number;
}

export interface GateState {
  id: string;
  wall: Wall;
  spanStart: number;
  spanLength: number;
  queue: GateBlockSpec[];
  lockedByPlateId?: string;
  counterLock?: number;
}

export type SolutionStep =
  | {
      kind: 'pull';
      gateId: string;
      blockId: string;
    }
  | {
      kind: 'slide';
      pieceId: string;
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
    };

export interface LevelMeta {
  id: number;
  name: string;
  gridSize: 3 | 4 | 5 | 6 | 7 | 8;
  mode: RuleMode;
  difficulty: DifficultyTier;
  coinReward: number;
  mechanics: MechanicTag[];
}

export interface LevelConfig {
  id: number;
  name: string;
  gridSize: 3 | 4 | 5 | 6 | 7 | 8;
  mode: RuleMode;
  difficulty: DifficultyTier;
  coinReward: number;
  moveLimit?: number;
  gates: GateState[];
  targetCells?: TargetCell[];
  pressurePlates?: PressurePlate[];
  pillars?: Pillar[];
  mechanicBanner?: string;
  mechanics?: MechanicTag[];
  minRequiredSlides: number;
  optimalMoves: number;
  hint?: string;
  solutionSteps?: SolutionStep[];
}

export interface UndoSnapshot {
  placedPieces: PlacedPiece[];
  gates: GateState[];
  heldPiece: PlacedPiece | null;
  movesUsed: number;
  lastAction: 'pull' | 'slide' | 'hold' | 'unhold' | 'override';
}

export type GameStatus = 'playing' | 'won' | 'lost_moves';

export interface DeadlockResult {
  isDeadlocked: boolean;
  statesExplored: number;
}

export interface LevelBestRecord {
  completed: boolean;
  stars?: 1 | 2 | 3;
  bestMoves?: number;
}

export interface SavedProgress {
  lastLevelId: number;
  unlockedCampaignLevel?: number;
  muted: boolean;
  levels: Record<number, LevelBestRecord>;
}

export interface WinRewardSummary {
  baseCoins: number;
  starBonusCoins: number;
  totalCoins: number;
  gemsEarned: number;
  newStars: number;
  isReplay: boolean;
  boosterEarned?: BoosterType;
}

export type HintMessageKey = 'hint.undoFirst' | 'hint.noHoldSpace' | 'hint.placeHeldFirst';

export interface GameState {
  level: LevelConfig;
  placedPieces: PlacedPiece[];
  gates: GateState[];
  heldPiece: PlacedPiece | null;
  boosterMode: BoosterMode;
  undoStack: UndoSnapshot[];
  movesUsed: number;
  undosUsed: number;
  effectiveMoveLimit?: number;
  streakBonusKey: 'topbar.streakBonus' | null;
  streakBonusExtraMoves: number;
  activeHint: ActiveHint | null;
  hintMessage: HintMessageKey | null;
  status: GameStatus;
  lastWonStars: 1 | 2 | 3;
  lastWinReward: WinRewardSummary | null;
  isDeadlocked: boolean;
  winWaveActive: boolean;
  targetMismatchCells: TargetCell[];
  targetMismatchNonce: number;
  muted: boolean;
  progress: SavedProgress;
}

export interface GateFootprint {
  entryPos: GridCoord;
  pieceCells: GridCoord[];
  sweptCells: GridCoord[];
}

export interface GateEntryCheck {
  canEnter: boolean;
  blockingPieceIds: string[];
  lockedByPlateId?: string;
  lockedByCounter?: number;
  entryPos: GridCoord;
  footprintCells: GridCoord[];
  sweptCells: GridCoord[];
}

export interface ContinuousDragResult {
  fx: number;
  fy: number;
  hitObstacleX: boolean;
  hitObstacleY: boolean;
  axisBlocked?: AxisLock;
  iceBlocked?: boolean;
}
