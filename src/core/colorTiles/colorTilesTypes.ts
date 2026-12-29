import { notifyLocalSaveWrite } from '../../services/persistenceService';

export type TileDirection = 'up' | 'down' | 'left' | 'right';

export type TileColorId = 1 | 2 | 3 | 4 | 5 | 6;

export type ColorTilesTier = 'warmup' | 'classic' | 'tactical' | 'master';

export const EMPTY_CELL = 0;
export const OBSTACLE_CELL = -1;
export const COLOR_TILES_TOTAL_LEVELS = 100;
export const COLOR_TILES_STORAGE_KEY = 'block_in_jam_color_tiles_v1';
export const COLOR_TILES_EXTRA_MOVES_COST = 50;

export interface ColorTile {
  id: string;
  color: TileColorId;
  row: number;
  col: number;
}

export interface ColorTilesLevel {
  id: number;
  size: 3 | 4 | 5 | 6;
  grid: Int8Array;
  moveBudget: number;
  optimalSteps: number;
  tier: ColorTilesTier;
}

export interface ColorTilesProgress {
  currentLevel: number;
  unlockedColorTilesLevel?: number;
  completedLevels: number[];
}

export const DEFAULT_COLOR_TILES_PROGRESS: ColorTilesProgress = {
  currentLevel: 1,
  unlockedColorTilesLevel: 1,
  completedLevels: [],
};

/**
 * Computes highest sequentially unlocked Prism Shift level (1..100).
 * Derived additively from `max(stored, maxCompleted + 1)`.
 */
export function computeUnlockedColorTilesLevel(progress: ColorTilesProgress): number {
  const maxCompleted =
    progress.completedLevels.length > 0 ? Math.max(...progress.completedLevels) : 0;
  const derived = Math.min(COLOR_TILES_TOTAL_LEVELS, maxCompleted + 1);
  const stored =
    typeof progress.unlockedColorTilesLevel === 'number' &&
    Number.isFinite(progress.unlockedColorTilesLevel)
      ? Math.max(1, Math.min(COLOR_TILES_TOTAL_LEVELS, Math.floor(progress.unlockedColorTilesLevel)))
      : 1;
  return Math.max(1, stored, derived);
}

export function loadColorTilesProgress(): ColorTilesProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { currentLevel: 1, unlockedColorTilesLevel: 1, completedLevels: [] };
    }
    const raw = window.localStorage.getItem(COLOR_TILES_STORAGE_KEY);
    if (!raw) return { currentLevel: 1, unlockedColorTilesLevel: 1, completedLevels: [] };
    const parsed = JSON.parse(raw) as Partial<ColorTilesProgress>;
    const completed = Array.isArray(parsed.completedLevels)
      ? Array.from(
          new Set(
            parsed.completedLevels
              .map((n) => Math.floor(Number(n)))
              .filter((n) => n >= 1 && n <= COLOR_TILES_TOTAL_LEVELS)
          )
        ).sort((a, b) => a - b)
      : [];
    const base: ColorTilesProgress = {
      currentLevel:
        typeof parsed.currentLevel === 'number' && Number.isFinite(parsed.currentLevel)
          ? Math.max(1, Math.min(COLOR_TILES_TOTAL_LEVELS, Math.floor(parsed.currentLevel)))
          : 1,
      unlockedColorTilesLevel:
        typeof parsed.unlockedColorTilesLevel === 'number'
          ? parsed.unlockedColorTilesLevel
          : undefined,
      completedLevels: completed,
    };
    const unlocked = computeUnlockedColorTilesLevel(base);
    return {
      currentLevel: Math.min(unlocked, base.currentLevel),
      unlockedColorTilesLevel: unlocked,
      completedLevels: completed,
    };
  } catch {
    return { currentLevel: 1, unlockedColorTilesLevel: 1, completedLevels: [] };
  }
}

export function saveColorTilesProgress(progress: ColorTilesProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(COLOR_TILES_STORAGE_KEY, JSON.stringify(progress));
    notifyLocalSaveWrite();
  } catch {
    // Ignore storage quota errors
  }
}

export function markColorTilesLevelCompleted(levelId: number): {
  next: ColorTilesProgress;
  isFirstClear: boolean;
  coinReward: number;
} {
  const prev = loadColorTilesProgress();
  const safeId = Math.max(1, Math.min(COLOR_TILES_TOTAL_LEVELS, Math.floor(levelId)));
  const isFirstClear = !prev.completedLevels.includes(safeId);
  const completedLevels = isFirstClear
    ? [...prev.completedLevels, safeId].sort((a, b) => a - b)
    : prev.completedLevels;
  const nextUnlocked = Math.min(
    COLOR_TILES_TOTAL_LEVELS,
    Math.max(computeUnlockedColorTilesLevel(prev), safeId + 1)
  );
  const next: ColorTilesProgress = {
    currentLevel: nextUnlocked,
    unlockedColorTilesLevel: nextUnlocked,
    completedLevels,
  };
  saveColorTilesProgress(next);
  const coinReward = isFirstClear ? (safeId % 10 === 0 ? 35 : 20) : 5;
  return { next, isFirstClear, coinReward };
}
