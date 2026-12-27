import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { getClearEffectSpec, type BlockSkinId, type ClearEffectId } from '../../core/CosmeticRegistry';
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
  applyColorClashRescue,
  createInitialColorClashState,
  findNearMatchPairs,
  makeColorClashSnapshot,
  previewColorClash,
  resolveColorClashMove,
  triggerLightningBlock,
  type ColorClashState,
} from '../../core/endlessModes/colorClashEngine';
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

interface ColorClashScreenProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  skinId: BlockSkinId;
  effectId: ClearEffectId;
  onConsumeBooster: (type: keyof BoosterInventory) => boolean;
  onSpendCoins: (amount: number) => boolean;
  onAddCoins: (amount: number) => void;
  onRecordEndlessProgress: (score: number, matched: number, combo: number) => void;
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
  samples: VelocitySample[];
}

export function ColorClashScreen({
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
}: ColorClashScreenProps) {
  const { t } = useI18n();
  const clearEffect = getClearEffectSpec(effectId);
  const [state, setState] = useState<ColorClashState>(() => createInitialColorClashState());
  const [bestScore, setBestScore] = useState(() => getModeBestScore('color_clash'));
  const [vaporizeMode, setVaporizeMode] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragSnap, setDragSnap] = useState<{ id: string; x: number; y: number } | null>(null);
  const [previewIds, setPreviewIds] = useState<Set<string>>(() => new Set());
  const [landAnim, setLandAnim] = useState<{ pieceId: string; kind: 'spring' | 'squash-x' | 'squash-y'; nonce: number } | null>(null);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const pieceElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragRef = useRef<ActiveDrag | null>(null);
  const stateRef = useRef(state);
  const lastPreviewRef = useRef('');
  const lastSnapRef = useRef('');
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
    const framePad = 10;
    const maxSq = Math.min(Math.max(240, container.w - 14), Math.max(240, container.h - 68), 464);
    const cellSize = Math.floor((maxSq - framePad * 2) / MODE_GRID_SIZE);
    const gridPx = cellSize * MODE_GRID_SIZE;
    const framePx = gridPx + framePad * 2;
    return { cellSize, gridPx, framePx, framePad };
  }, [container.w, container.h]);

  const nearMatchPairs = useMemo(() => {
    const virt = dragSnap
      ? state.pieces.map((p) => (p.id === dragSnap.id ? { ...p, x: dragSnap.x, y: dragSnap.y } : p))
      : state.pieces;
    return findNearMatchPairs(virt);
  }, [state.pieces, dragSnap]);

  const triggerLandAnim = useCallback((pieceId: string, kind: 'spring' | 'squash-x' | 'squash-y') => {
    const nonce = Date.now() + Math.random();
    setLandAnim({ pieceId, kind, nonce });
    window.setTimeout(() => {
      setLandAnim((cur) => (cur && cur.nonce === nonce ? null : cur));
    }, 240);
  }, []);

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
        undoStack: [...cur.undoStack.slice(-14), makeColorClashSnapshot(cur)],
      });
      setVaporizeMode(false);
      return;
    }
    try { gridRef.current?.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    markBoardInteractionStart(e.pointerId);
    lastPreviewRef.current = '';
    lastSnapRef.current = `${piece.id}:${piece.x},${piece.y}`;
    const samples: VelocitySample[] = [];
    recordVelocitySample(samples, e.clientX, e.clientY, performance.now());
    dragRef.current = {
      pieceId: piece.id, pointerId: e.pointerId,
      startX: e.clientX, startY: e.clientY,
      originFx: piece.x, originFy: piece.y,
      curFx: piece.x, curFy: piece.y,
      samples,
    };
    setDraggingId(piece.id);
    setDragSnap({ id: piece.id, x: piece.x, y: piece.y });
  }, [vaporizeMode, onConsumeBooster, onHaptic, onOpenShop]);

  const handlePointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    markBoardTouch();
    const cur = stateRef.current;
    const piece = cur.pieces.find((p) => p.id === d.pieceId);
    if (!piece) return;

    recordVelocitySample(d.samples, e.clientX, e.clientY, performance.now());
    const tx = d.originFx + (e.clientX - d.startX) / layout.cellSize;
    const ty = d.originFy + (e.clientY - d.startY) / layout.cellSize;
    const stepped = stepSmoothSlide(piece, d.curFx, d.curFy, tx, ty, cur.pieces);
    d.curFx = stepped.fx;
    d.curFy = stepped.fy;

    if (stepped.hitX || stepped.hitY) {
      const now = performance.now();
      if (now - lastClackRef.current > 210 && Math.hypot(tx - stepped.fx, ty - stepped.fy) > 0.25) {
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
    const sn = snapGridPiece(piece, stepped.fx, stepped.fy, cur.pieces);
    const snapKey = `${piece.id}:${sn.x},${sn.y}`;
    if (snapKey !== lastSnapRef.current) {
      lastSnapRef.current = snapKey;
      setDragSnap({ id: piece.id, x: sn.x, y: sn.y });
    }
    const pv = previewColorClash(cur.pieces, piece.id, sn.x, sn.y);
    const key = Array.from(pv).sort().join(',');
    if (key !== lastPreviewRef.current) {
      lastPreviewRef.current = key;
      setPreviewIds(pv);
    }
  }, [layout.cellSize, triggerLandAnim]);

  const handlePointerUp = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    markBoardInteractionEnd(e.pointerId);
    if (!d || d.pointerId !== e.pointerId) return;
    try { gridRef.current?.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    dragRef.current = null;
    lastPreviewRef.current = '';
    lastSnapRef.current = '';
    setDraggingId(null);
    setDragSnap(null);
    setPreviewIds(new Set());

    const cur = stateRef.current;
    const piece = cur.pieces.find((p) => p.id === d.pieceId);
    if (!piece) return;

    const dragDistPx = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
    if (piece.specialKind === 'lightning' && dragDistPx < 10) {
      const lres = triggerLightningBlock(cur, piece.id);
      if (lres.clearedCount > 0) {
        soundEngine.playSpecialBlast();
        onHaptic([18, 26, 18, 26]);
        const isNew = recordModeBestScore('color_clash', lres.next.score);
        if (isNew) setBestScore(lres.next.score);
        onRecordEndlessProgress(lres.next.score, 1, lres.next.maxCombo);
        setState({ ...lres.next, isNewRecord: isNew || lres.next.isNewRecord });
      }
      return;
    }

    const sn = snapGridPiece(piece, d.curFx, d.curFy, cur.pieces);
    const flick = detectFlickDirection(d.samples, layout.cellSize, performance.now());
    let destX = sn.x;
    let destY = sn.y;
    let isFlick = false;
    if (flick) {
      const dest = computeFlickDestination(piece, sn.x, sn.y, flick.dx, flick.dy, cur.pieces);
      if (dest.stepsMoved > 0 || dest.x !== piece.x || dest.y !== piece.y) {
        destX = dest.x;
        destY = dest.y;
        isFlick = true;
        soundEngine.playFlickWhoosh();
      }
    }

    const res = resolveColorClashMove(cur, piece.id, destX, destY);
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
    if (res.matchedCount >= 3 || res.specialTriggered) {
      if (res.spawnedSpecial) {
        achievementStore.incrementStat('colorClashSpecials', 1);
      }
      achievementStore.setStatMax('maxCombo', res.next.maxCombo);
      dailyMissionStore.recordEvent({ type: 'endless_score', score: res.next.score });
      dailyMissionStore.recordEvent({ type: 'combo', combo: res.next.maxCombo });
      if (res.specialTriggered || res.spawnedSpecial) {
        soundEngine.playSpecialBlast();
        onHaptic([18, 28, 18, 24]);
      } else {
        soundEngine.playComboClear(res.combo);
        onHaptic([14, 22, 14]);
      }
      const isNew = recordModeBestScore('color_clash', res.next.score);
      if (isNew) setBestScore(res.next.score);
      onRecordEndlessProgress(res.next.score, 1, res.next.maxCombo);
      setState({ ...res.next, isNewRecord: isNew || res.next.isNewRecord });
    } else {
      const el = pieceElsRef.current.get(piece.id);
      if (el) {
        el.style.transition = isFlick
          ? 'transform 150ms cubic-bezier(0.22, 1.24, 0.36, 1)'
          : 'transform 115ms cubic-bezier(0.22, 1.2, 0.36, 1)';
        el.style.transform = `translate3d(${destX * layout.cellSize}px, ${destY * layout.cellSize}px, 0)`;
      }
      soundEngine.playBlockClack();
      triggerLandAnim(piece.id, 'spring');
      setState(res.next);
    }
  }, [layout.cellSize, onHaptic, onRecordEndlessProgress, triggerLandAnim]);

  const handleUndo = () => {
    if (state.undoStack.length === 0) return;
    if (!onConsumeBooster('undo')) { onOpenShop(); return; }
    soundEngine.playLatchClick();
    const last = state.undoStack[state.undoStack.length - 1];
    setState({ ...state, ...last, isGameOver: false, lastPoppedCells: [], lastLightningBeams: [], undoStack: state.undoStack.slice(0, -1) });
  };

  const handleFinish = () => {
    if (!rewardClaimed) {
      const coins = calculateEndlessCoinReward(state.score, state.matchedBlocksTotal);
      if (coins > 0) onAddCoins(coins);
      recordModeBestScore('color_clash', state.score);
      setRewardClaimed(true);
    }
    onExit();
  };

  const popupLabel = () => {
    if (!state.lastPopup) return '';
    if (state.lastPopup.kind === 'lightning_spawn') return `${t('endless.lightningSpawn')} ${state.lastPopup.text}`;
    if (state.lastPopup.kind === 'prism_spawn') return `${t('endless.prismSpawn')} ${state.lastPopup.text}`;
    if (state.lastPopup.kind === 'lightning_blast') return `${t('endless.lightningBlast')} ${state.lastPopup.text}`;
    if (state.lastPopup.kind === 'prism_sweep') return `${t('endless.prismSweep')} ${state.lastPopup.text}`;
    return state.lastPopup.text;
  };

  return (
    <div data-testid="color-clash-screen" data-clear-effect={effectId} className="ambient-host-layer" style={{ width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <EndlessTopBar
        theme={theme}
        economy={economy}
        score={state.score}
        wave={state.matchedBlocksTotal}
        metaLabelOverride={t('endless.clashMeta', { best: Math.max(bestScore, state.score), c: state.combo })}
        onFinishClick={() => setState((s) => ({ ...s, isGameOver: true }))}
      />

      <main ref={wrapperRef} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 7, paddingInline: 7 }}>
        <EndlessTempoBar
          theme={theme}
          movesTaken={state.movesTaken}
          onboardingHint={t('endless.clashHint')}
          meterFill={Math.min(1, state.combo / 4)}
          meterLabel={t('endless.tempoCombo', { c: state.combo })}
          multiplier={Math.max(1, state.combo)}
          nextWaveLabel={t('endless.nextSpawn', { n: 1 })}
          maxWidth={layout.framePx}
        />

        <div
          key={state.lastShakeNonce > 0 ? `sh-${state.lastShakeNonce}` : 'sh-0'}
          className={state.lastShakeNonce > 0 ? 'board-micro-shake' : undefined}
          data-testid="color-clash-board-frame"
          style={{ position: 'relative', width: layout.framePx, height: layout.framePx, borderRadius: 16, background: `linear-gradient(175deg, ${theme.board.frameOuter}, ${theme.board.frameInner})`, border: `1.5px solid ${theme.board.frameBorder}`, boxShadow: `0 6px 0 ${theme.board.frameLip}, 0 18px 34px ${theme.board.frameShadow}`, padding: layout.framePad, flexShrink: 0 }}
        >
          <BoardSurfaceTexture surfaceStyle={theme.surfaceStyle} width={layout.framePx} height={layout.framePx} radius={16} isDark={theme.isDark} />

          <div ref={gridRef} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp} style={{ position: 'relative', width: layout.gridPx, height: layout.gridPx, borderRadius: 8, backgroundColor: theme.board.cavityBg, boxShadow: `inset 0 3px 8px ${theme.board.cavityShadow}`, overflow: 'hidden', touchAction: 'none' }}>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${MODE_GRID_SIZE}, ${layout.cellSize}px)`, gridTemplateRows: `repeat(${MODE_GRID_SIZE}, ${layout.cellSize}px)` }}>
              {Array.from({ length: MODE_GRID_SIZE * MODE_GRID_SIZE }).map((_, i) => (
                <div key={i} style={{ width: layout.cellSize, height: layout.cellSize, padding: 1 }}>
                  <div style={{ width: '100%', height: '100%', borderRadius: 4, backgroundColor: theme.board.cellSocketBg, border: `1px solid ${theme.board.cellSocketBorder}` }} />
                </div>
              ))}
            </div>

            {/* High-contrast Spawn Telegraph Shadows with 1 badge */}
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
                        boxShadow: theme.isDark ? `inset 0 0 8px ${col}44` : '0 0 0 1px rgba(15,23,42,0.18)',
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
                      backgroundColor: theme.isDark ? 'rgba(15,23,42,0.9)' : '#FFFFFF',
                      border: `2px solid ${col}`,
                      color: col,
                      fontSize: 10.5,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.28)',
                      zIndex: 8,
                    }}
                  >
                    1
                  </div>
                </div>
              );
            })}

            {/* Lightning Row + Column Beams */}
            {state.lastLightningBeams.map((bm, idx) => (
              <div key={`lb-${bm.nonce}-${idx}`} style={{ pointerEvents: 'none' }}>
                <div
                  className="lightning-beam-flash"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: bm.row * layout.cellSize + layout.cellSize * 0.18,
                    height: layout.cellSize * 0.64,
                    background: 'linear-gradient(180deg, rgba(56,189,248,0), #FEF08A, #FFFFFF, #FEF08A, rgba(56,189,248,0))',
                    boxShadow: '0 0 18px #38BDF8',
                    zIndex: 35,
                  }}
                />
                <div
                  className="lightning-beam-flash"
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: bm.col * layout.cellSize + layout.cellSize * 0.18,
                    width: layout.cellSize * 0.64,
                    background: 'linear-gradient(90deg, rgba(56,189,248,0), #FEF08A, #FFFFFF, #FEF08A, rgba(56,189,248,0))',
                    boxShadow: '0 0 18px #38BDF8',
                    zIndex: 35,
                  }}
                />
              </div>
            ))}

            {state.lastPoppedCells.map((b, idx) => (
              <div
                key={`pb-${b.nonce}-${idx}`}
                className="crumb-pop-burst"
                style={{ position: 'absolute', left: b.x * layout.cellSize + layout.cellSize / 2, top: b.y * layout.cellSize + layout.cellSize / 2, width: layout.cellSize * 0.95, height: layout.cellSize * 0.95, borderRadius: 8, background: clearEffect.bandGradient, border: `2.5px solid ${theme.blocks[b.colorKey].face}`, pointerEvents: 'none', zIndex: 28 }}
              />
            ))}

            {state.pieces.map((p) => {
              const willPop = previewIds.has(p.id);
              const animClass =
                landAnim && landAnim.pieceId === p.id
                  ? landAnim.kind === 'spring'
                    ? 'piece-land-spring'
                    : landAnim.kind === 'squash-x'
                      ? 'squash-x'
                      : 'squash-y'
                  : undefined;

              return (
                <div
                  key={p.id}
                  data-clash-piece={p.id}
                  data-piece-color={p.colorKey}
                  data-special-kind={p.specialKind ?? undefined}
                  className={willPop ? 'clash-glow-pulse' : undefined}
                  ref={(el) => { if (el) pieceElsRef.current.set(p.id, el); else pieceElsRef.current.delete(p.id); }}
                  onPointerDown={(e) => handlePiecePointerDown(e, p)}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: p.width * layout.cellSize,
                    height: p.height * layout.cellSize,
                    transform: `translate3d(${p.x * layout.cellSize}px, ${p.y * layout.cellSize}px, 0)`,
                    zIndex: draggingId === p.id ? 30 : willPop ? 20 : 12,
                    touchAction: 'none',
                    cursor: vaporizeMode ? 'pointer' : 'grab',
                    outline: vaporizeMode ? `2.5px solid ${theme.text.danger}` : willPop ? '2.5px solid #FFFFFF' : undefined,
                    borderRadius: 7,
                    willChange: 'transform',
                  }}
                >
                  <div
                    key={landAnim?.pieceId === p.id ? `in-${landAnim.nonce}` : 'in-0'}
                    className={animClass}
                    style={{ width: '100%', height: '100%' }}
                  >
                    {renderEndlessPieceSvg(p, layout.cellSize, theme, skinId, draggingId === p.id, {
                      distinctOutline: true,
                      specialKind: p.specialKind,
                    })}
                  </div>
                </div>
              );
            })}

            {/* Live "2/3" Near-Match Energy Bridge & Badge */}
            {nearMatchPairs.map((pair) => {
              const col = theme.blocks[pair.colorKey].face;
              const isHoriz = pair.orientation === 'h';
              return (
                <div key={`nm-${pair.idA}-${pair.idB}`} style={{ pointerEvents: 'none' }}>
                  <div
                    style={{
                      position: 'absolute',
                      left: pair.midX * layout.cellSize - (isHoriz ? 10 : 3),
                      top: pair.midY * layout.cellSize - (isHoriz ? 3 : 10),
                      width: isHoriz ? 20 : 6,
                      height: isHoriz ? 6 : 20,
                      borderRadius: 99,
                      backgroundColor: '#FFFFFF',
                      boxShadow: `0 0 10px ${col}, 0 0 5px #FFFFFF`,
                      zIndex: 24,
                    }}
                  />
                  <div
                    data-testid="near-match-badge"
                    className="near-match-pulse"
                    style={{
                      position: 'absolute',
                      left: pair.midX * layout.cellSize,
                      top: pair.midY * layout.cellSize,
                      padding: '2px 6px',
                      borderRadius: 999,
                      backgroundColor: '#0F172A',
                      border: `2px solid ${col}`,
                      color: '#FFFFFF',
                      fontSize: 9.5,
                      fontWeight: 900,
                      lineHeight: 1.15,
                      boxShadow: `0 0 10px ${col}`,
                      zIndex: 26,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    2/3
                  </div>
                </div>
              );
            })}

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
                    state.lastPopup.kind === 'prism_spawn' || state.lastPopup.kind === 'prism_sweep'
                      ? '#7C3AED'
                      : state.lastPopup.kind === 'lightning_spawn' || state.lastPopup.kind === 'lightning_blast'
                        ? '#0284C7'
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
                {popupLabel()}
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
          coinReward={calculateEndlessCoinReward(state.score, state.matchedBlocksTotal)}
          isNewRecord={state.isNewRecord}
          rescueUsed={state.rescueUsed}
          onRescueCoins={() => { if (!onSpendCoins(ENDLESS_RESCUE_COST)) { onOpenShop(); return; } soundEngine.playComboClear(2); setState((s) => applyColorClashRescue(s)); }}
          onRescueAd={async () => { await onRescueAd(); setState((s) => applyColorClashRescue(s)); }}
          onOpenLeaderboard={onOpenLeaderboard}
          onFinishSession={handleFinish}
        />
      )}
    </div>
  );
}
