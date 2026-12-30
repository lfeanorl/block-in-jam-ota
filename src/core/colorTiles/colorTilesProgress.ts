import { notifyLocalSaveWrite } from '../../services/persistenceService';

export const COLOR_TILES_TOTAL_LEVELS = 300;
export const COLOR_TILES_STAGES_COUNT = 30;
export const COLOR_TILES_STAGE_SIZE = 10;
export const PRISM_MAX_LIVES = 3;
export const PRISM_REVIVE_GEM_COST = 15;
export const PRISM_STAGE_CHEST_MID_STARS = 20;
export const PRISM_STAGE_CHEST_MAX_STARS = 30;
export const COLOR_TILES_STORAGE_KEY = 'block_in_jam_color_tiles_v1';

export type PrismChestBoosterType = 'ctExtraMoves' | 'ctSwap' | 'ctColorMagnet' | 'undo' | 'hint';

export interface StageChestReward {
  coins: number;
  gems: number;
  booster: PrismChestBoosterType;
  boosterCount: number;
}

export interface ColorTilesProgress {
  currentLevel: number;
  unlockedColorTilesLevel?: number;
  completedLevels: number[];
  starsByLevel: Record<number, 1 | 2 | 3>;
  prismLives: number;
  unlockedStage: number;
  activeStage: number;
  claimedStageChests: string[];
}

export const DEFAULT_COLOR_TILES_PROGRESS: ColorTilesProgress = {
  currentLevel: 1,
  unlockedColorTilesLevel: 1,
  completedLevels: [],
  starsByLevel: {},
  prismLives: PRISM_MAX_LIVES,
  unlockedStage: 1,
  activeStage: 1,
  claimedStageChests: [],
};

function clampInt(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.floor(val)));
}

export function getStageForLevel(levelId: number): number {
  const safe = clampInt(levelId, 1, COLOR_TILES_TOTAL_LEVELS);
  return Math.ceil(safe / COLOR_TILES_STAGE_SIZE);
}

export function getStageRange(stage: number): { start: number; end: number } {
  const safe = clampInt(stage, 1, COLOR_TILES_STAGES_COUNT);
  const start = (safe - 1) * COLOR_TILES_STAGE_SIZE + 1;
  return { start, end: start + COLOR_TILES_STAGE_SIZE - 1 };
}

export function getStageStars(progress: ColorTilesProgress, stage: number): number {
  const { start, end } = getStageRange(stage);
  let total = 0;
  for (let id = start; id <= end; id++) {
    const s = progress.starsByLevel?.[id];
    if (s === 1 || s === 2 || s === 3) total += s;
  }
  return total;
}

export function getTotalColorTilesStars(progress: ColorTilesProgress): number {
  let total = 0;
  const map = progress.starsByLevel ?? {};
  for (const k of Object.keys(map)) {
    const id = Number(k);
    if (!Number.isFinite(id) || id < 1 || id > COLOR_TILES_TOTAL_LEVELS) continue;
    const s = map[id];
    if (s === 1 || s === 2 || s === 3) total += s;
  }
  return total;
}

export function getStageChestReward(stage: number, milestone: 20 | 30): StageChestReward {
  const safe = clampInt(stage, 1, COLOR_TILES_STAGES_COUNT);
  if (milestone === 20) {
    const booster: PrismChestBoosterType =
      safe % 3 === 1 ? 'ctExtraMoves' : safe % 3 === 2 ? 'ctSwap' : 'ctColorMagnet';
    return { coins: 100, gems: 0, booster, boosterCount: 1 };
  }
  const booster: PrismChestBoosterType =
    safe % 3 === 1 ? 'undo' : safe % 3 === 2 ? 'hint' : 'ctColorMagnet';
  return { coins: 150, gems: 10, booster, boosterCount: 1 };
}

/**
 * Computes highest sequentially unlocked Prism Shift level (1..300).
 */
export function computeUnlockedColorTilesLevel(progress: ColorTilesProgress): number {
  const maxCompleted =
    progress.completedLevels.length > 0 ? Math.max(...progress.completedLevels) : 0;
  const derived = Math.min(COLOR_TILES_TOTAL_LEVELS, maxCompleted + 1);
  const stored =
    typeof progress.unlockedColorTilesLevel === 'number' &&
    Number.isFinite(progress.unlockedColorTilesLevel)
      ? clampInt(progress.unlockedColorTilesLevel, 1, COLOR_TILES_TOTAL_LEVELS)
      : 1;
  return Math.max(1, stored, derived);
}

function makeFreshProgress(): ColorTilesProgress {
  return {
    currentLevel: 1,
    unlockedColorTilesLevel: 1,
    completedLevels: [],
    starsByLevel: {},
    prismLives: PRISM_MAX_LIVES,
    unlockedStage: 1,
    activeStage: 1,
    claimedStageChests: [],
  };
}

export function loadColorTilesProgress(): ColorTilesProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return makeFreshProgress();
    }
    const raw = window.localStorage.getItem(COLOR_TILES_STORAGE_KEY);
    if (!raw) return makeFreshProgress();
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

    const starsByLevel: Record<number, 1 | 2 | 3> = {};
    if (parsed.starsByLevel && typeof parsed.starsByLevel === 'object') {
      for (const [k, v] of Object.entries(parsed.starsByLevel)) {
        const id = Math.floor(Number(k));
        const st = Math.floor(Number(v));
        if (id >= 1 && id <= COLOR_TILES_TOTAL_LEVELS && (st === 1 || st === 2 || st === 3)) {
          starsByLevel[id] = st;
        }
      }
    }
    // Additive migration: legacy completed levels without star records start with 2★
    for (const id of completed) {
      if (!starsByLevel[id]) starsByLevel[id] = 2;
    }

    const baseUnlocked =
      typeof parsed.unlockedColorTilesLevel === 'number' &&
      Number.isFinite(parsed.unlockedColorTilesLevel)
        ? clampInt(parsed.unlockedColorTilesLevel, 1, COLOR_TILES_TOTAL_LEVELS)
        : undefined;

    const rawCurrent =
      typeof parsed.currentLevel === 'number' && Number.isFinite(parsed.currentLevel)
        ? clampInt(parsed.currentLevel, 1, COLOR_TILES_TOTAL_LEVELS)
        : 1;

    const maxCompleted = completed.length > 0 ? completed[completed.length - 1] : 0;
    const unlocked = Math.min(
      COLOR_TILES_TOTAL_LEVELS,
      Math.max(1, baseUnlocked ?? 1, maxCompleted + 1)
    );
    const currentLevel = Math.min(unlocked, rawCurrent);

    const storedUnlockedStage =
      typeof parsed.unlockedStage === 'number' && Number.isFinite(parsed.unlockedStage)
        ? clampInt(parsed.unlockedStage, 1, COLOR_TILES_STAGES_COUNT)
        : 1;
    const unlockedStage = clampInt(
      Math.max(storedUnlockedStage, getStageForLevel(unlocked)),
      1,
      COLOR_TILES_STAGES_COUNT
    );

    const storedActiveStage =
      typeof parsed.activeStage === 'number' && Number.isFinite(parsed.activeStage)
        ? clampInt(parsed.activeStage, 1, unlockedStage)
        : getStageForLevel(currentLevel);

    const prismLives =
      typeof parsed.prismLives === 'number' && Number.isFinite(parsed.prismLives)
        ? clampInt(parsed.prismLives, 0, PRISM_MAX_LIVES)
        : PRISM_MAX_LIVES;

    const claimedStageChests = Array.isArray(parsed.claimedStageChests)
      ? Array.from(
          new Set(
            parsed.claimedStageChests.filter(
              (s): s is string => typeof s === 'string' && /^\d+_(20|30)$/.test(s)
            )
          )
        )
      : [];

    return {
      currentLevel,
      unlockedColorTilesLevel: unlocked,
      completedLevels: completed,
      starsByLevel,
      prismLives,
      unlockedStage,
      activeStage: clampInt(storedActiveStage, 1, unlockedStage),
      claimedStageChests,
    };
  } catch {
    return makeFreshProgress();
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

export function markColorTilesLevelCompleted(
  levelId: number,
  stars: 1 | 2 | 3 = 2
): {
  next: ColorTilesProgress;
  isFirstClear: boolean;
  coinReward: number;
  gemReward: number;
  earnedStars: 1 | 2 | 3;
  bestStars: 1 | 2 | 3;
  isStageFinale: boolean;
  unlockedNewStage: boolean;
} {
  const prev = loadColorTilesProgress();
  const safeId = clampInt(levelId, 1, COLOR_TILES_TOTAL_LEVELS);
  const stage = getStageForLevel(safeId);
  const isStageFinale = safeId % COLOR_TILES_STAGE_SIZE === 0;
  const isFirstClear = !prev.completedLevels.includes(safeId);

  const completedLevels = isFirstClear
    ? [...prev.completedLevels, safeId].sort((a, b) => a - b)
    : prev.completedLevels;

  const earnedStars: 1 | 2 | 3 = stars === 3 ? 3 : stars === 2 ? 2 : 1;
  const prevStars = prev.starsByLevel[safeId] ?? 0;
  const bestStars = Math.max(prevStars, earnedStars) as 1 | 2 | 3;
  const starsByLevel: Record<number, 1 | 2 | 3> = {
    ...prev.starsByLevel,
    [safeId]: bestStars,
  };

  const prevUnlocked = computeUnlockedColorTilesLevel(prev);
  const nextUnlocked = Math.min(COLOR_TILES_TOTAL_LEVELS, Math.max(prevUnlocked, safeId + 1));

  const nextStageIfFinale = Math.min(COLOR_TILES_STAGES_COUNT, stage + 1);
  const targetUnlockedStage = isStageFinale
    ? Math.max(prev.unlockedStage, nextStageIfFinale)
    : Math.max(prev.unlockedStage, getStageForLevel(nextUnlocked));
  const unlockedNewStage = isStageFinale && targetUnlockedStage > prev.unlockedStage;

  const nextCurrent = isStageFinale && safeId < COLOR_TILES_TOTAL_LEVELS ? safeId + 1 : nextUnlocked;
  const nextActiveStage = isStageFinale && safeId < COLOR_TILES_TOTAL_LEVELS
    ? nextStageIfFinale
    : Math.max(prev.activeStage, stage);

  const next: ColorTilesProgress = {
    ...prev,
    currentLevel: clampInt(nextCurrent, 1, COLOR_TILES_TOTAL_LEVELS),
    unlockedColorTilesLevel: nextUnlocked,
    completedLevels,
    starsByLevel,
    prismLives: isStageFinale ? PRISM_MAX_LIVES : prev.prismLives,
    unlockedStage: clampInt(targetUnlockedStage, 1, COLOR_TILES_STAGES_COUNT),
    activeStage: clampInt(nextActiveStage, 1, clampInt(targetUnlockedStage, 1, COLOR_TILES_STAGES_COUNT)),
  };
  saveColorTilesProgress(next);

  const coinReward = isFirstClear ? (isStageFinale ? 40 : 20) : 5;
  const gemReward = isFirstClear && isStageFinale ? 3 : 0;
  return {
    next,
    isFirstClear,
    coinReward,
    gemReward,
    earnedStars,
    bestStars,
    isStageFinale,
    unlockedNewStage,
  };
}

export function consumePrismLife(): { next: ColorTilesProgress; livesLeft: number } {
  const prev = loadColorTilesProgress();
  const livesLeft = Math.max(0, prev.prismLives - 1);
  const next: ColorTilesProgress = { ...prev, prismLives: livesLeft };
  saveColorTilesProgress(next);
  return { next, livesLeft };
}

export function grantPrismLife(amount = 1): ColorTilesProgress {
  const prev = loadColorTilesProgress();
  const safeAdd = Math.max(1, Math.floor(amount));
  const next: ColorTilesProgress = {
    ...prev,
    prismLives: Math.min(PRISM_MAX_LIVES, prev.prismLives + safeAdd),
  };
  saveColorTilesProgress(next);
  return next;
}

export function resetActiveStageRun(stage?: number): {
  next: ColorTilesProgress;
  resetToLevel: number;
} {
  const prev = loadColorTilesProgress();
  const targetStage = clampInt(stage ?? prev.activeStage, 1, prev.unlockedStage);
  const { start: stageStart } = getStageRange(targetStage);
  const nextUnlocked =
    targetStage === prev.unlockedStage
      ? stageStart
      : computeUnlockedColorTilesLevel(prev);
  const next: ColorTilesProgress = {
    ...prev,
    currentLevel: stageStart,
    unlockedColorTilesLevel: nextUnlocked,
    activeStage: targetStage,
    prismLives: PRISM_MAX_LIVES,
  };
  saveColorTilesProgress(next);
  return { next, resetToLevel: stageStart };
}

export function setActivePrismStageAndLevel(levelId: number): ColorTilesProgress {
  const prev = loadColorTilesProgress();
  const unlocked = computeUnlockedColorTilesLevel(prev);
  const safeId = clampInt(levelId, 1, Math.max(unlocked, prev.unlockedStage * COLOR_TILES_STAGE_SIZE));
  const targetStage = getStageForLevel(safeId);
  const switchingStage = targetStage !== prev.activeStage && prev.prismLives > 0;
  const next: ColorTilesProgress = {
    ...prev,
    currentLevel: safeId,
    activeStage: targetStage,
    prismLives: switchingStage ? PRISM_MAX_LIVES : prev.prismLives,
  };
  saveColorTilesProgress(next);
  return next;
}

export function claimStageStarChest(
  stage: number,
  milestone: 20 | 30
): { next: ColorTilesProgress; reward: StageChestReward } | null {
  const prev = loadColorTilesProgress();
  const safeStage = clampInt(stage, 1, COLOR_TILES_STAGES_COUNT);
  const key = `${safeStage}_${milestone}`;
  if (prev.claimedStageChests.includes(key)) return null;
  if (getStageStars(prev, safeStage) < milestone) return null;

  const reward = getStageChestReward(safeStage, milestone);
  const next: ColorTilesProgress = {
    ...prev,
    claimedStageChests: [...prev.claimedStageChests, key],
  };
  saveColorTilesProgress(next);
  return { next, reward };
}
