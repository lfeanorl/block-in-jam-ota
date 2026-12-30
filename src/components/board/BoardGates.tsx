import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import type {
  ActiveHint,
  BoosterMode,
  GateState,
  Pillar,
  PlacedPiece,
  PressurePlate,
} from '../../core/types';
import { getShape } from '../../core/GridEngine';
import { checkGateEntry, isGateLockedByPlate } from '../../core/GateSystem';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { MiniPolyominoIcon, PolyominoSvg } from '../PolyominoSvg';
import { GateLightStrip } from '../art/VaultFrameArt';
import { useI18n } from '../../i18n';

export interface BoardLayoutMetrics {
  stagePx: number;
  framePx: number;
  gridPx: number;
  cellSize: number;
  gateThickness: number;
  gateGap: number;
  gridOffset: number;
}

export function getGateRectStyle(gate: GateState, layout: BoardLayoutMetrics) {
  const { cellSize, gridOffset, gateThickness, gateGap, framePx } = layout;
  const spanPx = gate.spanLength * cellSize;
  const startPx = gridOffset + gate.spanStart * cellSize;
  const insetPad = 2;

  switch (gate.wall) {
    case 'top':
      return { left: startPx + insetPad, top: 0, width: spanPx - insetPad * 2, height: gateThickness };
    case 'bottom':
      return {
        left: startPx + insetPad,
        top: gateThickness + gateGap * 2 + framePx,
        width: spanPx - insetPad * 2,
        height: gateThickness,
      };
    case 'left':
      return { left: 0, top: startPx + insetPad, width: gateThickness, height: spanPx - insetPad * 2 };
    case 'right':
      return {
        left: gateThickness + gateGap * 2 + framePx,
        top: startPx + insetPad,
        width: gateThickness,
        height: spanPx - insetPad * 2,
      };
  }
}

interface BoardGatesProps {
  gates: GateState[];
  gridSize: number;
  placedPieces: PlacedPiece[];
  pillars: Pillar[];
  pressurePlates: PressurePlate[];
  layout: BoardLayoutMetrics;
  theme: ThemeDefinition;
  status: 'playing' | 'won' | 'lost_moves';
  boosterMode: BoosterMode;
  activeHint: ActiveHint | null;
  hoveredGateId: string | null;
  alignedGateIds?: Set<string>;
  redLedGateId: string | null;
  lockShakeGateId: string | null;
  isDraggingRef: boolean;
  onHoverGate: (gateId: string | null) => void;
  onLeaveGate: (gateId: string) => void;
  onGatePointerDown: (e: ReactPointerEvent<HTMLDivElement>, gate: GateState) => void;
}

export function BoardGates({
  gates,
  gridSize,
  placedPieces,
  pillars,
  pressurePlates,
  layout,
  theme,
  status,
  boosterMode,
  activeHint,
  hoveredGateId,
  alignedGateIds,
  redLedGateId,
  lockShakeGateId,
  isDraggingRef,
  onHoverGate,
  onLeaveGate,
  onGatePointerDown,
}: BoardGatesProps) {
  const { t } = useI18n();
  return (
    <>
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
        const isAligned = Boolean(isOpen && !isLocked && alignedGateIds?.has(gate.id));
        const isRedLed = redLedGateId === gate.id;
        const isOverrideTarget = boosterMode === 'override_pick' && isLocked && isOpen;
        const isHinted =
          activeHint?.kind === 'pull' && activeHint.gateId === gate.id && isOpen;
        const isShakingLock = lockShakeGateId === gate.id;
        const gateStyle = getGateRectStyle(gate, layout);
        const iconSize = Math.max(
          15,
          Math.min(24, layout.gateThickness - 10, layout.cellSize * 0.42)
        );

        const isEntryClear = isHovered
          ? checkGateEntry(gridSize, gate, placedPieces, pillars, pressurePlates).canEnter
          : true;

        const ledColor = isRedLed || isLocked
          ? theme.mechanics.ledAlert
          : isOpen
            ? isHovered && !isEntryClear
              ? theme.mechanics.ledAlert
              : theme.mechanics.ledActive
            : theme.gate.closedLatchColor;

        const railTrackStyle: CSSProperties = {
          position: 'absolute',
          backgroundColor: theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(35,38,43,0.16)',
          borderRadius: 99,
          pointerEvents: 'none',
        };
        if (gate.wall === 'top') {
          Object.assign(railTrackStyle, { bottom: -4, left: '22%', right: '22%', height: 3 });
        } else if (gate.wall === 'bottom') {
          Object.assign(railTrackStyle, { top: -4, left: '22%', right: '22%', height: 3 });
        } else if (gate.wall === 'left') {
          Object.assign(railTrackStyle, { right: -4, top: '22%', bottom: '22%', width: 3 });
        } else {
          Object.assign(railTrackStyle, { left: -4, top: '22%', bottom: '22%', width: 3 });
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
              if (isOpen && !isDraggingRef && !isLocked) onHoverGate(gate.id);
            }}
            onPointerLeave={() => {
              if (!isDraggingRef) onLeaveGate(gate.id);
            }}
            onPointerDown={(e) => onGatePointerDown(e, gate)}
            role={isOpen ? 'button' : undefined}
            aria-label={
              !isOpen
                ? t('gate.closed', { wall: t(`gate.wall.${gate.wall}`) })
                : isLocked
                  ? t('gate.locked', { wall: t(`gate.wall.${gate.wall}`) })
                  : t('gate.queued', { wall: t(`gate.wall.${gate.wall}`), n: gate.queue.length })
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
              transition: 'transform 130ms ease, box-shadow 130ms ease, border-color 140ms ease',
              transform: isHovered ? 'scale(1.03)' : isAligned ? 'scale(1.025)' : 'scale(1)',
              zIndex: isHinted ? 28 : isHovered || isAligned ? 20 : 10,
              background: isOpen
                ? `linear-gradient(180deg, ${theme.gate.handleTop}, ${theme.gate.handleBg})`
                : `linear-gradient(180deg, ${theme.gate.closedMetalLight}, ${theme.gate.closedMetalBg})`,
              border: isHinted
                ? `2px solid ${theme.mechanics.hintGateGlow}`
                : isOpen
                  ? `1.5px solid ${
                      isRedLed
                        ? theme.mechanics.ledAlert
                        : isAligned && tokens
                          ? tokens.face
                          : isLocked
                            ? theme.gate.closedMetalBorder
                            : theme.gate.handleBorder
                    }`
                  : `1px solid ${theme.gate.closedMetalBorder}`,
              boxShadow: isOpen
                ? isAligned && tokens
                  ? `inset 0 1.5px 0 rgba(255,255,255,0.45), 0 3px 0 ${theme.gate.handleLip}, 0 0 16px ${tokens.face}99`
                  : `inset 0 1.5px 0 rgba(255,255,255,0.35), 0 3px 0 ${theme.gate.handleLip}, 0 6px 12px rgba(35,38,43,0.14)`
                : 'inset 0 2px 3px rgba(35,38,43,0.14)',
            }}
          >
            {/* Precision rail groove track connecting gate to vault frame */}
            <div style={railTrackStyle} aria-hidden="true" />
            {isOpen && nextBlock ? (
              <>
                <GateLightStrip
                  wall={gate.wall}
                  color={tokens!.face}
                  active={isHovered || isHinted || isAligned}
                  flow={!isLocked}
                  locked={isLocked}
                />
                {/* Recessed LED housing + bloom halo + bright pinpoint core */}
                <span
                  style={{
                    position: 'absolute',
                    top: gate.wall === 'bottom' ? 9 : 5,
                    left: gate.wall === 'right' ? 9 : 5,
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    backgroundColor: ledColor,
                    border: '1px solid rgba(0,0,0,0.28)',
                    boxShadow: `0 0 6px ${ledColor}, 0 0 13px ${ledColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    pointerEvents: 'none',
                  }}
                >
                  <span
                    style={{
                      width: 2.2,
                      height: 2.2,
                      borderRadius: '50%',
                      backgroundColor: 'rgba(255,255,255,0.85)',
                    }}
                  />
                </span>
                {!isLocked && gate.spanLength >= 2 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: isHorizontalWall ? 'column' : 'row',
                      gap: 2.5,
                      opacity: 0.85,
                      pointerEvents: 'none',
                    }}
                    aria-hidden="true"
                  >
                    {[0, 1, 2].map((ri) => (
                      <span
                        key={ri}
                        style={{
                          width: isHorizontalWall ? 10 : 2.2,
                          height: isHorizontalWall ? 2.2 : 10,
                          borderRadius: 99,
                          backgroundColor: theme.gate.gripRidge,
                          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), 0 1px 0 rgba(0,0,0,0.24)',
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
                      gap: 2.5,
                      fontSize: 11,
                      fontWeight: 900,
                      color: theme.text.primary,
                      pointerEvents: 'none',
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <rect
                        x="5"
                        y="11"
                        width="14"
                        height="10"
                        rx="2.4"
                        fill={theme.mechanics.ledAlert}
                        fillOpacity="0.24"
                        stroke={theme.mechanics.ledAlert}
                        strokeWidth="2.4"
                      />
                      <path
                        d="M8 11V7C8 4.79 9.79 3 12 3C14.21 3 16 4.79 16 7V11"
                        stroke={theme.mechanics.ledAlert}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                    </svg>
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
    </>
  );
}

interface BoardBumpPeekProps {
  bumpAnim: { gateId: string; nonce: number } | null;
  gates: GateState[];
  gridSize: number;
  placedPieces: PlacedPiece[];
  pillars: Pillar[];
  pressurePlates: PressurePlate[];
  layout: BoardLayoutMetrics;
  theme: ThemeDefinition;
}

export function BoardBumpPeek({
  bumpAnim,
  gates,
  gridSize,
  placedPieces,
  pillars,
  pressurePlates,
  layout,
  theme,
}: BoardBumpPeekProps) {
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
}
