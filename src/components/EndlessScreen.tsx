import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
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

interface MergedRectSpec {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

const FRAME_PAD = 8;
const GATE_THICK = 30;
const GATE_GAP = 2;
const DRAG_DEADZONE_PX = 2;

function buildMergedCells(
  cells: ReadonlyArray<{ dx: number; dy: number }>,
  cellSize: number,
  inset: number,
  radius: number,
  offsetY = 0
): MergedRectSpec[] {
  const cellSet = new Set(cells.map((c) => `${c.dx},${c.dy}`));
  const s = cellSize - inset * 2;
  const rects: MergedRectSpec[] = [];

  for (const c of cells) {
    const x = c.dx * cellSize + inset;
    const y = c.dy * cellSize + inset + offsetY;
    rects.push({ key: `c-${c.dx}-${c.dy}`, x, y, w: s, h: s, r: radius });

    if (cellSet.has(`${c.dx + 1},${c.dy}`)) {
      rects.push({
        key: `br-${c.dx}-${c.dy}`,
        x: c.dx * cellSize + cellSize - inset - 1,
        y,
        w: inset * 2 + 2,
        h: s,
        r: 0,
      });
    }
    if (cellSet.has(`${c.dx},${c.dy + 1}`)) {
      rects.push({
        key: `bb-${c.dx}-${c.dy}`,
        x,
        y: c.dy * cellSize + cellSize - inset - 1 + offsetY,
        w: s,
        h: inset * 2 + 2,
        r: 0,
      });
    }
  }
  return rects;
}

function renderEndlessPieceSvg(
  piece: Pick<EndlessPiece, 'id' | 'cells' | 'width' | 'height' | 'colorKey' | 'axisLock' | 'iceCount'>,
  cellSize: number,
  theme: ThemeDefinition,
  skinId: BlockSkinId,
  isDragging = false
) {
  const tokens = theme.blocks[piece.colorKey];
  const inset = Math.max(1.5, cellSize * 0.055);
  const r =
    skinId === 'retro-pixel'
      ? 2
      : skinId === 'sugar-jelly'
        ? Math.max(8, cellSize * 0.34)
        : skinId === 'cut-crystal'
          ? Math.max(2.5, cellSize * 0.08)
          : Math.max(5, cellSize * 0.2);
  const depth = Math.max(3.5, Math.min(5.5, cellSize * 0.12));
  const w = piece.width * cellSize;
  const h = piece.height * cellSize;
  const topOffsetY = -depth * 0.34;
  const uid = piece.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `ep-clip-${uid}`;
  const gradId = `ep-grad-${uid}`;
  const glossId = `ep-gloss-${uid}`;

  const bodyRects = buildMergedCells(piece.cells, cellSize, inset, r, topOffsetY);
  const depthRects = buildMergedCells(piece.cells, cellSize, inset, r, depth * 0.56);

  // Anchor cell closest to centroid for rail / ice badge
  const avgX = piece.cells.reduce((s, c) => s + c.dx + 0.5, 0) / piece.cells.length;
  const avgY = piece.cells.reduce((s, c) => s + c.dy + 0.5, 0) / piece.cells.length;
  let anchor = piece.cells[0];
  let bestDist = Infinity;
  for (const c of piece.cells) {
    const d = Math.hypot(c.dx + 0.5 - avgX, c.dy + 0.5 - avgY);
    if (d < bestDist) {
      bestDist = d;
      anchor = c;
    }
  }
  const ax = anchor.dx * cellSize + cellSize / 2;
  const ay = anchor.dy * cellSize + cellSize / 2 + topOffsetY;

  return (
    <svg
      data-block-skin={skinId}
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{
        display: 'block',
        overflow: 'visible',
        transform: isDragging ? 'scale(1.04) translateY(-2px)' : 'scale(1)',
        transition: 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)',
        filter: isDragging
          ? `drop-shadow(0 10px 14px rgba(0,0,0,0.34)) drop-shadow(0 0 10px ${tokens.glow})`
          : `drop-shadow(0 2.5px 4px ${theme.isDark ? tokens.glow : 'rgba(0,0,0,0.2)'})`,
        pointerEvents: 'none',
      }}
    >
      <defs>
        <clipPath id={clipId}>
          {bodyRects.map((rc) => (
            <rect key={`cp-${rc.key}`} x={rc.x} y={rc.y} width={rc.w} height={rc.h} rx={rc.r} ry={rc.r} />
          ))}
        </clipPath>
        <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h}>
          <stop offset="0%" stopColor={tokens.face} />
          <stop offset="100%" stopColor={tokens.faceGradientEnd} />
        </linearGradient>
        <linearGradient id={glossId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w * 0.72} y2={h * 0.72}>
          <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.08)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>

      {/* Unified 2.5D bevel base */}
      <g>
        {depthRects.map((rc) => (
          <rect key={`d-${rc.key}`} x={rc.x} y={rc.y} width={rc.w} height={rc.h} rx={rc.r} ry={rc.r} fill={tokens.sideDepth} />
        ))}
      </g>

      {/* Unified single-piece acrylic body */}
      <g clipPath={`url(#${clipId})`}>
        <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${gradId})`} />
        <polygon
          points={`0,${-depth} ${w * 0.85},${-depth} ${w * 0.22},${h} 0,${h}`}
          fill={`url(#${glossId})`}
        />
        <rect
          x={inset + 1.5}
          y={topOffsetY + inset + 1.5}
          width={Math.max(4, w - inset * 2 - 3)}
          height={Math.max(3, cellSize * 0.14)}
          rx={skinId === 'retro-pixel' ? 1 : 3}
          fill={skinId === 'liquid-chrome' ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.24)'}
        />
        {skinId === 'retro-pixel' &&
          piece.cells.map((c) => {
            const bx = c.dx * cellSize + inset;
            const by = c.dy * cellSize + inset + topOffsetY;
            const sz = cellSize - inset * 2;
            return (
              <g key={`px-${c.dx}-${c.dy}`}>
                <rect x={bx + 2} y={by + 2} width={5} height={5} fill="rgba(255,255,255,0.68)" />
                <rect x={bx + sz - 7} y={by + sz - 7} width={5} height={5} fill="rgba(0,0,0,0.28)" />
                <rect x={bx + 1} y={by + 1} width={sz - 2} height={sz - 2} fill="none" stroke="rgba(0,0,0,0.34)" strokeWidth={1.6} />
              </g>
            );
          })}
        {skinId === 'sugar-jelly' &&
          piece.cells.map((c) => {
            const cx = c.dx * cellSize + cellSize / 2;
            const cy = c.dy * cellSize + cellSize / 2 + topOffsetY;
            return (
              <g key={`jl-${c.dx}-${c.dy}`}>
                <ellipse cx={cx - cellSize * 0.14} cy={cy - cellSize * 0.18} rx={cellSize * 0.17} ry={cellSize * 0.09} fill="rgba(255,255,255,0.62)" />
                <circle cx={cx + cellSize * 0.18} cy={cy + cellSize * 0.15} r={Math.max(1.8, cellSize * 0.065)} fill="rgba(255,255,255,0.42)" />
              </g>
            );
          })}
        {skinId === 'liquid-chrome' && (
          <g>
            <polygon points={`${w * 0.05},${h} ${w * 0.42},${-depth} ${w * 0.62},${-depth} ${w * 0.25},${h}`} fill="rgba(255,255,255,0.5)" />
            <polygon points={`${w * 0.56},${h} ${w * 0.82},${-depth} ${w * 0.92},${-depth} ${w * 0.66},${h}`} fill="rgba(255,255,255,0.28)" />
          </g>
        )}
        {skinId === 'cut-crystal' &&
          piece.cells.map((c) => {
            const bx = c.dx * cellSize + inset;
            const by = c.dy * cellSize + inset + topOffsetY;
            const sz = cellSize - inset * 2;
            const mx = bx + sz / 2;
            const my = by + sz / 2;
            return (
              <g key={`cr-${c.dx}-${c.dy}`}>
                <polygon points={`${bx},${by} ${bx + sz},${by} ${mx},${my}`} fill="rgba(255,255,255,0.32)" />
                <polygon points={`${bx},${by + sz} ${bx + sz},${by + sz} ${mx},${my}`} fill="rgba(0,0,0,0.2)" />
                <rect x={bx + 4} y={by + 4} width={Math.max(2, sz - 8)} height={Math.max(2, sz - 8)} fill="none" stroke="rgba(255,255,255,0.56)" strokeWidth={1} />
                <line x1={bx} y1={by} x2={bx + sz} y2={by + sz} stroke="rgba(255,255,255,0.42)" strokeWidth={0.9} />
                <line x1={bx + sz} y1={by} x2={bx} y2={by + sz} stroke="rgba(255,255,255,0.28)" strokeWidth={0.9} />
              </g>
            );
          })}
        {(piece.iceCount ?? 0) > 0 && (
          <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={theme.mechanics.iceBg} />
        )}
      </g>

      {/* Subtle cell dimples on non-rail blocks */}
      {!piece.axisLock &&
        piece.cells.map((c) => (
          <circle
            key={`dim-${c.dx}-${c.dy}`}
            cx={c.dx * cellSize + cellSize / 2}
            cy={c.dy * cellSize + cellSize / 2 + topOffsetY}
            r={Math.max(2.5, cellSize * 0.12)}
            fill={tokens.innerRecess}
          />
        ))}

      {piece.axisLock && (
        <text
          x={ax}
          y={ay + 4.5}
          textAnchor="middle"
          fontSize={Math.max(12, cellSize * 0.44)}
          fontWeight={900}
          fill="#FFFFFF"
        >
          {piece.axisLock === 'horizontal' ? '↔' : '↕'}
        </text>
      )}
      {(piece.iceCount ?? 0) > 0 && (
        <g>
          <rect x={ax - 12} y={ay - 8} width={24} height={16} rx={8} fill={theme.mechanics.iceBadgeBg} stroke="#FFFFFF" strokeWidth={1.1} />
          <text x={ax} y={ay + 3.5} textAnchor="middle" fontSize={9.5} fontWeight={900} fill="#FFFFFF">
            ❄{piece.iceCount}
          </text>
        </g>
      )}
    </svg>
  );
}

function renderMiniShape(
  cells: ReadonlyArray<{ dx: number; dy: number }>,
  wCells: number,
  hCells: number,
  maxPx: number,
  fill: string
) {
  const maxDim = Math.max(wCells, hCells);
  const c = maxPx / maxDim;
  const gap = Math.max(0.8, c * 0.14);
  const ox = (maxPx - wCells * c) / 2;
  const oy = (maxPx - hCells * c) / 2;
  return (
    <svg width={maxPx} height={maxPx} viewBox={`0 0 ${maxPx} ${maxPx}`} style={{ display: 'block', pointerEvents: 'none' }} aria-hidden="true">
      {cells.map((cell, i) => (
        <rect
          key={i}
          x={ox + cell.dx * c + gap / 2}
          y={oy + cell.dy * c + gap / 2}
          width={Math.max(1.6, c - gap)}
          height={Math.max(1.6, c - gap)}
          rx={Math.max(1, c * 0.25)}
          fill={fill}
          stroke="rgba(255,255,255,0.6)"
          strokeWidth={0.6}
        />
      ))}
    </svg>
  );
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
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoveredGateId, setHoveredGateId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<LineClearPreview>({ rows: [], cols: [] });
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
      {/* Top Bar */}
      <header
        style={{
          width: '100%',
          paddingTop: `max(10px, env(safe-area-inset-top))`,
          paddingBottom: 9,
          paddingInline: 12,
          backgroundColor: theme.surface.topBar,
          borderBottom: `1.5px solid ${theme.surface.panelBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          className="tactile-btn"
          data-testid="endless-exit-btn"
          onClick={() => setState((s) => ({ ...s, isGameOver: true }))}
          style={{
            height: 34,
            paddingInline: 10,
            borderRadius: 10,
            backgroundColor: theme.shell.cardBg,
            border: `1px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
            fontSize: 12,
            fontWeight: 800,
            color: theme.text.primary,
            whiteSpace: 'nowrap',
          }}
        >
          {t('common.finish')}
        </button>

        <div style={{ textAlign: 'center', minWidth: 0 }}>
          <div
            data-testid="endless-score"
            style={{ fontSize: 18, fontWeight: 900, lineHeight: 1.05, color: theme.text.primary }}
          >
            {state.score}
          </div>
          <div style={{ fontSize: 9.5, fontWeight: 700, color: theme.text.secondary, whiteSpace: 'nowrap' }}>
            {t('endless.meta', { best: Math.max(economy.endlessHighScore, state.score), wave: state.wave })}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <div
            style={{
              height: 28,
              paddingInline: 7,
              borderRadius: 999,
              backgroundColor: theme.isDark ? 'rgba(245,166,35,0.16)' : '#FFF6E6',
              border: `1px solid ${theme.mechanics.coinGold}`,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 10.5,
              fontWeight: 900,
              color: theme.isDark ? theme.mechanics.coinGold : '#9A6305',
            }}
          >
            <span style={{ color: theme.mechanics.coinGold }}>●</span>
            <span>{economy.coins}</span>
          </div>
          <div
            style={{
              height: 28,
              paddingInline: 7,
              borderRadius: 999,
              backgroundColor: theme.isDark ? 'rgba(14,165,183,0.18)' : '#E6FAFD',
              border: '1px solid #0EA5B7',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 10.5,
              fontWeight: 900,
              color: theme.isDark ? '#38BDF8' : '#0B7285',
            }}
          >
            <span style={{ fontSize: 9.5 }}>💎</span>
            <span>{economy.gems}</span>
          </div>
        </div>
      </header>

      {/* Main 9×9 Stage */}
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
        {/* Hold Slot */}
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
          {/* 4 Wave Drawer Gates */}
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
                  boxShadow: isOpen ? `0 2.5px 0 ${theme.gate.handleLip}` : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: isOpen ? 'pointer' : 'default',
                  zIndex: 12,
                }}
              >
                {isOpen && gate.piece && tokens ? (
                  renderMiniShape(
                    gate.piece.cells,
                    gate.piece.width,
                    gate.piece.height,
                    Math.max(15, Math.min(22, Math.min(st.width, st.height) - 6)),
                    tokens.face
                  )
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

          {/* 9×9 Chassis */}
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
              boxShadow: `0 6px 0 ${theme.board.frameLip}, 0 18px 34px ${theme.board.frameShadow}`,
              padding: FRAME_PAD,
            }}
          >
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
              {/* 9×9 Grid Sockets */}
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
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* Gate Hover Footprint */}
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

              {/* LIVE 9/9 Line Clear Preview Shimmer */}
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

              {/* Cleared row/col flash with active ClearEffect skin */}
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
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span
                      key={i}
                      className="effect-particle"
                      style={{
                        position: 'absolute',
                        left: `${10 + i * 11}%`,
                        top: '50%',
                        width: effectId === 'digital-glitch' ? 9 : 7,
                        height: effectId === 'gold-confetti' ? 11 : 7,
                        borderRadius: effectId === 'digital-glitch' || effectId === 'gold-confetti' ? 1 : '50%',
                        backgroundColor: clearEffect.colors[i % clearEffect.colors.length],
                        '--ex': `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 3) * 14)}px`,
                        '--ey': `${(i % 3 === 0 ? -1 : 1) * (20 + (i % 4) * 10)}px`,
                      } as React.CSSProperties}
                    />
                  ))}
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

              {/* Active Endless Pieces (Unified single-piece 2.5D acrylic) */}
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
                  {renderEndlessPieceSvg(p, layout.cellSize, theme, skinId, draggingId === p.id)}
                </div>
              ))}
            </div>
          </div>

          {/* Floating Combo Points Popup */}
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

      {/* Bottom 3-Booster Dock */}
      <footer
        style={{
          width: '100%',
          paddingTop: 6,
          paddingBottom: `max(16px, env(safe-area-inset-bottom))`,
          paddingInline: 14,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
          flexShrink: 0,
        }}
      >
        {boosterMode !== 'none' && (
          <div
            style={{
              width: '100%',
              maxWidth: 380,
              padding: '6px 10px',
              borderRadius: 10,
              backgroundColor: theme.text.primary,
              color: theme.isDark ? '#0B101D' : '#FFFFFF',
              fontSize: 11.5,
              fontWeight: 800,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>
              {boosterMode === 'hold_pick' ? t('booster.holdPick') : t('booster.vaporizePick')}
            </span>
            <button type="button" onClick={() => setBoosterMode('none')} style={{ fontWeight: 900 }}>
              {t('common.cancel')}
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: 9, width: '100%', maxWidth: 380 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="endless-undo-btn"
            disabled={state.undoStack.length === 0 && economy.boosters.undo > 0}
            onClick={handleUndo}
            style={{
              flex: 1,
              height: 50,
              borderRadius: 13,
              backgroundColor: theme.shell.cardBg,
              border: `1px solid ${theme.shell.cardBorder}`,
              boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
              color: theme.text.primary,
              fontSize: 11,
              fontWeight: 800,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
            }}
          >
            <span>↩ {t('booster.undo')}</span>
            <span style={{ color: theme.text.secondary, fontSize: 10 }}>
              {economy.boosters.undo}
            </span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="endless-hold-btn"
            onClick={() => {
              if (state.heldPiece) handleDropHeld();
              else if (economy.boosters.hold <= 0) onOpenShop();
              else setBoosterMode((m) => (m === 'hold_pick' ? 'none' : 'hold_pick'));
            }}
            style={{
              flex: 1,
              height: 50,
              borderRadius: 13,
              backgroundColor: boosterMode === 'hold_pick' ? theme.text.accent : theme.shell.cardBg,
              border: `1px solid ${theme.shell.cardBorder}`,
              boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
              color: boosterMode === 'hold_pick' ? '#FFFFFF' : theme.text.primary,
              fontSize: 11,
              fontWeight: 800,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
            }}
          >
            <span>🧲 {state.heldPiece ? t('endless.drop') : t('booster.hold')}</span>
            <span style={{ fontSize: 10, opacity: 0.78 }}>{economy.boosters.hold}</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="endless-vaporize-btn"
            onClick={() => {
              if (economy.boosters.override <= 0) onOpenShop();
              else setBoosterMode((m) => (m === 'vaporize_pick' ? 'none' : 'vaporize_pick'));
            }}
            style={{
              flex: 1,
              height: 50,
              borderRadius: 13,
              backgroundColor:
                boosterMode === 'vaporize_pick' ? theme.text.danger : theme.shell.cardBg,
              border: `1px solid ${theme.shell.cardBorder}`,
              boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
              color: boosterMode === 'vaporize_pick' ? '#FFFFFF' : theme.text.primary,
              fontSize: 11,
              fontWeight: 800,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
            }}
          >
            <span>⚡ {t('booster.vaporize')}</span>
            <span style={{ fontSize: 10, opacity: 0.78 }}>{economy.boosters.override}</span>
          </button>
        </div>
      </footer>

      {/* Game Over / Rescue Modal */}
      {state.isGameOver && (
        <div
          className="modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: theme.surface.modalBackdrop,
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 120,
          }}
        >
          <div
            className="modal-card"
            data-testid="endless-gameover-modal"
            style={{
              width: '100%',
              maxWidth: 340,
              borderRadius: 24,
              backgroundColor: theme.surface.modalCard,
              border: `1.5px solid ${theme.surface.modalBorder}`,
              boxShadow: `0 6px 0 ${theme.surface.modalLip}`,
              padding: 22,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <h2 style={{ fontSize: 22, fontWeight: 900, color: theme.text.primary }}>
              {t('endless.gameOver')}
            </h2>
            {state.isNewRecord && (
              <span
                style={{
                  alignSelf: 'center',
                  padding: '3px 10px',
                  borderRadius: 99,
                  backgroundColor: theme.mechanics.coinGold,
                  color: '#23262B',
                  fontSize: 11,
                  fontWeight: 900,
                }}
              >
                {t('endless.newRecord')}
              </span>
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <div
                style={{
                  flex: 1,
                  padding: 10,
                  borderRadius: 12,
                  backgroundColor: theme.surface.button,
                }}
              >
                <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t('endless.score')}</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: theme.text.primary }}>
                  {state.score}
                </div>
              </div>
              <div
                style={{
                  flex: 1,
                  padding: 10,
                  borderRadius: 12,
                  backgroundColor: theme.surface.button,
                }}
              >
                <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t('endless.coins')}</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: theme.mechanics.coinGold }}>
                  +{coinRewardPreview} ●
                </div>
              </div>
            </div>

            {!state.rescueUsed && (
              <>
                <button
                  type="button"
                  className="tactile-btn"
                  data-testid="endless-rescue-btn"
                  onClick={() => handleSweepRescue(true)}
                  style={{
                    width: '100%',
                    height: 48,
                    borderRadius: 13,
                    background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
                    boxShadow: `0 4px 0 ${theme.shell.primaryCtaLip}`,
                    color: theme.shell.primaryCtaText,
                    fontSize: 13.5,
                    fontWeight: 900,
                  }}
                >
                  {t('endless.rescue', { cost: ENDLESS_RESCUE_COST })}
                </button>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={async () => {
                    await onRescueAd();
                    handleSweepRescue(false);
                  }}
                  style={{
                    width: '100%',
                    height: 40,
                    borderRadius: 11,
                    backgroundColor: theme.text.success,
                    color: '#FFFFFF',
                    fontSize: 12.5,
                    fontWeight: 800,
                  }}
                >
                  {t('endless.rescueAd')}
                </button>
              </>
            )}

            <button
              type="button"
              className="tactile-btn"
              data-testid="endless-leaderboard-btn"
              onClick={onOpenLeaderboard}
              style={{
                width: '100%',
                height: 42,
                borderRadius: 12,
                background: 'linear-gradient(180deg, #22D3EE, #0891B2)',
                color: '#FFFFFF',
                fontSize: 13.5,
                fontWeight: 900,
              }}
            >
              {t('endless.rankBtn')}
            </button>

            <button
              type="button"
              className="tactile-btn"
              data-testid="endless-finish-btn"
              onClick={handleFinishSession}
              style={{
                width: '100%',
                height: 42,
                borderRadius: 12,
                backgroundColor: theme.shell.secondaryCtaBg,
                border: `1px solid ${theme.surface.panelBorder}`,
                color: theme.text.primary,
                fontSize: 13.5,
                fontWeight: 800,
              }}
            >
              {t('endless.finishBtn')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
