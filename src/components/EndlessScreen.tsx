import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { ThemeDefinition } from '../core/ThemeConfig';
import {
  getClearEffectSpec,
  type BlockSkinId,
  type ClearEffectId,
} from '../core/CosmeticRegistry';
import type { BoosterInventory, EconomyState } from '../core/EconomyStore';
import {
  ENDLESS_GRID_SIZE,
  ENDLESS_RESCUE_COST,
  calculateEndlessCoinReward,
  calculateLineClearPoints,
  checkEndlessGateEntry,
  clearLinesAndSplit,
  createInitialEndlessState,
  detectEndlessDeadlock,
  findEndlessDropPos,
  generateEndlessWave,
  previewEndlessLineClears,
  snapEndlessPiece,
  stepEndlessDrag,
  thawEndlessIce,
  type EndlessGateSpec,
  type EndlessPiece,
  type EndlessSnapshot,
  type EndlessState,
  type LineClearPreview,
} from '../core/EndlessEngine';
import { soundEngine } from '../audio/SoundEngine';
import { useI18n } from '../i18n';
import { renderEndlessPieceSvg, renderMiniShape } from './endless/EndlessPieceSvg';
import { BoardSurfaceTexture } from './visuals/BoardSurfaceTexture';
import { EndlessBoosterDock, EndlessTopBar } from './endless/EndlessHud';
import { EndlessGameOverModal } from './endless/EndlessGameOverModal';

interface EndlessScreenProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  skinId: BlockSkinId;
  effectId: ClearEffectId;
  onConsumeBooster: (type: keyof BoosterInventory) => boolean;
  onSpendCoins: (amount: number) => boolean;
  onAddCoins: (amount: number) => void;
  onRecordHighScore: (score: number) => boolean;
  onRecordEndlessProgress: (score: number, linesJustCleared: number, combo: number) => void;
  onRescueAd: () => Promise<void>;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onHaptic: (pattern?: number | number[]) => void;
  onExit: () => void;
}

type EndlessBoosterMode = 'none' | 'hold_pick' | 'vaporize_pick';

interface ActiveDrag {
  pieceId: string;
  pointerId: number;
  startX: number;
  startY: number;
  originFx: number;
  originFy: number;
  curFx: number;
  curFy: number;
  active: boolean;
}

const FRAME_PAD = 8;
const GATE_THICK = 30;
const GATE_GAP = 2;
const DRAG_DEADZONE_PX = 2;
export function EndlessScreen({
  theme,
  economy,
  skinId,
  effectId,
  onConsumeBooster,
  onSpendCoins,
  onAddCoins,
  onRecordHighScore,
  onRecordEndlessProgress,
  onRescueAd,
  onOpenShop,
  onOpenLeaderboard,
  onHaptic,
  onExit,
}: EndlessScreenProps) {
  const { t } = useI18n();
  const clearEffect = getClearEffectSpec(effectId);
  const [state, setState] = useState<EndlessState>(() => createInitialEndlessState());
  const [boosterMode, setBoosterMode] = useState<EndlessBoosterMode>('none');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoveredGateId, setHoveredGateId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<LineClearPreview>({ rows: [], cols: [] });
  const [landAnim, setLandAnim] = useState<{ pieceId: string; nonce: number } | null>(null);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<ActiveDrag | null>(null);
  const lastPreviewKeyRef = useRef('');
  const pieceElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const stateRef = useRef<EndlessState>(state);
  stateRef.current = state;

  const [container, setContainer] = useState({ w: 366, h: 460 });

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
    const availW = Math.max(240, container.w - 16);
    const availH = Math.max(240, container.h - 20);
    const maxSq = Math.min(availW, availH, 480);
    const rawGrid = maxSq - (FRAME_PAD + GATE_GAP + GATE_THICK) * 2;
    const cellSize = Math.floor(rawGrid / ENDLESS_GRID_SIZE);
    const gridPx = cellSize * ENDLESS_GRID_SIZE;
    const framePx = gridPx + FRAME_PAD * 2;
    const stagePx = framePx + (GATE_GAP + GATE_THICK) * 2;
    const gridOffset = GATE_GAP + GATE_THICK + FRAME_PAD;
    return { cellSize, gridPx, framePx, stagePx, gridOffset };
  }, [container.w, container.h]);

  const makeSnapshot = (s: EndlessState): EndlessSnapshot => ({
    pieces: s.pieces.map((p) => ({ ...p, cells: [...p.cells] })),
    gates: s.gates.map((g) => ({
      ...g,
      piece: g.piece ? { ...g.piece, cells: [...g.piece.cells] } : null,
    })),
    heldPiece: s.heldPiece ? { ...s.heldPiece, cells: [...s.heldPiece.cells] } : null,
    score: s.score,
    wave: s.wave,
    combo: s.combo,
    movesSinceClear: s.movesSinceClear,
    totalLinesCleared: s.totalLinesCleared,
    maxCombo: s.maxCombo,
  });

  const applyPostAction = useCallback(
    (
      base: EndlessState,
      piecesAfterAction: EndlessPiece[],
      gatesAfterAction: EndlessGateSpec[],
      snapshot: EndlessSnapshot,
      forceRows: number[] = []
    ) => {
      const clearRes = clearLinesAndSplit(piecesAfterAction, forceRows);
      const totalLines = clearRes.clearedRows.length + clearRes.clearedCols.length;
      let nextCombo = base.combo;
      let nextMovesSince = base.movesSinceClear + 1;
      let gainedPts = 0;
      let popup: EndlessState['lastPointsPopup'] = base.lastPointsPopup;

      if (totalLines > 0) {
        nextCombo = base.movesSinceClear <= 3 ? base.combo + 1 : 1;
        nextMovesSince = 0;
        gainedPts = calculateLineClearPoints(clearRes.clearedCellsCount, totalLines, nextCombo);
        soundEngine.playComboClear(nextCombo);
        onHaptic([14, 20, 14]);
        popup = {
          text: nextCombo > 1 ? `+${gainedPts} · COMBO x${nextCombo}` : `+${gainedPts}`,
          combo: nextCombo,
          nonce: Date.now() + Math.random(),
        };
      }

      const nextScore = base.score + gainedPts;
      const nextTotalLines = base.totalLinesCleared + totalLines;
      const nextMaxCombo = Math.max(base.maxCombo, totalLines > 0 ? nextCombo : 0);
      const isNewRec = onRecordHighScore(nextScore) || base.isNewRecord;
      if (gainedPts > 0 || totalLines > 0) {
        onRecordEndlessProgress(nextScore, totalLines, nextMaxCombo);
      }

      // Auto-load next wave when all 4 gates in current wave are empty
      let nextGates = gatesAfterAction;
      let nextWave = base.wave;
      if (nextGates.every((g) => g.piece === null)) {
        nextGates = generateEndlessWave(clearRes.pieces, nextScore);
        nextWave += 1;
        soundEngine.playLatchClick();
      }

      const deadlocked =
        base.heldPiece === null && detectEndlessDeadlock(clearRes.pieces, nextGates);

      setState({
        ...base,
        pieces: clearRes.pieces,
        gates: nextGates,
        score: nextScore,
        wave: nextWave,
        combo: nextCombo,
        movesSinceClear: nextMovesSince,
        totalLinesCleared: nextTotalLines,
        maxCombo: nextMaxCombo,
        isGameOver: deadlocked,
        isNewRecord: isNewRec,
        lastClearedRows: clearRes.clearedRows,
        lastClearedCols: clearRes.clearedCols,
        lastPointsPopup: popup,
        undoStack: [...base.undoStack.slice(-14), snapshot],
      });
    },
    [onHaptic, onRecordHighScore, onRecordEndlessProgress]
  );

  // Pull block from one of the 4 wave gates
  const handleGateClick = useCallback(
    (gate: EndlessGateSpec) => {
      if (state.isGameOver || !gate.piece || boosterMode !== 'none') return;
      soundEngine.unlock();
      const check = checkEndlessGateEntry(gate, state.pieces);
      if (!check.canEnter) {
        soundEngine.playBumpThud();
        onHaptic(22);
        return;
      }

      soundEngine.playDrawerSlide();
      soundEngine.playLatchClick();
      onHaptic(12);

      const snap = makeSnapshot(state);
      const spawned: EndlessPiece = {
        ...gate.piece,
        x: check.entryPos.x,
        y: check.entryPos.y,
      };
      const thawed = thawEndlessIce(state.pieces);
      const nextPieces = [...thawed, spawned];
      const nextGates = state.gates.map((g) =>
        g.id === gate.id ? { ...g, piece: null } : g
      );

      setHoveredGateId(null);
      const ln = Date.now() + Math.random();
      setLandAnim({ pieceId: spawned.id, nonce: ln });
      window.setTimeout(() => setLandAnim((c) => (c && c.nonce === ln ? null : c)), 250);
      applyPostAction(state, nextPieces, nextGates, snap);
    },
    [state, boosterMode, onHaptic, applyPostAction]
  );

  const handlePiecePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, piece: EndlessPiece) => {
      if (state.isGameOver) return;
      e.stopPropagation();
      soundEngine.unlock();

      if (boosterMode === 'hold_pick') {
        if (state.heldPiece || (piece.iceCount ?? 0) > 0) return;
        if (!onConsumeBooster('hold')) {
          onOpenShop();
          return;
        }
        soundEngine.playLatchClick();
        const snap = makeSnapshot(state);
        setState({
          ...state,
          pieces: state.pieces.filter((p) => p.id !== piece.id),
          heldPiece: piece,
          undoStack: [...state.undoStack.slice(-14), snap],
        });
        setBoosterMode('none');
        return;
      }

      if (boosterMode === 'vaporize_pick') {
        if (!onConsumeBooster('override')) {
          onOpenShop();
          return;
        }
        soundEngine.playComboClear(2);
        onHaptic([16, 20, 16]);
        const snap = makeSnapshot(state);
        setState({
          ...state,
          pieces: state.pieces.filter((p) => p.id !== piece.id),
          isGameOver: false,
          undoStack: [...state.undoStack.slice(-14), snap],
        });
        setBoosterMode('none');
        return;
      }

      if ((piece.iceCount ?? 0) > 0) {
        soundEngine.playBumpThud();
        onHaptic(14);
        return;
      }

      try {
        stageRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      lastPreviewKeyRef.current = '';
      dragRef.current = {
        pieceId: piece.id,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originFx: piece.x,
        originFy: piece.y,
        curFx: piece.x,
        curFy: piece.y,
        active: false,
      };
      setDraggingId(piece.id);
    },
    [state, boosterMode, onConsumeBooster, onOpenShop, onHaptic]
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      if (!d.active) {
        if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < DRAG_DEADZONE_PX) {
          return;
        }
        d.active = true;
      }

      const piece = stateRef.current.pieces.find((p) => p.id === d.pieceId);
      if (!piece) return;

      const targetFx = d.originFx + (e.clientX - d.startX) / layout.cellSize;
      const targetFy = d.originFy + (e.clientY - d.startY) / layout.cellSize;
      const stepped = stepEndlessDrag(
        piece,
        d.curFx,
        d.curFy,
        targetFx,
        targetFy,
        stateRef.current.pieces
      );
      d.curFx = stepped.fx;
      d.curFy = stepped.fy;

      const el = pieceElsRef.current.get(piece.id);
      if (el) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${stepped.fx * layout.cellSize}px, ${stepped.fy * layout.cellSize}px, 0)`;
      }

      // Live 9/9 row & column clear preview when snapped target changes
      const snapped = snapEndlessPiece(piece, stepped.fx, stepped.fy, stateRef.current.pieces);
      const pv = previewEndlessLineClears(piece, snapped.x, snapped.y, stateRef.current.pieces);
      const key = `${pv.rows.join(',')}|${pv.cols.join(',')}`;
      if (key !== lastPreviewKeyRef.current) {
        lastPreviewKeyRef.current = key;
        setDragPreview(pv);
      }
    },
    [layout.cellSize]
  );

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      try {
        stageRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      dragRef.current = null;
      lastPreviewKeyRef.current = '';
      setDraggingId(null);
      setDragPreview({ rows: [], cols: [] });

      const cur = stateRef.current;
      const piece = cur.pieces.find((p) => p.id === d.pieceId);
      if (!piece) return;

      const snapped = snapEndlessPiece(piece, d.curFx, d.curFy, cur.pieces);
      const el = pieceElsRef.current.get(piece.id);
      if (el) {
        el.style.transition = 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = `translate3d(${snapped.x * layout.cellSize}px, ${snapped.y * layout.cellSize}px, 0)`;
      }

      if (snapped.x !== piece.x || snapped.y !== piece.y) {
        soundEngine.playBlockClack();
        const ln = Date.now() + Math.random();
        setLandAnim({ pieceId: piece.id, nonce: ln });
        window.setTimeout(() => setLandAnim((c) => (c && c.nonce === ln ? null : c)), 250);
        const snap = makeSnapshot(cur);
        const movedPieces = cur.pieces.map((p) =>
          p.id === piece.id ? { ...p, x: snapped.x, y: snapped.y } : p
        );
        const thawed = thawEndlessIce(movedPieces, piece.id);
        applyPostAction(cur, thawed, cur.gates, snap);
      }
    },
    [layout.cellSize, applyPostAction]
  );

  const handleDropHeld = () => {
    if (!state.heldPiece) return;
    const pos = findEndlessDropPos(state.heldPiece, state.pieces);
    if (!pos) {
      soundEngine.playBumpThud();
      return;
    }
    soundEngine.playBlockClack();
    const snap = makeSnapshot(state);
    const nextPieces = [...state.pieces, { ...state.heldPiece, x: pos.x, y: pos.y }];
    const baseWithoutHeld: EndlessState = { ...state, heldPiece: null };
    applyPostAction(baseWithoutHeld, nextPieces, state.gates, snap);
  };

  const handleUndo = () => {
    if (state.undoStack.length === 0) return;
    if (!onConsumeBooster('undo')) {
      onOpenShop();
      return;
    }
    soundEngine.playLatchClick();
    const last = state.undoStack[state.undoStack.length - 1];
    setState({
      ...state,
      pieces: last.pieces,
      gates: last.gates,
      heldPiece: last.heldPiece,
      score: last.score,
      wave: last.wave,
      combo: last.combo,
      movesSinceClear: last.movesSinceClear,
      totalLinesCleared: last.totalLinesCleared,
      maxCombo: last.maxCombo,
      isGameOver: false,
      undoStack: state.undoStack.slice(0, -1),
    });
  };

  // Sweep Rescue clears middle 3 rows of 9×9 board ([3, 4, 5])
  const handleSweepRescue = (paidWithCoins: boolean) => {
    if (state.rescueUsed) return;
    if (paidWithCoins && !onSpendCoins(ENDLESS_RESCUE_COST)) {
      onOpenShop();
      return;
    }
    soundEngine.playComboClear(3);
    const snap = makeSnapshot(state);
    const cleared = clearLinesAndSplit(state.pieces, [3, 4, 5]);
    setState({
      ...state,
      pieces: cleared.pieces,
      rescueUsed: true,
      isGameOver: false,
      lastClearedRows: [3, 4, 5],
      lastClearedCols: [],
      undoStack: [...state.undoStack.slice(-14), snap],
    });
  };

  const handleFinishSession = () => {
    if (!rewardClaimed) {
      const coins = calculateEndlessCoinReward(state.score, state.totalLinesCleared);
      if (coins > 0) onAddCoins(coins);
      onRecordHighScore(state.score);
      setRewardClaimed(true);
    }
    onExit();
  };

  // Hover preview for open gate (footprint + potential 9/9 line blast preview)
  const gateHoverInfo = useMemo(() => {
    if (!hoveredGateId || draggingId) return null;
    const gate = state.gates.find((g) => g.id === hoveredGateId);
    if (!gate || !gate.piece) return null;
    const check = checkEndlessGateEntry(gate, state.pieces);
    const preview = check.canEnter
      ? previewEndlessLineClears(gate.piece, check.entryPos.x, check.entryPos.y, state.pieces)
      : { rows: [], cols: [] };
    return { gate, check, preview };
  }, [hoveredGateId, draggingId, state.gates, state.pieces]);

  const activePreviewRows = draggingId ? dragPreview.rows : gateHoverInfo?.preview.rows ?? [];
  const activePreviewCols = draggingId ? dragPreview.cols : gateHoverInfo?.preview.cols ?? [];

  const getGateStyle = (gate: EndlessGateSpec) => {
    const { cellSize, gridOffset, framePx } = layout;
    const trueSpan = gate.piece
      ? gate.wall === 'top' || gate.wall === 'bottom'
        ? gate.piece.width
        : gate.piece.height
      : gate.spanLength;
    const spanPx = trueSpan * cellSize;
    const startPx = gridOffset + gate.spanStart * cellSize;
    if (gate.wall === 'top') return { left: startPx + 1.5, top: 0, width: spanPx - 3, height: GATE_THICK };
    if (gate.wall === 'bottom')
      return { left: startPx + 1.5, top: GATE_THICK + GATE_GAP * 2 + framePx, width: spanPx - 3, height: GATE_THICK };
    if (gate.wall === 'left') return { left: 0, top: startPx + 1.5, width: GATE_THICK, height: spanPx - 3 };
    return { left: GATE_THICK + GATE_GAP * 2 + framePx, top: startPx + 1.5, width: GATE_THICK, height: spanPx - 3 };
  };


  const coinRewardPreview = calculateEndlessCoinReward(state.score, state.totalLinesCleared);

  return (
    <div
      data-testid="endless-screen"
      data-clear-effect={effectId}
      className="ambient-host-layer"
      style={{
        width: '100%',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        color: theme.text.primary,
        overflow: 'hidden',
      }}
    >
      <EndlessTopBar
        theme={theme}
        economy={economy}
        score={state.score}
        wave={state.wave}
        onFinishClick={() => setState((s) => ({ ...s, isGameOver: true }))}
      />

      <main
        ref={wrapperRef}
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          position: 'relative',
          paddingInline: 8,
        }}
      >
        {(state.heldPiece || boosterMode === 'hold_pick') && (
          <button
            type="button"
            data-testid="endless-hold-slot"
            onClick={handleDropHeld}
            className="hold-slot-in tactile-btn"
            style={{
              height: 38,
              minWidth: 150,
              paddingInline: 12,
              borderRadius: 12,
              backgroundColor: theme.mechanics.holdSlotBg,
              border: `2px dashed ${theme.mechanics.holdSlotBorder}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              color: theme.text.primary,
              fontSize: 11.5,
              fontWeight: 800,
            }}
          >
            <span>🧲</span>
            <span>{state.heldPiece ? t('hold.drop') : t('hold.empty')}</span>
          </button>
        )}

        <div
          ref={stageRef}
          data-endless-grid-size={ENDLESS_GRID_SIZE}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            position: 'relative',
            width: layout.stagePx,
            height: layout.stagePx,
            touchAction: 'none',
            flexShrink: 0,
          }}
        >
          {state.gates.map((gate) => {
            const isOpen = gate.piece !== null;
            const tokens = gate.piece ? theme.blocks[gate.piece.colorKey] : null;
            const st = getGateStyle(gate);
            const isHovered = hoveredGateId === gate.id && isOpen;
            return (
              <div
                key={gate.id}
                data-endless-gate={gate.wall}
                data-endless-gate-open={isOpen ? 'true' : 'false'}
                data-endless-gate-span={gate.piece ? (gate.wall === 'top' || gate.wall === 'bottom' ? gate.piece.width : gate.piece.height) : 0}
                onPointerEnter={() => isOpen && setHoveredGateId(gate.id)}
                onPointerLeave={() => setHoveredGateId((c) => (c === gate.id ? null : c))}
                onClick={() => handleGateClick(gate)}
                style={{
                  position: 'absolute',
                  ...st,
                  borderRadius: 9,
                  background: isOpen
                    ? `linear-gradient(180deg, ${theme.gate.handleTop}, ${theme.gate.handleBg})`
                    : theme.gate.closedMetalBg,
                  border: `1.5px solid ${isHovered ? theme.text.accent : isOpen ? theme.gate.handleBorder : theme.gate.closedMetalBorder}`,
                  boxShadow: isOpen ? `inset 0 1px 0 rgba(255,255,255,0.34), 0 2.5px 0 ${theme.gate.handleLip}` : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: isOpen ? 'pointer' : 'default',
                  zIndex: 12,
                }}
              >
                {isOpen && gate.piece && tokens ? (
                  <>
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        top: 3,
                        left: 4,
                        width: 5,
                        height: 5,
                        borderRadius: '50%',
                        backgroundColor: theme.mechanics.ledActive,
                        boxShadow: `0 0 6px ${theme.mechanics.ledActive}`,
                        pointerEvents: 'none',
                      }}
                    />
                    {renderMiniShape(
                      gate.piece.cells,
                      gate.piece.width,
                      gate.piece.height,
                      Math.max(15, Math.min(22, Math.min(st.width, st.height) - 6)),
                      tokens.face
                    )}
                  </>
                ) : (
                  <div
                    style={{
                      width: gate.wall === 'top' || gate.wall === 'bottom' ? 14 : 3,
                      height: gate.wall === 'top' || gate.wall === 'bottom' ? 3 : 14,
                      borderRadius: 99,
                      backgroundColor: theme.gate.closedLatchColor,
                      opacity: 0.45,
                    }}
                  />
                )}
              </div>
            );
          })}

          <div
            style={{
              position: 'absolute',
              left: GATE_THICK + GATE_GAP,
              top: GATE_THICK + GATE_GAP,
              width: layout.framePx,
              height: layout.framePx,
              borderRadius: Math.max(16, theme.metrics.frameBorderRadius - 4),
              background: `linear-gradient(175deg, ${theme.board.frameOuter}, ${theme.board.frameInner})`,
              border: `1.5px solid ${theme.board.frameBorder}`,
              boxShadow: `0 6px 0 ${theme.board.frameLip}, 0 18px 34px ${theme.board.frameShadow}, inset 0 1.5px 0 ${theme.board.frameBevelLight}`,
              padding: FRAME_PAD,
            }}
          >
            <BoardSurfaceTexture
              surfaceStyle={theme.surfaceStyle}
              width={layout.framePx}
              height={layout.framePx}
              radius={Math.max(16, theme.metrics.frameBorderRadius - 4)}
              isDark={theme.isDark}
            />
            {[
              { top: 3, left: 3 },
              { top: 3, right: 3 },
              { bottom: 3, left: 3 },
              { bottom: 3, right: 3 },
            ].map((pos, bi) => (
              <div
                key={`eb-${bi}`}
                style={{
                  position: 'absolute',
                  width: 4,
                  height: 4,
                  borderRadius: '50%',
                  backgroundColor: theme.board.cornerBoltInner,
                  border: `1px solid ${theme.board.cornerBoltOuter}`,
                  ...pos,
                  pointerEvents: 'none',
                }}
              />
            ))}
            <div
              style={{
                position: 'relative',
                width: layout.gridPx,
                height: layout.gridPx,
                borderRadius: 8,
                backgroundColor: theme.board.cavityBg,
                boxShadow: `inset 0 3px 8px ${theme.board.cavityShadow}`,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${ENDLESS_GRID_SIZE}, ${layout.cellSize}px)`,
                  gridTemplateRows: `repeat(${ENDLESS_GRID_SIZE}, ${layout.cellSize}px)`,
                }}
              >
                {Array.from({ length: ENDLESS_GRID_SIZE * ENDLESS_GRID_SIZE }).map((_, i) => (
                  <div key={i} style={{ width: layout.cellSize, height: layout.cellSize, padding: 1 }}>
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: 4,
                        backgroundColor: theme.board.cellSocketBg,
                        border: `1px solid ${theme.board.cellSocketBorder}`,
                        boxShadow: theme.isDark
                          ? 'inset 0 1.5px 3px rgba(0,0,0,0.42)'
                          : 'inset 0 1.5px 3px rgba(35,38,43,0.1)',
                      }}
                    />
                  </div>
                ))}
              </div>

              {gateHoverInfo &&
                gateHoverInfo.check.footprint.map((pt) => (
                  <div
                    key={`hf-${pt.x}-${pt.y}`}
                    style={{
                      position: 'absolute',
                      left: pt.x * layout.cellSize + 1.5,
                      top: pt.y * layout.cellSize + 1.5,
                      width: layout.cellSize - 3,
                      height: layout.cellSize - 3,
                      borderRadius: 5,
                      border: `2px dashed ${
                        gateHoverInfo.check.canEnter
                          ? theme.mechanics.ledActive
                          : theme.text.danger
                      }`,
                      backgroundColor: gateHoverInfo.check.canEnter
                        ? 'rgba(24,178,107,0.18)'
                        : 'rgba(229,72,77,0.22)',
                      pointerEvents: 'none',
                      zIndex: 8,
                    }}
                  />
                ))}

              {activePreviewRows.map((r) => (
                <div
                  key={`pr-${r}`}
                  data-preview-line={`r-${r}`}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: r * layout.cellSize,
                    width: layout.gridPx,
                    height: layout.cellSize,
                    background:
                      'linear-gradient(90deg, rgba(251,191,36,0.34), rgba(255,255,255,0.52), rgba(251,191,36,0.34))',
                    boxShadow: 'inset 0 0 0 2px rgba(251,191,36,0.9)',
                    pointerEvents: 'none',
                    zIndex: 20,
                  }}
                />
              ))}
              {activePreviewCols.map((c) => (
                <div
                  key={`pc-${c}`}
                  data-preview-line={`c-${c}`}
                  style={{
                    position: 'absolute',
                    left: c * layout.cellSize,
                    top: 0,
                    width: layout.cellSize,
                    height: layout.gridPx,
                    background:
                      'linear-gradient(180deg, rgba(251,191,36,0.34), rgba(255,255,255,0.52), rgba(251,191,36,0.34))',
                    boxShadow: 'inset 0 0 0 2px rgba(251,191,36,0.9)',
                    pointerEvents: 'none',
                    zIndex: 20,
                  }}
                />
              ))}

              {state.lastClearedRows.map((r) => (
                <div
                  key={`cr-${r}-${state.score}`}
                  className="line-blast-flash"
                  data-effect-blast={effectId}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: r * layout.cellSize,
                    width: layout.gridPx,
                    height: layout.cellSize,
                    background: clearEffect.bandGradient,
                    pointerEvents: 'none',
                    zIndex: 25,
                  }}
                >
                  {Array.from({ length: 8 }).map((_, i) => {
                    const col = clearEffect.colors[i % clearEffect.colors.length];
                    const isBubble = effectId === 'bubble-pop';
                    const isStar = effectId === 'starlight-nova';
                    const isEmber = effectId === 'fire-ember';
                    const isSq = effectId === 'digital-glitch' || effectId === 'gold-confetti';
                    return (
                      <span
                        key={i}
                        className="effect-particle"
                        style={{
                          position: 'absolute',
                          left: `${10 + i * 11}%`,
                          top: '50%',
                          width: effectId === 'digital-glitch' ? 9 : isBubble ? 10 : 7,
                          height: effectId === 'gold-confetti' ? 11 : isBubble ? 10 : 7,
                          borderRadius: isSq ? 1 : isBubble || isEmber ? '50%' : isStar ? 1.5 : '50%',
                          backgroundColor: isBubble ? 'rgba(224,242,254,0.32)' : col,
                          border: isBubble ? `1.5px solid ${col}` : undefined,
                          boxShadow: isStar || isEmber ? `0 0 8px ${col}` : undefined,
                          '--ex': `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 3) * 14)}px`,
                          '--ey': `${(i % 3 === 0 ? -1 : 1) * (20 + (i % 4) * 10)}px`,
                        } as CSSProperties}
                      />
                    );
                  })}
                </div>
              ))}
              {state.lastClearedCols.map((c) => (
                <div
                  key={`cc-${c}-${state.score}`}
                  className="line-blast-flash"
                  data-effect-blast={effectId}
                  style={{
                    position: 'absolute',
                    left: c * layout.cellSize,
                    top: 0,
                    width: layout.cellSize,
                    height: layout.gridPx,
                    background: clearEffect.bandGradient,
                    pointerEvents: 'none',
                    zIndex: 25,
                  }}
                />
              ))}

              {state.pieces.map((p) => (
                <div
                  key={p.id}
                  data-endless-piece={p.id}
                  ref={(el) => {
                    if (el) pieceElsRef.current.set(p.id, el);
                    else pieceElsRef.current.delete(p.id);
                  }}
                  onPointerDown={(e) => handlePiecePointerDown(e, p)}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: p.width * layout.cellSize,
                    height: p.height * layout.cellSize,
                    transform: `translate3d(${p.x * layout.cellSize}px, ${p.y * layout.cellSize}px, 0)`,
                    cursor:
                      boosterMode !== 'none'
                        ? 'pointer'
                        : (p.iceCount ?? 0) > 0
                          ? 'not-allowed'
                          : 'grab',
                    zIndex: draggingId === p.id ? 30 : 12,
                    touchAction: 'none',
                    outline:
                      boosterMode === 'vaporize_pick'
                        ? `2.5px solid ${theme.text.danger}`
                        : boosterMode === 'hold_pick' && !(p.iceCount ?? 0)
                          ? `2px dashed ${theme.text.accent}`
                          : undefined,
                    borderRadius: 6,
                  }}
                >
                  <div className={landAnim?.pieceId === p.id ? 'piece-land-spring' : undefined}>
                    {renderEndlessPieceSvg(p, layout.cellSize, theme, skinId, draggingId === p.id)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {state.lastPointsPopup && (
            <div
              key={state.lastPointsPopup.nonce}
              className="combo-float-up"
              style={{
                position: 'absolute',
                left: '50%',
                top: '42%',
                padding: '6px 14px',
                borderRadius: 999,
                backgroundColor: theme.text.accent,
                color: '#FFFFFF',
                fontSize: 15,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                zIndex: 45,
                boxShadow: '0 8px 18px rgba(0,0,0,0.32)',
              }}
            >
              {state.lastPointsPopup.text}
            </div>
          )}
        </div>
      </main>

      <EndlessBoosterDock
        theme={theme}
        economy={economy}
        boosterMode={boosterMode}
        hasHeldPiece={Boolean(state.heldPiece)}
        canUndo={state.undoStack.length > 0}
        onUndo={handleUndo}
        onHoldToggle={() => {
          if (state.heldPiece) handleDropHeld();
          else if (economy.boosters.hold <= 0) onOpenShop();
          else setBoosterMode((m) => (m === 'hold_pick' ? 'none' : 'hold_pick'));
        }}
        onVaporizeToggle={() => {
          if (economy.boosters.override <= 0) onOpenShop();
          else setBoosterMode((m) => (m === 'vaporize_pick' ? 'none' : 'vaporize_pick'));
        }}
        onCancelMode={() => setBoosterMode('none')}
      />

      {state.isGameOver && (
        <EndlessGameOverModal
          theme={theme}
          score={state.score}
          coinReward={coinRewardPreview}
          isNewRecord={state.isNewRecord}
          rescueUsed={state.rescueUsed}
          onRescueCoins={() => handleSweepRescue(true)}
          onRescueAd={async () => {
            await onRescueAd();
            handleSweepRescue(false);
          }}
          onOpenLeaderboard={onOpenLeaderboard}
          onFinishSession={handleFinishSession}
        />
      )}
    </div>
  );
}
