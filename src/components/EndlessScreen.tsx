import { hitTestCellPieces } from '../core/boardHitTest';
import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { getClearEffectSpec, type BlockSkinId, type ClearEffectId } from '../core/CosmeticRegistry';
import type { BoosterInventory, EconomyState } from '../core/EconomyStore';
import { achievementStore } from '../core/progression/achievements';
import { dailyMissionStore } from '../core/progression/dailyMissions';
import type { GridCoord } from '../core/types';
import {
  CRUMB_CLEAN_BONUS,
  ENDLESS_GRID_SIZE,
  ENDLESS_RESCUE_COST,
  MAX_TACTICAL_SLIDES,
  calculateEndlessCoinReward,
  calculateLineClearPoints,
  clearLinesAndSplit,
  createInitialEndlessState,
  detectEndlessDeadlock,
  findEndlessDropPos,
  findNearestValidDrop,
  generateEndlessTray,
  previewEndlessLineClears,
  snapEndlessPiece,
  stepEndlessDrag,
  thawEndlessIce,
  type EndlessPiece,
  type EndlessSnapshot,
  type EndlessState,
  type EndlessTrayPiece,
  type LineClearPreview,
} from '../core/EndlessEngine';
import { soundEngine } from '../audio/SoundEngine';
import { useI18n } from '../i18n';
import { renderEndlessPieceSvg } from './endless/EndlessPieceSvg';
import { EndlessBoosterDock, EndlessSlideMeter, EndlessTopBar } from './endless/EndlessHud';
import { EndlessBoard } from './endless/EndlessBoard';
import { EndlessVaultDock } from './endless/EndlessVaultDock';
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
  onRescueAd: () => Promise<boolean>;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onHaptic: (pattern?: number | number[]) => void;
  onExit: () => void;
}

type EndlessBoosterMode = 'none' | 'hold_pick' | 'vaporize_pick';

interface BoardDrag {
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

interface TrayDrag {
  slotIndex: number;
  piece: EndlessTrayPiece;
  pointerId: number;
  offsetY: number;
  clientX: number;
  clientY: number;
  dropPos: GridCoord | null;
}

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
  const [draggingBoardId, setDraggingBoardId] = useState<string | null>(null);
  const [trayDrag, setTrayDrag] = useState<TrayDrag | null>(null);
  const [dragPreview, setDragPreview] = useState<LineClearPreview>({ rows: [], cols: [] });
  const [landAnim, setLandAnim] = useState<{ pieceId: string; nonce: number } | null>(null);
  const [slidePulse, setSlidePulse] = useState(false);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const boardDragRef = useRef<BoardDrag | null>(null);
  const trayDragRef = useRef<TrayDrag | null>(null);
  const floatingRef = useRef<HTMLDivElement | null>(null);
  const pieceElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const stateRef = useRef<EndlessState>(state);
  const lastPreviewKeyRef = useRef('');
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
    const framePad = container.w <= 420 ? 7 : 10;
    const availW = Math.max(240, container.w - 14);
    const reservedH = 26 + 92 + 18; // slide meter + vault dock + gaps
    const availH = Math.max(240, container.h - reservedH);
    const maxSq = Math.min(availW, availH, 468);
    const cellSize = Math.floor((maxSq - framePad * 2) / ENDLESS_GRID_SIZE);
    const gridPx = cellSize * ENDLESS_GRID_SIZE;
    const framePx = gridPx + framePad * 2;
    return { cellSize, gridPx, framePx, framePad };
  }, [container.w, container.h]);

  const makeSnapshot = (s: EndlessState): EndlessSnapshot => ({
    pieces: s.pieces.map((p) => ({ ...p, cells: [...p.cells] })),
    tray: s.tray.map((p) => (p ? { ...p, cells: [...p.cells] } : null)),
    heldPiece: s.heldPiece ? { ...s.heldPiece, cells: [...s.heldPiece.cells] } : null,
    tacticalSlides: s.tacticalSlides,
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
      piecesAfter: EndlessPiece[],
      trayAfter: (EndlessTrayPiece | null)[],
      slidesAfter: number,
      snapshot: EndlessSnapshot,
      forceRows: number[] = []
    ) => {
      const clearRes = clearLinesAndSplit(piecesAfter, forceRows);
      const totalLines = clearRes.clearedRows.length + clearRes.clearedCols.length;
      const crumbs = clearRes.crumbsClearedCount;
      let nextCombo = base.combo;
      let nextMovesSince = base.movesSinceClear + 1;
      let nextSlides = slidesAfter;
      let gainedPts = 0;
      let popup: EndlessState['lastPointsPopup'] = base.lastPointsPopup;

      if (totalLines > 0) {
        nextCombo = base.movesSinceClear <= 3 ? base.combo + 1 : 1;
        nextMovesSince = 0;
        nextSlides = Math.min(MAX_TACTICAL_SLIDES, nextSlides + 1);
        gainedPts =
          calculateLineClearPoints(clearRes.clearedCellsCount, totalLines, nextCombo) +
          crumbs * CRUMB_CLEAN_BONUS;
        soundEngine.playComboClear(nextCombo);
        onHaptic([14, 20, 14]);
        const text =
          crumbs > 0
            ? `${t('endless.cleanCrumb', { pts: crumbs * CRUMB_CLEAN_BONUS })} · +${gainedPts}`
            : nextCombo > 1
              ? `+${gainedPts} · x${nextCombo}`
              : `+${gainedPts}`;
        popup = { text, combo: nextCombo, nonce: Date.now() + Math.random() };
      }

      const nextScore = base.score + gainedPts;
      const nextTotalLines = base.totalLinesCleared + totalLines;
      const nextMaxCombo = Math.max(base.maxCombo, totalLines > 0 ? nextCombo : 0);
      const isNewRec = onRecordHighScore(nextScore) || base.isNewRecord;
      achievementStore.incrementStat('totalMoves', 1);
      achievementStore.setStatMax('endlessClassicBest', nextScore);
      dailyMissionStore.recordEvent({ type: 'move', amount: 1 });
      dailyMissionStore.recordEvent({ type: 'endless_score', score: nextScore });
      if (nextMaxCombo > 0) {
        achievementStore.setStatMax('maxCombo', nextMaxCombo);
        dailyMissionStore.recordEvent({ type: 'combo', combo: nextMaxCombo });
      }
      if (gainedPts > 0 || totalLines > 0) {
        onRecordEndlessProgress(nextScore, totalLines, nextMaxCombo);
      }

      let nextTray = trayAfter;
      let nextWave = base.wave;
      if (nextTray.every((p) => p === null)) {
        nextTray = generateEndlessTray(clearRes.pieces, nextScore);
        nextWave += 1;
        soundEngine.playLatchClick();
      }

      const deadlocked = detectEndlessDeadlock(
        clearRes.pieces,
        nextTray,
        nextSlides,
        base.heldPiece
      );

      setState({
        ...base,
        pieces: clearRes.pieces,
        tray: nextTray,
        tacticalSlides: nextSlides,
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
        lastCrumbBursts: clearRes.crumbBursts,
        lastCrumbsCleared: crumbs,
        lastPointsPopup: popup,
        undoStack: [...base.undoStack.slice(-14), snapshot],
      });
    },
    [onHaptic, onRecordHighScore, onRecordEndlessProgress, t]
  );

  const flashSlideWarning = useCallback(() => {
    soundEngine.playBumpThud();
    onHaptic([16, 22, 16]);
    setSlidePulse(true);
    window.setTimeout(() => setSlidePulse(false), 620);
  }, [onHaptic]);

  const computeTrayDrop = useCallback(
    (clientX: number, clientY: number, piece: EndlessTrayPiece, offsetY: number): GridCoord | null => {
      const rect = gridRef.current?.getBoundingClientRect();
      if (!rect || layout.cellSize <= 0) return null;
      const centerX = clientX;
      const centerY = clientY - offsetY;
      const fx = (centerX - rect.left) / layout.cellSize - piece.width / 2;
      const fy = (centerY - rect.top) / layout.cellSize - piece.height / 2;
      return findNearestValidDrop(piece, fx, fy, stateRef.current.pieces, 0.78);
    },
    [layout.cellSize]
  );

  const handleSlotPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, slotIndex: number, piece: EndlessTrayPiece) => {
      if (stateRef.current.isGameOver || boosterMode !== 'none') return;
      e.preventDefault();
      soundEngine.unlock();
      const offsetY = e.pointerType === 'touch' ? 58 : 20;
      const dropPos = computeTrayDrop(e.clientX, e.clientY, piece, offsetY);
      const drag: TrayDrag = {
        slotIndex,
        piece,
        pointerId: e.pointerId,
        offsetY,
        clientX: e.clientX,
        clientY: e.clientY,
        dropPos,
      };
      trayDragRef.current = drag;
      setTrayDrag(drag);
      lastPreviewKeyRef.current = '';
      try {
        wrapperRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    },
    [boosterMode, computeTrayDrop]
  );

  const handleGridPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (stateRef.current.isGameOver) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (boardDragRef.current || trayDragRef.current) return;
      const gridEl = gridRef.current;
      if (!gridEl) return;
      const rect = gridEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const cellPx = rect.width / ENDLESS_GRID_SIZE;
      const fx = (e.clientX - rect.left) / cellPx;
      const fy = (e.clientY - rect.top) / cellPx;
      const piece = hitTestCellPieces(ENDLESS_GRID_SIZE, stateRef.current.pieces, fx, fy, 0.18);
      if (!piece) return;

      e.stopPropagation();
      soundEngine.unlock();

      if (boosterMode === 'hold_pick') {
        if (stateRef.current.heldPiece || (piece.iceCount ?? 0) > 0) return;
        if (!onConsumeBooster('hold')) { onOpenShop(); return; }
        soundEngine.playBoosterHold();
        const cur = stateRef.current;
        setState({
          ...cur,
          pieces: cur.pieces.filter((p) => p.id !== piece.id),
          heldPiece: piece,
          undoStack: [...cur.undoStack.slice(-14), makeSnapshot(cur)],
        });
        setBoosterMode('none');
        return;
      }

      if (boosterMode === 'vaporize_pick') {
        if (!onConsumeBooster('override')) { onOpenShop(); return; }
        soundEngine.playBoosterOverride();
        onHaptic([16, 20, 16]);
        const cur = stateRef.current;
        setState({
          ...cur,
          pieces: cur.pieces.filter((p) => p.id !== piece.id),
          isGameOver: false,
          undoStack: [...cur.undoStack.slice(-14), makeSnapshot(cur)],
        });
        setBoosterMode('none');
        return;
      }

      if ((piece.iceCount ?? 0) > 0) {
        soundEngine.playWallBump(0.45);
        onHaptic(14);
        return;
      }

      if (stateRef.current.tacticalSlides <= 0) {
        flashSlideWarning();
        return;
      }

      soundEngine.playGrab();
      try {
        wrapperRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      lastPreviewKeyRef.current = '';
      boardDragRef.current = {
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
      setDraggingBoardId(piece.id);
    },
    [boosterMode, flashSlideWarning, onConsumeBooster, onHaptic, onOpenShop]
  );

  const handleGlobalPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const td = trayDragRef.current;
      if (td && td.pointerId === e.pointerId) {
        td.clientX = e.clientX;
        td.clientY = e.clientY;
        const fEl = floatingRef.current;
        if (fEl) {
          const w = td.piece.width * layout.cellSize;
          const h = td.piece.height * layout.cellSize;
          fEl.style.transform = `translate3d(${e.clientX - w / 2}px, ${e.clientY - td.offsetY - h / 2}px, 0)`;
        }
        const dropPos = computeTrayDrop(e.clientX, e.clientY, td.piece, td.offsetY);
        const prev = td.dropPos;
        if (dropPos?.x !== prev?.x || dropPos?.y !== prev?.y) {
          td.dropPos = dropPos;
          setTrayDrag({ ...td });
          const pv = dropPos
            ? previewEndlessLineClears(td.piece, dropPos.x, dropPos.y, stateRef.current.pieces)
            : { rows: [], cols: [] };
          const key = `${pv.rows.join(',')}|${pv.cols.join(',')}`;
          if (key !== lastPreviewKeyRef.current) {
            lastPreviewKeyRef.current = key;
            setDragPreview(pv);
          }
        }
        return;
      }

      const bd = boardDragRef.current;
      if (!bd || bd.pointerId !== e.pointerId) return;
      if (!bd.active) {
        if (Math.hypot(e.clientX - bd.startX, e.clientY - bd.startY) < 2) return;
        bd.active = true;
      }
      const piece = stateRef.current.pieces.find((p) => p.id === bd.pieceId);
      if (!piece) return;
      const targetFx = bd.originFx + (e.clientX - bd.startX) / layout.cellSize;
      const targetFy = bd.originFy + (e.clientY - bd.startY) / layout.cellSize;
      const stepped = stepEndlessDrag(piece, bd.curFx, bd.curFy, targetFx, targetFy, stateRef.current.pieces);
      bd.curFx = stepped.fx;
      bd.curFy = stepped.fy;

      const el = pieceElsRef.current.get(piece.id);
      if (el) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${stepped.fx * layout.cellSize}px, ${stepped.fy * layout.cellSize}px, 0)`;
      }
      const snapped = snapEndlessPiece(piece, stepped.fx, stepped.fy, stateRef.current.pieces);
      const pv = previewEndlessLineClears(piece, snapped.x, snapped.y, stateRef.current.pieces);
      const key = `${pv.rows.join(',')}|${pv.cols.join(',')}`;
      if (key !== lastPreviewKeyRef.current) {
        lastPreviewKeyRef.current = key;
        setDragPreview(pv);
      }
    },
    [computeTrayDrop, layout.cellSize]
  );

  const handleGlobalPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      try {
        wrapperRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      lastPreviewKeyRef.current = '';
      setDragPreview({ rows: [], cols: [] });

      const td = trayDragRef.current;
      if (td && td.pointerId === e.pointerId) {
        trayDragRef.current = null;
        setTrayDrag(null);
        const cur = stateRef.current;
        if (td.dropPos) {
          soundEngine.playBlockClack();
          soundEngine.playDragFriction(420);
          onHaptic(12);
          const spawned: EndlessPiece = { ...td.piece, x: td.dropPos.x, y: td.dropPos.y };
          const nextPieces = [...thawEndlessIce(cur.pieces), spawned];
          const nextTray = cur.tray.map((item, idx) => (idx === td.slotIndex ? null : item));
          const ln = Date.now() + Math.random();
          setLandAnim({ pieceId: spawned.id, nonce: ln });
          window.setTimeout(() => setLandAnim((c) => (c && c.nonce === ln ? null : c)), 250);
          applyPostAction(cur, nextPieces, nextTray, cur.tacticalSlides, makeSnapshot(cur));
        }
        return;
      }

      const bd = boardDragRef.current;
      if (!bd || bd.pointerId !== e.pointerId) return;
      boardDragRef.current = null;
      setDraggingBoardId(null);
      const cur = stateRef.current;
      const piece = cur.pieces.find((p) => p.id === bd.pieceId);
      if (!piece) return;

      const snapped = snapEndlessPiece(piece, bd.curFx, bd.curFy, cur.pieces);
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
        const movedPieces = cur.pieces.map((p) =>
          p.id === piece.id ? { ...p, x: snapped.x, y: snapped.y } : p
        );
        const nextSlides = Math.max(0, cur.tacticalSlides - 1);
        applyPostAction(cur, thawEndlessIce(movedPieces, piece.id), cur.tray, nextSlides, makeSnapshot(cur));
      }
    },
    [applyPostAction, layout.cellSize, onHaptic]
  );

  const handleDropHeld = () => {
    if (!state.heldPiece) return;
    const pos = findEndlessDropPos(state.heldPiece, state.pieces);
    if (!pos) { soundEngine.playBumpThud(); return; }
    soundEngine.playBlockClack();
    const snap = makeSnapshot(state);
    const nextPieces = [...state.pieces, { ...state.heldPiece, x: pos.x, y: pos.y }];
    applyPostAction({ ...state, heldPiece: null }, nextPieces, state.tray, state.tacticalSlides, snap);
  };

  const handleUndo = () => {
    if (state.undoStack.length === 0) return;
    if (!onConsumeBooster('undo')) { onOpenShop(); return; }
    soundEngine.playLatchClick();
    const last = state.undoStack[state.undoStack.length - 1];
    setState({
      ...state,
      ...last,
      isGameOver: false,
      undoStack: state.undoStack.slice(0, -1),
    });
  };

  const handleSweepRescue = (paidWithCoins: boolean) => {
    if (state.rescueUsed) return;
    if (paidWithCoins && !onSpendCoins(ENDLESS_RESCUE_COST)) { onOpenShop(); return; }
    soundEngine.playComboClear(3);
    const snap = makeSnapshot(state);
    const cleared = clearLinesAndSplit(state.pieces, [3, 4, 5]);
    setState({
      ...state,
      pieces: cleared.pieces,
      tacticalSlides: Math.max(state.tacticalSlides, 2),
      rescueUsed: true,
      isGameOver: false,
      lastClearedRows: [3, 4, 5],
      lastClearedCols: [],
      lastCrumbBursts: cleared.crumbBursts,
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
        onPointerMove={handleGlobalPointerMove}
        onPointerUp={handleGlobalPointerUp}
        onPointerCancel={handleGlobalPointerUp}
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
          position: 'relative',
          paddingInline: 7,
          touchAction: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <EndlessSlideMeter
            theme={theme}
            slides={state.tacticalSlides}
            maxSlides={MAX_TACTICAL_SLIDES}
            pulseWarning={slidePulse}
          />
          {(state.heldPiece || boosterMode === 'hold_pick') && (
            <button
              type="button"
              data-testid="endless-hold-slot"
              onClick={handleDropHeld}
              className="hold-slot-in tactile-btn"
              style={{
                height: 26,
                paddingInline: 9,
                borderRadius: 999,
                backgroundColor: theme.mechanics.holdSlotBg,
                border: `1.5px dashed ${theme.mechanics.holdSlotBorder}`,
                color: theme.text.primary,
                fontSize: 10,
                fontWeight: 800,
              }}
            >
              🧲 {state.heldPiece ? t('hold.drop') : t('hold.empty')}
            </button>
          )}
        </div>

        <EndlessBoard
          theme={theme}
          skinId={skinId}
          clearEffect={clearEffect}
          gridRef={gridRef}
          pieceElsRef={pieceElsRef}
          cellSize={layout.cellSize}
          gridPx={layout.gridPx}
          framePx={layout.framePx}
          framePad={layout.framePad}
          pieces={state.pieces}
          draggingBoardId={draggingBoardId}
          trayGhost={trayDrag?.dropPos ? { piece: trayDrag.piece, pos: trayDrag.dropPos } : null}
          previewRows={dragPreview.rows}
          previewCols={dragPreview.cols}
          lastClearedRows={state.lastClearedRows}
          lastClearedCols={state.lastClearedCols}
          lastCrumbBursts={state.lastCrumbBursts}
          scoreKey={state.score}
          lastPointsPopup={state.lastPointsPopup}
          boosterMode={boosterMode}
          landAnim={landAnim}
          onGridPointerDown={handleGridPointerDown}
          onBoardPointerMove={handleGlobalPointerMove}
          onBoardPointerUp={handleGlobalPointerUp}
        />

        <EndlessVaultDock
          theme={theme}
          skinId={skinId}
          tray={state.tray}
          activeTrayIndex={trayDrag?.slotIndex ?? null}
          disabled={state.isGameOver || boosterMode !== 'none'}
          onSlotPointerDown={handleSlotPointerDown}
        />
      </main>

      {trayDrag && (
        <div
          ref={floatingRef}
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            transform: `translate3d(${trayDrag.clientX - (trayDrag.piece.width * layout.cellSize) / 2}px, ${trayDrag.clientY - trayDrag.offsetY - (trayDrag.piece.height * layout.cellSize) / 2}px, 0)`,
            pointerEvents: 'none',
            zIndex: 95,
          }}
        >
          {renderEndlessPieceSvg(trayDrag.piece, layout.cellSize, theme, skinId, true)}
        </div>
      )}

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
            if (!(await onRescueAd())) return;
            handleSweepRescue(false);
          }}
          onOpenLeaderboard={onOpenLeaderboard}
          onFinishSession={handleFinishSession}
        />
      )}
    </div>
  );
}
