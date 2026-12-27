import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { Wall } from '../../core/types';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import type { BlockSkinId, ClearEffectId } from '../../core/CosmeticRegistry';
import type { BoosterInventory, EconomyState } from '../../core/EconomyStore';
import { achievementStore } from '../../core/progression/achievements';
import { dailyMissionStore } from '../../core/progression/dailyMissions';
import { calculateEndlessCoinReward, ENDLESS_RESCUE_COST } from '../../core/EndlessEngine';
import {
  MODE_GRID_SIZE,
  getModeBestScore,
  recordModeBestScore,
  snapGridPiece,
  type ModePiece,
} from '../../core/endlessModes/modeCommon';
import {
  computeFlickDestination,
  detectFlickDirection,
  recordVelocitySample,
  stepSmoothSlide,
  type VelocitySample,
} from '../../core/endlessModes/slidePhysics';
import {
  COLOR_EXIT_WALLS,
  COLOR_EXIT_WALL_BY_COLOR,
  OVERDRIVE_THRESHOLD,
  applyColorExitRescue,
  canPieceExitMatchingWall,
  createInitialColorExitState,
  makeColorExitSnapshot,
  resolveColorExitMove,
  type ColorExitState,
} from '../../core/endlessModes/colorExitEngine';
import { soundEngine } from '../../audio/SoundEngine';
import {
  markBoardInteractionEnd,
  markBoardInteractionStart,
  markBoardTouch,
} from '../../utils/backButtonGuard';
import { useI18n } from '../../i18n';
import { renderEndlessPieceSvg } from './EndlessPieceSvg';
import { BoardSurfaceTexture } from '../visuals/BoardSurfaceTexture';
import { EndlessTopBar } from './EndlessHud';
import { EndlessTempoBar } from './EndlessTempoBar';
import { EndlessModeFooter } from './EndlessModeFooter';
import { EndlessGameOverModal } from './EndlessGameOverModal';

interface ColorExitScreenProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  skinId: BlockSkinId;
  effectId: ClearEffectId;
  onConsumeBooster: (type: keyof BoosterInventory) => boolean;
  onSpendCoins: (amount: number) => boolean;
  onAddCoins: (amount: number) => void;
  onRecordEndlessProgress: (score: number, exits: number, combo: number) => void;
  onRescueAd: () => Promise<void>;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onHaptic: (pattern?: number | number[]) => void;
  onExit: () => void;
}

interface ActiveDrag {
  pieceId: string;
  pointerId: number;
  startX: number;
  startY: number;
  originFx: number;
  originFy: number;
  curFx: number;
  curFy: number;
  rawTargetFx: number;
  rawTargetFy: number;
  samples: VelocitySample[];
}

export function ColorExitScreen({
  theme,
  economy,
  skinId,
  effectId,
  onConsumeBooster,
  onSpendCoins,
  onAddCoins,
  onRecordEndlessProgress,
  onRescueAd,
  onOpenShop,
  onOpenLeaderboard,
  onHaptic,
  onExit,
}: ColorExitScreenProps) {
  const { t } = useI18n();
  const [state, setState] = useState<ColorExitState>(() => createInitialColorExitState());
  const [bestScore, setBestScore] = useState(() => getModeBestScore('color_exit'));
  const [vaporizeMode, setVaporizeMode] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [exitReadyWall, setExitReadyWall] = useState<Wall | null>(null);
  const [gateProximityWall, setGateProximityWall] = useState<Wall | null>(null);
  const [landAnim, setLandAnim] = useState<{ pieceId: string; kind: 'spring' | 'squash-x' | 'squash-y' | 'shake'; nonce: number } | null>(null);
  const [petrifiedToast, setPetrifiedToast] = useState<number>(0);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const pieceElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragRef = useRef<ActiveDrag | null>(null);
  const stateRef = useRef(state);
  const lastClackRef = useRef(0);
  stateRef.current = state;

  const [container, setContainer] = useState({ w: 390, h: 660 });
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
    const framePad = 18;
    const maxSq = Math.min(Math.max(240, container.w - 14), Math.max(240, container.h - 68), 460);
    const cellSize = Math.floor((maxSq - framePad * 2) / MODE_GRID_SIZE);
    const gridPx = cellSize * MODE_GRID_SIZE;
    const framePx = gridPx + framePad * 2;
    return { cellSize, gridPx, framePx, framePad };
  }, [container.w, container.h]);

  const triggerLandAnim = useCallback((pieceId: string, kind: 'spring' | 'squash-x' | 'squash-y' | 'shake') => {
    const nonce = Date.now() + Math.random();
    setLandAnim({ pieceId, kind, nonce });
    window.setTimeout(() => {
      setLandAnim((cur) => (cur && cur.nonce === nonce ? null : cur));
    }, 240);
  }, []);

  const commitMoveResult = useCallback(
    (piece: ModePiece, sx: number, sy: number, rawFx?: number, rawFy?: number, forcedWall?: Wall | null, isFlick = false) => {
      const cur = stateRef.current;
      const res = resolveColorExitMove(cur, piece.id, sx, sy, rawFx, rawFy, Math.random, forcedWall);
      if (res.next === cur) {
        const el = pieceElsRef.current.get(piece.id);
        if (el) {
          el.style.transition = 'transform 130ms cubic-bezier(0.22, 1.24, 0.36, 1)';
          el.style.transform = `translate3d(${piece.x * layout.cellSize}px, ${piece.y * layout.cellSize}px, 0)`;
        }
        return;
      }

      achievementStore.incrementStat('totalMoves', 1);
      dailyMissionStore.recordEvent({ type: 'move', amount: 1 });
      if (res.exited) {
        if (res.triggeredVacuum || res.triggeredOverdrive) {
          soundEngine.playSpecialBlast();
          onHaptic([18, 26, 18, 26]);
        } else {
          soundEngine.playComboClear(res.combo);
          onHaptic([14, 20, 14]);
        }
        if (res.triggeredOverdrive) {
          achievementStore.incrementStat('colorExitOverloads', 1);
        }
        achievementStore.setStatMax('colorExitBest', res.next.score);
        achievementStore.setStatMax('maxCombo', res.next.maxCombo);
        dailyMissionStore.recordEvent({ type: 'endless_score', score: res.next.score });
        dailyMissionStore.recordEvent({ type: 'combo', combo: res.next.maxCombo });
        const isNew = recordModeBestScore('color_exit', res.next.score);
        if (isNew) setBestScore(res.next.score);
        onRecordEndlessProgress(res.next.score, 1, res.next.maxCombo);
        setState({ ...res.next, isNewRecord: isNew || res.next.isNewRecord });
      } else {
        const el = pieceElsRef.current.get(piece.id);
        if (el) {
          el.style.transition = isFlick
            ? 'transform 150ms cubic-bezier(0.22, 1.24, 0.36, 1)'
            : 'transform 115ms cubic-bezier(0.22, 1.2, 0.36, 1)';
          el.style.transform = `translate3d(${sx * layout.cellSize}px, ${sy * layout.cellSize}px, 0)`;
        }
        soundEngine.playBlockClack();
        triggerLandAnim(piece.id, 'spring');
        setState(res.next);
      }
    },
    [layout.cellSize, onHaptic, onRecordEndlessProgress, triggerLandAnim]
  );

  const handlePiecePointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>, piece: ModePiece) => {
    if (stateRef.current.isGameOver) return;
    e.stopPropagation();
    soundEngine.unlock();
    if (vaporizeMode) {
      if (!onConsumeBooster('override')) { onOpenShop(); return; }
      soundEngine.playComboClear(2);
      onHaptic([14, 18, 14]);
      const cur = stateRef.current;
      setState({
        ...cur,
        pieces: cur.pieces.filter((p) => p.id !== piece.id),
        isGameOver: false,
        undoStack: [...cur.undoStack.slice(-14), makeColorExitSnapshot(cur)],
      });
      setVaporizeMode(false);
      return;
    }
    if ((piece.petrifiedTurns ?? 0) > 0) {
      soundEngine.playBumpThud();
      onHaptic(18);
      triggerLandAnim(piece.id, 'shake');
      setPetrifiedToast(Date.now());
      return;
    }
    try { gridRef.current?.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    markBoardInteractionStart(e.pointerId);
    const now = performance.now();
    const samples: VelocitySample[] = [];
    recordVelocitySample(samples, e.clientX, e.clientY, now);
    dragRef.current = {
      pieceId: piece.id, pointerId: e.pointerId,
      startX: e.clientX, startY: e.clientY,
      originFx: piece.x, originFy: piece.y,
      curFx: piece.x, curFy: piece.y,
      rawTargetFx: piece.x, rawTargetFy: piece.y,
      samples,
    };
    setDraggingId(piece.id);
    setGateProximityWall(null);
  }, [vaporizeMode, onConsumeBooster, onHaptic, onOpenShop, triggerLandAnim]);

  const handlePointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    markBoardTouch();
    const cur = stateRef.current;
    const piece = cur.pieces.find((p) => p.id === d.pieceId);
    if (!piece) return;

    recordVelocitySample(d.samples, e.clientX, e.clientY, performance.now());
    d.rawTargetFx = d.originFx + (e.clientX - d.startX) / layout.cellSize;
    d.rawTargetFy = d.originFy + (e.clientY - d.startY) / layout.cellSize;

    const stepped = stepSmoothSlide(piece, d.curFx, d.curFy, d.rawTargetFx, d.rawTargetFy, cur.pieces);
    d.curFx = stepped.fx;
    d.curFy = stepped.fy;

    if (stepped.hitX || stepped.hitY) {
      const now = performance.now();
      if (now - lastClackRef.current > 210 && Math.hypot(d.rawTargetFx - stepped.fx, d.rawTargetFy - stepped.fy) > 0.25) {
        lastClackRef.current = now;
        soundEngine.playBlockClack();
        triggerLandAnim(piece.id, stepped.hitX ? 'squash-x' : 'squash-y');
      }
    }

    const el = pieceElsRef.current.get(piece.id);
    if (el) {
      el.style.transition = 'none';
      el.style.transform = `translate3d(${stepped.fx * layout.cellSize}px, ${stepped.fy * layout.cellSize}px, 0)`;
    }

    const isOverdrive = cur.overdriveTurns > 0;
    const sn = snapGridPiece(piece, stepped.fx, stepped.fy, cur.pieces);
    const readyWall = canPieceExitMatchingWall(piece, sn.x, sn.y, d.rawTargetFx, d.rawTargetFy, isOverdrive);
    setExitReadyWall(readyWall);

    // Gate approach proximity sensor (within 1.35 cells)
    const matchWall = COLOR_EXIT_WALL_BY_COLOR[piece.colorKey];
    let prox: Wall | null = null;
    if (isOverdrive) {
      const dists: Array<[Wall, number]> = [
        ['top', stepped.fy],
        ['left', stepped.fx],
        ['bottom', MODE_GRID_SIZE - (stepped.fy + piece.height)],
        ['right', MODE_GRID_SIZE - (stepped.fx + piece.width)],
      ];
      dists.sort((a, b) => a[1] - b[1]);
      if (dists[0][1] <= 1.25) prox = dists[0][0];
    } else if (matchWall) {
      const dist =
        matchWall === 'top' ? stepped.fy
          : matchWall === 'left' ? stepped.fx
            : matchWall === 'bottom' ? MODE_GRID_SIZE - (stepped.fy + piece.height)
              : MODE_GRID_SIZE - (stepped.fx + piece.width);
      if (dist <= 1.35) prox = matchWall;
    }
    setGateProximityWall(prox);
  }, [layout.cellSize, triggerLandAnim]);

  const handlePointerUp = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    markBoardInteractionEnd(e.pointerId);
    if (!d || d.pointerId !== e.pointerId) return;
    try { gridRef.current?.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    dragRef.current = null;
    setDraggingId(null);
    setExitReadyWall(null);
    setGateProximityWall(null);

    const cur = stateRef.current;
    const piece = cur.pieces.find((p) => p.id === d.pieceId);
    if (!piece) return;

    const isOverdrive = cur.overdriveTurns > 0;
    const flick = detectFlickDirection(d.samples, layout.cellSize, performance.now());
    const sn = snapGridPiece(piece, d.curFx, d.curFy, cur.pieces);

    if (flick) {
      const dest = computeFlickDestination(piece, sn.x, sn.y, flick.dx, flick.dy, cur.pieces);
      const matchWall = COLOR_EXIT_WALL_BY_COLOR[piece.colorKey];
      const canFlickExit = dest.hitWall !== null && (isOverdrive || dest.hitWall === matchWall);
      if (canFlickExit) {
        soundEngine.playFlickWhoosh();
        commitMoveResult(piece, dest.x, dest.y, d.rawTargetFx, d.rawTargetFy, dest.hitWall, true);
        return;
      }
      if (dest.stepsMoved > 0 || dest.x !== piece.x || dest.y !== piece.y) {
        soundEngine.playFlickWhoosh();
        commitMoveResult(piece, dest.x, dest.y, d.rawTargetFx, d.rawTargetFy, null, true);
        return;
      }
    }

    commitMoveResult(piece, sn.x, sn.y, d.rawTargetFx, d.rawTargetFy, null, false);
  }, [layout.cellSize, commitMoveResult]);

  const handleUndo = () => {
    if (state.undoStack.length === 0) return;
    if (!onConsumeBooster('undo')) { onOpenShop(); return; }
    soundEngine.playLatchClick();
    const last = state.undoStack[state.undoStack.length - 1];
    setState({ ...state, ...last, isGameOver: false, lastExitAnim: null, lastVacuumCells: [], undoStack: state.undoStack.slice(0, -1) });
  };

  const handleFinish = () => {
    if (!rewardClaimed) {
      const coins = calculateEndlessCoinReward(state.score, state.exitsCount);
      if (coins > 0) onAddCoins(coins);
      recordModeBestScore('color_exit', state.score);
      setRewardClaimed(true);
    }
    onExit();
  };

  const isOverdrive = state.overdriveTurns > 0;
  const activePiece = draggingId ? state.pieces.find((p) => p.id === draggingId) ?? null : null;
  const activeColor = activePiece?.colorKey ?? null;

  const renderVaultGate = (wall: Wall) => {
    const col = theme.blocks[COLOR_EXIT_WALLS[wall]].face;
    const isMatchGate = isOverdrive || (activeColor !== null && COLOR_EXIT_WALLS[wall] === activeColor);
    const isDimmed = activeColor !== null && !isMatchGate;
    const isOpen = isOverdrive || exitReadyWall === wall || gateProximityWall === wall;
    const isHoriz = wall === 'top' || wall === 'bottom';
    const shutterOffset = isOpen ? 16 : 0;

    const frameStyle: CSSProperties = {
      position: 'absolute',
      pointerEvents: 'none',
      borderRadius: 99,
      overflow: 'hidden',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      opacity: isDimmed ? 0.24 : isMatchGate ? 1 : 0.85,
      transition: 'opacity 140ms ease, box-shadow 160ms ease, transform 140ms ease',
      background: isOverdrive
        ? 'linear-gradient(90deg, #06B6D4, #A855F7, #F43F5E, #F59E0B, #10B981)'
        : col,
      boxShadow: isOpen || isMatchGate
        ? `0 0 18px ${isOverdrive ? '#F59E0B' : col}, 0 0 7px #FFFFFF`
        : `0 0 8px ${col}AA`,
    };

    const posStyle: CSSProperties =
      wall === 'top'
        ? { top: 3, left: 28, right: 28, height: 10 }
        : wall === 'bottom'
          ? { bottom: 3, left: 28, right: 28, height: 10 }
          : wall === 'left'
            ? { left: 3, top: 28, bottom: 28, width: 10 }
            : { right: 3, top: 28, bottom: 28, width: 10 };

    return (
      <div
        key={wall}
        data-exit-wall={wall}
        data-gate-active={isMatchGate ? 'true' : 'false'}
        data-gate-open={isOpen ? 'true' : 'false'}
        className={isOverdrive ? 'overdrive-rainbow' : undefined}
        style={{ ...frameStyle, ...posStyle }}
      >
        {/* Sliding dual vault shutters */}
        <div
          style={{
            position: 'absolute',
            backgroundColor: theme.isDark ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.45)',
            transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
            ...(isHoriz
              ? { left: 0, top: 0, bottom: 0, width: '48%', transform: `translateX(-${shutterOffset}%)` }
              : { left: 0, right: 0, top: 0, height: '48%', transform: `translateY(-${shutterOffset}%)` }),
          }}
        />
        <div
          style={{
            position: 'absolute',
            backgroundColor: theme.isDark ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.45)',
            transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
            ...(isHoriz
              ? { right: 0, top: 0, bottom: 0, width: '48%', transform: `translateX(${shutterOffset}%)` }
              : { left: 0, right: 0, bottom: 0, height: '48%', transform: `translateY(${shutterOffset}%)` }),
          }}
        />
      </div>
    );
  };

  const renderGateArrows = (wall: Wall) => {
    const isMatch = isOverdrive || (activeColor !== null && COLOR_EXIT_WALLS[wall] === activeColor);
    if (!activePiece || !isMatch) return null;
    const col = isOverdrive ? '#FDE047' : theme.blocks[COLOR_EXIT_WALLS[wall]].face;
    const arrowChar = wall === 'top' ? '▲' : wall === 'bottom' ? '▼' : wall === 'left' ? '◀' : '▶';
    const animVars: CSSProperties =
      wall === 'top'
        ? { '--ax0': '0px', '--ay0': '4px', '--ax1': '0px', '--ay1': '-3px' } as CSSProperties
        : wall === 'bottom'
          ? { '--ax0': '0px', '--ay0': '-4px', '--ax1': '0px', '--ay1': '3px' } as CSSProperties
          : wall === 'left'
            ? { '--ax0': '4px', '--ay0': '0px', '--ax1': '-3px', '--ay1': '0px' } as CSSProperties
            : { '--ax0': '-4px', '--ay0': '0px', '--ax1': '3px', '--ay1': '0px' } as CSSProperties;

    const pos: CSSProperties =
      wall === 'top'
        ? { top: 4, left: 0, right: 0, flexDirection: 'row' }
        : wall === 'bottom'
          ? { bottom: 4, left: 0, right: 0, flexDirection: 'row' }
          : wall === 'left'
            ? { left: 4, top: 0, bottom: 0, flexDirection: 'column' }
            : { right: 4, top: 0, bottom: 0, flexDirection: 'column' };

    return (
      <div
        key={`arr-${wall}`}
        className="gate-arrow-flow"
        style={{ position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: 'space-evenly', pointerEvents: 'none', zIndex: 18, color: col, fontSize: 11, fontWeight: 900, textShadow: '0 0 6px #00000099', ...pos, ...animVars }}
      >
        <span>{arrowChar}</span>
        <span>{arrowChar}</span>
        <span>{arrowChar}</span>
      </div>
    );
  };

  const exitVec = (wall: Wall) =>
    wall === 'top' ? [0, -layout.cellSize * 2] : wall === 'bottom' ? [0, layout.cellSize * 2] : wall === 'left' ? [-layout.cellSize * 2, 0] : [layout.cellSize * 2, 0];

  return (
    <div data-testid="color-exit-screen" data-clear-effect={effectId} className="ambient-host-layer" style={{ width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <EndlessTopBar
        theme={theme}
        economy={economy}
        score={state.score}
        wave={state.exitsCount}
        metaLabelOverride={t('endless.exitMeta', { best: Math.max(bestScore, state.score), n: state.movesUntilSpawn })}
        onFinishClick={() => setState((s) => ({ ...s, isGameOver: true }))}
      />

      <main ref={wrapperRef} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 7, paddingInline: 7 }}>
        <EndlessTempoBar
          theme={theme}
          movesTaken={state.movesTaken}
          onboardingHint={t('endless.exitHint')}
          meterFill={state.overdriveCharge / OVERDRIVE_THRESHOLD}
          meterLabel={isOverdrive ? t('endless.overdriveActive') : `${t('endless.overdriveLabel')} ${state.overdriveCharge}/${OVERDRIVE_THRESHOLD}`}
          isOverdrive={isOverdrive}
          overdriveTurnsLeft={state.overdriveTurns}
          multiplier={isOverdrive ? Math.max(2, state.combo * 2) : Math.max(1, state.combo)}
          nextWaveLabel={t('endless.nextWave', { n: state.movesUntilSpawn })}
          maxWidth={layout.framePx}
        />

        <div
          key={state.lastShakeNonce > 0 ? `sh-${state.lastShakeNonce}` : 'sh-0'}
          className={state.lastShakeNonce > 0 ? 'board-micro-shake' : undefined}
          data-testid="color-exit-board-frame"
          style={{
            position: 'relative',
            width: layout.framePx,
            height: layout.framePx,
            borderRadius: 18,
            background: `linear-gradient(175deg, ${theme.board.frameOuter}, ${theme.board.frameInner})`,
            border: `1.5px solid ${isOverdrive ? '#F59E0B' : theme.board.frameBorder}`,
            boxShadow: isOverdrive
              ? `0 6px 0 ${theme.board.frameLip}, 0 0 28px rgba(245,158,11,0.45), 0 18px 34px ${theme.board.frameShadow}`
              : `0 6px 0 ${theme.board.frameLip}, 0 18px 34px ${theme.board.frameShadow}`,
            padding: layout.framePad,
            flexShrink: 0,
          }}
        >
          <BoardSurfaceTexture surfaceStyle={theme.surfaceStyle} width={layout.framePx} height={layout.framePx} radius={18} isDark={theme.isDark} />
          {(['top', 'right', 'bottom', 'left'] as const).map(renderVaultGate)}

          <div ref={gridRef} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp} style={{ position: 'relative', width: layout.gridPx, height: layout.gridPx, borderRadius: 8, backgroundColor: theme.board.cavityBg, boxShadow: `inset 0 3px 8px ${theme.board.cavityShadow}`, overflow: 'hidden', touchAction: 'none' }}>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${MODE_GRID_SIZE}, ${layout.cellSize}px)`, gridTemplateRows: `repeat(${MODE_GRID_SIZE}, ${layout.cellSize}px)` }}>
              {Array.from({ length: MODE_GRID_SIZE * MODE_GRID_SIZE }).map((_, i) => (
                <div key={i} style={{ width: layout.cellSize, height: layout.cellSize, padding: 1 }}>
                  <div style={{ width: '100%', height: '100%', borderRadius: 4, backgroundColor: theme.board.cellSocketBg, border: `1px solid ${theme.board.cellSocketBorder}` }} />
                </div>
              ))}
            </div>

            {(['top', 'right', 'bottom', 'left'] as const).map(renderGateArrows)}

            {/* High-contrast Spawn Telegraph Shadows with 1/2 countdown badge */}
            {state.pendingSpawns.map((sp) => {
              const col = theme.blocks[sp.colorKey].face;
              const cx = (sp.x + sp.width / 2) * layout.cellSize;
              const cy = (sp.y + sp.height / 2) * layout.cellSize;
              return (
                <div key={`swg-${sp.id}`} style={{ pointerEvents: 'none' }}>
                  {sp.cells.map((c) => (
                    <div
                      key={`sw-${sp.id}-${c.dx}-${c.dy}`}
                      data-testid="spawn-warning-shadow"
                      className="spawn-warn-pulse"
                      style={{
                        position: 'absolute',
                        left: (sp.x + c.dx) * layout.cellSize + 3,
                        top: (sp.y + c.dy) * layout.cellSize + 3,
                        width: layout.cellSize - 6,
                        height: layout.cellSize - 6,
                        borderRadius: 7,
                        border: `2.5px dashed ${col}`,
                        backgroundColor: `${col}2E`,
                        boxShadow: theme.isDark ? `inset 0 0 8px ${col}44` : `0 0 0 1px rgba(15,23,42,0.18)`,
                        zIndex: 6,
                      }}
                    />
                  ))}
                  <div
                    data-testid="spawn-countdown-badge"
                    style={{
                      position: 'absolute',
                      left: cx - 10,
                      top: cy - 10,
                      width: 20,
                      height: 20,
                      borderRadius: 999,
                      backgroundColor: sp.riskCountdown ? '#DC2626' : theme.isDark ? 'rgba(15,23,42,0.9)' : '#FFFFFF',
                      border: `2px solid ${sp.riskCountdown ? '#FDE047' : col}`,
                      color: sp.riskCountdown ? '#FFFFFF' : col,
                      fontSize: 10.5,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.28)',
                      zIndex: 8,
                    }}
                  >
                    {state.movesUntilSpawn}
                  </div>
                </div>
              );
            })}

            {state.lastVacuumCells.map((vc, idx) => (
              <div
                key={`vc-${vc.nonce}-${idx}`}
                className="crumb-pop-burst"
                style={{
                  position: 'absolute',
                  left: vc.x * layout.cellSize + layout.cellSize / 2,
                  top: vc.y * layout.cellSize + layout.cellSize / 2,
                  width: layout.cellSize * 0.96,
                  height: layout.cellSize * 0.96,
                  borderRadius: 8,
                  background: `radial-gradient(circle, #FFFFFF, ${theme.blocks[vc.colorKey].face})`,
                  border: `2px solid ${theme.blocks[vc.colorKey].face}`,
                  pointerEvents: 'none',
                  zIndex: 28,
                }}
              />
            ))}

            {state.pieces.map((p) => {
              const targetWall = COLOR_EXIT_WALL_BY_COLOR[p.colorKey];
              const ready = draggingId === p.id && exitReadyWall !== null && (isOverdrive || exitReadyWall === targetWall);
              const animClass =
                landAnim && landAnim.pieceId === p.id
                  ? landAnim.kind === 'spring'
                    ? 'piece-land-spring'
                    : landAnim.kind === 'squash-x'
                      ? 'squash-x'
                      : landAnim.kind === 'squash-y'
                        ? 'squash-y'
                        : 'ice-shake'
                  : undefined;

              return (
                <div
                  key={p.id}
                  data-mode-piece={p.id}
                  data-piece-color={p.colorKey}
                  data-risk-countdown={p.riskCountdown ?? undefined}
                  data-petrified={p.petrifiedTurns ?? undefined}
                  ref={(el) => { if (el) pieceElsRef.current.set(p.id, el); else pieceElsRef.current.delete(p.id); }}
                  onPointerDown={(e) => handlePiecePointerDown(e, p)}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: p.width * layout.cellSize,
                    height: p.height * layout.cellSize,
                    transform: `translate3d(${p.x * layout.cellSize}px, ${p.y * layout.cellSize}px, 0)`,
                    zIndex: draggingId === p.id ? 30 : 12,
                    touchAction: 'none',
                    cursor: vaporizeMode ? 'pointer' : (p.petrifiedTurns ?? 0) > 0 ? 'not-allowed' : 'grab',
                    outline: vaporizeMode ? `2.5px solid ${theme.text.danger}` : ready ? '2.5px solid #FFFFFF' : undefined,
                    borderRadius: 7,
                    willChange: 'transform',
                  }}
                >
                  <div
                    key={landAnim?.pieceId === p.id ? `in-${landAnim.nonce}` : 'in-0'}
                    className={animClass}
                    style={{ width: '100%', height: '100%', position: 'relative' }}
                  >
                    {(p.riskCountdown ?? 0) > 0 && (
                      <div
                        className="risk-ring-pulse"
                        style={{
                          position: 'absolute',
                          inset: -2,
                          borderRadius: 9,
                          border: `2px solid ${(p.riskCountdown ?? 0) <= 2 ? '#EF4444' : '#FDE047'}`,
                          pointerEvents: 'none',
                        }}
                      />
                    )}
                    {renderEndlessPieceSvg(p, layout.cellSize, theme, skinId, draggingId === p.id, {
                      distinctOutline: true,
                      riskCountdown: p.riskCountdown,
                      petrifiedTurns: p.petrifiedTurns,
                    })}
                  </div>
                </div>
              );
            })}

            {state.lastExitAnim && (() => {
              const [dx, dy] = exitVec(state.lastExitAnim.wall);
              const x0 = state.lastExitAnim.piece.x * layout.cellSize;
              const y0 = state.lastExitAnim.piece.y * layout.cellSize;
              return (
                <div key={`exit-${state.lastExitAnim.nonce}`} className="exit-slide-burst" style={{ position: 'absolute', left: 0, top: 0, '--ex0': `${x0}px`, '--ey0': `${y0}px`, '--ex1': `${x0 + dx}px`, '--ey1': `${y0 + dy}px`, pointerEvents: 'none', zIndex: 40 } as CSSProperties}>
                  {renderEndlessPieceSvg(state.lastExitAnim.piece, layout.cellSize, theme, skinId, true, { distinctOutline: true })}
                </div>
              );
            })()}

            {state.lastPopup && (
              <div
                key={`pop-${state.lastPopup.nonce}`}
                className="combo-float-up"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '44%',
                  padding: '5px 12px',
                  borderRadius: 999,
                  backgroundColor:
                    state.lastPopup.kind === 'vacuum'
                      ? '#7C3AED'
                      : state.lastPopup.kind === 'overdrive'
                        ? '#D97706'
                        : theme.text.accent,
                  color: '#FFFFFF',
                  fontSize: 13.5,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  zIndex: 45,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                }}
              >
                {state.lastPopup.kind === 'vacuum'
                  ? `${t('endless.colorVacuum')} ${state.lastPopup.text}`
                  : state.lastPopup.kind === 'overdrive'
                    ? `${t('endless.overdrivePopup')}`
                    : state.lastPopup.text}
              </div>
            )}

            {petrifiedToast > 0 && (
              <div
                key={`pt-${petrifiedToast}`}
                className="combo-float-up"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '52%',
                  padding: '4px 11px',
                  borderRadius: 999,
                  backgroundColor: '#334155',
                  color: '#F8FAFC',
                  fontSize: 11.5,
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  zIndex: 46,
                }}
              >
                {t('endless.petrifiedHint')}
              </div>
            )}
          </div>
        </div>
      </main>

      <EndlessModeFooter theme={theme} economy={economy} canUndo={state.undoStack.length > 0} vaporizeMode={vaporizeMode} onUndo={handleUndo} onVaporizeToggle={() => economy.boosters.override <= 0 ? onOpenShop() : setVaporizeMode((v) => !v)} onCancelVaporize={() => setVaporizeMode(false)} />

      {state.isGameOver && (
        <EndlessGameOverModal
          theme={theme}
          score={state.score}
          coinReward={calculateEndlessCoinReward(state.score, state.exitsCount)}
          isNewRecord={state.isNewRecord}
          rescueUsed={state.rescueUsed}
          titleOverride={t('endless.jammed')}
          onRescueCoins={() => { if (!onSpendCoins(ENDLESS_RESCUE_COST)) { onOpenShop(); return; } soundEngine.playComboClear(2); setState((s) => applyColorExitRescue(s)); }}
          onRescueAd={async () => { await onRescueAd(); setState((s) => applyColorExitRescue(s)); }}
          onOpenLeaderboard={onOpenLeaderboard}
          onFinishSession={handleFinish}
        />
      )}
    </div>
  );
}
