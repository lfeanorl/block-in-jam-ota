import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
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
  checkTargetCells,
  getShape,
  snapToNearestValidCell,
  stepContinuousDrag,
} from '../core/GridEngine';
import {
  checkGateEntry,
  getGateInwardVector,
  getPlateActivationMap,
  isGateLockedByPlate,
} from '../core/GateSystem';
import type { ThemeDefinition } from '../core/ThemeConfig';
import {
  getClearEffectSpec,
  type BlockSkinId,
  type ClearEffectId,
} from '../core/CosmeticRegistry';
import { soundEngine } from '../audio/SoundEngine';
import { MiniPolyominoIcon, PolyominoSvg } from './PolyominoSvg';
import { useI18n } from '../i18n';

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
  movedEnough: boolean;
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

const FRAME_PAD = 14;
const GATE_THICKNESS_MIN = 36;
const GATE_THICKNESS_MAX = 46;
const GATE_GAP_FROM_FRAME = 3;

const WIN_PARTICLES: ReadonlyArray<{
  px: string;
  py: string;
  pr: string;
  size: number;
  delay: string;
  color: string;
  round?: boolean;
}> = [
  { px: '-120px', py: '-115px', pr: '140deg', size: 10, delay: '0.06s', color: '#F05D23' },
  { px: '118px', py: '-105px', pr: '-120deg', size: 9, delay: '0.09s', color: '#18B26B', round: true },
  { px: '-138px', py: '22px', pr: '95deg', size: 8, delay: '0.12s', color: '#2D7FF9' },
  { px: '142px', py: '18px', pr: '-110deg', size: 10, delay: '0.08s', color: '#F5A623', round: true },
  { px: '-92px', py: '126px', pr: '160deg', size: 9, delay: '0.14s', color: '#8B5CF6' },
  { px: '96px', py: '122px', pr: '-140deg', size: 8, delay: '0.11s', color: '#0EA5B7', round: true },
  { px: '-28px', py: '-138px', pr: '80deg', size: 8, delay: '0.05s', color: '#F5A623' },
  { px: '34px', py: '138px', pr: '-90deg', size: 9, delay: '0.15s', color: '#F05348' },
  { px: '-62px', py: '-122px', pr: '120deg', size: 7, delay: '0.1s', color: '#18B26B', round: true },
  { px: '72px', py: '-128px', pr: '-130deg', size: 8, delay: '0.13s', color: '#2D7FF9' },
];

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
  onHaptic,
  onPullGate,
  onCommitSlide,
  onHoldPickup,
  onHoldDrop,
  onOverrideGate,
  onOverridePiece,
}: GameBoardProps) {
  const { t } = useI18n();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pieceElRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragRef = useRef<ActivePointerDrag | null>(null);
  const placedRef = useRef<PlacedPiece[]>(placedPieces);
  const gatesRef = useRef<GateState[]>(gates);
  const pillarsRef = useRef<Pillar[]>(pillars);
  const platesRef = useRef<PressurePlate[]>(pressurePlates);
  const timersRef = useRef<number[]>([]);
  const lastAxisBumpRef = useRef<number>(0);
  const lastSquashRef = useRef<number>(0);

  placedRef.current = placedPieces;
  gatesRef.current = gates;
  pillarsRef.current = pillars;
  platesRef.current = pressurePlates;

  const [containerSize, setContainerSize] = useState({ w: 340, h: 420 });
  const [hoveredGateId, setHoveredGateId] = useState<string | null>(null);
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
  const [iceShakePieceId, setIceShakePieceId] = useState<string | null>(null);
  const [overrideBurst, setOverrideBurst] = useState<{ x: number; y: number; nonce: number } | null>(null);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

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

  const layout = useMemo(() => {
    const safeSide = theme.metrics.minSideSafeMarginPx;
    const availW = Math.max(200, containerSize.w - safeSide * 2);
    const availH = Math.max(200, containerSize.h - 16);
    const maxSquare = Math.min(availW, availH, 520);

    const gateThickness = Math.max(
      GATE_THICKNESS_MIN,
      Math.min(GATE_THICKNESS_MAX, Math.round(maxSquare * 0.105))
    );
    const totalOuterBorder = (FRAME_PAD + GATE_GAP_FROM_FRAME + gateThickness) * 2;
    const rawGridPx = Math.max(140, maxSquare - totalOuterBorder);
    const cellSize = Math.floor(rawGridPx / gridSize);
    const gridPx = cellSize * gridSize;
    const framePx = gridPx + FRAME_PAD * 2;
    const stagePx = framePx + (GATE_GAP_FROM_FRAME + gateThickness) * 2;
    const gridOffset = GATE_GAP_FROM_FRAME + gateThickness + FRAME_PAD;

    return { cellSize, gridPx, framePx, stagePx, gridOffset, gateThickness };
  }, [containerSize.w, containerSize.h, gridSize, theme.metrics.minSideSafeMarginPx]);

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
      }, 240);
      timersRef.current.push(t);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [spawnGlide, placedPieces, layout.cellSize]);

  const handlePiecePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, piece: PlacedPiece) => {
      if (status !== 'playing') return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.stopPropagation();
      soundEngine.unlock();

      // Handle Booster Targeting: Hold Pick
      if (boosterMode === 'hold_pick') {
        if ((piece.iceCount ?? 0) > 0) {
          soundEngine.playBumpThud();
          setIceShakePieceId(piece.id);
          const t = window.setTimeout(() => setIceShakePieceId((c) => (c === piece.id ? null : c)), 240);
          timersRef.current.push(t);
          return;
        }
        soundEngine.playLatchClick();
        onHaptic?.(16);
        onHoldPickup?.(piece.id);
        return;
      }

      // Handle Booster Targeting: Override Pick (breaks rail OR ice)
      if (boosterMode === 'override_pick') {
        if (piece.axisLock || (piece.iceCount ?? 0) > 0) {
          soundEngine.playLatchClick();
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
          soundEngine.playBumpThud();
        }
        return;
      }

      // Frozen Ice Block cannot be dragged — cold crack shake
      if ((piece.iceCount ?? 0) > 0) {
        soundEngine.playBumpThud();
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
        movedEnough: false,
      };
      setDraggingPieceId(piece.id);
      setHoveredGateId(null);
      applyPieceTransform(piece.id, piece.x, piece.y, true);
    },
    [
      status,
      boosterMode,
      layout.cellSize,
      onHaptic,
      onHoldPickup,
      onOverridePiece,
      applyPieceTransform,
    ]
  );

  const handleGatePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, gate: GateState) => {
      if (status !== 'playing') return;
      if (gate.queue.length === 0) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.stopPropagation();
      soundEngine.unlock();

      // Handle Booster Targeting: Override Pick on locked gate (counter OR plate lock)
      if (boosterMode === 'override_pick') {
        if ((gate.counterLock ?? 0) > 0 || gate.lockedByPlateId) {
          soundEngine.playLatchClick();
          onHaptic?.([15, 25, 15]);
          onOverrideGate?.(gate.id);
        } else {
          soundEngine.playBumpThud();
        }
        return;
      }

      // Counter-Lock Gate shake feedback
      if ((gate.counterLock ?? 0) > 0) {
        soundEngine.playBumpThud();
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
            soundEngine.playDrawerSlide();
            soundEngine.playLatchClick();
            onHaptic?.(12);
            if (pullRes.plateActivated) {
              window.setTimeout(() => soundEngine.playLatchClick(), 90);
            }
            setHoveredGateId(null);

            if (pullRes.won) {
              dragRef.current = null;
              setDraggingPieceId(null);
              return;
            }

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
        return;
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
        const now = performance.now();
        if (now - lastAxisBumpRef.current > 240) {
          lastAxisBumpRef.current = now;
          soundEngine.playBlockClack();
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
        soundEngine.playBlockClack();
        const now = performance.now();
        if (now - lastSquashRef.current > 220) {
          lastSquashRef.current = now;
          const axis = stepped.hitObstacleX ? 'x' : 'y';
          setSquashAnim({ pieceId: piece.id, axis, nonce: now });
          const t = window.setTimeout(() => {
            setSquashAnim((cur) => (cur && cur.nonce === now ? null : cur));
          }, 190);
          timersRef.current.push(t);
        }
      }

      drag.currentFx = stepped.fx;
      drag.currentFy = stepped.fy;
      if (Math.hypot(stepped.fx - piece.x, stepped.fy - piece.y) > 0.08) {
        drag.movedEnough = true;
      }
      applyPieceTransform(piece.id, stepped.fx, stepped.fy, true);
    },
    [
      status,
      layout.cellSize,
      gridSize,
      onHaptic,
      onPullGate,
      triggerBumpFeedback,
      triggerLockedGateFeedback,
      applyPieceTransform,
    ]
  );

  const handleStagePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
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
          dist <= Math.max(18, layout.cellSize * 0.42) &&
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
                soundEngine.playDrawerSlide();
                soundEngine.playLatchClick();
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
      const piece = placedRef.current.find((p) => p.id === drag.pieceId);
      if (!piece) return;

      const snapped = snapToNearestValidCell(
        gridSize,
        piece,
        drag.currentFx,
        drag.currentFy,
        placedRef.current,
        pillarsRef.current
      );

      applyPieceTransform(piece.id, snapped.x, snapped.y, false);
      if (snapped.x !== piece.x || snapped.y !== piece.y) {
        soundEngine.playBlockClack();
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
      onHaptic,
      onPullGate,
      onCommitSlide,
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

  const getGateStyle = (gate: GateState) => {
    const { cellSize, gridOffset, gateThickness, framePx } = layout;
    const spanPx = gate.spanLength * cellSize;
    const startPx = gridOffset + gate.spanStart * cellSize;
    const insetPad = 2;

    switch (gate.wall) {
      case 'top':
        return {
          left: startPx + insetPad,
          top: 0,
          width: spanPx - insetPad * 2,
          height: gateThickness,
        };
      case 'bottom':
        return {
          left: startPx + insetPad,
          top: gateThickness + GATE_GAP_FROM_FRAME * 2 + framePx,
          width: spanPx - insetPad * 2,
          height: gateThickness,
        };
      case 'left':
        return {
          left: 0,
          top: startPx + insetPad,
          width: gateThickness,
          height: spanPx - insetPad * 2,
        };
      case 'right':
        return {
          left: gateThickness + GATE_GAP_FROM_FRAME * 2 + framePx,
          top: startPx + insetPad,
          width: gateThickness,
          height: spanPx - insetPad * 2,
        };
    }
  };

  /**
   * Under-floor SVG orthogonal circuit traces connecting each Pressure Plate
   * directly to its linked Gate's wall slot midpoint!
   */
  const renderCircuitTraces = () => {
    if (pressurePlates.length === 0) return null;
    const { cellSize, gridPx } = layout;

    return (
      <svg
        width={gridPx}
        height={gridPx}
        viewBox={`0 0 ${gridPx} ${gridPx}`}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 3,
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        {pressurePlates.map((plate) => {
          const gate = gates.find((g) => g.id === plate.linkedGateId);
          if (!gate) return null;
          const isActive = Boolean(plateActiveMap[plate.id]);
          const isFlashing = flashingPlateId === plate.id;

          const startX = (plate.col + 0.5) * cellSize;
          const startY = (plate.row + 0.5) * cellSize;
          const spanCenter = (gate.spanStart + gate.spanLength / 2) * cellSize;

          let endX = startX;
          let endY = startY;
          let d = '';

          if (gate.wall === 'top') {
            endX = spanCenter;
            endY = 2;
            d = `M ${startX} ${startY} L ${startX} ${endY + cellSize * 0.45} L ${endX} ${endY + cellSize * 0.45} L ${endX} ${endY}`;
          } else if (gate.wall === 'bottom') {
            endX = spanCenter;
            endY = gridPx - 2;
            d = `M ${startX} ${startY} L ${startX} ${endY - cellSize * 0.45} L ${endX} ${endY - cellSize * 0.45} L ${endX} ${endY}`;
          } else if (gate.wall === 'left') {
            endX = 2;
            endY = spanCenter;
            d = `M ${startX} ${startY} L ${endX + cellSize * 0.45} ${startY} L ${endX + cellSize * 0.45} ${endY} L ${endX} ${endY}`;
          } else {
            endX = gridPx - 2;
            endY = spanCenter;
            d = `M ${startX} ${startY} L ${endX - cellSize * 0.45} ${startY} L ${endX - cellSize * 0.45} ${endY} L ${endX} ${endY}`;
          }

          const traceColor = isActive
            ? theme.mechanics.circuitActive
            : isFlashing
              ? theme.mechanics.ledAlert
              : theme.mechanics.circuitInactive;

          return (
            <g
              key={`tr-${plate.id}`}
              data-circuit-trace={plate.id}
              data-circuit-active={isActive ? 'true' : 'false'}
            >
              {/* Recessed carved channel base */}
              <path
                d={d}
                fill="none"
                stroke="#C9C4B8"
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Core trace */}
              <path
                d={d}
                fill="none"
                stroke={traceColor}
                strokeWidth={isActive || isFlashing ? 3.5 : 2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  transition: 'stroke 180ms ease',
                  filter: isActive
                    ? 'drop-shadow(0 0 4px rgba(24,178,107,0.65))'
                    : isFlashing
                      ? 'drop-shadow(0 0 4px rgba(229,72,77,0.7))'
                      : 'none',
                }}
              />
              {/* Animated light flow when active */}
              {isActive && (
                <path
                  className="circuit-flow"
                  d={d}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.85}
                />
              )}
              {/* Terminal node dot at gate wall */}
              <circle
                cx={endX}
                cy={endY}
                r={4.2}
                fill={traceColor}
                stroke={theme.board.frameOuter}
                strokeWidth={1.5}
              />
            </g>
          );
        })}
      </svg>
    );
  };

  const renderBumpPeek = () => {
    if (!bumpAnim) return null;
    const gate = gates.find((g) => g.id === bumpAnim.gateId);
    if (!gate || gate.queue.length === 0) return null;
    const nextBlock = gate.queue[0];
    const check = checkGateEntry(gridSize, gate, placedPieces, pillars, pressurePlates);
    const shape = getShape(nextBlock.shapeId);
    const { cellSize } = layout;

    const peekDist =
      gate.wall === 'top' || gate.wall === 'bottom'
        ? shape.height * 0.22 * cellSize
        : shape.width * 0.22 * cellSize;

    let baseX = check.entryPos.x * cellSize;
    let baseY = check.entryPos.y * cellSize;
    if (gate.wall === 'top') baseY = -shape.height * cellSize + peekDist;
    else if (gate.wall === 'bottom') baseY = layout.gridPx - peekDist;
    else if (gate.wall === 'left') baseX = -shape.width * cellSize + peekDist;
    else baseX = layout.gridPx - peekDist;

    return (
      <div
        key={`peek-${bumpAnim.nonce}`}
        style={{
          position: 'absolute',
          left: baseX,
          top: baseY,
          zIndex: 25,
          pointerEvents: 'none',
          opacity: 0.92,
        }}
      >
        <PolyominoSvg
          shapeId={nextBlock.shapeId}
          colorKey={nextBlock.colorKey}
          cellSize={cellSize}
          theme={theme}
          axisLock={nextBlock.axisLock}
          uniqueId={`peek-${bumpAnim.nonce}`}
        />
      </div>
    );
  };

  const renderHintSlideArrow = () => {
    if (!activeHint || activeHint.kind !== 'slide') return null;
    const piece = placedPieces.find((p) => p.id === activeHint.pieceId);
    if (!piece) return null;
    const shape = getShape(piece.shapeId);
    const { cellSize, gridPx } = layout;

    const fromCx = (activeHint.fromX + shape.width / 2) * cellSize;
    const fromCy = (activeHint.fromY + shape.height / 2) * cellSize;
    const toCx = (activeHint.toX + shape.width / 2) * cellSize;
    const toCy = (activeHint.toY + shape.height / 2) * cellSize;

    return (
      <svg
        data-hint-active="slide"
        width={gridPx}
        height={gridPx}
        viewBox={`0 0 ${gridPx} ${gridPx}`}
        style={{ position: 'absolute', inset: 0, zIndex: 35, pointerEvents: 'none' }}
      >
        <defs>
          <marker id="hint-arrowhead" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill={theme.mechanics.hintArrowColor} />
          </marker>
        </defs>
        {shape.cells.map((c) => (
          <rect
            key={`ht-${c.dx}-${c.dy}`}
            className="ghost-dash"
            x={(activeHint.toX + c.dx) * cellSize + 3}
            y={(activeHint.toY + c.dy) * cellSize + 3}
            width={cellSize - 6}
            height={cellSize - 6}
            rx={8}
            fill="rgba(240, 93, 35, 0.16)"
            stroke={theme.mechanics.hintGateGlow}
            strokeWidth={2.5}
            strokeDasharray="6 4"
          />
        ))}
        <line
          className="hint-arrow-dash"
          x1={fromCx}
          y1={fromCy}
          x2={toCx}
          y2={toCy}
          stroke={theme.mechanics.hintArrowColor}
          strokeWidth={4}
          strokeDasharray="8 4"
          strokeLinecap="round"
          markerEnd="url(#hint-arrowhead)"
          style={{ filter: 'drop-shadow(0 2px 4px rgba(240,93,35,0.45))' }}
        />
      </svg>
    );
  };

  const showHoldSlot =
    Boolean(heldPiece) || boosterMode === 'hold_pick' || boosterMode === 'hold_place';

  return (
    <div
      ref={wrapperRef}
      style={{
        flex: 1,
        width: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingLeft: `max(${theme.metrics.minSideSafeMarginPx}px, env(safe-area-inset-left))`,
        paddingRight: `max(${theme.metrics.minSideSafeMarginPx}px, env(safe-area-inset-right))`,
        paddingTop: 4,
        paddingBottom: 4,
        overflow: 'hidden',
      }}
    >
      {/* Magnetic Hold Slot (appears cleanly above the board when active) */}
      {showHoldSlot && (
        <button
          type="button"
          className="hold-slot-in tactile-btn"
          data-testid="hold-slot"
          data-hold-occupied={heldPiece ? 'true' : 'false'}
          onClick={() => {
            if (heldPiece) {
              soundEngine.playLatchClick();
              onHoldDrop?.();
            }
          }}
          style={{
            height: 44,
            minWidth: 168,
            paddingInline: 14,
            borderRadius: 14,
            backgroundColor: theme.mechanics.holdSlotBg,
            border: `2px dashed ${
              heldPiece ? theme.mechanics.holdSlotBorder : theme.surface.panelBorder
            }`,
            boxShadow: 'inset 0 2px 5px rgba(35,38,43,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 9,
            flexShrink: 0,
            cursor: heldPiece ? 'pointer' : 'default',
          }}
        >
          <span style={{ fontSize: 13 }}>🧲</span>
          {heldPiece ? (
            <>
              <MiniPolyominoIcon
                shapeId={heldPiece.shapeId}
                size={24}
                fill={theme.blocks[heldPiece.colorKey].iconFill}
                axisLock={heldPiece.axisLock}
              />
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 900,
                  color: theme.blocks.cobalt.face,
                }}
              >
                {t('hold.drop')}
              </span>
            </>
          ) : (
            <span style={{ fontSize: 11.5, fontWeight: 700, color: theme.text.secondary }}>
              {t('hold.empty')}
            </span>
          )}
        </button>
      )}

      <div
        ref={stageRef}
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
        {/* 4-Wall Industrial Cartridge Drawer Gates */}
        {gates.map((gate) => {
          const isOpen = gate.queue.length > 0;
          const nextBlock = isOpen ? gate.queue[0] : null;
          const tokens = nextBlock ? theme.blocks[nextBlock.colorKey] : null;
          const isHorizontalWall = gate.wall === 'top' || gate.wall === 'bottom';
          const isHovered = hoveredGateId === gate.id && isOpen;
          const isLockedByPlate = isGateLockedByPlate(gate, placedPieces, pressurePlates);
          const counterVal = gate.counterLock ?? 0;
          const isCounterLocked = counterVal > 0 && isOpen;
          const isLocked = isLockedByPlate || isCounterLocked;
          const isRedLed = redLedGateId === gate.id;
          const isOverrideTarget = boosterMode === 'override_pick' && isLocked && isOpen;
          const isHinted =
            activeHint?.kind === 'pull' && activeHint.gateId === gate.id && isOpen;
          const isShakingLock = lockShakeGateId === gate.id;
          const gateStyle = getGateStyle(gate);
          const iconSize = Math.max(
            16,
            Math.min(24, layout.gateThickness - 18, layout.cellSize * 0.4)
          );

          const isEntryClear = isHovered
            ? checkGateEntry(gridSize, gate, placedPieces, pillars, pressurePlates)
                .canEnter
            : true;

          // Micro-LED color: red when locked or blocked-alert, emerald when open/unlocked
          const ledColor = isRedLed || isLocked
            ? theme.mechanics.ledAlert
            : isOpen
              ? isHovered && !isEntryClear
                ? theme.mechanics.ledAlert
                : theme.mechanics.ledActive
              : theme.gate.closedLatchColor;

          const accentBarStyle: CSSProperties = {
            position: 'absolute',
            backgroundColor: isOpen && tokens ? tokens.face : theme.gate.closedLatchColor,
            borderRadius: 999,
            pointerEvents: 'none',
          };
          if (gate.wall === 'top') {
            Object.assign(accentBarStyle, { bottom: 3, left: 10, right: 10, height: 3.5 });
          } else if (gate.wall === 'bottom') {
            Object.assign(accentBarStyle, { top: 3, left: 10, right: 10, height: 3.5 });
          } else if (gate.wall === 'left') {
            Object.assign(accentBarStyle, { right: 3, top: 10, bottom: 10, width: 3.5 });
          } else {
            Object.assign(accentBarStyle, { left: 3, top: 10, bottom: 10, width: 3.5 });
          }

          return (
            <div
              key={gate.id}
              data-gate-id={gate.id}
              data-gate-wall={gate.wall}
              data-gate-locked={isLocked ? 'true' : 'false'}
              data-gate-counter={isCounterLocked ? counterVal : undefined}
              data-gate-red-led={isRedLed ? 'true' : 'false'}
              data-hint-active={isHinted ? 'pull' : undefined}
              className={isHinted || isOverrideTarget ? 'hint-gate-pulse' : undefined}
              onPointerEnter={() => {
                if (isOpen && !dragRef.current && !isLocked) setHoveredGateId(gate.id);
              }}
              onPointerLeave={() => {
                if (!dragRef.current) {
                  setHoveredGateId((cur) => (cur === gate.id ? null : cur));
                }
              }}
              onPointerDown={(e) => handleGatePointerDown(e, gate)}
              role={isOpen ? 'button' : undefined}
              aria-label={
                !isOpen
                  ? `${gate.wall} kapısı kapalı`
                  : isLocked
                    ? `${gate.wall} kapısı basınç düğmesiyle kilitli`
                    : `${gate.wall} kapısı, ${gate.queue.length} blok bekliyor`
              }
              style={{
                position: 'absolute',
                ...gateStyle,
                display: 'flex',
                flexDirection: isHorizontalWall ? 'row' : 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                borderRadius:
                  gate.wall === 'top'
                    ? '12px 12px 5px 5px'
                    : gate.wall === 'bottom'
                      ? '5px 5px 12px 12px'
                      : gate.wall === 'left'
                        ? '12px 5px 5px 12px'
                        : '5px 12px 12px 5px',
                cursor:
                  isOpen && status === 'playing' ? (isLocked ? 'pointer' : 'grab') : 'default',
                touchAction: 'none',
                transition: 'transform 130ms ease, box-shadow 130ms ease',
                transform: isHovered ? 'scale(1.03)' : 'scale(1)',
                zIndex: isHinted ? 28 : isHovered ? 20 : 10,
                background: isOpen
                  ? `linear-gradient(180deg, ${theme.gate.handleTop}, ${theme.gate.handleBg})`
                  : `linear-gradient(180deg, ${theme.gate.closedMetalLight}, ${theme.gate.closedMetalBg})`,
                border: isHinted
                  ? `2px solid ${theme.mechanics.hintGateGlow}`
                  : isOpen
                    ? `1.5px solid ${
                        isRedLed
                          ? theme.mechanics.ledAlert
                          : isLocked
                            ? theme.gate.closedMetalBorder
                            : theme.gate.handleBorder
                      }`
                    : `1px solid ${theme.gate.closedMetalBorder}`,
                boxShadow: isOpen
                  ? `0 3px 0 ${theme.gate.handleLip}, 0 6px 12px rgba(35,38,43,0.12)`
                  : 'inset 0 2px 3px rgba(35,38,43,0.14)',
              }}
            >
              {isOpen && nextBlock ? (
                <>
                  {/* Color status bar along inner edge */}
                  <div style={accentBarStyle} />

                  {/* Micro LED indicator dot */}
                  <span
                    style={{
                      position: 'absolute',
                      top: gate.wall === 'bottom' ? 9 : 5,
                      left: gate.wall === 'right' ? 9 : 5,
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      backgroundColor: ledColor,
                      boxShadow: `0 0 6px ${ledColor}`,
                      pointerEvents: 'none',
                    }}
                  />

                  {/* 3 tactile grip ridges (only when gate span >= 2 so 1-cell gates stay airy) */}
                  {!isLocked && gate.spanLength >= 2 && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: isHorizontalWall ? 'column' : 'row',
                        gap: 2,
                        opacity: 0.72,
                        pointerEvents: 'none',
                      }}
                      aria-hidden="true"
                    >
                      {[0, 1, 2].map((ri) => (
                        <span
                          key={ri}
                          style={{
                            width: isHorizontalWall ? 9 : 2,
                            height: isHorizontalWall ? 2 : 9,
                            borderRadius: 99,
                            backgroundColor: theme.gate.gripRidge,
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {isCounterLocked ? (
                    <div
                      className={isShakingLock ? 'lock-shake' : undefined}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 2,
                        fontSize: 11,
                        fontWeight: 900,
                        color: theme.text.primary,
                        pointerEvents: 'none',
                      }}
                    >
                      <span>🔒</span>
                      <span>{counterVal}</span>
                    </div>
                  ) : isLocked ? (
                    <div
                      className={isShakingLock ? 'lock-shake' : undefined}
                      style={{ display: 'flex', alignItems: 'center', pointerEvents: 'none' }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <rect
                          x="5"
                          y="11"
                          width="14"
                          height="10"
                          rx="2.2"
                          fill={theme.mechanics.ledAlert}
                          fillOpacity="0.18"
                          stroke={theme.mechanics.ledAlert}
                          strokeWidth="2.2"
                        />
                        <path
                          d="M8 11V7C8 4.79 9.79 3 12 3C14.21 3 16 4.79 16 7V11"
                          stroke={theme.mechanics.ledAlert}
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  ) : (
                    <MiniPolyominoIcon
                      shapeId={nextBlock.shapeId}
                      size={iconSize}
                      fill={tokens!.iconFill}
                      axisLock={nextBlock.axisLock}
                    />
                  )}

                  {gate.queue.length > 1 && (
                    <span
                      style={{
                        position: 'absolute',
                        top: -7,
                        right: -7,
                        minWidth: 21,
                        height: 19,
                        paddingInline: 5,
                        borderRadius: 999,
                        backgroundColor: theme.gate.queueBadgeBg,
                        color: theme.gate.queueBadgeText,
                        border: `1.5px solid ${theme.gate.queueBadgeBorder}`,
                        fontSize: 10,
                        fontWeight: 800,
                        lineHeight: '16px',
                        textAlign: 'center',
                        boxShadow: '0 2px 6px rgba(35,38,43,0.28)',
                        pointerEvents: 'none',
                      }}
                    >
                      x{gate.queue.length}
                    </span>
                  )}
                </>
              ) : (
                /* Closed Matte Metallic Slider (#C8C3B8) */
                <div
                  style={{
                    width: isHorizontalWall ? Math.min(28, gateStyle.width * 0.45) : 4,
                    height: isHorizontalWall ? 4 : Math.min(28, gateStyle.height * 0.45),
                    borderRadius: 999,
                    backgroundColor: theme.gate.closedLatchColor,
                    opacity: 0.55,
                  }}
                />
              )}
            </div>
          );
        })}

        {/* Physical Handheld Device Outer Chassis (#F4F2EC) */}
        <div
          style={{
            position: 'absolute',
            left: layout.gateThickness + GATE_GAP_FROM_FRAME,
            top: layout.gateThickness + GATE_GAP_FROM_FRAME,
            width: layout.framePx,
            height: layout.framePx,
            borderRadius: theme.metrics.frameBorderRadius,
            background: `linear-gradient(175deg, ${theme.board.frameOuter}, ${theme.board.frameInner})`,
            border: `1.5px solid ${
              winWaveActive ? theme.mechanics.ledActive : theme.board.frameBorder
            }`,
            boxShadow: winWaveActive
              ? `0 6px 0 ${theme.board.frameLip}, 0 0 28px rgba(24,178,107,0.45), 0 18px 34px ${theme.board.frameShadow}`
              : `0 6px 0 ${theme.board.frameLip}, 0 18px 34px ${theme.board.frameShadow}, inset 0 1.5px 0 ${theme.board.frameBevelLight}`,
            padding: FRAME_PAD,
            transition: 'border-color 220ms ease, box-shadow 220ms ease',
          }}
        >
          {/* Subtle Wood Grain Lines (artisan-wood theme) */}
          {theme.surfaceStyle === 'wood' && (
            <svg
              width={layout.framePx}
              height={layout.framePx}
              viewBox={`0 0 ${layout.framePx} ${layout.framePx}`}
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.22 }}
              aria-hidden="true"
            >
              {Array.from({ length: 14 }).map((_, i) => (
                <path
                  key={i}
                  d={`M0,${i * 26 + 8} Q${layout.framePx * 0.4},${i * 26 + (i % 2 === 0 ? 12 : 4)} ${layout.framePx},${i * 26 + 9}`}
                  fill="none"
                  stroke="#2C1E14"
                  strokeWidth={1.2}
                />
              ))}
            </svg>
          )}

          {/* Corner recessed precision screws */}
          {[
            { top: 5, left: 5 },
            { top: 5, right: 5 },
            { bottom: 5, left: 5 },
            { bottom: 5, right: 5 },
          ].map((pos, i) => (
            <div
              key={`bolt-${i}`}
              style={{
                position: 'absolute',
                width: 5,
                height: 5,
                borderRadius: '50%',
                backgroundColor: theme.board.cornerBoltInner,
                border: `1px solid ${theme.board.cornerBoltOuter}`,
                ...pos,
                pointerEvents: 'none',
              }}
            />
          ))}

          {/* Recessed Inner Grid Pool (#DDD9CF) */}
          <div
            onClick={(e) => {
              if (heldPiece && boosterMode === 'hold_place') {
                const rect = e.currentTarget.getBoundingClientRect();
                const cx = (e.clientX - rect.left) / layout.cellSize;
                const cy = (e.clientY - rect.top) / layout.cellSize;
                soundEngine.playBlockClack();
                onHoldDrop?.(cx, cy);
              }
            }}
            style={{
              position: 'relative',
              width: layout.gridPx,
              height: layout.gridPx,
              borderRadius: 12,
              backgroundColor: theme.board.cavityBg,
              boxShadow: `inset 0 3px 8px ${theme.board.cavityShadow}, inset 0 0 0 1px rgba(35,38,43,0.06)`,
              overflow: 'hidden',
            }}
          >
            {/* Carved Cell Grooves (#CFCAC0) + Micro Guide Dots */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${gridSize}, ${layout.cellSize}px)`,
                gridTemplateRows: `repeat(${gridSize}, ${layout.cellSize}px)`,
                width: '100%',
                height: '100%',
              }}
            >
              {Array.from({ length: gridSize * gridSize }).map((_, idx) => (
                <div
                  key={`cell-${idx}`}
                  style={{
                    width: layout.cellSize,
                    height: layout.cellSize,
                    padding: 2,
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 8,
                      backgroundColor: theme.board.cellSocketBg,
                      border: `1px solid ${theme.board.cellSocketBorder}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: 'inset 0 1px 2px rgba(35,38,43,0.06)',
                    }}
                  >
                    <div
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        backgroundColor: theme.board.cellSocketDot,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Subtle Blueprint Crosshair Grid (obsidian-vault theme) */}
            {theme.surfaceStyle === 'obsidian' && (
              <svg
                width={layout.gridPx}
                height={layout.gridPx}
                viewBox={`0 0 ${layout.gridPx} ${layout.gridPx}`}
                style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.24 }}
                aria-hidden="true"
              >
                {Array.from({ length: gridSize - 1 }).map((_, r) =>
                  Array.from({ length: gridSize - 1 }).map((__, c) => {
                    const cx = (c + 1) * layout.cellSize;
                    const cy = (r + 1) * layout.cellSize;
                    return (
                      <g key={`${r}-${c}`} stroke="#9CA3AF" strokeWidth={0.9}>
                        <line x1={cx - 4} y1={cy} x2={cx + 4} y2={cy} />
                        <line x1={cx} y1={cy - 4} x2={cx} y2={cy + 4} />
                      </g>
                    );
                  })
                )}
              </svg>
            )}

            {/* Under-Floor Circuit Traces (Pressure Plate -> Locked Gate) */}
            {renderCircuitTraces()}

            {/* Target Cells Floor Overlay */}
            {targetCells.map((tc) => {
              const key = `${tc.row},${tc.col}`;
              const colorToken = theme.blocks[tc.color];
              const isMatched = targetCheck.matchedKeys.has(key);
              const isMismatched = mismatchKeySet.has(key);
              return (
                <div
                  key={`tc-${key}`}
                  data-target-cell={key}
                  data-target-matched={isMatched ? 'true' : 'false'}
                  style={{
                    position: 'absolute',
                    left: tc.col * layout.cellSize + 4,
                    top: tc.row * layout.cellSize + 4,
                    width: layout.cellSize - 8,
                    height: layout.cellSize - 8,
                    borderRadius: 8,
                    border: `2px dashed ${colorToken.face}`,
                    backgroundColor: `${colorToken.face}28`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: isMatched ? 16 : 5,
                    pointerEvents: 'none',
                  }}
                >
                  {!isMatched ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="7" stroke={colorToken.face} strokeWidth="2.2" />
                      <circle cx="12" cy="12" r="2.8" fill={colorToken.face} />
                    </svg>
                  ) : (
                    <div
                      className="target-match-shimmer"
                      style={{
                        position: 'absolute',
                        inset: -2,
                        borderRadius: 9,
                        border: '2.5px solid #FFFFFF',
                        boxShadow: '0 0 12px rgba(255,255,255,0.85)',
                      }}
                    />
                  )}
                  {isMismatched && (
                    <div
                      key={`mm-${targetMismatchNonce}`}
                      className="target-mismatch-pulse"
                      style={{
                        position: 'absolute',
                        inset: -3,
                        borderRadius: 9,
                        border: `3px solid ${theme.mechanics.targetMismatchPulse}`,
                        backgroundColor: 'rgba(229, 72, 77, 0.28)',
                      }}
                    />
                  )}
                </div>
              );
            })}

            {/* Pressure Plates (Tactile Mechanical Switches with LED) */}
            {pressurePlates.map((plate) => {
              const isActive = Boolean(plateActiveMap[plate.id]);
              const isFlashing = flashingPlateId === plate.id;
              const ledColor = isActive
                ? theme.mechanics.ledActive
                : theme.mechanics.ledIdle;
              return (
                <div
                  key={plate.id}
                  data-plate-id={plate.id}
                  data-plate-active={isActive ? 'true' : 'false'}
                  data-plate-flash={isFlashing ? 'true' : 'false'}
                  className={isFlashing ? 'plate-guide-flash' : undefined}
                  style={{
                    position: 'absolute',
                    left: plate.col * layout.cellSize + 5,
                    top: plate.row * layout.cellSize + 5,
                    width: layout.cellSize - 10,
                    height: layout.cellSize - 10,
                    borderRadius: '50%',
                    backgroundColor: theme.mechanics.plateCollar,
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: isFlashing ? 38 : 6,
                    pointerEvents: 'none',
                    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.4)',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: '50%',
                      background: isActive
                        ? theme.mechanics.platePressedBg
                        : `linear-gradient(160deg, #FFFFFF, ${theme.mechanics.plateBg})`,
                      border: `1.5px solid ${
                        isActive ? theme.mechanics.ledActive : theme.mechanics.plateBorder
                      }`,
                      transform: isActive ? 'scale(0.88)' : 'scale(1)',
                      boxShadow: isActive
                        ? 'inset 0 2px 4px rgba(35,38,43,0.3)'
                        : '0 2px 0 rgba(35,38,43,0.28)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'transform 140ms ease, background 140ms ease',
                    }}
                  >
                    {/* Embedded Micro LED */}
                    <span
                      style={{
                        width: Math.max(7, layout.cellSize * 0.16),
                        height: Math.max(7, layout.cellSize * 0.16),
                        borderRadius: '50%',
                        backgroundColor: ledColor,
                        boxShadow: `0 0 8px ${ledColor}`,
                        transition: 'background-color 180ms ease, box-shadow 180ms ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}

            {/* Fixed Pillars (Brushed Dark Titanium #3C414A with 4 corner screws) */}
            {pillars.map((pil, idx) => (
              <div
                key={`pil-${pil.row}-${pil.col}-${idx}`}
                data-pillar-pos={`${pil.row},${pil.col}`}
                style={{
                  position: 'absolute',
                  left: pil.col * layout.cellSize + 3,
                  top: pil.row * layout.cellSize + 3,
                  width: layout.cellSize - 6,
                  height: layout.cellSize - 6,
                  borderRadius: 10,
                  background: `linear-gradient(145deg, ${theme.mechanics.pillarTop}, ${theme.mechanics.pillarBg})`,
                  border: `1.5px solid ${theme.mechanics.pillarBorder}`,
                  boxShadow:
                    'inset 0 1.5px 0 rgba(255,255,255,0.16), 0 4px 0 #23262B, 0 6px 10px rgba(35,38,43,0.25)',
                  zIndex: 14,
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  width={Math.max(22, layout.cellSize - 14)}
                  height={Math.max(22, layout.cellSize - 14)}
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  {/* Brushed titanium diagonal hatch */}
                  <line x1="6" y1="18" x2="18" y2="6" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
                  <line x1="4" y1="12" x2="12" y2="4" stroke="rgba(255,255,255,0.06)" strokeWidth="1.5" />
                  {/* 4 corner recessed screws */}
                  {[
                    [4.5, 4.5],
                    [19.5, 4.5],
                    [4.5, 19.5],
                    [19.5, 19.5],
                  ].map(([cx, cy], si) => (
                    <g key={si}>
                      <circle cx={cx} cy={cy} r="2.2" fill={theme.mechanics.pillarBolt} />
                      <line
                        x1={cx - 1.2}
                        y1={cy - 1.2}
                        x2={cx + 1.2}
                        y2={cy + 1.2}
                        stroke="rgba(255,255,255,0.28)"
                        strokeWidth="0.9"
                      />
                    </g>
                  ))}
                </svg>
              </div>
            ))}

            {/* Ghost Footprint Preview */}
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

            {/* Placed 2.5D Polished Acrylic Polyomino Pieces */}
            {placedPieces.map((piece) => {
              const shape = getShape(piece.shapeId);
              const isDragging = draggingPieceId === piece.id;
              const isFlashing = Boolean(bumpFlashMap[piece.id]);
              const isAxisBumping = axisBump?.pieceId === piece.id;
              const isSquashing = squashAnim?.pieceId === piece.id;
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
                  onPointerDown={(e) => handlePiecePointerDown(e, piece)}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: shape.width * layout.cellSize,
                    height: shape.height * layout.cellSize,
                    transform: `translate3d(${piece.x * layout.cellSize}px, ${piece.y * layout.cellSize}px, 0)`,
                    cursor:
                      status === 'playing'
                        ? isOverrideTarget || isHoldTarget
                          ? 'pointer'
                          : (piece.iceCount ?? 0) > 0
                            ? 'not-allowed'
                            : isDragging
                              ? 'grabbing'
                              : 'grab'
                        : 'default',
                    zIndex: isDragging ? 30 : isFlashing ? 22 : 12,
                    willChange: 'transform',
                    touchAction: 'none',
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
                      uniqueId={`${piece.id}-${bumpVersion}`}
                    />
                  </div>
                </div>
              );
            })}

            {renderHintSlideArrow()}
            {renderBumpPeek()}

            {/* Override Breaker Burst Ring */}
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

            {/* Win Diagonal Sheen Sweep across full packed acrylic grid */}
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

        {/* Clean Geometric Win Celebration Particles (themed by active ClearEffect) */}
        {winWaveActive && (() => {
          const ef = getClearEffectSpec(effectId);
          return WIN_PARTICLES.map((p, i) => (
            <span
              key={`wp-${i}`}
              className="win-particle"
              style={
                {
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: effectId === 'digital-glitch' ? p.size + 3 : p.size,
                  height: effectId === 'gold-confetti' ? p.size + 4 : p.size,
                  borderRadius:
                    effectId === 'digital-glitch' || effectId === 'gold-confetti'
                      ? 2
                      : p.round
                        ? '50%'
                        : 3,
                  backgroundColor: ef.colors[i % ef.colors.length],
                  animationDelay: p.delay,
                  pointerEvents: 'none',
                  zIndex: 50,
                  '--px': p.px,
                  '--py': p.py,
                  '--pr': p.pr,
                } as CSSProperties
              }
            />
          ));
        })()}
      </div>
    </div>
  );
}
