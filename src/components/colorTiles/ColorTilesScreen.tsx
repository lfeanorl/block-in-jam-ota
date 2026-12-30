import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  COLOR_TILES_EXTRA_MOVES_COST,
  COLOR_TILES_TOTAL_LEVELS,
  PRISM_MAX_LIVES,
  PRISM_REVIVE_GEM_COST,
  claimStageStarChest,
  computeUnlockedColorTilesLevel,
  consumePrismLife,
  getStageForLevel,
  grantPrismLife,
  markColorTilesLevelCompleted,
  resetActiveStageRun,
  setActivePrismStageAndLevel,
  type ColorTilesProgress,
  type PrismChestBoosterType,
  type StageChestReward,
  type TileDirection,
} from '../../core/colorTiles/colorTilesTypes';
import {
  applyColorTilesColorMagnet,
  applyColorTilesExtraMoves,
  applyColorTilesSwap,
  applyColorTilesSwipe,
  calculateColorTilesStars,
  createColorTilesPlayState,
  tilesToGrid,
  undoColorTilesMove,
  type ColorTilesPlayState,
} from '../../core/colorTiles/colorTilesEngine';
import type { CoinShopItemId, ColorTilesBoosterType } from '../../core/EconomyStore';
import { getHintAnalysis } from '../../core/colorTiles/colorTilesSolver';
import { getColorTilesLevel } from '../../core/colorTiles/colorTilesLevels';
import { achievementStore } from '../../core/progression/achievements';
import { dailyMissionStore } from '../../core/progression/dailyMissions';
import { soundEngine } from '../../audio/SoundEngine';
import {
  clearBoardInteractions,
  markBoardInteractionEnd,
  markBoardInteractionStart,
} from '../../utils/backButtonGuard';
import { useI18n } from '../../i18n';
import {
  ColorTileGlyph,
  ObstacleTileCell,
  type TileLinkFlags,
} from './ColorTileCell';
import { TileClearBurst, TileClearPlusOne } from '../art/CeramicTileArt';
import { RecessedCellGrid, VaultFrameArt } from '../art/VaultFrameArt';
import { HeartIcon } from '../art/UiIllustrationKit';
import { ColorTilesMapModal } from './ColorTilesMapModal';
import { ColorTilesControls, type ActiveCtBooster } from './ColorTilesControls';
import {
  ColorTilesLostModal,
  ColorTilesOutOfLivesModal,
  ColorTilesResetConfirmModal,
  ColorTilesWinModal,
  type WinSummaryInfo,
} from './ColorTilesModals';
import {
  ColorTilesQuickBuyModal,
  type QuickBuyBoosterKey,
} from './ColorTilesQuickBuyModal';

interface ColorTilesScreenProps {
  theme: ThemeDefinition;
  coins: number;
  gems: number;
  boosters: {
    undo: number;
    hint: number;
    ctExtraMoves: number;
    ctSwap: number;
    ctColorMagnet: number;
  };
  progress: ColorTilesProgress;
  unlockAllLevels?: boolean;
  initialShowMap?: boolean;
  onProgressChange: (next: ColorTilesProgress) => void;
  onAddCoins: (amount: number) => void;
  onAddGems: (amount: number) => void;
  onSpendCoins: (amount: number) => boolean;
  onSpendGems: (amount: number) => boolean;
  onConsumeSharedBooster: (type: 'undo' | 'hint') => boolean;
  onConsumeCtBooster: (type: ColorTilesBoosterType) => boolean;
  onAddBooster: (type: PrismChestBoosterType, count: number) => void;
  onBuyShopItem: (itemId: CoinShopItemId, payWith?: 'coins' | 'gems') => boolean;
  onWatchAd: (placement: 'ad_ct_booster' | 'ad_ct_life') => Promise<boolean>;
  onOpenShop: () => void;
  onOpenShopForBooster: () => void;
  onHaptic: (pattern?: number | number[]) => void;
  onExit: () => void;
}

const ARROW_CHAR: Record<TileDirection, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

export function ColorTilesScreen({
  theme,
  coins,
  gems,
  boosters,
  progress,
  unlockAllLevels = false,
  initialShowMap = false,
  onProgressChange,
  onAddCoins,
  onAddGems,
  onSpendCoins,
  onSpendGems,
  onConsumeSharedBooster,
  onConsumeCtBooster,
  onAddBooster,
  onBuyShopItem,
  onWatchAd,
  onOpenShop,
  onOpenShopForBooster,
  onHaptic,
  onExit,
}: ColorTilesScreenProps) {
  const { t } = useI18n();
  const [state, setState] = useState<ColorTilesPlayState>(() =>
    createColorTilesPlayState(getColorTilesLevel(progress.currentLevel))
  );
  const [hintDir, setHintDir] = useState<TileDirection | null>(null);
  const [hintDeadEnd, setHintDeadEnd] = useState(false);
  const [showMap, setShowMap] = useState(initialShowMap);
  const [winSummary, setWinSummary] = useState<WinSummaryInfo | null>(null);
  const [quickBuyBooster, setQuickBuyBooster] = useState<QuickBuyBoosterKey | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showOutOfLives, setShowOutOfLives] = useState(() => progress.prismLives <= 0);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [bump, setBump] = useState<{ dir: TileDirection; nonce: number } | null>(null);
  const [activeBooster, setActiveBooster] = useState<ActiveCtBooster>(null);
  const [swapFirstTileId, setSwapFirstTileId] = useState<string | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const swipeRef = useRef<{ id: number; x: number; y: number; done: boolean } | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const isAnimatingRef = useRef(false);
  const queuedDirRef = useRef<TileDirection | null>(null);
  const animTimerRef = useRef<number | null>(null);
  const bumpTimerRef = useRef<number | null>(null);
  const winModalTimerRef = useRef<number | null>(null);

  const clearWinModalTimer = useCallback(() => {
    if (winModalTimerRef.current !== null) {
      window.clearTimeout(winModalTimerRef.current);
      winModalTimerRef.current = null;
    }
    setShowWinModal(false);
  }, []);

  const clearInputQueue = useCallback(() => {
    queuedDirRef.current = null;
    isAnimatingRef.current = false;
    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
      animTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearInputQueue();
      clearWinModalTimer();
      if (bumpTimerRef.current !== null) window.clearTimeout(bumpTimerRef.current);
    };
  }, [clearInputQueue, clearWinModalTimer]);

  const [container, setContainer] = useState({ w: 390, h: 640 });
  useLayoutEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const upd = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setContainer({ w: r.width, h: r.height });
    };
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(() => {
    const pad = 10;
    const maxSq = Math.min(Math.max(240, container.w - 56), Math.max(240, container.h - 40), 380);
    const cellSize = Math.floor((maxSq - pad * 2) / state.level.size);
    const gridPx = cellSize * state.level.size;
    const framePx = gridPx + pad * 2;
    return { cellSize, gridPx, framePx, pad };
  }, [container.w, container.h, state.level.size]);

  const unlockedLevel = unlockAllLevels
    ? COLOR_TILES_TOTAL_LEVELS
    : computeUnlockedColorTilesLevel(progress);

  const loadLevel = useCallback(
    (id: number, allowNextAfterWin = false, skipStageSync = false) => {
      const safeId = Math.max(1, Math.min(COLOR_TILES_TOTAL_LEVELS, Math.floor(id)));
      const maxAllowed = allowNextAfterWin
        ? Math.max(unlockedLevel, Math.min(COLOR_TILES_TOTAL_LEVELS, stateRef.current.level.id + 1))
        : unlockedLevel;
      if (safeId > maxAllowed) {
        soundEngine.playLockedShake();
        return;
      }
      if (!skipStageSync) {
        const synced = setActivePrismStageAndLevel(safeId);
        onProgressChange(synced);
        if (synced.prismLives <= 0) {
          setShowOutOfLives(true);
          return;
        }
      }
      clearInputQueue();
      clearWinModalTimer();
      setState(createColorTilesPlayState(getColorTilesLevel(safeId)));
      setHintDir(null);
      setHintDeadEnd(false);
      setStatusNotice(null);
      setWinSummary(null);
      setBump(null);
      setActiveBooster(null);
      setSwapFirstTileId(null);
      setShowResetConfirm(false);
    },
    [clearInputQueue, clearWinModalTimer, onProgressChange, unlockedLevel]
  );

  const completeWin = useCallback(
    (wonState: ColorTilesPlayState) => {
      clearInputQueue();
      clearWinModalTimer();
      setActiveBooster(null);
      setSwapFirstTileId(null);
      soundEngine.playLevelWin();
      const stars = calculateColorTilesStars(wonState.level, wonState.movesLeft);
      const done = markColorTilesLevelCompleted(wonState.level.id, stars);
      achievementStore.setStatMax('ctCompleted', done.next.completedLevels.length);
      dailyMissionStore.recordEvent({ type: 'ct_win' });
      onProgressChange(done.next);
      onAddCoins(done.coinReward);
      if (done.gemReward > 0) onAddGems(done.gemReward);
      setWinSummary({
        levelId: wonState.level.id,
        stage: wonState.level.stage,
        stars,
        coins: done.coinReward,
        gems: done.gemReward,
        isStageFinale: done.isStageFinale,
        unlockedNewStage: done.unlockedNewStage,
      });
      winModalTimerRef.current = window.setTimeout(() => {
        winModalTimerRef.current = null;
        if (stateRef.current.status === 'won') {
          setShowWinModal(true);
        }
      }, 750);
    },
    [clearInputQueue, clearWinModalTimer, onAddCoins, onAddGems, onProgressChange]
  );

  const triggerBump = useCallback((dir: TileDirection) => {
    setBump({ dir, nonce: Date.now() + Math.random() });
    if (bumpTimerRef.current !== null) window.clearTimeout(bumpTimerRef.current);
    bumpTimerRef.current = window.setTimeout(() => {
      setBump(null);
      bumpTimerRef.current = null;
    }, 155);
  }, []);

  const performSwipeRef = useRef<(dir: TileDirection) => boolean>(() => false);

  const performSwipe = useCallback(
    (dir: TileDirection): boolean => {
      const cur = stateRef.current;
      if (cur.status !== 'playing') return false;
      soundEngine.unlock();
      const res = applyColorTilesSwipe(cur, dir);
      if (!res.moved) {
        soundEngine.playWallBump();
        triggerBump(dir);
        return false;
      }
      setHintDir(null);
      setHintDeadEnd(false);
      achievementStore.incrementStat('totalMoves', 1);
      dailyMissionStore.recordEvent({ type: 'move', amount: 1 });
      if (res.clearedColors.length > 0) {
        achievementStore.incrementStat('ctColorsCleared', res.clearedColors.length);
        dailyMissionStore.recordEvent({ type: 'ct_colors', amount: res.clearedColors.length });
        const comboVal = Math.max(1, res.next.comboCount);
        achievementStore.setStatMax('maxCombo', comboVal);
        dailyMissionStore.recordEvent({ type: 'combo', combo: comboVal });
      }
      if (res.clearedColors.length >= 2) {
        soundEngine.playSpecialTrigger();
        onHaptic([16, 22, 16, 22]);
      } else if (res.clearedColors.length === 1) {
        soundEngine.playColorTilesClear(Math.max(1, res.next.comboCount));
        onHaptic([12, 18, 12]);
      } else {
        soundEngine.playColorTilesSlide();
        onHaptic(8);
      }
      stateRef.current = res.next;
      setState(res.next);
      if (res.won) {
        completeWin(res.next);
      } else if (res.lost) {
        clearInputQueue();
        setActiveBooster(null);
        setSwapFirstTileId(null);
        soundEngine.playLevelFail();
      }
      return true;
    },
    [clearInputQueue, completeWin, onHaptic, triggerBump]
  );
  performSwipeRef.current = performSwipe;

  const enqueueSwipe = useCallback((dir: TileDirection) => {
    if (stateRef.current.status !== 'playing' || activeBooster !== null) return;
    if (isAnimatingRef.current) {
      queuedDirRef.current = dir;
      return;
    }
    const moved = performSwipeRef.current(dir);
    if (!moved || stateRef.current.status !== 'playing') return;
    isAnimatingRef.current = true;
    animTimerRef.current = window.setTimeout(() => {
      isAnimatingRef.current = false;
      animTimerRef.current = null;
      const queued = queuedDirRef.current;
      queuedDirRef.current = null;
      if (queued && stateRef.current.status === 'playing') {
        enqueueSwipe(queued);
      }
    }, 130);
  }, [activeBooster]);

  useEffect(() => {
    if (progress.prismLives <= 0 && state.status !== 'won') {
      setShowOutOfLives(true);
    }
  }, [progress.prismLives, state.status]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showMap || showOutOfLives || showResetConfirm || quickBuyBooster || e.repeat || activeBooster !== null) return;
      const map: Record<string, TileDirection> = {
        ArrowUp: 'up', w: 'up', W: 'up',
        ArrowDown: 'down', s: 'down', S: 'down',
        ArrowLeft: 'left', a: 'left', A: 'left',
        ArrowRight: 'right', d: 'right', D: 'right',
      };
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      enqueueSwipe(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enqueueSwipe, showMap, showOutOfLives, showResetConfirm, quickBuyBooster, activeBooster]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stateRef.current.status !== 'playing' || activeBooster !== null) return;
    markBoardInteractionStart(e.pointerId);
    swipeRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, done: false };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  };

  const handleTileTap = useCallback(
    (tileId: string, tileColor: number) => {
      const cur = stateRef.current;
      if (cur.status !== 'playing' || !activeBooster) return;
      soundEngine.unlock();

      if (activeBooster === 'magnet') {
        if (!onConsumeCtBooster('ctColorMagnet')) {
          setActiveBooster(null);
          setQuickBuyBooster('ctColorMagnet');
          return;
        }
        const res = applyColorTilesColorMagnet(cur, tileColor as 1 | 2 | 3 | 4 | 5 | 6);
        setActiveBooster(null);
        setSwapFirstTileId(null);
        setHintDir(null);
        setHintDeadEnd(false);
        if (res.cleared) {
          achievementStore.incrementStat('ctColorsCleared', 1);
          dailyMissionStore.recordEvent({ type: 'ct_colors', amount: 1 });
          soundEngine.playSpecialTrigger();
          onHaptic([16, 22, 16]);
          stateRef.current = res.next;
          setState(res.next);
          if (res.won) completeWin(res.next);
        }
        return;
      }

      // Swap mode: block locked tiles
      const tappedTile = cur.tiles.find((t) => t.id === tileId);
      if (tappedTile?.locked) {
        soundEngine.playLockedShake();
        setStatusNotice(t('colorTiles.lockedTileHint'));
        window.setTimeout(() => setStatusNotice(null), 1600);
        return;
      }
      if (!swapFirstTileId) {
        soundEngine.playUiClick();
        onHaptic(8);
        setSwapFirstTileId(tileId);
        return;
      }
      if (swapFirstTileId === tileId) {
        soundEngine.playUiClick();
        setSwapFirstTileId(null);
        return;
      }
      if (!onConsumeCtBooster('ctSwap')) {
        setActiveBooster(null);
        setSwapFirstTileId(null);
        setQuickBuyBooster('ctSwap');
        return;
      }
      const res = applyColorTilesSwap(cur, swapFirstTileId, tileId);
      setActiveBooster(null);
      setSwapFirstTileId(null);
      setHintDir(null);
      setHintDeadEnd(false);
      if (res.swapped) {
        if (res.clearedColors.length > 0) {
          achievementStore.incrementStat('ctColorsCleared', res.clearedColors.length);
          dailyMissionStore.recordEvent({ type: 'ct_colors', amount: res.clearedColors.length });
          soundEngine.playSpecialTrigger();
          onHaptic([14, 20, 14]);
        } else {
          soundEngine.playColorTilesSlide();
          onHaptic(10);
        }
        stateRef.current = res.next;
        setState(res.next);
        if (res.won) completeWin(res.next);
      }
    },
    [activeBooster, completeWin, onConsumeCtBooster, onHaptic, swapFirstTileId, t]
  );

  const handlePressExtraMoves = () => {
    if (stateRef.current.status === 'won') return;
    soundEngine.unlock();
    if (boosters.ctExtraMoves <= 0) {
      soundEngine.playUiClick();
      setQuickBuyBooster('ctExtraMoves');
      return;
    }
    if (!onConsumeCtBooster('ctExtraMoves')) return;
    setActiveBooster(null);
    setSwapFirstTileId(null);
    setHintDir(null);
    setHintDeadEnd(false);
    soundEngine.playSpecialTrigger();
    onHaptic([12, 18, 12]);
    const next = applyColorTilesExtraMoves(stateRef.current, 3);
    stateRef.current = next;
    setState(next);
  };

  const handlePressSwap = () => {
    if (stateRef.current.status !== 'playing') return;
    soundEngine.unlock();
    if (boosters.ctSwap <= 0) {
      soundEngine.playUiClick();
      setQuickBuyBooster('ctSwap');
      return;
    }
    soundEngine.playUiClick();
    setSwapFirstTileId(null);
    setActiveBooster((cur) => (cur === 'swap' ? null : 'swap'));
  };

  const handlePressMagnet = () => {
    if (stateRef.current.status !== 'playing') return;
    soundEngine.unlock();
    if (boosters.ctColorMagnet <= 0) {
      soundEngine.playUiClick();
      setQuickBuyBooster('ctColorMagnet');
      return;
    }
    soundEngine.playUiClick();
    setSwapFirstTileId(null);
    setActiveBooster((cur) => (cur === 'magnet' ? null : 'magnet'));
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const sw = swipeRef.current;
    if (!sw || sw.id !== e.pointerId || sw.done) return;
    const dx = e.clientX - sw.x;
    const dy = e.clientY - sw.y;
    if (Math.hypot(dx, dy) >= 20) {
      sw.done = true;
      enqueueSwipe(
        Math.abs(dx) >= Math.abs(dy)
          ? dx > 0 ? 'right' : 'left'
          : dy > 0 ? 'down' : 'up'
      );
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    markBoardInteractionEnd(e.pointerId);
    const sw = swipeRef.current;
    swipeRef.current = null;
    if (!sw || sw.id !== e.pointerId || sw.done) return;
    const dx = e.clientX - sw.x;
    const dy = e.clientY - sw.y;
    if (Math.hypot(dx, dy) >= 18) {
      enqueueSwipe(
        Math.abs(dx) >= Math.abs(dy)
          ? dx > 0 ? 'right' : 'left'
          : dy > 0 ? 'down' : 'up'
      );
    }
  };

  const handleUndo = () => {
    if (stateRef.current.status !== 'playing') return;
    soundEngine.unlock();
    if (boosters.undo <= 0) {
      soundEngine.playUiClick();
      setQuickBuyBooster('undo');
      return;
    }
    if (stateRef.current.undoStack.length === 0) return;
    if (!onConsumeSharedBooster('undo')) {
      setQuickBuyBooster('undo');
      return;
    }
    clearInputQueue();
    clearWinModalTimer();
    soundEngine.playLatchClick();
    setHintDir(null);
    setHintDeadEnd(false);
    setActiveBooster(null);
    setSwapFirstTileId(null);
    setState((s) => {
      const prev = undoColorTilesMove(s);
      stateRef.current = prev;
      return prev;
    });
  };

  const handleHint = () => {
    if (state.status !== 'playing') return;
    soundEngine.unlock();
    if (boosters.hint <= 0) {
      soundEngine.playUiClick();
      setQuickBuyBooster('hint');
      return;
    }
    if (hintDir !== null) return;
    const grid = tilesToGrid(state.tiles, state.obstacles, state.level.size);
    const analysis = getHintAnalysis(grid, state.level.size, 14000, 35);
    const deadEnd =
      !analysis.solvable ||
      analysis.path.length === 0 ||
      analysis.minMovesNeeded > state.movesLeft;
    if (deadEnd) {
      setHintDir(null);
      setHintDeadEnd(true);
      soundEngine.playBumpThud();
      return;
    }
    if (!onConsumeSharedBooster('hint')) {
      setQuickBuyBooster('hint');
      return;
    }
    soundEngine.playLatchClick();
    setHintDeadEnd(false);
    setHintDir(analysis.path[0]);
  };

  const handleSpendLifeAndRetryOrRescue = () => {
    const { next, livesLeft } = consumePrismLife();
    onProgressChange(next);
    setShowResetConfirm(false);
    if (livesLeft <= 0) {
      setShowOutOfLives(true);
    } else {
      loadLevel(stateRef.current.level.id, false, true);
    }
  };

  const handleExitGuarded = () => {
    if (stateRef.current.status === 'lost') {
      const { next, livesLeft } = consumePrismLife();
      onProgressChange(next);
      if (livesLeft <= 0) {
        setShowOutOfLives(true);
        return;
      }
    }
    clearInputQueue();
    clearWinModalTimer();
    clearBoardInteractions();
    onExit();
  };

  const handleClaimStageChest = (stage: number, milestone: 20 | 30): StageChestReward | null => {
    const claimed = claimStageStarChest(stage, milestone);
    if (!claimed) return null;
    onProgressChange(claimed.next);
    onAddCoins(claimed.reward.coins);
    if (claimed.reward.gems > 0) onAddGems(claimed.reward.gems);
    onAddBooster(claimed.reward.booster, claimed.reward.boosterCount);
    return claimed.reward;
  };

  const tileLinks = useMemo(() => {
    const size = state.level.size;
    const byCell = new Map<number, number>();
    for (const tile of state.tiles) byCell.set(tile.row * size + tile.col, tile.color);
    const links = new Map<string, TileLinkFlags>();
    for (const tile of state.tiles) {
      const r = tile.row;
      const c = tile.col;
      const col = tile.color;
      links.set(tile.id, {
        up: r > 0 && byCell.get((r - 1) * size + c) === col,
        down: r + 1 < size && byCell.get((r + 1) * size + c) === col,
        left: c > 0 && byCell.get(r * size + (c - 1)) === col,
        right: c + 1 < size && byCell.get(r * size + (c + 1)) === col,
      });
    }
    return links;
  }, [state.level.size, state.tiles]);

  const clearedGroupBadges = useMemo(() => {
    if (state.lastCleared.length === 0) return [];
    const groups = new Map<string, { color: typeof state.lastCleared[number]['color']; nonce: number; sumCol: number; sumRow: number; count: number }>();
    for (const b of state.lastCleared) {
      const k = `${b.color}-${b.nonce}`;
      const g = groups.get(k);
      if (g) {
        g.sumCol += b.col;
        g.sumRow += b.row;
        g.count += 1;
      } else {
        groups.set(k, { color: b.color, nonce: b.nonce, sumCol: b.col, sumRow: b.row, count: 1 });
      }
    }
    return Array.from(groups.entries()).map(([key, g]) => ({
      key,
      color: g.color,
      avgCol: g.sumCol / g.count,
      avgRow: g.sumRow / g.count,
    }));
  }, [state.lastCleared]);

  const groupStart = Math.floor((state.level.id - 1) / 10) * 10 + 1;
  const completedSet = useMemo(() => new Set(progress.completedLevels), [progress.completedLevels]);
  const isLowMoves = state.movesLeft <= 1 && state.status === 'playing';

  return (
    <div
      data-testid="color-tiles-screen"
      className="ambient-host-layer"
      style={{ width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden', color: theme.text.primary }}
    >
      {/* Top Bar */}
      <header style={{ width: '100%', paddingTop: 'max(10px, env(safe-area-inset-top))', paddingBottom: 8, paddingInline: 7, backgroundColor: theme.surface.topBar, borderBottom: `1.5px solid ${theme.surface.panelBorder}`, backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
          <button type="button" className="tactile-btn" data-testid="ct-back-btn" onClick={handleExitGuarded} style={{ height: 30, paddingInline: 7, borderRadius: 9, backgroundColor: theme.shell.cardBg, border: `1px solid ${theme.shell.cardBorder}`, fontSize: 10.8, fontWeight: 800, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {t('common.finish')}
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="ct-levels-btn"
            onClick={() => { soundEngine.playModalOpen(); setShowMap(true); }}
            style={{
              height: 30,
              paddingInline: 7,
              borderRadius: 9,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.22)' : '#ECFDF5',
              border: '1.5px solid #10B981',
              color: theme.isDark ? '#6EE7B7' : '#047857',
              fontSize: 10.5,
              fontWeight: 900,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              <rect x="0.5" y="0.5" width="4.5" height="4.5" rx="1" />
              <rect x="7" y="0.5" width="4.5" height="4.5" rx="1" />
              <rect x="0.5" y="7" width="4.5" height="4.5" rx="1" />
              <rect x="7" y="7" width="4.5" height="4.5" rx="1" />
            </svg>
            {t('colorTiles.levelsBtn')}
          </button>
        </div>

        <button type="button" className="tactile-btn" data-testid="ct-level-pill" onClick={() => { soundEngine.playModalOpen(); setShowMap(true); }} style={{ height: 30, paddingInline: 8, borderRadius: 999, backgroundColor: theme.shell.cardBg, border: `1.5px solid ${state.level.isBoss ? '#F59E0B' : theme.shell.cardBorder}`, fontSize: 10.5, fontWeight: 900, whiteSpace: 'nowrap', flexShrink: 0 }}>
          {state.level.isBoss ? '👑 ' : ''}{t('colorTiles.stageBadge', { stage: state.level.stage, id: state.level.id })} ▾
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <span
            data-testid="ct-lives-pill"
            style={{
              height: 28,
              paddingInline: 7,
              borderRadius: 999,
              backgroundColor: theme.isDark ? 'rgba(244,63,94,0.18)' : '#FFF1F2',
              border: `1.5px solid ${progress.prismLives === 0 ? '#F43F5E' : '#10B981'}`,
              fontSize: 10.5,
              fontWeight: 900,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              whiteSpace: 'nowrap',
            }}
          >
            <HeartIcon size={11} /> {progress.prismLives}/{PRISM_MAX_LIVES}
          </span>

          <button type="button" className="tactile-btn" onClick={onOpenShop} style={{ height: 28, paddingInline: 7, borderRadius: 999, backgroundColor: theme.isDark ? 'rgba(245,166,35,0.16)' : '#FFF6E6', border: `1px solid ${theme.mechanics.coinGold}`, fontSize: 10.5, fontWeight: 900, color: theme.isDark ? theme.mechanics.coinGold : '#9A6305', whiteSpace: 'nowrap', flexShrink: 0 }}>
            ● {coins}
          </button>
        </div>
      </header>

      {/* Main Board Area */}
      <main ref={wrapperRef} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, paddingInline: 24 }}>
        {activeBooster ? (
          <div
            data-testid="ct-booster-prompt"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '5px 12px',
              borderRadius: 999,
              backgroundColor: activeBooster === 'swap' ? '#2563EB' : '#E11D48',
              color: '#FFFFFF',
              fontSize: 11.5,
              fontWeight: 900,
              boxShadow: '0 4px 12px rgba(0,0,0,0.22)',
            }}
          >
            <span>
              {activeBooster === 'magnet'
                ? t('colorTiles.magnetPrompt')
                : swapFirstTileId
                  ? t('colorTiles.swapSecondPrompt')
                  : t('colorTiles.swapPrompt')}
            </span>
            <button
              type="button"
              data-testid="ct-booster-cancel"
              onClick={() => {
                setActiveBooster(null);
                setSwapFirstTileId(null);
              }}
              style={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                backgroundColor: 'rgba(255,255,255,0.25)',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </div>
        ) : (
          <div style={{ fontSize: 11.5, fontWeight: 800, color: statusNotice ? '#E11D48' : hintDeadEnd ? '#D97706' : state.level.isBoss ? '#D97706' : theme.text.secondary, textAlign: 'center', minHeight: 16 }}>
            {statusNotice
              ? statusNotice
              : hintDeadEnd
                ? t('colorTiles.useUndo')
                : state.level.isBoss
                  ? `👑 ${t('colorTiles.miniBoss')} · ${state.level.size}×${state.level.size}`
                  : state.movesUsed === 0
                    ? t('colorTiles.swipeHint')
                    : `${state.level.size}×${state.level.size} · ${t(`colorTiles.tier.${state.level.tier}`)}`}
          </div>
        )}

        <div
          key={bump ? `bump-${bump.nonce}` : 'board-frame'}
          data-testid="ct-board-frame"
          className={bump ? `ct-bump-${bump.dir}` : undefined}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            width: layout.framePx,
            height: layout.framePx,
            padding: layout.pad,
            borderRadius: 20,
            background: `linear-gradient(175deg, ${theme.board.frameOuter}, ${theme.board.frameInner})`,
            border: `1.5px solid ${theme.board.frameBorder}`,
            boxShadow: `0 6px 0 ${theme.board.frameLip}, 0 18px 34px ${theme.board.frameShadow}`,
            touchAction: 'none',
            pointerEvents: state.status === 'won' ? 'none' : 'auto',
            position: 'relative',
            flexShrink: 0,
          }}
        >
          <VaultFrameArt
            size={layout.framePx}
            radius={20}
            framePad={layout.pad}
            innerRadius={12}
            theme={theme}
          />
          <div style={{ position: 'relative', width: layout.gridPx, height: layout.gridPx, borderRadius: 12, backgroundColor: theme.board.cavityBg, boxShadow: `inset 0 3px 8px ${theme.board.cavityShadow}`, overflow: 'hidden' }}>
            <RecessedCellGrid size={state.level.size} cellSize={layout.cellSize} pad={2} radius={8} theme={theme} />

            {state.obstacles.map((obs) => (
              <div key={`obs-${obs.row}-${obs.col}`} style={{ position: 'absolute', left: obs.col * layout.cellSize + 3, top: obs.row * layout.cellSize + 3, width: layout.cellSize - 6, height: layout.cellSize - 6, zIndex: 8, pointerEvents: 'none' }}>
                <ObstacleTileCell size={layout.cellSize - 6} theme={theme} />
              </div>
            ))}

            {state.tiles.map((tile) => {
              const lk = tileLinks.get(tile.id);
              const padT = lk?.up ? 0 : 4;
              const padB = lk?.down ? 0 : 4;
              const padL = lk?.left ? 0 : 4;
              const padR = lk?.right ? 0 : 4;
              const isSelected = swapFirstTileId === tile.id;
              const isPickable = activeBooster !== null;
              return (
                <div
                  key={tile.id}
                  data-ct-tile={tile.id}
                  data-ct-color={tile.color}
                  onClick={
                    isPickable
                      ? (e) => {
                          e.stopPropagation();
                          handleTileTap(tile.id, tile.color);
                        }
                      : undefined
                  }
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: layout.cellSize,
                    height: layout.cellSize,
                    paddingTop: padT,
                    paddingBottom: padB,
                    paddingLeft: padL,
                    paddingRight: padR,
                    transform: `translate3d(${tile.col * layout.cellSize}px, ${tile.row * layout.cellSize}px, 0)`,
                    transition: 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1), padding 90ms ease',
                    zIndex: isSelected ? 20 : 12,
                    pointerEvents: isPickable ? 'auto' : 'none',
                    cursor: isPickable ? 'pointer' : 'default',
                    willChange: 'transform',
                  }}
                >
                  <div
                    className={isSelected ? 'ct-tile-selected' : undefined}
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: isSelected ? 9 : 0,
                      outline:
                        isPickable && !isSelected
                          ? `1.5px dashed ${activeBooster === 'swap' ? 'rgba(96,165,250,0.85)' : 'rgba(251,113,133,0.9)'}`
                          : 'none',
                      outlineOffset: -1,
                    }}
                  >
                    <ColorTileGlyph
                      color={tile.color}
                      size={layout.cellSize - 8}
                      links={lk}
                      locked={tile.locked}
                    />
                  </div>
                </div>
              );
            })}

            {state.lastCleared.map((b) => (
              <div key={`cl-wrap-${b.nonce}-${b.id}`}>
                <div
                  className="ct-clear-tile-pop"
                  style={{
                    position: 'absolute',
                    left: b.col * layout.cellSize,
                    top: b.row * layout.cellSize,
                    width: layout.cellSize,
                    height: layout.cellSize,
                    padding: 4,
                    pointerEvents: 'none',
                    zIndex: 23,
                    ['--ct-dx' as string]: `${(b.fromCol - b.col) * layout.cellSize}px`,
                    ['--ct-dy' as string]: `${(b.fromRow - b.row) * layout.cellSize}px`,
                  }}
                >
                  <ColorTileGlyph color={b.color} size={layout.cellSize - 8} />
                </div>
                <TileClearBurst
                  col={b.col}
                  row={b.row}
                  cellSize={layout.cellSize}
                  color={b.color}
                  showPlusOne={false}
                />
              </div>
            ))}

            {state.lastClearCount >= 2 && state.lastRefundNonce > 0 && (
              <div key={`pf-${state.lastRefundNonce}`} className="combo-float-up" style={{ position: 'absolute', left: '50%', top: '44%', padding: '6px 14px', borderRadius: 999, backgroundColor: '#F59E0B', color: '#FFFFFF', fontSize: 15, fontWeight: 900, pointerEvents: 'none', zIndex: 35, whiteSpace: 'nowrap', boxShadow: '0 6px 16px rgba(0,0,0,0.3)' }}>
                {t('colorTiles.perfect')}
              </div>
            )}

            {hintDir && (
              <div
                data-testid="ct-hint-arrow"
                data-hint-dir={hintDir}
                className="near-match-pulse"
                style={{ position: 'absolute', left: '50%', top: '50%', width: 62, height: 62, borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.82)', border: '3px solid #FDE047', color: '#FDE047', fontSize: 32, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 24px rgba(253,224,71,0.7)', pointerEvents: 'none', zIndex: 40 }}
              >
                {ARROW_CHAR[hintDir]}
              </div>
            )}
          </div>

          {/* Unclipped single +1 badge per cleared color group */}
          {clearedGroupBadges.map((gb) => (
            <TileClearPlusOne
              key={`po-${gb.key}`}
              cx={layout.pad + (gb.avgCol + 0.5) * layout.cellSize}
              cy={layout.pad + (gb.avgRow + 0.5) * layout.cellSize - 8}
              color={gb.color}
            />
          ))}
        </div>

        {/* Under-board Move Counter Pill */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div
            data-testid="ct-moves-pill"
            className={isLowMoves ? 'urgent-pulse' : undefined}
            style={{
              height: 36,
              paddingInline: 18,
              borderRadius: 999,
              backgroundColor: isLowMoves
                ? theme.isDark ? 'rgba(239,68,68,0.2)' : '#FEECEC'
                : theme.isDark ? 'rgba(14,165,183,0.2)' : '#E6FAFD',
              border: `1.5px solid ${isLowMoves ? theme.text.danger : '#0EA5B7'}`,
              boxShadow: `0 3px 0 ${theme.isDark ? 'rgba(0,0,0,0.3)' : 'rgba(11,114,133,0.16)'}`,
              fontSize: 13.5,
              fontWeight: 900,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: isLowMoves ? theme.text.danger : theme.isDark ? '#7DD3FC' : '#0B7285',
              whiteSpace: 'nowrap',
            }}
          >
            {t('colorTiles.movesLeft', { n: state.movesLeft })}
          </div>
          {state.lastRefundNonce > 0 && state.lastRefundAmount > 0 && (
            <span
              key={`ref-${state.lastRefundNonce}`}
              data-testid="ct-refund-badge"
              className="combo-float-up"
              style={{
                position: 'absolute',
                right: -12,
                top: -10,
                padding: '3px 9px',
                borderRadius: 999,
                backgroundColor: '#10B981',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 900,
                pointerEvents: 'none',
                zIndex: 30,
                boxShadow: '0 4px 12px rgba(16,185,129,0.45)',
              }}
            >
              +{state.lastRefundAmount}
            </span>
          )}
        </div>
      </main>

      <ColorTilesControls
        theme={theme}
        canUndo={state.undoStack.length > 0 && state.status === 'playing'}
        movesUsed={state.movesUsed}
        status={state.status}
        hintDeadEnd={hintDeadEnd}
        boosters={boosters}
        activeBooster={activeBooster}
        groupStart={groupStart}
        activeLevelId={state.level.id}
        unlockedLevel={unlockedLevel}
        completedSet={completedSet}
        onUndo={handleUndo}
        onRestart={() => {
          if (stateRef.current.status !== 'playing' || stateRef.current.movesUsed === 0) return;
          soundEngine.playUiClick();
          setShowResetConfirm(true);
        }}
        onHint={handleHint}
        onPressExtraMoves={handlePressExtraMoves}
        onPressSwap={handlePressSwap}
        onPressMagnet={handlePressMagnet}
      />

      {state.status === 'won' && showWinModal && winSummary && (
        <ColorTilesWinModal
          theme={theme}
          summary={winSummary}
          onNext={() =>
            loadLevel(
              state.level.id >= COLOR_TILES_TOTAL_LEVELS ? 1 : state.level.id + 1,
              true
            )
          }
          onOpenMap={() => {
            clearWinModalTimer();
            setShowMap(true);
          }}
          onHome={() => {
            clearInputQueue();
            clearWinModalTimer();
            clearBoardInteractions();
            onExit();
          }}
        />
      )}

      {state.status === 'lost' && !showOutOfLives && (
        <ColorTilesLostModal
          theme={theme}
          prismLives={progress.prismLives}
          extraMovesOwned={boosters.ctExtraMoves}
          onUseExtraMoves={handlePressExtraMoves}
          onBuyExtraMoves={() => {
            if (!onSpendCoins(COLOR_TILES_EXTRA_MOVES_COST)) {
              onOpenShop();
              return;
            }
            soundEngine.playComboClear(2);
            const next = applyColorTilesExtraMoves(stateRef.current, 3);
            stateRef.current = next;
            setState(next);
          }}
          onRetryLoseLife={handleSpendLifeAndRetryOrRescue}
        />
      )}

      {showResetConfirm && (
        <ColorTilesResetConfirmModal
          theme={theme}
          stage={state.level.stage}
          prismLives={progress.prismLives}
          onConfirm={handleSpendLifeAndRetryOrRescue}
          onCancel={() => setShowResetConfirm(false)}
        />
      )}

      {showOutOfLives && (
        <ColorTilesOutOfLivesModal
          theme={theme}
          levelId={state.level.id}
          stage={getStageForLevel(state.level.id)}
          gems={gems}
          onReviveAd={async () => {
            const ok = await onWatchAd('ad_ct_life');
            if (!ok) return false;
            const next = grantPrismLife(1);
            onProgressChange(next);
            setShowOutOfLives(false);
            loadLevel(stateRef.current.level.id, false, true);
            return true;
          }}
          onReviveGems={() => {
            if (!onSpendGems(PRISM_REVIVE_GEM_COST)) return false;
            const next = grantPrismLife(1);
            onProgressChange(next);
            setShowOutOfLives(false);
            loadLevel(stateRef.current.level.id, false, true);
            return true;
          }}
          onResetStage={() => {
            const res = resetActiveStageRun(getStageForLevel(state.level.id));
            onProgressChange(res.next);
            setShowOutOfLives(false);
            loadLevel(res.resetToLevel, false, true);
          }}
        />
      )}

      {quickBuyBooster && (
        <ColorTilesQuickBuyModal
          theme={theme}
          boosterKey={quickBuyBooster}
          coins={coins}
          gems={gems}
          onBuyWithCoins={(itemId) => onBuyShopItem(itemId, 'coins')}
          onBuyWithGems={(itemId) => onBuyShopItem(itemId, 'gems')}
          onWatchAd={async (bKey) => {
            const ok = await onWatchAd('ad_ct_booster');
            if (!ok) return false;
            onAddBooster(bKey, 1);
            return true;
          }}
          onOpenShop={onOpenShopForBooster}
          onClose={() => setQuickBuyBooster(null)}
        />
      )}

      {showMap && (
        <ColorTilesMapModal
          theme={theme}
          progress={progress}
          unlockedLevel={unlockedLevel}
          activeLevelId={state.level.id}
          onSelectLevel={(id) => loadLevel(id)}
          onClaimChest={handleClaimStageChest}
          onClose={() => setShowMap(false)}
        />
      )}
    </div>
  );
}
