import {
  COLOR_TILES_STAGE_SIZE,
  EMPTY_CELL,
  LOCKED_TILE_OFFSET,
  OBSTACLE_CELL,
  type ColorTilesLevel,
  type ColorTilesTier,
} from './colorTilesTypes';
import { RAW_COLOR_TILES_LEVELS } from './colorTilesLevelsData';

const levelCache = new Map<number, ColorTilesLevel>();

function getTier(id: number): ColorTilesTier {
  if (id <= 30) return 'warmup';
  if (id <= 70) return 'classic';
  if (id <= 120) return 'tactical';
  if (id <= 180) return 'expert';
  if (id <= 240) return 'master';
  return 'legend';
}

export function getColorTilesLevel(id: number): ColorTilesLevel {
  const safeId = Math.max(1, Math.min(RAW_COLOR_TILES_LEVELS.length, Math.floor(id)));
  const cached = levelCache.get(safeId);
  if (cached) return cached;

  const [size, compact, moveBudget, optimalSteps] = RAW_COLOR_TILES_LEVELS[safeId - 1];
  const rows = compact.split('/');
  const grid = new Int8Array(size * size);
  for (let r = 0; r < size; r++) {
    const rowStr = rows[r] ?? '';
    for (let c = 0; c < size; c++) {
      const ch = rowStr[c];
      if (ch === 'X') grid[r * size + c] = OBSTACLE_CELL;
      else if (ch >= '1' && ch <= '6') grid[r * size + c] = Number(ch);
      else if (ch >= 'A' && ch <= 'F') {
        grid[r * size + c] = LOCKED_TILE_OFFSET + (ch.charCodeAt(0) - 64);
      } else {
        grid[r * size + c] = EMPTY_CELL;
      }
    }
  }

  const stage = Math.ceil(safeId / COLOR_TILES_STAGE_SIZE);
  const stageIndex = ((safeId - 1) % COLOR_TILES_STAGE_SIZE) + 1;
  const level: ColorTilesLevel = {
    id: safeId,
    size,
    grid,
    moveBudget,
    optimalSteps,
    tier: getTier(safeId),
    stage,
    stageIndex,
    isBoss: safeId % COLOR_TILES_STAGE_SIZE === 0,
  };
  levelCache.set(safeId, level);
  return level;
}

export function getAllColorTilesLevels(): ColorTilesLevel[] {
  return RAW_COLOR_TILES_LEVELS.map((_, i) => getColorTilesLevel(i + 1));
}
