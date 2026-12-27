import type { CSSProperties } from 'react';
import type { ActiveHint, PlacedPiece } from '../../core/types';
import { getShape } from '../../core/GridEngine';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { getClearEffectSpec, type ClearEffectId } from '../../core/CosmeticRegistry';

const WIN_PARTICLES: ReadonlyArray<{
  px: string;
  py: string;
  pr: string;
  size: number;
  delay: string;
  round?: boolean;
}> = [
  { px: '-120px', py: '-115px', pr: '140deg', size: 10, delay: '0.06s' },
  { px: '118px', py: '-105px', pr: '-120deg', size: 9, delay: '0.09s', round: true },
  { px: '-138px', py: '22px', pr: '95deg', size: 8, delay: '0.12s' },
  { px: '142px', py: '18px', pr: '-110deg', size: 10, delay: '0.08s', round: true },
  { px: '-92px', py: '126px', pr: '160deg', size: 9, delay: '0.14s' },
  { px: '96px', py: '122px', pr: '-140deg', size: 8, delay: '0.11s', round: true },
  { px: '-28px', py: '-138px', pr: '80deg', size: 8, delay: '0.05s' },
  { px: '34px', py: '138px', pr: '-90deg', size: 9, delay: '0.15s' },
  { px: '-62px', py: '-122px', pr: '120deg', size: 7, delay: '0.1s', round: true },
  { px: '72px', py: '-128px', pr: '-130deg', size: 8, delay: '0.13s' },
];

interface HintSlideArrowProps {
  activeHint: ActiveHint | null;
  placedPieces: PlacedPiece[];
  gridPx: number;
  cellSize: number;
  theme: ThemeDefinition;
}

export function HintSlideArrow({
  activeHint,
  placedPieces,
  gridPx,
  cellSize,
  theme,
}: HintSlideArrowProps) {
  if (!activeHint || activeHint.kind !== 'slide') return null;
  const piece = placedPieces.find((p) => p.id === activeHint.pieceId);
  if (!piece) return null;
  const shape = getShape(piece.shapeId);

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
}

export function WinParticlesOverlay({
  active,
  effectId,
}: {
  active: boolean;
  effectId: ClearEffectId;
}) {
  if (!active) return null;
  const ef = getClearEffectSpec(effectId);
  return (
    <>
      {WIN_PARTICLES.map((p, i) => {
        const col = ef.colors[i % ef.colors.length];
        const isBubble = effectId === 'bubble-pop';
        const isStar = effectId === 'starlight-nova';
        const isEmber = effectId === 'fire-ember';
        const isSquare = effectId === 'digital-glitch' || effectId === 'gold-confetti';
        return (
          <span
            key={`wp-${i}`}
            className="win-particle"
            style={
              {
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: isSquare ? p.size + 3 : isBubble ? p.size + 4 : p.size,
                height: effectId === 'gold-confetti' ? p.size + 4 : isBubble ? p.size + 4 : p.size,
                borderRadius: isSquare ? 2 : isBubble || p.round || isEmber ? '50%' : isStar ? 1 : 3,
                backgroundColor: isBubble ? 'rgba(224,242,254,0.28)' : col,
                border: isBubble ? `2px solid ${col}` : undefined,
                boxShadow:
                  isStar || isEmber ? `0 0 10px ${col}` : isBubble ? 'inset -1px -1px 3px rgba(255,255,255,0.65)' : undefined,
                animationDelay: p.delay,
                pointerEvents: 'none',
                zIndex: 50,
                '--px': p.px,
                '--py': p.py,
                '--pr': isStar ? '45deg' : p.pr,
              } as CSSProperties
            }
          />
        );
      })}
    </>
  );
}
