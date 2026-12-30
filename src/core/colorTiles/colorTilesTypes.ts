export type TileDirection = 'up' | 'down' | 'left' | 'right';

export type TileColorId = 1 | 2 | 3 | 4 | 5 | 6;

export type ColorTilesTier =
  | 'warmup'
  | 'classic'
  | 'tactical'
  | 'expert'
  | 'master'
  | 'legend';

export const EMPTY_CELL = 0;
export const OBSTACLE_CELL = -1;
/** Grid values `11..16` represent anchored/locked color tiles of colors `1..6`. */
export const LOCKED_TILE_OFFSET = 10;
export const COLOR_TILES_EXTRA_MOVES_COST = 50;

export interface ColorTile {
  id: string;
  color: TileColorId;
  row: number;
  col: number;
  locked?: boolean;
}

export interface ColorTilesLevel {
  id: number;
  size: 3 | 4 | 5 | 6 | 7;
  grid: Int8Array;
  moveBudget: number;
  optimalSteps: number;
  tier: ColorTilesTier;
  stage: number;
  stageIndex: number;
  isBoss: boolean;
}

export {
  COLOR_TILES_STAGES_COUNT,
  COLOR_TILES_STAGE_SIZE,
  COLOR_TILES_STORAGE_KEY,
  COLOR_TILES_TOTAL_LEVELS,
  DEFAULT_COLOR_TILES_PROGRESS,
  PRISM_MAX_LIVES,
  PRISM_REVIVE_GEM_COST,
  PRISM_STAGE_CHEST_MAX_STARS,
  PRISM_STAGE_CHEST_MID_STARS,
  claimStageStarChest,
  computeUnlockedColorTilesLevel,
  consumePrismLife,
  getStageChestReward,
  getStageForLevel,
  getStageRange,
  getStageStars,
  getTotalColorTilesStars,
  grantPrismLife,
  loadColorTilesProgress,
  markColorTilesLevelCompleted,
  resetActiveStageRun,
  saveColorTilesProgress,
  setActivePrismStageAndLevel,
  type ColorTilesProgress,
  type PrismChestBoosterType,
  type StageChestReward,
} from './colorTilesProgress';
