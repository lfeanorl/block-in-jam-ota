import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type {
  ActiveHint,
  AxisLock,
  BoosterMode,
  GateState,
  Pillar,
  PlacedPiece,
  PressurePlate,
  TargetCell,
  Wall,
} from '../core/types';
import {
  buildOccupancyGrid,
  canPlaceAtInt,
  checkTargetCells,
  getShape,
  snapToNearestValidCell,
  stepContinuousDrag,
} from '../core/GridEngine';
import { hitTestGridPiece } from '../core/boardHitTest';
import {
  detectFlickDirection,
  recordVelocitySample,
  type VelocitySample,
} from '../core/endlessModes/slidePhysics';
import {
  clearBoardInteractions,
  markBoardInteractionEnd,
  markBoardInteractionStart,
  markBoardTouch,
} from '../utils/backButtonGuard';
import {
  checkGateEntry,
  getGateInwardVector,
  getPlateActivationMap,
  isGateLockedByPlate,
} from '../core/GateSystem';
import type { ThemeDefinition } from '../core/ThemeConfig';
import type { BlockSkinId, ClearEffectId } from '../core/CosmeticRegistry';
import { soundEngine } from '../audio/SoundEngine';
import { PolyominoSvg } from './PolyominoSvg';
import { BoardSurfaceTexture } from './visuals/BoardSurfaceTexture';
import { VaultFrameArt } from './art/VaultFrameArt';
import { BoardHoldSlot } from './board/BoardHoldSlot';
import { BoardBumpPeek, BoardGates } from './board/BoardGates';
import { BoardFloorLayers } from './board/BoardFloorLayers';
import { HintSlideArrow, WinParticlesOverlay } from './board/BoardOverlays';
import {
  BoardParticlesCanvas,
  type BoardParticlesHandle,
} from './board/BoardParticlesCanvas';

interface GameBoardProps {
  gridSize: number;
  placedPieces: PlacedPiece[];
  gates: GateState[];
  heldPiece: PlacedPiece | null;
  boosterMode: BoosterMode;
  targetCells?: TargetCell[];
  pressurePlates?: PressurePlate[];
  pillars?: Pillar[];
  activeHint: ActiveHint | null;
  targetMismatchCells: TargetCell[];
  targetMismatchNonce: number;
  theme: ThemeDefinition;
  skinId?: BlockSkinId;
  effectId?: ClearEffectId;
  status: 'playing' | 'won' | 'lost_moves';
  winWaveActive: boolean;
  showGhostFootprint?: boolean;
  tapToEnter?: boolean;
  enableFlick?: boolean;
  goldenFrame?: boolean;
  onHaptic?: (pattern?: number | number[]) => void;
  onPullGate: (gateId: string) => {
    ok: boolean;
    spawnedPieceId: string | null;
    blockingPieceIds: string[];
    lockedByPlateId?: string;
    plateActivated?: boolean;
    won: boolean;
  };
  onCommitSlide: (pieceId: string, newX: number, newY: number) => {
    ok: boolean;
    moved: boolean;
    plateActivated?: boolean;
    won: boolean;
  };
  onHoldPickup?: (pieceId: string) => void;
  onHoldDrop?: (preferX?: number, preferY?: number) => void;
  onOverrideGate?: (gateId: string) => void;
  onOverridePiece?: (pieceId: string) => void;
}

interface ActivePieceDrag {
  mode: 'piece';
  pointerId: number;
  pieceId: string;
  startClientX: number;
  startClientY: number;
  originFx: number;
  originFy: number;
  currentFx: number;
  currentFy: number;
  lastCellX: number;
  lastCellY: number;
  lastMoveX: number;
  lastMoveY: number;
  lastMoveT: number;
  movedEnough: boolean;
  samples?: VelocitySample[];
}

interface ComboBadgeState {
  combo: number;
  x: number;
  y: number;
  color: string;
  nonce: number;
}

interface ActiveGateDrag {
  mode: 'gate';
  pointerId: number;
  gateId: string;
  wall: Wall;
  startClientX: number;
  startClientY: number;
}

type ActivePointerDrag = ActivePieceDrag | ActiveGateDrag;

interface BumpAnimState {
  gateId: string;
  nonce: number;
}

interface SpawnGlideState {
  pieceId: string;
  fromX: number;
  fromY: number;
}

const GATE_GAP_FROM_FRAME = 2;
export function GameBoard({
  gridSize,
  placedPieces,
  gates,
  heldPiece,
  boosterMode,
  targetCells = [],
  pressurePlates = [],
  pillars = [],
  activeHint,
  targetMismatchCells,
  targetMismatchNonce,
  theme,
  skinId = 'classic-acrylic',
  effectId = 'standard-wave',
  status,
  winWaveActive,
  showGhostFootprint = true,
  tapToEnter = true,
  enableFlick = false,
  goldenFrame = false,
  onHaptic,
  onPullGate,
  onCommitSlide,
  onHoldPickup,
  onHoldDrop,
  onOverrideGate,
  onOverridePiece,
}: GameBoardProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<BoardParticlesHandle | null>(null);
  const pieceElRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragRef = useRef<ActivePointerDrag | null>(null);
  const placedRef = useRef<PlacedPiece[]>(placedPieces);
  const gatesRef = useRef<GateState[]>(gates);
  const pillarsRef = useRef<Pillar[]>(pillars);
  const platesRef = useRef<PressurePlate[]>(pressurePlates);
  const timersRef = useRef<number[]>([]);
  const lastAxisBumpRef = useRef<number>(0);
  const lastSquashRef = useRef<number>(0);
  const lastGatePullRef = useRef<{ time: number; combo: number }>({ time: 0, combo: 0 });
  const alignedKeyRef = useRef<string>('');
  const prevWinWaveRef = useRef<boolean>(false);

  placedRef.current = placedPieces;
  gatesRef.current = gates;
  pillarsRef.current = pillars;
  platesRef.current = pressurePlates;

  const [containerSize, setContainerSize] = useState({ w: 340, h: 420 });
  const [hoveredGateId, setHoveredGateId] = useState<string | null>(null);
  const [alignedGateIds, setAlignedGateIds] = useState<Set<string>>(() => new Set());
  const [comboBadge, setComboBadge] = useState<ComboBadgeState | null>(null);
  const [draggingPieceId, setDraggingPieceId] = useState<string | null>(null);
  const [bumpFlashMap, setBumpFlashMap] = useState<Record<string, number>>({});
  const [bumpAnim, setBumpAnim] = useState<BumpAnimState | null>(null);
  const [spawnGlide, setSpawnGlide] = useState<SpawnGlideState | null>(null);
  const [bumpVersion, setBumpVersion] = useState(0);
  const [lockShakeGateId, setLockShakeGateId] = useState<string | null>(null);
  const [redLedGateId, setRedLedGateId] = useState<string | null>(null);
  const [flashingPlateId, setFlashingPlateId] = useState<string | null>(null);
  const [axisBump, setAxisBump] = useState<{ pieceId: string; dir: AxisLock; nonce: number } | null>(null);
  const [squashAnim, setSquashAnim] = useState<{ pieceId: string; axis: 'x' | 'y'; nonce: number } | null>(null);
  const [landAnim, setLandAnim] = useState<{ pieceId: string; nonce: number } | null>(null);
  const [iceShakePieceId, setIceShakePieceId] = useState<string | null>(null);
  const [overrideBurst, setOverrideBurst] = useState<{ x: number; y: number; nonce: number } | null>(null);

  useEffect(() => {
    return () => {
      clearBoardInteractions();
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (placedPieces.length === 0 && status === 'playing') {
      dragRef.current = null;
      setDraggingPieceId(null);
      setHoveredGateId(null);
      clearBoardInteractions();
    }
  }, [placedPieces.length, status]);

  useLayoutEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const showHoldSlot =
    Boolean(heldPiece) || boosterMode === 'hold_pick' || boosterMode === 'hold_place';

  const layout = useMemo(() => {
    const sideSafeMargin = 18;
    const availW = Math.max(200, containerSize.w - sideSafeMargin * 2);
    const availH = Math.max(200, containerSize.h - (showHoldSlot ? 62 : 12));
    const maxSquare = Math.min(availW, availH, 500);
    const framePad = containerSize.w <= 420 ? (gridSize >= 8 ? 6 : 7) : 10;
    const gateGap = GATE_GAP_FROM_FRAME;

    const minGate = gridSize >= 8 ? 25 : 27;
    const gateThickness = Math.max(
      minGate,
      Math.min(34, Math.round(maxSquare * 0.075))
    );
    const totalOuterBorder = (framePad + gateGap + gateThickness) * 2;
    const rawGridPx = Math.max(160, maxSquare - totalOuterBorder);
    const cellSize = Math.floor(rawGridPx / gridSize);
    const gridPx = cellSize * gridSize;
    const framePx = gridPx + framePad * 2;
    const stagePx = framePx + (gateGap + gateThickness) * 2;
    const gridOffset = gateGap + gateThickness + framePad;

    return { cellSize, gridPx, framePx, stagePx, gridOffset, gateThickness, gateGap, framePad };
  }, [containerSize.w, containerSize.h, gridSize, showHoldSlot]);

  const plateActiveMap = useMemo(
    () => getPlateActivationMap(placedPieces, pressurePlates),
    [placedPieces, pressurePlates]
  );

  const targetCheck = useMemo(
    () => checkTargetCells(placedPieces, targetCells),
    [placedPieces, targetCells]
  );

  const mismatchKeySet = useMemo(() => {
    const s = new Set<string>();
    for (const tc of targetMismatchCells) s.add(`${tc.row},${tc.col}`);
    return s;
  }, [targetMismatchCells]);

  const triggerLockedGateFeedback = useCallback(
    (gateId: string, plateId: string) => {
      soundEngine.playBumpThud();
      onHaptic?.([18, 30, 18]);
      setLockShakeGateId(gateId);
      setRedLedGateId(gateId);
      setFlashingPlateId(plateId);
      const t1 = window.setTimeout(() => {
        setLockShakeGateId((cur) => (cur === gateId ? null : cur));
      }, 360);
      const t2 = window.setTimeout(() => {
        setFlashingPlateId((cur) => (cur === plateId ? null : cur));
        setRedLedGateId((cur) => (cur === gateId ? null : cur));
      }, 640);
      timersRef.current.push(t1, t2);
    },
    [onHaptic]
  );

  const triggerBumpFeedback = useCallback(
    (gateId: string, blockingPieceIds: string[]) => {
      soundEngine.playBumpThud();
      onHaptic?.(26);
      const nonce = Date.now() + Math.random();
      setBumpAnim({ gateId, nonce });
      setRedLedGateId(gateId);

      if (blockingPieceIds.length > 0) {
        setBumpVersion((v) => v + 1);
        setBumpFlashMap((prev) => {
          const next = { ...prev };
          for (const id of blockingPieceIds) next[id] = nonce;
          return next;
        });
        const flashTimer = window.setTimeout(() => {
          setBumpFlashMap((prev) => {
            const next = { ...prev };
            for (const id of blockingPieceIds) {
              if (next[id] === nonce) delete next[id];
            }
            return next;
          });
        }, 420);
        timersRef.current.push(flashTimer);
      }

      const animTimer = window.setTimeout(() => {
        setBumpAnim((cur) => (cur && cur.nonce === nonce ? null : cur));
        setRedLedGateId((cur) => (cur === gateId ? null : cur));
      }, 400);
      timersRef.current.push(animTimer);
    },
    [onHaptic]
  );

  const applyPieceTransform = useCallback(
    (pieceId: string, fx: number, fy: number, immediate = true) => {
      const el = pieceElRefs.current.get(pieceId);
      if (!el) return;
      el.style.transition = immediate
        ? 'none'
        : 'transform 175ms cubic-bezier(0.22, 1.2, 0.36, 1)';
      el.style.transform = `translate3d(${fx * layout.cellSize}px, ${fy * layout.cellSize}px, 0)`;
    },
    [layout.cellSize]
  );

  useEffect(() => {
    const activePieceId =
      dragRef.current && dragRef.current.mode === 'piece' ? dragRef.current.pieceId : null;
    for (const p of placedPieces) {
      if (p.id === activePieceId) continue;
      if (spawnGlide && spawnGlide.pieceId === p.id) continue;
      applyPieceTransform(p.id, p.x, p.y, false);
    }
  }, [placedPieces, applyPieceTransform, spawnGlide]);

  useEffect(() => {
    if (!spawnGlide) return;
    const piece = placedPieces.find((p) => p.id === spawnGlide.pieceId);
    if (!piece) {
      setSpawnGlide(null);
      return;
    }
    const el = pieceElRefs.current.get(piece.id);
    if (!el) {
      setSpawnGlide(null);
      return;
    }
    el.style.transition = 'none';
    el.style.transform = `translate3d(${spawnGlide.fromX * layout.cellSize}px, ${spawnGlide.fromY * layout.cellSize}px, 0)`;
    const raf = window.requestAnimationFrame(() => {
      el.style.transition = 'transform 225ms cubic-bezier(0.22, 1.24, 0.36, 1)';
      el.style.transform = `translate3d(${piece.x * layout.cellSize}px, ${piece.y * layout.cellSize}px, 0)`;
      const t = window.setTimeout(() => {
        setSpawnGlide((cur) => (cur && cur.pieceId === spawnGlide.pieceId ? null : cur));
        const ln = Date.now();
        setLandAnim({ pieceId: piece.id, nonce: ln });
        const t2 = window.setTimeout(() => {
          setLandAnim((cur) => (cur && cur.nonce === ln ? null : cur));
        }, 250);
        timersRef.current.push(t2);
      }, 240);
      timersRef.current.push(t);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [spawnGlide, placedPieces, layout.cellSize]);

  const updateAlignedGates = useCallback(
    (piece: PlacedPiece | null, fx: number, fy: number) => {
      const nextIds: string[] = [];
      if (piece) {
        const sh = getShape(piece.shapeId);
        const px0 = fx;
        const py0 = fy;
        const px1 = fx + sh.width;
        const py1 = fy + sh.height;

        for (const g of gatesRef.current) {
          if (g.queue.length === 0) continue;
          if (g.queue[0].colorKey !== piece.colorKey) continue;
          if ((g.counterLock ?? 0) > 0) continue;
          if (isGateLockedByPlate(g, placedRef.current, platesRef.current)) continue;
          const span0 = g.spanStart;
          const span1 = g.spanStart + g.spanLength;
          let near = false;
          if (g.wall === 'top') {
            near = py0 <= 1.6 && px1 > span0 - 0.5 && px0 < span1 + 0.5;
          } else if (g.wall === 'bottom') {
            near = gridSize - py1 <= 1.6 && px1 > span0 - 0.5 && px0 < span1 + 0.5;
          } else if (g.wall === 'left') {
            near = px0 <= 1.6 && py1 > span0 - 0.5 && py0 < span1 + 0.5;
          } else {
            near = gridSize - px1 <= 1.6 && py1 > span0 - 0.5 && py0 < span1 + 0.5;
          }
          if (near) nextIds.push(g.id);
        }
      }
      const key = nextIds.join(',');
      if (key !== alignedKeyRef.current) {
        alignedKeyRef.current = key;
        setAlignedGateIds(new Set(nextIds));
      }
    },
    [gridSize]
  );

  const emitGateReleaseFx = useCallback(
    (gate: GateState) => {
      const colorKey = gate.queue[0]?.colorKey;
      const color = colorKey ? theme.blocks[colorKey].face : theme.mechanics.ledActive;
      const spanCenter = layout.gridOffset + (gate.spanStart + gate.spanLength / 2) * layout.cellSize;
      let gx = spanCenter;
      let gy = spanCenter;
      if (gate.wall === 'top') gy = layout.gateThickness + layout.gateGap * 0.5;
      else if (gate.wall === 'bottom') gy = layout.stagePx - layout.gateThickness - layout.gateGap * 0.5;
      else if (gate.wall === 'left') gx = layout.gateThickness + layout.gateGap * 0.5;
      else gx = layout.stagePx - layout.gateThickness - layout.gateGap * 0.5;

      const now = performance.now();
      const combo = now - lastGatePullRef.current.time < 2600 ? lastGatePullRef.current.combo + 1 : 1;
      lastGatePullRef.current = { time: now, combo };

      soundEngine.playDoorExit(combo);
      particlesRef.current?.emitGateBurst({ x: gx, y: gy, color, wall: gate.wall });

      if (combo >= 2) {
        const clampedX = Math.max(36, Math.min(layout.stagePx - 36, gx));
        const clampedY = Math.max(26, Math.min(layout.stagePx - 26, gy));
        const nonce = now + Math.random();
        setComboBadge({ combo, x: clampedX, y: clampedY, color, nonce });
        const t = window.setTimeout(() => {
          setComboBadge((cur) => (cur && cur.nonce === nonce ? null : cur));
        }, 880);
        timersRef.current.push(t);
      }
    },
    [layout.cellSize, layout.gateGap, layout.gateThickness, layout.gridOffset, layout.stagePx, theme.blocks, theme.mechanics.ledActive]
  );

  useEffect(() => {
    if (winWaveActive && !prevWinWaveRef.current) {
      const palette = [
        theme.blocks.coral.face,
        theme.blocks.cyan.face,
        theme.blocks.amber.face,
        theme.blocks.emerald.face,
        theme.blocks.violet.face,
        '#FDE047',
      ];
      particlesRef.current?.emitWinCelebration({
        width: layout.stagePx,
        height: layout.stagePx,
        colors: palette,
      });
    }
    prevWinWaveRef.current = winWaveActive;
  }, [winWaveActive, layout.stagePx, theme.blocks]);

  const handleGridPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (status !== 'playing') return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (dragRef.current !== null) return; // Multi-touch pointerId guard

      const gridEl = gridRef.current;
      if (!gridEl) return;
      const rect = gridEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const cellPx = rect.width / gridSize;
      const fx = (e.clientX - rect.left) / cellPx;
      const fy = (e.clientY - rect.top) / cellPx;

      // Drop held piece into grid cavity
      if (heldPiece && boosterMode === 'hold_place') {
        e.stopPropagation();
        soundEngine.unlock();
        soundEngine.playBoosterHold();
        onHaptic?.(14);
        onHoldDrop?.(fx, fy);
        return;
      }

      // Pixel-accurate two-pass hit test (exact occupied cell first, tight 18% empty-seam fallback)
      const piece = hitTestGridPiece(gridSize, placedRef.current, fx, fy, 0.18);
      if (!piece) return;

      e.stopPropagation();
      soundEngine.unlock();
      markBoardInteractionStart(e.pointerId);

      // Handle Booster Targeting: Hold Pick
      if (boosterMode === 'hold_pick') {
        if ((piece.iceCount ?? 0) > 0) {
          soundEngine.playWallBump(0.45);
          setIceShakePieceId(piece.id);
          const t = window.setTimeout(() => setIceShakePieceId((c) => (c === piece.id ? null : c)), 240);
          timersRef.current.push(t);
          return;
        }
        soundEngine.playBoosterHold();
        onHaptic?.(16);
        onHoldPickup?.(piece.id);
        return;
      }

      // Handle Booster Targeting: Override Pick (breaks rail OR ice)
      if (boosterMode === 'override_pick') {
        if (piece.axisLock || (piece.iceCount ?? 0) > 0) {
          soundEngine.playBoosterOverride();
          onHaptic?.([15, 25, 15]);
          const sh = getShape(piece.shapeId);
          setOverrideBurst({
            x: (piece.x + sh.width / 2) * layout.cellSize,
            y: (piece.y + sh.height / 2) * layout.cellSize,
            nonce: Date.now(),
          });
          const t = window.setTimeout(() => setOverrideBurst(null), 480);
          timersRef.current.push(t);
          onOverridePiece?.(piece.id);
        } else {
          soundEngine.playWallBump(0.4);
        }
        return;
      }

      // Frozen Ice Block cannot be dragged — cold crack shake
      if ((piece.iceCount ?? 0) > 0) {
        soundEngine.playWallBump(0.45);
        onHaptic?.(14);
        setIceShakePieceId(piece.id);
        const t = window.setTimeout(() => setIceShakePieceId((c) => (c === piece.id ? null : c)), 240);
        timersRef.current.push(t);
        return;
      }

      const stage = stageRef.current;
      if (stage) {
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }

      soundEngine.playGrab();
      const now = performance.now();
      dragRef.current = {
        mode: 'piece',
        pointerId: e.pointerId,
        pieceId: piece.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        originFx: piece.x,
        originFy: piece.y,
        currentFx: piece.x,
        currentFy: piece.y,
        lastCellX: Math.round(piece.x),
        lastCellY: Math.round(piece.y),
        lastMoveX: e.clientX,
        lastMoveY: e.clientY,
        lastMoveT: now,
        movedEnough: false,
        samples: enableFlick ? [{ x: e.clientX, y: e.clientY, t: now }] : undefined,
      };
      setDraggingPieceId(piece.id);
      setHoveredGateId(null);
      updateAlignedGates(piece, piece.x, piece.y);
      applyPieceTransform(piece.id, piece.x, piece.y, true);
    },
    [
      status,
      gridSize,
      heldPiece,
      boosterMode,
      layout.cellSize,
      enableFlick,
      onHaptic,
      onHoldPickup,
      onHoldDrop,
      onOverridePiece,
      applyPieceTransform,
      updateAlignedGates,
    ]
  );

  const handleGatePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, gate: GateState) => {
      if (status !== 'playing') return;
      if (gate.queue.length === 0) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (dragRef.current !== null) return; // Multi-touch pointerId guard
      e.stopPropagation();
      soundEngine.unlock();

      // Handle Booster Targeting: Override Pick on locked gate (counter OR plate lock)
      if (boosterMode === 'override_pick') {
        if ((gate.counterLock ?? 0) > 0 || gate.lockedByPlateId) {
          soundEngine.playBoosterOverride();
          onHaptic?.([15, 25, 15]);
          onOverrideGate?.(gate.id);
        } else {
          soundEngine.playWallBump(0.4);
        }
        return;
      }

      // Counter-Lock Gate shake feedback
      if ((gate.counterLock ?? 0) > 0) {
        soundEngine.playWallBump(0.5);
        onHaptic?.([15, 25, 15]);
        setLockShakeGateId(gate.id);
        setRedLedGateId(gate.id);
        const t = window.setTimeout(() => {
          setLockShakeGateId((cur) => (cur === gate.id ? null : cur));
          setRedLedGateId((cur) => (cur === gate.id ? null : cur));
        }, 420);
        timersRef.current.push(t);
        return;
      }

      if (isGateLockedByPlate(gate, placedRef.current, platesRef.current)) {
        triggerLockedGateFeedback(gate.id, gate.lockedByPlateId!);
        return;
      }

      const stage = stageRef.current;
      if (stage) {
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }

      soundEngine.playGrab();
      markBoardInteractionStart(e.pointerId);
      dragRef.current = {
        mode: 'gate',
        pointerId: e.pointerId,
        gateId: gate.id,
        wall: gate.wall,
        startClientX: e.clientX,
        startClientY: e.clientY,
      };
      setHoveredGateId(gate.id);
    },
    [status, boosterMode, onHaptic, onOverrideGate, triggerLockedGateFeedback]
  );

  const handleStagePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      if (status !== 'playing') return;
      markBoardTouch();

      const cell = layout.cellSize;
      if (cell <= 0) return;

      if (drag.mode === 'gate') {
        const inward = getGateInwardVector(drag.wall);
        const dx = e.clientX - drag.startClientX;
        const dy = e.clientY - drag.startClientY;
        const inwardPx = dx * inward.dx + dy * inward.dy;

        if (inwardPx >= cell * 0.25) {
          const gate = gatesRef.current.find((g) => g.id === drag.gateId);
          if (!gate || gate.queue.length === 0) {
            dragRef.current = null;
            setHoveredGateId(null);
            return;
          }

          const check = checkGateEntry(
            gridSize,
            gate,
            placedRef.current,
            pillarsRef.current,
            platesRef.current
          );
          if (!check.canEnter) {
            if (check.lockedByPlateId) {
              triggerLockedGateFeedback(gate.id, check.lockedByPlateId);
            } else {
              triggerBumpFeedback(gate.id, check.blockingPieceIds);
            }
            dragRef.current = null;
            setHoveredGateId(null);
            return;
          }

          const pullRes = onPullGate(gate.id);
          if (pullRes.ok && pullRes.spawnedPieceId) {
            emitGateReleaseFx(gate);
            soundEngine.playDragFriction(520);
            onHaptic?.(12);
            if (pullRes.plateActivated) {
              window.setTimeout(() => soundEngine.playLatchClick(), 90);
            }
            setHoveredGateId(null);

            if (pullRes.won) {
              dragRef.current = null;
              setDraggingPieceId(null);
              updateAlignedGates(null, 0, 0);
              return;
            }

            const now = performance.now();
            dragRef.current = {
              mode: 'piece',
              pointerId: e.pointerId,
              pieceId: pullRes.spawnedPieceId,
              startClientX: e.clientX,
              startClientY: e.clientY,
              originFx: check.entryPos.x,
              originFy: check.entryPos.y,
              currentFx: check.entryPos.x,
              currentFy: check.entryPos.y,
              lastCellX: check.entryPos.x,
              lastCellY: check.entryPos.y,
              lastMoveX: e.clientX,
              lastMoveY: e.clientY,
              lastMoveT: now,
              movedEnough: false,
            };
            setDraggingPieceId(pullRes.spawnedPieceId);
          } else {
            dragRef.current = null;
            setHoveredGateId(null);
          }
        }
        return;
      }

      const piece = placedRef.current.find((p) => p.id === drag.pieceId);
      if (!piece) {
        dragRef.current = null;
        setDraggingPieceId(null);
        updateAlignedGates(null, 0, 0);
        return;
      }

      const now = performance.now();
      const dtSec = Math.max(0.008, (now - drag.lastMoveT) / 1000);
      const speedPx = Math.hypot(e.clientX - drag.lastMoveX, e.clientY - drag.lastMoveY) / dtSec;
      const speedNorm = Math.max(0.25, Math.min(1, speedPx / 1200));
      drag.lastMoveX = e.clientX;
      drag.lastMoveY = e.clientY;
      drag.lastMoveT = now;

      if (drag.samples && enableFlick) {
        recordVelocitySample(drag.samples, e.clientX, e.clientY, now);
      }
      const targetFx = drag.originFx + (e.clientX - drag.startClientX) / cell;
      const targetFy = drag.originFy + (e.clientY - drag.startClientY) / cell;

      const stepped = stepContinuousDrag(
        gridSize,
        piece,
        drag.currentFx,
        drag.currentFy,
        targetFx,
        targetFy,
        placedRef.current,
        pillarsRef.current
      );

      if (stepped.axisBlocked) {
        if (now - lastAxisBumpRef.current > 240) {
          lastAxisBumpRef.current = now;
          soundEngine.playWallBump(speedNorm * 0.7);
          setAxisBump({ pieceId: piece.id, dir: stepped.axisBlocked, nonce: now });
          const t = window.setTimeout(() => {
            setAxisBump((cur) => (cur && cur.nonce === now ? null : cur));
          }, 180);
          timersRef.current.push(t);
        }
      } else if (
        (stepped.hitObstacleX || stepped.hitObstacleY) &&
        Math.hypot(targetFx - drag.currentFx, targetFy - drag.currentFy) > 0.22
      ) {
        if (now - lastSquashRef.current > 200) {
          lastSquashRef.current = now;
          soundEngine.playWallBump(speedNorm);
          const axis = stepped.hitObstacleX ? 'x' : 'y';
          setSquashAnim({ pieceId: piece.id, axis, nonce: now });
          const sh = getShape(piece.shapeId);
          particlesRef.current?.emitBumpSparks({
            x: layout.gridOffset + (stepped.fx + sh.width / 2) * cell,
            y: layout.gridOffset + (stepped.fy + sh.height / 2) * cell,
            color: theme.blocks[piece.colorKey].face,
            axis,
          });
          const t = window.setTimeout(() => {
            setSquashAnim((cur) => (cur && cur.nonce === now ? null : cur));
          }, 190);
          timersRef.current.push(t);
        }
      }

      drag.currentFx = stepped.fx;
      drag.currentFy = stepped.fy;
      const cellX = Math.round(stepped.fx);
      const cellY = Math.round(stepped.fy);
      if (cellX !== drag.lastCellX || cellY !== drag.lastCellY) {
        drag.lastCellX = cellX;
        drag.lastCellY = cellY;
        soundEngine.playCellStep(speedPx);
      }
      if (Math.hypot(stepped.fx - piece.x, stepped.fy - piece.y) > 0.08) {
        drag.movedEnough = true;
      }
      updateAlignedGates(piece, stepped.fx, stepped.fy);
      applyPieceTransform(piece.id, stepped.fx, stepped.fy, true);
    },
    [
      status,
      layout.cellSize,
      layout.gridOffset,
      gridSize,
      enableFlick,
      theme.blocks,
      onHaptic,
      onPullGate,
      emitGateReleaseFx,
      updateAlignedGates,
      triggerBumpFeedback,
      triggerLockedGateFeedback,
      applyPieceTransform,
    ]
  );

  const handleStagePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      markBoardInteractionEnd(e.pointerId);
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      const stage = stageRef.current;
      if (stage) {
        try {
          stage.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }
      dragRef.current = null;

      if (drag.mode === 'gate') {
        const dist = Math.hypot(
          e.clientX - drag.startClientX,
          e.clientY - drag.startClientY
        );
        if (
          tapToEnter &&
          dist <= Math.max(22, layout.cellSize * 0.48) &&
          status === 'playing'
        ) {
          const gate = gatesRef.current.find((g) => g.id === drag.gateId);
          if (gate && gate.queue.length > 0) {
            const check = checkGateEntry(
              gridSize,
              gate,
              placedRef.current,
              pillarsRef.current,
              platesRef.current
            );
            if (!check.canEnter) {
              if (check.lockedByPlateId) {
                triggerLockedGateFeedback(gate.id, check.lockedByPlateId);
              } else {
                triggerBumpFeedback(gate.id, check.blockingPieceIds);
              }
            } else {
              const pullRes = onPullGate(gate.id);
              if (pullRes.ok && pullRes.spawnedPieceId) {
                emitGateReleaseFx(gate);
                onHaptic?.(12);
                if (pullRes.plateActivated) {
                  window.setTimeout(() => soundEngine.playLatchClick(), 90);
                }
                const inward = getGateInwardVector(gate.wall);
                setSpawnGlide({
                  pieceId: pullRes.spawnedPieceId,
                  fromX: check.entryPos.x - inward.dx * 0.85,
                  fromY: check.entryPos.y - inward.dy * 0.85,
                });
              }
            }
          }
        }
        setHoveredGateId(null);
        return;
      }

      setDraggingPieceId(null);
      updateAlignedGates(null, 0, 0);
      const piece = placedRef.current.find((p) => p.id === drag.pieceId);
      if (!piece) return;

      let snapped = snapToNearestValidCell(
        gridSize,
        piece,
        drag.currentFx,
        drag.currentFy,
        placedRef.current,
        pillarsRef.current
      );

      let flickAxis: 'x' | 'y' | null = null;
      if (enableFlick && drag.samples) {
        const flick = detectFlickDirection(drag.samples, layout.cellSize, performance.now());
        if (flick) {
          const allowed =
            !piece.axisLock ||
            (piece.axisLock === 'horizontal' && flick.axis === 'x') ||
            (piece.axisLock === 'vertical' && flick.axis === 'y');
          if (allowed) {
            const occ = buildOccupancyGrid(gridSize, placedRef.current, piece.id, pillarsRef.current);
            const sh = getShape(piece.shapeId);
            let cx = snapped.x;
            let cy = snapped.y;
            let steps = 0;
            while (canPlaceAtInt(gridSize, sh, cx + flick.dx, cy + flick.dy, occ)) {
              cx += flick.dx;
              cy += flick.dy;
              steps += 1;
            }
            if (steps > 0) {
              snapped = { x: cx, y: cy };
              flickAxis = flick.axis;
              soundEngine.playFlickWhoosh();
            }
          }
        }
      }

      applyPieceTransform(piece.id, snapped.x, snapped.y, false);
      if (snapped.x !== piece.x || snapped.y !== piece.y) {
        soundEngine.playBlockClack();
        const ln = Date.now() + Math.random();
        if (flickAxis) {
          setSquashAnim({ pieceId: piece.id, axis: flickAxis, nonce: ln });
          const st = window.setTimeout(() => {
            setSquashAnim((cur) => (cur && cur.nonce === ln ? null : cur));
          }, 190);
          timersRef.current.push(st);
        } else {
          setLandAnim({ pieceId: piece.id, nonce: ln });
          const lt = window.setTimeout(() => {
            setLandAnim((cur) => (cur && cur.nonce === ln ? null : cur));
          }, 250);
          timersRef.current.push(lt);
        }
        const slideRes = onCommitSlide(piece.id, snapped.x, snapped.y);
        if (slideRes.plateActivated) {
          window.setTimeout(() => soundEngine.playLatchClick(), 70);
        }
      }
    },
    [
      gridSize,
      layout.cellSize,
      status,
      tapToEnter,
      enableFlick,
      onHaptic,
      onPullGate,
      onCommitSlide,
      emitGateReleaseFx,
      updateAlignedGates,
      triggerBumpFeedback,
      triggerLockedGateFeedback,
      applyPieceTransform,
    ]
  );

  const activeGhost = useMemo(() => {
    if (!showGhostFootprint || !hoveredGateId || status !== 'playing') return null;
    const gate = gates.find((g) => g.id === hoveredGateId);
    if (!gate || gate.queue.length === 0) return null;
    return {
      gate,
      check: checkGateEntry(gridSize, gate, placedPieces, pillars, pressurePlates),
    };
  }, [
    showGhostFootprint,
    hoveredGateId,
    status,
    gates,
    gridSize,
    placedPieces,
    pillars,
    pressurePlates,
  ]);

  return (
    <div
      ref={wrapperRef}
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        minHeight: 0,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingLeft: 'max(18px, env(safe-area-inset-left))',
        paddingRight: 'max(18px, env(safe-area-inset-right))',
        paddingTop: 4,
        paddingBottom: 4,
        overflow: 'hidden',
      }}
    >
      {showHoldSlot && (
        <BoardHoldSlot heldPiece={heldPiece} theme={theme} onHoldDrop={onHoldDrop} />
      )}

      <div
        ref={stageRef}
        data-testid="campaign-board-stage"
        onPointerDown={() => markBoardTouch()}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerUp}
        style={{
          position: 'relative',
          width: layout.stagePx,
          height: layout.stagePx,
          touchAction: 'none',
          flexShrink: 0,
        }}
      >
        <BoardGates
          gates={gates}
          gridSize={gridSize}
          placedPieces={placedPieces}
          pillars={pillars}
          pressurePlates={pressurePlates}
          layout={layout}
          theme={theme}
          status={status}
          boosterMode={boosterMode}
          activeHint={activeHint}
          hoveredGateId={hoveredGateId}
          alignedGateIds={alignedGateIds}
          redLedGateId={redLedGateId}
          lockShakeGateId={lockShakeGateId}
          isDraggingRef={Boolean(dragRef.current)}
          onHoverGate={(id) => setHoveredGateId(id)}
          onLeaveGate={(id) => setHoveredGateId((cur) => (cur === id ? null : cur))}
          onGatePointerDown={handleGatePointerDown}
        />

        <div
          data-testid="campaign-board-frame"
          style={{
            position: 'absolute',
            left: layout.gateThickness + layout.gateGap,
            top: layout.gateThickness + layout.gateGap,
            width: layout.framePx,
            height: layout.framePx,
            borderRadius: theme.metrics.frameBorderRadius,
            background: `linear-gradient(175deg, ${theme.board.frameOuter}, ${theme.board.frameInner})`,
            border: `${goldenFrame ? 2.5 : 1.5}px solid ${
              winWaveActive ? theme.mechanics.ledActive : goldenFrame ? '#F5A623' : theme.board.frameBorder
            }`,
            boxShadow: winWaveActive
              ? `0 6px 0 ${theme.board.frameLip}, 0 0 28px rgba(24,178,107,0.45), 0 18px 34px ${theme.board.frameShadow}, inset 0 1.5px 0 ${theme.board.frameBevelLight}`
              : goldenFrame
                ? `0 6px 0 #B45309, 0 0 26px rgba(245,166,35,0.48), 0 18px 34px ${theme.board.frameShadow}, inset 0 1.5px 0 rgba(254,240,138,0.85)`
                : `0 6px 0 ${theme.board.frameLip}, 0 18px 34px ${theme.board.frameShadow}, inset 0 1.5px 0 ${theme.board.frameBevelLight}, inset 0 -2px 0 rgba(0,0,0,0.16)`,
            padding: layout.framePad,
            transition: 'border-color 220ms ease, box-shadow 220ms ease',
          }}
        >
          <BoardSurfaceTexture
            surfaceStyle={theme.surfaceStyle}
            width={layout.framePx}
            height={layout.framePx}
            radius={theme.metrics.frameBorderRadius}
            isDark={theme.isDark}
          />

          <VaultFrameArt
            size={layout.framePx}
            radius={theme.metrics.frameBorderRadius}
            framePad={layout.framePad}
            innerRadius={12}
            theme={theme}
            metal={goldenFrame ? 'gold' : 'steel'}
          />

          <div
            ref={gridRef}
            data-testid="campaign-board-grid"
            onPointerDown={handleGridPointerDown}
            style={{
              position: 'relative',
              width: layout.gridPx,
              height: layout.gridPx,
              borderRadius: 12,
              backgroundColor: theme.board.cavityBg,
              boxShadow: `inset 0 3px 8px ${theme.board.cavityShadow}, inset 0 0 0 1px rgba(35,38,43,0.06)`,
              overflow: 'hidden',
              touchAction: 'none',
            }}
          >
            <BoardFloorLayers
              gridSize={gridSize}
              gridPx={layout.gridPx}
              cellSize={layout.cellSize}
              theme={theme}
              gates={gates}
              pressurePlates={pressurePlates}
              plateActiveMap={plateActiveMap}
              flashingPlateId={flashingPlateId}
              targetCells={targetCells}
              targetMatchedKeys={targetCheck.matchedKeys}
              mismatchKeySet={mismatchKeySet}
              targetMismatchNonce={targetMismatchNonce}
              pillars={pillars}
            />

            {activeGhost && (
              <svg
                width={layout.gridPx}
                height={layout.gridPx}
                viewBox={`0 0 ${layout.gridPx} ${layout.gridPx}`}
                style={{ position: 'absolute', inset: 0, zIndex: 18, pointerEvents: 'none' }}
              >
                {activeGhost.check.sweptCells.map((c) => (
                  <rect
                    key={`sw-${c.x}-${c.y}`}
                    x={c.x * layout.cellSize + 4}
                    y={c.y * layout.cellSize + 4}
                    width={layout.cellSize - 8}
                    height={layout.cellSize - 8}
                    rx={8}
                    fill={
                      activeGhost.check.canEnter
                        ? theme.feedback.ghostOpenFill
                        : theme.feedback.ghostBlockedFill
                    }
                    opacity={0.5}
                  />
                ))}
                {activeGhost.check.footprintCells.map((c) => (
                  <rect
                    key={`fp-${c.x}-${c.y}`}
                    className="ghost-dash"
                    x={c.x * layout.cellSize + 4}
                    y={c.y * layout.cellSize + 4}
                    width={layout.cellSize - 8}
                    height={layout.cellSize - 8}
                    rx={8}
                    fill={
                      activeGhost.check.canEnter
                        ? theme.feedback.ghostOpenFill
                        : theme.feedback.ghostBlockedFill
                    }
                    stroke={
                      activeGhost.check.canEnter
                        ? theme.feedback.ghostOpenStroke
                        : theme.feedback.ghostBlockedStroke
                    }
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                  />
                ))}
              </svg>
            )}

            {placedPieces.map((piece) => {
              const shape = getShape(piece.shapeId);
              const isDragging = draggingPieceId === piece.id;
              const isFlashing = Boolean(bumpFlashMap[piece.id]);
              const isAxisBumping = axisBump?.pieceId === piece.id;
              const isSquashing = squashAnim?.pieceId === piece.id;
              const isLanding = landAnim?.pieceId === piece.id;
              const isIceShaking = iceShakePieceId === piece.id;
              const isOverrideTarget =
                boosterMode === 'override_pick' &&
                (Boolean(piece.axisLock) || (piece.iceCount ?? 0) > 0);
              const isHoldTarget =
                boosterMode === 'hold_pick' && (piece.iceCount ?? 0) === 0;
              const motionClass = isIceShaking
                ? 'ice-shake'
                : isAxisBumping
                  ? axisBump!.dir === 'horizontal'
                    ? 'axis-bump-h'
                    : 'axis-bump-v'
                  : isSquashing
                    ? squashAnim!.axis === 'x'
                      ? 'squash-x'
                      : 'squash-y'
                    : isLanding
                      ? 'piece-land-spring'
                      : undefined;

              return (
                <div
                  key={piece.id}
                  data-piece-id={piece.id}
                  data-piece-axis={piece.axisLock}
                  data-piece-ice={piece.iceCount}
                  ref={(el) => {
                    if (el) pieceElRefs.current.set(piece.id, el);
                    else pieceElRefs.current.delete(piece.id);
                  }}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: shape.width * layout.cellSize,
                    height: shape.height * layout.cellSize,
                    transform: `translate3d(${piece.x * layout.cellSize}px, ${piece.y * layout.cellSize}px, 0)`,
                    pointerEvents: 'none',
                    zIndex: isDragging ? 30 : isFlashing ? 22 : 12,
                    willChange: 'transform',
                    outline: isOverrideTarget
                      ? `2.5px solid ${theme.text.accent}`
                      : isHoldTarget
                        ? `2px dashed ${theme.blocks.cobalt.face}`
                        : undefined,
                    borderRadius: 10,
                  }}
                >
                  <div className={motionClass}>
                    <PolyominoSvg
                      shapeId={piece.shapeId}
                      colorKey={piece.colorKey}
                      cellSize={layout.cellSize}
                      theme={theme}
                      skinId={skinId}
                      axisLock={piece.axisLock}
                      iceCount={piece.iceCount}
                      isDragging={isDragging}
                      isBumpFlashing={isFlashing}
                      isSettling={isLanding}
                      uniqueId={`${piece.id}-${bumpVersion}`}
                    />
                  </div>
                </div>
              );
            })}

            <HintSlideArrow
              activeHint={activeHint}
              placedPieces={placedPieces}
              gridPx={layout.gridPx}
              cellSize={layout.cellSize}
              theme={theme}
            />
            <BoardBumpPeek
              bumpAnim={bumpAnim}
              gates={gates}
              gridSize={gridSize}
              placedPieces={placedPieces}
              pillars={pillars}
              pressurePlates={pressurePlates}
              layout={layout}
              theme={theme}
            />

            {overrideBurst && (
              <div
                key={overrideBurst.nonce}
                className="override-burst"
                style={{
                  position: 'absolute',
                  left: overrideBurst.x - 36,
                  top: overrideBurst.y - 36,
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  border: `4px solid ${theme.text.accent}`,
                  boxShadow: `0 0 20px ${theme.text.accent}`,
                  pointerEvents: 'none',
                  zIndex: 45,
                }}
              />
            )}

            {winWaveActive && (
              <div
                className="win-sheen-sweep"
                style={{
                  position: 'absolute',
                  top: -layout.gridPx * 0.4,
                  left: -layout.gridPx * 0.3,
                  width: layout.gridPx * 0.65,
                  height: layout.gridPx * 2.1,
                  background:
                    'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.72) 48%, rgba(24,178,107,0.38) 60%, rgba(255,255,255,0) 100%)',
                  zIndex: 42,
                  pointerEvents: 'none',
                }}
              />
            )}
          </div>
        </div>

        <BoardParticlesCanvas
          ref={particlesRef}
          width={layout.stagePx}
          height={layout.stagePx}
        />

        {comboBadge && (
          <div
            key={`cb-${comboBadge.nonce}`}
            className="combo-float-up"
            style={{
              position: 'absolute',
              left: comboBadge.x,
              top: comboBadge.y,
              padding: '3px 10px',
              borderRadius: 999,
              backgroundColor: comboBadge.color,
              color: '#FFFFFF',
              border: '1.5px solid rgba(255,255,255,0.85)',
              fontSize: 13,
              fontWeight: 900,
              letterSpacing: 0.4,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              zIndex: 48,
              boxShadow: '0 4px 14px rgba(0,0,0,0.32)',
            }}
          >
            x{comboBadge.combo}
          </div>
        )}

        <WinParticlesOverlay active={winWaveActive} effectId={effectId} />
      </div>
    </div>
  );
}
