import type {
  GateState,
  Pillar,
  PressurePlate,
  TargetCell,
} from '../../core/types';
import type { ThemeDefinition } from '../../core/ThemeConfig';

interface BoardFloorLayersProps {
  gridSize: number;
  gridPx: number;
  cellSize: number;
  theme: ThemeDefinition;
  gates: GateState[];
  pressurePlates: PressurePlate[];
  plateActiveMap: Record<string, boolean>;
  flashingPlateId: string | null;
  targetCells: TargetCell[];
  targetMatchedKeys: Set<string>;
  mismatchKeySet: Set<string>;
  targetMismatchNonce: number;
  pillars: Pillar[];
}

export function BoardFloorLayers({
  gridSize,
  gridPx,
  cellSize,
  theme,
  gates,
  pressurePlates,
  plateActiveMap,
  flashingPlateId,
  targetCells,
  targetMatchedKeys,
  mismatchKeySet,
  targetMismatchNonce,
  pillars,
}: BoardFloorLayersProps) {
  return (
    <>
      {/* Carved Cell Grooves + Micro Guide Dots */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${gridSize}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${gridSize}, ${cellSize}px)`,
          width: '100%',
          height: '100%',
        }}
      >
        {Array.from({ length: gridSize * gridSize }).map((_, idx) => (
          <div key={`cell-${idx}`} style={{ width: cellSize, height: cellSize, padding: 2 }}>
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
                boxShadow: theme.isDark
                  ? 'inset 0 2px 4px rgba(0,0,0,0.42), inset 0 -1px 0 rgba(255,255,255,0.06)'
                  : 'inset 0 2px 4px rgba(35,38,43,0.11), inset 0 -1px 0 rgba(255,255,255,0.48)',
              }}
            >
              <div
                style={{
                  width: 4.5,
                  height: 4.5,
                  borderRadius: '50%',
                  backgroundColor: theme.board.cellSocketDot,
                  boxShadow: 'inset 0 1px 1px rgba(0,0,0,0.22)',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Subtle Blueprint Crosshair Grid (obsidian-vault theme) */}
      {theme.surfaceStyle === 'obsidian' && (
        <svg
          width={gridPx}
          height={gridPx}
          viewBox={`0 0 ${gridPx} ${gridPx}`}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.24 }}
          aria-hidden="true"
        >
          {Array.from({ length: gridSize - 1 }).map((_, r) =>
            Array.from({ length: gridSize - 1 }).map((__, c) => {
              const cx = (c + 1) * cellSize;
              const cy = (r + 1) * cellSize;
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
      {pressurePlates.length > 0 && (
        <svg
          width={gridPx}
          height={gridPx}
          viewBox={`0 0 ${gridPx} ${gridPx}`}
          style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}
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
                <path d={d} fill="none" stroke="#C9C4B8" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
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
                <circle cx={endX} cy={endY} r={4.2} fill={traceColor} stroke={theme.board.frameOuter} strokeWidth={1.5} />
              </g>
            );
          })}
        </svg>
      )}

      {/* Target Cells Floor Overlay */}
      {targetCells.map((tc) => {
        const key = `${tc.row},${tc.col}`;
        const colorToken = theme.blocks[tc.color];
        const isMatched = targetMatchedKeys.has(key);
        const isMismatched = mismatchKeySet.has(key);
        return (
          <div
            key={`tc-${key}`}
            data-target-cell={key}
            data-target-matched={isMatched ? 'true' : 'false'}
            style={{
              position: 'absolute',
              left: tc.col * cellSize + 4,
              top: tc.row * cellSize + 4,
              width: cellSize - 8,
              height: cellSize - 8,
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

      {/* Pressure Plates */}
      {pressurePlates.map((plate) => {
        const isActive = Boolean(plateActiveMap[plate.id]);
        const isFlashing = flashingPlateId === plate.id;
        const ledColor = isActive ? theme.mechanics.ledActive : theme.mechanics.ledIdle;
        return (
          <div
            key={plate.id}
            data-plate-id={plate.id}
            data-plate-active={isActive ? 'true' : 'false'}
            data-plate-flash={isFlashing ? 'true' : 'false'}
            className={isFlashing ? 'plate-guide-flash' : undefined}
            style={{
              position: 'absolute',
              left: plate.col * cellSize + 5,
              top: plate.row * cellSize + 5,
              width: cellSize - 10,
              height: cellSize - 10,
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
              <span
                style={{
                  width: Math.max(7, cellSize * 0.16),
                  height: Math.max(7, cellSize * 0.16),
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

      {/* Fixed Pillars */}
      {pillars.map((pil, idx) => (
        <div
          key={`pil-${pil.row}-${pil.col}-${idx}`}
          data-pillar-pos={`${pil.row},${pil.col}`}
          style={{
            position: 'absolute',
            left: pil.col * cellSize + 3,
            top: pil.row * cellSize + 3,
            width: cellSize - 6,
            height: cellSize - 6,
            borderRadius: 10,
            background: `linear-gradient(145deg, ${theme.mechanics.pillarTop}, ${theme.mechanics.pillarBg})`,
            border: `1.5px solid ${theme.mechanics.pillarBorder}`,
            boxShadow:
              'inset 0 1.5px 0 rgba(255,255,255,0.22), inset 0 -1.5px 0 rgba(0,0,0,0.24), 0 4px 0 #23262B, 0 7px 12px rgba(20,24,30,0.32)',
            zIndex: 14,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width={Math.max(22, cellSize - 14)}
            height={Math.max(22, cellSize - 14)}
            viewBox="0 0 24 24"
            fill="none"
          >
            {/* Subtle diagonal brushed metallic sheen */}
            <line x1="5" y1="19" x2="19" y2="5" stroke="rgba(255,255,255,0.1)" strokeWidth="2.2" />
            <line x1="4" y1="12" x2="12" y2="4" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
            {/* Central turned machined metal pin/boss */}
            <circle cx="12" cy="12" r="5.2" fill="rgba(0,0,0,0.28)" stroke="rgba(255,255,255,0.24)" strokeWidth="0.9" />
            <circle cx="12" cy="12" r="3.4" fill={theme.mechanics.pillarTop} stroke="rgba(255,255,255,0.34)" strokeWidth="0.8" />
            <circle cx="11" cy="11" r="1.2" fill="rgba(255,255,255,0.48)" />
            {/* 4 corner recessed slotted screws */}
            {[
              [4.2, 4.2],
              [19.8, 4.2],
              [4.2, 19.8],
              [19.8, 19.8],
            ].map(([cx, cy], si) => (
              <g key={si}>
                <circle cx={cx} cy={cy} r="2.2" fill={theme.mechanics.pillarBolt} stroke="rgba(255,255,255,0.22)" strokeWidth="0.6" />
                <line
                  x1={cx - 1.2}
                  y1={cy - 1.2}
                  x2={cx + 1.2}
                  y2={cy + 1.2}
                  stroke="rgba(255,255,255,0.38)"
                  strokeWidth="0.9"
                />
              </g>
            ))}
          </svg>
        </div>
      ))}
    </>
  );
}
