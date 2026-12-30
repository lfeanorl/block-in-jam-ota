import type {
  BoosterMode,
  GameState,
  GateState,
  LevelConfig,
  PlacedPiece,
  SavedProgress,
  UndoSnapshot,
  WinRewardSummary,
} from './types';
import {
  buildOccupancyGrid,
  canPlaceAtInt,
  checkTargetCells,
  detectDeadlock,
  findValidDropPositions,
  getShape,
  isGridFull,
} from './GridEngine';
import {
  cloneGates,
  clonePieces,
  commitGateEntry,
  getPlateActivationMap,
} from './GateSystem';
import { TOTAL_LEVELS, computeNextHint, getLevelById } from './LevelGenerator';
import { economyStore, getStreakBonus, type EconomyStore } from './EconomyStore';
import { notifyLocalSaveWrite, wipeAllSavedData } from '../services/persistenceService';
import { achievementStore } from './progression/achievements';
import { dailyMissionStore } from './progression/dailyMissions';

const STORAGE_KEY = 'pack_in_progress_v1';

export const TOTAL_CAMPAIGN_LEVELS = TOTAL_LEVELS;
export const MAX_UNDO_STACK_SIZE = 50;

const DEFAULT_PROGRESS: SavedProgress = {
  lastLevelId: 1,
  unlockedCampaignLevel: 1,
  muted: false,
  levels: {},
};

/**
 * Computes the highest sequentially unlocked campaign level (1..TOTAL_CAMPAIGN_LEVELS).
 * Derived additively from `max(stored, maxCompleted + 1)` so existing saves stay intact.
 */
export function computeUnlockedCampaignLevel(progress: SavedProgress): number {
  let maxCompleted = 0;
  for (const [idStr, rec] of Object.entries(progress.levels ?? {})) {
    if (rec?.completed) {
      const id = Number(idStr);
      if (Number.isFinite(id) && id > maxCompleted) maxCompleted = Math.floor(id);
    }
  }
  const derived = Math.min(TOTAL_CAMPAIGN_LEVELS, maxCompleted + 1);
  const stored =
    typeof progress.unlockedCampaignLevel === 'number' && Number.isFinite(progress.unlockedCampaignLevel)
      ? Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(progress.unlockedCampaignLevel)))
      : 1;
  return Math.max(1, stored, derived);
}

export function loadProgress(): SavedProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_PROGRESS, levels: {} };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, levels: {} };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const base: SavedProgress = {
      lastLevelId: typeof parsed.lastLevelId === 'number' ? parsed.lastLevelId : 1,
      unlockedCampaignLevel:
        typeof parsed.unlockedCampaignLevel === 'number' ? parsed.unlockedCampaignLevel : undefined,
      muted: Boolean(parsed.muted),
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
    };
    return {
      ...base,
      unlockedCampaignLevel: computeUnlockedCampaignLevel(base),
    };
  } catch {
    return { ...DEFAULT_PROGRESS, levels: {} };
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    notifyLocalSaveWrite();
  } catch {
    // Ignore storage errors
  }
}

export interface PullActionResult {
  ok: boolean;
  spawnedPieceId: string | null;
  blockingPieceIds: string[];
  lockedByPlateId?: string;
  lockedByCounter?: number;
  plateActivated?: boolean;
  unlockedGateIds?: string[];
  thawedPieceIds?: string[];
  won: boolean;
}

export interface SlideActionResult {
  ok: boolean;
  moved: boolean;
  plateActivated?: boolean;
  thawedPieceIds?: string[];
  won: boolean;
}

export function calculateStars(
  level: LevelConfig,
  movesUsed: number,
  undosUsed: number,
  effectiveMoveLimit?: number
): 1 | 2 | 3 {
  let score = 3;
  if (undosUsed >= 1) score -= 1;
  const limit = effectiveMoveLimit ?? level.moveLimit ?? level.optimalMoves + 4;
  if (movesUsed > Math.floor(limit * 0.92)) score -= 1;
  if (score >= 3) return 3;
  if (score === 2) return 2;
  return 1;
}

export function getBoardFillPercent(state: GameState): number {
  const total = state.level.gridSize * state.level.gridSize;
  if (total <= 0) return 0;
  let filled = state.level.pillars?.length ?? 0;
  for (const p of state.placedPieces) {
    filled += getShape(p.shapeId).cells.length;
  }
  return Math.min(100, Math.round((filled / total) * 100));
}

export type GameStateListener = (state: GameState) => void;

export class GameController {
  private state: GameState;
  private listeners = new Set<GameStateListener>();
  private readonly economy: EconomyStore;

  constructor(
    initialLevel?: LevelConfig,
    economy: EconomyStore = economyStore
  ) {
    this.economy = economy;
    const progress = loadProgress();
    const level = initialLevel ?? getLevelById(progress.lastLevelId);
    this.state = this.createInitialState(level, progress);
  }

  private createInitialState(level: LevelConfig, progress: SavedProgress): GameState {
    const streakBonus = getStreakBonus(this.economy.getState().streak);
    const effectiveMoveLimit =
      (level.moveLimit ?? level.optimalMoves + 4) + streakBonus.extraMoves;

    return {
      level,
      placedPieces: [],
      gates: cloneGates(level.gates),
      heldPiece: null,
      boosterMode: 'none',
      undoStack: [],
      movesUsed: 0,
      undosUsed: 0,
      effectiveMoveLimit,
      streakBonusKey: streakBonus.labelKey,
      streakBonusExtraMoves: streakBonus.extraMoves,
      activeHint: null,
      hintMessage: null,
      status: 'playing',
      lastWonStars: 1,
      lastWinReward: null,
      isDeadlocked: false,
      winWaveActive: false,
      targetMismatchCells: [],
      targetMismatchNonce: 0,
      muted: progress.muted,
      progress,
    };
  }

  getState(): GameState {
    return this.state;
  }

  subscribe(listener: GameStateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private computeDeadlocked(
    placedPieces: ReadonlyArray<PlacedPiece>,
    gates: ReadonlyArray<GateState>,
    heldPiece: PlacedPiece | null
  ): boolean {
    if (heldPiece !== null) return false;
    const allEmpty = gates.every((g) => g.queue.length === 0);
    if (allEmpty && placedPieces.length === 0) return false;
    const { gridSize, pillars, pressurePlates, targetCells } = this.state.level;
    return detectDeadlock(
      gridSize,
      placedPieces,
      gates,
      800,
      pillars,
      pressurePlates,
      targetCells
    ).isDeadlocked;
  }

  private evaluatePostMove(nextState: GameState): GameState {
    if (nextState.status !== 'playing') {
      return {
        ...nextState,
        isDeadlocked: false,
      };
    }
    const { gridSize, pillars, targetCells } = nextState.level;
    const allEmpty = nextState.gates.every((g) => g.queue.length === 0);
    const noHeld = nextState.heldPiece === null;
    if (allEmpty && noHeld && nextState.placedPieces.length === 0) {
      return {
        ...nextState,
        isDeadlocked: false,
      };
    }
    const full = isGridFull(gridSize, nextState.placedPieces, pillars);

    if (allEmpty && noHeld && full) {
      const targetCheck = checkTargetCells(nextState.placedPieces, targetCells);
      if (targetCheck.allMatched) {
        const isDailyLevel = nextState.level.id > TOTAL_CAMPAIGN_LEVELS;
        const earnedStars = calculateStars(
          nextState.level,
          nextState.movesUsed,
          nextState.undosUsed,
          nextState.effectiveMoveLimit
        );
        const prevBest = isDailyLevel
          ? undefined
          : nextState.progress.levels[nextState.level.id];
        const isReplay = Boolean(prevBest?.completed);
        const prevStars = prevBest?.stars ?? 0;
        const newStars = isDailyLevel ? 0 : Math.max(0, earnedStars - prevStars);

        // Calculate coins & gems per Phase 6A economy spec
        const baseCoins = isDailyLevel
          ? 0
          : isReplay
            ? 5
            : nextState.level.coinReward;
        const starBonusCoins = !isDailyLevel && !isReplay && earnedStars === 3 ? 15 : 0;
        const totalCoins = baseCoins + starBonusCoins;
        const gemsEarned =
          !isDailyLevel && !isReplay && nextState.level.difficulty === 'boss' ? 5 : 0;

        if (totalCoins > 0) this.economy.addCoins(totalCoins);
        if (gemsEarned > 0) this.economy.addGems(gemsEarned);
        if (newStars > 0) this.economy.addStarChestProgress(newStars);
        if (!isDailyLevel && !isReplay) this.economy.incrementStreak();

        const rewardSummary: WinRewardSummary = {
          baseCoins,
          starBonusCoins,
          totalCoins,
          gemsEarned,
          newStars,
          isReplay,
        };

        let updatedProgress = nextState.progress;
        if (!isDailyLevel) {
          const bestMoves =
            prevBest?.bestMoves !== undefined
              ? Math.min(prevBest.bestMoves, nextState.movesUsed)
              : nextState.movesUsed;
          const bestStars = Math.max(prevStars, earnedStars) as 1 | 2 | 3;

          const nextUnlocked = Math.min(
            TOTAL_CAMPAIGN_LEVELS,
            Math.max(computeUnlockedCampaignLevel(nextState.progress), nextState.level.id + 1)
          );
          updatedProgress = {
            ...nextState.progress,
            lastLevelId: Math.min(TOTAL_CAMPAIGN_LEVELS, nextState.level.id + 1),
            unlockedCampaignLevel: nextUnlocked,
            levels: {
              ...nextState.progress.levels,
              [nextState.level.id]: {
                completed: true,
                stars: bestStars,
                bestMoves,
              },
            },
          };
          saveProgress(updatedProgress);

          const completedCount = Object.values(updatedProgress.levels).filter(
            (r) => r?.completed
          ).length;
          this.economy.syncLevelsCompleted(completedCount);
          achievementStore.setStatMax('campaignCompleted', completedCount);
          if (nextState.undosUsed === 0) achievementStore.incrementStat('noUndoWins', 1);
          dailyMissionStore.recordEvent({ type: 'campaign_win', noUndo: nextState.undosUsed === 0 });
        }

        return {
          ...nextState,
          status: 'won',
          lastWonStars: earnedStars,
          lastWinReward: rewardSummary,
          boosterMode: 'none',
          isDeadlocked: false,
          winWaveActive: true,
          activeHint: null,
          hintMessage: null,
          targetMismatchCells: [],
          progress: updatedProgress,
        };
      }

      return {
        ...nextState,
        targetMismatchCells: targetCheck.mismatchedCells,
        targetMismatchNonce: nextState.targetMismatchNonce + 1,
        isDeadlocked: this.computeDeadlocked(
          nextState.placedPieces,
          nextState.gates,
          nextState.heldPiece
        ),
      };
    }

    if (
      nextState.effectiveMoveLimit !== undefined &&
      nextState.movesUsed >= nextState.effectiveMoveLimit
    ) {
      return {
        ...nextState,
        status: 'lost_moves',
        boosterMode: 'none',
        isDeadlocked: false,
      };
    }

    return {
      ...nextState,
      isDeadlocked: this.computeDeadlocked(
        nextState.placedPieces,
        nextState.gates,
        nextState.heldPiece
      ),
    };
  }

  private pushSnapshot(lastAction: UndoSnapshot['lastAction']): UndoSnapshot[] {
    const snap: UndoSnapshot = {
      placedPieces: clonePieces(this.state.placedPieces),
      gates: cloneGates(this.state.gates),
      heldPiece: this.state.heldPiece ? { ...this.state.heldPiece } : null,
      movesUsed: this.state.movesUsed,
      lastAction,
    };
    const next = [...this.state.undoStack, snap];
    return next.length > MAX_UNDO_STACK_SIZE
      ? next.slice(next.length - MAX_UNDO_STACK_SIZE)
      : next;
  }

  pullFromGate(gateId: string): PullActionResult {
    if (this.state.status !== 'playing') {
      return { ok: false, spawnedPieceId: null, blockingPieceIds: [], won: false };
    }

    const prevPlates = getPlateActivationMap(
      this.state.placedPieces,
      this.state.level.pressurePlates
    );

    const result = commitGateEntry(
      this.state.level.gridSize,
      this.state.gates,
      gateId,
      this.state.placedPieces,
      this.state.level.pillars,
      this.state.level.pressurePlates
    );

    if (!result.ok || !result.spawnedPiece) {
      return {
        ok: false,
        spawnedPieceId: null,
        blockingPieceIds: result.blockingPieceIds,
        lockedByPlateId: result.lockedByPlateId,
        lockedByCounter: result.lockedByCounter,
        won: false,
      };
    }

    const nextPlates = getPlateActivationMap(
      result.placedPieces,
      this.state.level.pressurePlates
    );
    const plateActivated = Object.keys(nextPlates).some(
      (id) => nextPlates[id] && !prevPlates[id]
    );

    let nextState: GameState = {
      ...this.state,
      placedPieces: result.placedPieces,
      gates: result.gates,
      undoStack: this.pushSnapshot('pull'),
      movesUsed: this.state.movesUsed + 1,
      activeHint: null,
      hintMessage: null,
      targetMismatchCells: [],
    };

    nextState = this.evaluatePostMove(nextState);
    this.state = nextState;
    achievementStore.incrementStat('totalMoves', 1);
    dailyMissionStore.recordEvent({ type: 'move', amount: 1 });
    this.emit();

    return {
      ok: true,
      spawnedPieceId: result.spawnedPiece.id,
      blockingPieceIds: [],
      plateActivated,
      unlockedGateIds: result.unlockedGateIds,
      thawedPieceIds: result.thawedPieceIds,
      won: nextState.status === 'won',
    };
  }

  commitSlide(pieceId: string, newX: number, newY: number): SlideActionResult {
    if (this.state.status !== 'playing') {
      return { ok: false, moved: false, won: false };
    }

    const piece = this.state.placedPieces.find((p) => p.id === pieceId);
    if (!piece) return { ok: false, moved: false, won: false };
    if ((piece.iceCount ?? 0) > 0) return { ok: false, moved: false, won: false };
    if (piece.x === newX && piece.y === newY) return { ok: true, moved: false, won: false };

    if (piece.axisLock === 'horizontal' && newY !== piece.y) {
      return { ok: false, moved: false, won: false };
    }
    if (piece.axisLock === 'vertical' && newX !== piece.x) {
      return { ok: false, moved: false, won: false };
    }

    const shape = getShape(piece.shapeId);
    const occupancy = buildOccupancyGrid(
      this.state.level.gridSize,
      this.state.placedPieces,
      piece.id,
      this.state.level.pillars
    );
    if (!canPlaceAtInt(this.state.level.gridSize, shape, newX, newY, occupancy)) {
      return { ok: false, moved: false, won: false };
    }

    const prevPlates = getPlateActivationMap(
      this.state.placedPieces,
      this.state.level.pressurePlates
    );

    // Move piece AND thaw iceCount by 1 on all OTHER frozen pieces
    const thawedPieceIds: string[] = [];
    const nextPlaced: PlacedPiece[] = this.state.placedPieces.map((p) => {
      if (p.id === pieceId) {
        return { ...p, x: newX, y: newY };
      }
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

    const nextPlates = getPlateActivationMap(
      nextPlaced,
      this.state.level.pressurePlates
    );
    const plateActivated = Object.keys(nextPlates).some(
      (id) => nextPlates[id] && !prevPlates[id]
    );

    let nextState: GameState = {
      ...this.state,
      placedPieces: nextPlaced,
      undoStack: this.pushSnapshot('slide'),
      movesUsed: this.state.movesUsed + 1,
      activeHint: null,
      hintMessage: null,
      targetMismatchCells: [],
    };

    nextState = this.evaluatePostMove(nextState);
    this.state = nextState;
    achievementStore.incrementStat('totalMoves', 1);
    dailyMissionStore.recordEvent({ type: 'move', amount: 1 });
    this.emit();

    return {
      ok: true,
      moved: true,
      plateActivated,
      thawedPieceIds,
      won: nextState.status === 'won',
    };
  }

  /**
   * BOOSTER 1: Undo (restores full snapshot including heldPiece, ice, counters, plates).
   */
  undo(): { performed: boolean; needsShop: boolean } {
    if (this.state.undoStack.length === 0 || this.state.status !== 'playing') {
      return { performed: false, needsShop: false };
    }

    if (!this.economy.consumeBooster('undo')) {
      return { performed: false, needsShop: true };
    }

    const nextUndoStack = this.state.undoStack.slice(0, -1);
    const last = this.state.undoStack[this.state.undoStack.length - 1];
    const restoredPieces = clonePieces(last.placedPieces);
    const restoredGates = cloneGates(last.gates);
    const restoredHeld = last.heldPiece ? { ...last.heldPiece } : null;

    this.state = {
      ...this.state,
      placedPieces: restoredPieces,
      gates: restoredGates,
      heldPiece: restoredHeld,
      boosterMode: restoredHeld ? 'hold_place' : 'none',
      undoStack: nextUndoStack,
      movesUsed: last.movesUsed,
      undosUsed: this.state.undosUsed + 1,
      activeHint: null,
      hintMessage: null,
      targetMismatchCells: [],
      status: 'playing',
      isDeadlocked: this.computeDeadlocked(restoredPieces, restoredGates, restoredHeld),
      winWaveActive: false,
    };
    this.emit();
    return { performed: true, needsShop: false };
  }

  setBoosterMode(mode: BoosterMode): void {
    this.state = {
      ...this.state,
      boosterMode: mode,
      activeHint: null,
      hintMessage: null,
    };
    this.emit();
  }

  cancelBoosterMode(): void {
    this.state = {
      ...this.state,
      boosterMode: this.state.heldPiece ? 'hold_place' : 'none',
      hintMessage: null,
    };
    this.emit();
  }

  /**
   * BOOSTER 2: Hold (Magnetic Spare Slot) — pick up a non-frozen board piece.
   */
  holdPickupPiece(pieceId: string): boolean {
    if (this.state.status !== 'playing' || this.state.heldPiece !== null) return false;
    const piece = this.state.placedPieces.find((p) => p.id === pieceId);
    if (!piece || (piece.iceCount ?? 0) > 0 || Boolean(piece.axisLock)) return false;
    if (!this.economy.consumeBooster('hold')) return false;

    const nextPlaced = this.state.placedPieces.filter((p) => p.id !== pieceId);
    this.state = {
      ...this.state,
      placedPieces: nextPlaced,
      heldPiece: { ...piece },
      boosterMode: 'none',
      undoStack: this.pushSnapshot('hold'),
      activeHint: null,
      hintMessage: null,
      isDeadlocked: false,
    };
    this.emit();
    return true;
  }

  /**
   * Places the held piece back into the grid (nearest valid position or first free fit).
   */
  holdDropPiece(preferX?: number, preferY?: number): boolean {
    const held = this.state.heldPiece;
    if (!held || this.state.status !== 'playing') return false;

    const rawValid = findValidDropPositions(
      this.state.level.gridSize,
      held.shapeId,
      this.state.placedPieces,
      this.state.level.pillars
    );
    const valid = held.axisLock === 'horizontal'
      ? rawValid.filter((pos) => pos.y === held.y)
      : held.axisLock === 'vertical'
        ? rawValid.filter((pos) => pos.x === held.x)
        : rawValid;
    if (valid.length === 0) {
      this.state = {
        ...this.state,
        hintMessage: 'hint.noHoldSpace',
      };
      this.emit();
      return false;
    }

    let target = valid[0];
    if (preferX !== undefined && preferY !== undefined) {
      valid.sort(
        (a, b) =>
          (a.x - preferX) ** 2 + (a.y - preferY) ** 2 -
          ((b.x - preferX) ** 2 + (b.y - preferY) ** 2)
      );
      target = valid[0];
    }

    const nextPlaced: PlacedPiece[] = [
      ...this.state.placedPieces,
      { ...held, x: target.x, y: target.y },
    ];

    let nextState: GameState = {
      ...this.state,
      placedPieces: nextPlaced,
      heldPiece: null,
      boosterMode: 'none',
      undoStack: this.pushSnapshot('unhold'),
      activeHint: null,
      hintMessage: null,
    };
    nextState = this.evaluatePostMove(nextState);
    this.state = nextState;
    this.emit();
    return true;
  }

  /**
   * BOOSTER 3: Override — permanently unlock a counter-locked or plate-locked gate.
   */
  applyOverrideToGate(gateId: string): boolean {
    if (this.state.status !== 'playing') return false;
    const gate = this.state.gates.find((g) => g.id === gateId);
    if (!gate) return false;
    const hasLock = (gate.counterLock ?? 0) > 0 || Boolean(gate.lockedByPlateId);
    if (!hasLock || gate.queue.length === 0) return false;
    if (!this.economy.consumeBooster('override')) return false;

    const nextGates = this.state.gates.map((g) => {
      if (g.id !== gateId) return { ...g, queue: [...g.queue] };
      const { counterLock: _c, lockedByPlateId: _p, ...rest } = g;
      return { ...rest, queue: [...g.queue] };
    });

    this.state = {
      ...this.state,
      gates: nextGates,
      boosterMode: 'none',
      undoStack: this.pushSnapshot('override'),
      activeHint: null,
      hintMessage: null,
      isDeadlocked: this.computeDeadlocked(
        this.state.placedPieces,
        nextGates,
        this.state.heldPiece
      ),
    };
    this.emit();
    return true;
  }

  /**
   * BOOSTER 3: Override — permanently remove rail axisLock OR shatter iceCount on a piece.
   */
  applyOverrideToPiece(pieceId: string): boolean {
    if (this.state.status !== 'playing') return false;
    const piece = this.state.placedPieces.find((p) => p.id === pieceId);
    if (!piece) return false;
    const hasLock = Boolean(piece.axisLock) || (piece.iceCount ?? 0) > 0;
    if (!hasLock) return false;
    if (!this.economy.consumeBooster('override')) return false;

    const nextPlaced = this.state.placedPieces.map((p) => {
      if (p.id !== pieceId) return p;
      const { axisLock: _a, iceCount: _i, ...rest } = p;
      return rest;
    });

    this.state = {
      ...this.state,
      placedPieces: nextPlaced,
      boosterMode: 'none',
      undoStack: this.pushSnapshot('override'),
      activeHint: null,
      hintMessage: null,
      isDeadlocked: this.computeDeadlocked(
        nextPlaced,
        this.state.gates,
        this.state.heldPiece
      ),
    };
    this.emit();
    return true;
  }

  /**
   * BOOSTER 4: Smart Hint — does NOT charge if player must Undo first.
   */
  requestHint(): { shown: boolean; needsUndo: boolean; needsShop: boolean } {
    if (this.state.status !== 'playing') {
      return { shown: false, needsUndo: false, needsShop: false };
    }
    if (this.state.heldPiece !== null) {
      this.state = {
        ...this.state,
        activeHint: null,
        hintMessage: 'hint.placeHeldFirst',
      };
      this.emit();
      return { shown: false, needsUndo: false, needsShop: false };
    }
    if (this.state.activeHint) {
      return { shown: true, needsUndo: false, needsShop: false };
    }
    if (this.economy.getState().boosters.hint <= 0) {
      return { shown: false, needsUndo: false, needsShop: true };
    }

    const res = computeNextHint(
      this.state.level,
      this.state.placedPieces,
      this.state.gates
    );
    if (res.needsUndo || !res.hint) {
      this.state = {
        ...this.state,
        activeHint: null,
        hintMessage: 'hint.undoFirst',
      };
      this.emit();
      return { shown: false, needsUndo: true, needsShop: false };
    }

    this.economy.consumeBooster('hint');
    this.state = {
      ...this.state,
      activeHint: res.hint,
      hintMessage: null,
    };
    this.emit();
    return { shown: true, needsUndo: false, needsShop: false };
  }

  /**
   * Fail Rescue: continue with +5 moves. Preserves Win Streak and Lives!
   */
  continueAfterFail(extraMoves = 5): void {
    if (this.state.status === 'lost_moves') {
      this.state = {
        ...this.state,
        effectiveMoveLimit: (this.state.effectiveMoveLimit ?? this.state.movesUsed) + extraMoves,
        status: 'playing',
        isDeadlocked: this.computeDeadlocked(
          this.state.placedPieces,
          this.state.gates,
          this.state.heldPiece
        ),
      };
      this.emit();
    }
  }

  selectLevel(levelId: number, bypassLock = false): boolean {
    const safeId = Math.floor(levelId);
    const maxAllowed = bypassLock
      ? TOTAL_CAMPAIGN_LEVELS
      : computeUnlockedCampaignLevel(this.state.progress);
    if (safeId < 1 || safeId > TOTAL_CAMPAIGN_LEVELS || safeId > maxAllowed) {
      return false;
    }
    const level = getLevelById(safeId);
    const updatedProgress: SavedProgress = {
      ...this.state.progress,
      lastLevelId: level.id,
      unlockedCampaignLevel: computeUnlockedCampaignLevel(this.state.progress),
    };
    saveProgress(updatedProgress);
    this.state = this.createInitialState(level, updatedProgress);
    this.emit();
    return true;
  }

  selectCustomLevel(level: LevelConfig): void {
    this.state = this.createInitialState(level, this.state.progress);
    this.emit();
  }

  restartLevel(): void {
    this.state = this.createInitialState(this.state.level, this.state.progress);
    this.emit();
  }

  resetProgress(options?: { wipeAll?: boolean }): void {
    if (options?.wipeAll) {
      void wipeAllSavedData();
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore
    }
    this.economy.resetEconomy();
    const freshProgress: SavedProgress = {
      lastLevelId: 1,
      unlockedCampaignLevel: 1,
      muted: this.state.muted,
      levels: {},
    };
    saveProgress(freshProgress);
    this.state = this.createInitialState(getLevelById(1), freshProgress);
    this.emit();
  }

  toggleMute(): boolean {
    const nextMuted = !this.state.muted;
    const updatedProgress: SavedProgress = {
      ...this.state.progress,
      muted: nextMuted,
    };
    saveProgress(updatedProgress);
    this.state = { ...this.state, muted: nextMuted, progress: updatedProgress };
    this.emit();
    return nextMuted;
  }

  reloadFromStorage(): void {
    const progress = loadProgress();
    this.state = {
      ...this.state,
      muted: progress.muted,
      progress,
    };
    this.emit();
  }
}
