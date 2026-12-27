import type { AxisLock, BlockColorKey, ShapeId } from '../core/types';
import { getShape } from '../core/GridEngine';
import type { ThemeDefinition } from '../core/ThemeConfig';
import type { BlockSkinId } from '../core/CosmeticRegistry';
import {
  BlockSkinDefs,
  BlockSkinOverlay,
  getSkinCornerRadius,
} from './visuals/BlockSkinOverlay';

interface MergedRectSpec {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

/**
 * Computes seamless merged geometry rects for any polyomino (bridges internal shared
 * cell edges so multi-cell blocks render as one continuous molded acrylic piece).
 */
function buildMergedRects(
  shapeId: ShapeId,
  cellSize: number,
  inset: number,
  radius: number,
  offsetY = 0
): MergedRectSpec[] {
  const shape = getShape(shapeId);
  const cellSet = new Set(shape.cells.map((c) => `${c.dx},${c.dy}`));
  const s = cellSize - inset * 2;
  const rects: MergedRectSpec[] = [];

  for (const c of shape.cells) {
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

interface PolyominoSvgProps {
  shapeId: ShapeId;
  colorKey: BlockColorKey;
  cellSize: number;
  theme: ThemeDefinition;
  skinId?: BlockSkinId;
  axisLock?: AxisLock;
  iceCount?: number;
  isDragging?: boolean;
  isBumpFlashing?: boolean;
  uniqueId: string;
}

export function PolyominoSvg({
  shapeId,
  colorKey,
  cellSize,
  theme,
  skinId = 'classic-acrylic',
  axisLock,
  iceCount,
  isDragging = false,
  isBumpFlashing = false,
  uniqueId,
}: PolyominoSvgProps) {
  const shape = getShape(shapeId);
  const tokens = theme.blocks[colorKey];
  const cellSet = new Set(shape.cells.map((c) => `${c.dx},${c.dy}`));
  const inset = Math.max(2, cellSize * theme.metrics.blockInsetRatio);
  const radius = getSkinCornerRadius(skinId, cellSize, theme.metrics.blockCornerRadiusRatio, 7);
  const depth = Math.max(5.5, Math.min(8, cellSize * (theme.metrics.blockBevelDepthRatio + 0.015)));
  const width = shape.width * cellSize;
  const height = shape.height * cellSize;

  const gradId = `acr-grad-${uniqueId}`;
  const radialId = `acr-rad-${uniqueId}`;
  const depthGradId = `acr-dep-${uniqueId}`;
  const clipId = `acr-clip-${uniqueId}`;
  const glossId = `acr-gloss-${uniqueId}`;
  const railMetalId = `acr-rail-${uniqueId}`;

  const topOffsetY = -depth * 0.36;
  const bodyRects = buildMergedRects(shapeId, cellSize, inset, radius, topOffsetY);
  const depthRects = buildMergedRects(shapeId, cellSize, inset, radius, depth * 0.58);

  return (
    <svg
      data-block-skin={skinId}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{
        display: 'block',
        overflow: 'visible',
        transform: isDragging ? 'scale(1.038) translateY(-2.5px)' : 'scale(1) translateY(0)',
        transformOrigin: 'center center',
        transition: 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1), filter 130ms ease',
        filter: isDragging
          ? `drop-shadow(0 16px 20px rgba(15,20,28,0.34)) drop-shadow(0 4px 10px ${tokens.glow})`
          : `drop-shadow(0 5px 7px rgba(20,24,30,0.22))`,
        pointerEvents: 'none',
      }}
    >
      <defs>
        <clipPath id={clipId}>
          {bodyRects.map((r) => (
            <rect key={`cp-${r.key}`} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.r} ry={r.r} />
          ))}
        </clipPath>
        <linearGradient
          id={gradId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2={width}
          y2={height}
        >
          <stop offset="0%" stopColor={tokens.face} />
          <stop offset="100%" stopColor={tokens.faceGradientEnd} />
        </linearGradient>
        <radialGradient id={radialId} cx="32%" cy="26%" r="76%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.18)" />
        </radialGradient>
        <linearGradient id={depthGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tokens.sideDepth} />
          <stop offset="100%" stopColor="rgba(10,12,18,0.72)" />
        </linearGradient>
        <linearGradient
          id={glossId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2={width * 0.72}
          y2={height * 0.72}
        >
          <stop offset="0%" stopColor="rgba(255,255,255,0.38)" />
          <stop offset="48%" stopColor="rgba(255,255,255,0.09)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        {axisLock && (
          <linearGradient id={railMetalId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="45%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        )}
        <BlockSkinDefs skinId={skinId} uniqueId={uniqueId} width={width} height={height} />
      </defs>

      {/* Layer 1: 2.5D Extruded 3D Side-Cheek Thickness */}
      <g>
        {depthRects.map((r) => (
          <rect
            key={`d-${r.key}`}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            rx={r.r}
            ry={r.r}
            fill={tokens.sideDepth}
          />
        ))}
        {/* Subtle bottom-cheek shadow darkening strip */}
        {depthRects.map((r) => (
          <rect
            key={`ds-${r.key}`}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            rx={r.r}
            ry={r.r}
            fill={`url(#${depthGradId})`}
            opacity={0.28}
          />
        ))}
      </g>

      {/* Layer 2: Seamless Acrylic Top Body (unified clipPath = zero internal seams) */}
      <g clipPath={`url(#${clipId})`}>
        <rect x={0} y={-depth} width={width} height={height + depth * 2} fill={`url(#${gradId})`} />
        {/* Soft internal radial volume depth */}
        <rect x={0} y={-depth} width={width} height={height + depth * 2} fill={`url(#${radialId})`} />

        {/* Layer 3: Polished Diagonal Glass Reflection Band */}
        <polygon
          points={`0,${-depth} ${width * 0.85},${-depth} ${width * 0.2},${height} 0,${height}`}
          fill={`url(#${glossId})`}
        />

        {/* Sharp top-edge acrylic catchlight strips on every top-exposed cell */}
        {shape.cells.map((c) => {
          if (cellSet.has(`${c.dx},${c.dy - 1}`)) return null;
          const sx = c.dx * cellSize + inset + radius * 0.45;
          const sw = Math.max(4, cellSize - inset * 2 - radius * 0.9);
          const sy = c.dy * cellSize + inset + topOffsetY + 1.2;
          return (
            <rect
              key={`ts-${c.dx}-${c.dy}`}
              x={sx}
              y={sy}
              width={sw}
              height={Math.max(2.2, cellSize * 0.055)}
              rx={2}
              fill="rgba(255,255,255,0.58)"
            />
          );
        })}

        {/* Shared Skin Overlays (all 8 skins) */}
        <BlockSkinOverlay
          skinId={skinId}
          cells={shape.cells}
          cellSize={cellSize}
          inset={inset}
          width={width}
          height={height}
          depth={depth}
          topOffsetY={topOffsetY}
          uniqueId={uniqueId}
        />

        {/* Crisp bottom rim highlight dividing top face from 3D cheek */}
        {shape.cells.map((c) => {
          if (cellSet.has(`${c.dx},${c.dy + 1}`)) return null;
          const bx = c.dx * cellSize + inset + 2;
          const by = (c.dy + 1) * cellSize - inset + topOffsetY - 1.5;
          return (
            <line
              key={`brim-${c.dx}-${c.dy}`}
              x1={bx}
              y1={by}
              x2={bx + Math.max(4, cellSize - inset * 2 - 4)}
              y2={by}
              stroke="rgba(0,0,0,0.22)"
              strokeWidth={1.5}
            />
          );
        })}
      </g>

      {/* Subtle recessed tactile center dimple on non-rail blocks */}
      {!axisLock && (
        <g>
          {shape.cells.map((c) => {
            const cx = c.dx * cellSize + cellSize / 2;
            const cy = c.dy * cellSize + cellSize / 2 + topOffsetY;
            const d = Math.max(4, cellSize * 0.13);
            return (
              <g key={`dim-${c.dx}-${c.dy}`}>
                <circle cx={cx} cy={cy} r={d} fill={tokens.innerRecess} />
                <circle
                  cx={cx}
                  cy={cy + 0.8}
                  r={d * 0.72}
                  fill="none"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth={0.8}
                />
              </g>
            );
          })}
        </g>
      )}

      {/* Rail Block: Brushed metal rail groove + end rivets + bright directional arrows */}
      {axisLock && (() => {
        const avgX = shape.cells.reduce((s, c) => s + c.dx + 0.5, 0) / shape.cells.length;
        const avgY = shape.cells.reduce((s, c) => s + c.dy + 0.5, 0) / shape.cells.length;
        let anchor = shape.cells[0];
        let bestDist = Infinity;
        for (const c of shape.cells) {
          const d = Math.hypot(c.dx + 0.5 - avgX, c.dy + 0.5 - avgY);
          if (d < bestDist) {
            bestDist = d;
            anchor = c;
          }
        }
        const cx = anchor.dx * cellSize + cellSize / 2;
        const cy = anchor.dy * cellSize + cellSize / 2 + topOffsetY;
        const arm = Math.max(10, cellSize * 0.31);
        const head = Math.max(4.6, cellSize * 0.13);
        const chanW = axisLock === 'horizontal' ? arm * 2.65 : Math.max(14, cellSize * 0.36);
        const chanH = axisLock === 'horizontal' ? Math.max(14, cellSize * 0.36) : arm * 2.65;
        const rx = Math.min(chanW, chanH) / 2;

        return (
          <g style={{ pointerEvents: 'none' }}>
            {/* Machined metallic bezel */}
            <rect
              x={cx - chanW / 2 - 1.5}
              y={cy - chanH / 2 - 1.5}
              width={chanW + 3}
              height={chanH + 3}
              rx={rx + 1.5}
              fill={`url(#${railMetalId})`}
              stroke="rgba(15,23,42,0.52)"
              strokeWidth={0.9}
            />
            {/* Brushed dark rail groove slot */}
            <rect
              x={cx - chanW / 2 + 1}
              y={cy - chanH / 2 + 1}
              width={chanW - 2}
              height={chanH - 2}
              rx={Math.max(2, rx - 1)}
              fill={theme.mechanics.railChannel}
            />
            {/* Faint brushed-metal hairline groove line */}
            {axisLock === 'horizontal' ? (
              <line
                x1={cx - chanW / 2 + 4}
                y1={cy - 2.5}
                x2={cx + chanW / 2 - 4}
                y2={cy - 2.5}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth={0.8}
              />
            ) : (
              <line
                x1={cx - 2.5}
                y1={cy - chanH / 2 + 4}
                x2={cx - 2.5}
                y2={cy + chanH / 2 - 4}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth={0.8}
              />
            )}
            {/* Bright glowing double-headed directional arrow */}
            {axisLock === 'horizontal' ? (
              <g
                stroke={theme.mechanics.railArrowColor}
                strokeWidth={Math.max(2.3, cellSize * 0.058)}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                style={{ filter: 'drop-shadow(0 0 3px rgba(255,255,255,0.75))' }}
              >
                <line x1={cx - arm + 1} y1={cy} x2={cx + arm - 1} y2={cy} />
                <polyline points={`${cx - arm + head},${cy - head} ${cx - arm + 0.5},${cy} ${cx - arm + head},${cy + head}`} />
                <polyline points={`${cx + arm - head},${cy - head} ${cx + arm - 0.5},${cy} ${cx + arm - head},${cy + head}`} />
              </g>
            ) : (
              <g
                stroke={theme.mechanics.railArrowColor}
                strokeWidth={Math.max(2.3, cellSize * 0.058)}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                style={{ filter: 'drop-shadow(0 0 3px rgba(255,255,255,0.75))' }}
              >
                <line x1={cx} y1={cy - arm + 1} x2={cx} y2={cy + arm - 1} />
                <polyline points={`${cx - head},${cy - arm + head} ${cx},${cy - arm + 0.5} ${cx + head},${cy - arm + head}`} />
                <polyline points={`${cx - head},${cy + arm - head} ${cx},${cy + arm - 0.5} ${cx + head},${cy + arm - head}`} />
              </g>
            )}
          </g>
        );
      })()}

      {/* 0.4s Red Bump Flash when blocked drawer hits this piece */}
      {isBumpFlashing && (
        <g className="bump-flash-overlay" clipPath={`url(#${clipId})`}>
          <rect
            x={0}
            y={-depth}
            width={width}
            height={height + depth * 2}
            fill={theme.feedback.bumpFlashColor}
          />
        </g>
      )}

      {/* Translucent Crystalline Ice Overlay with Branching Crack Veins */}
      {(iceCount ?? 0) > 0 && (() => {
        const avgX = shape.cells.reduce((s, c) => s + c.dx + 0.5, 0) / shape.cells.length;
        const avgY = shape.cells.reduce((s, c) => s + c.dy + 0.5, 0) / shape.cells.length;
        let anchor = shape.cells[0];
        let bestDist = Infinity;
        for (const c of shape.cells) {
          const d = Math.hypot(c.dx + 0.5 - avgX, c.dy + 0.5 - avgY);
          if (d < bestDist) {
            bestDist = d;
            anchor = c;
          }
        }
        const cx = anchor.dx * cellSize + cellSize / 2;
        const cy = anchor.dy * cellSize + cellSize / 2 + topOffsetY;

        return (
          <g style={{ pointerEvents: 'none' }}>
            <g clipPath={`url(#${clipId})`}>
              <rect
                x={0}
                y={-depth}
                width={width}
                height={height + depth * 2}
                fill={theme.mechanics.iceBg}
              />
              {/* Faceted frost reflection sheen */}
              <polygon
                points={`0,${-depth} ${width * 0.48},${-depth} ${width * 0.14},${height} 0,${height}`}
                fill="rgba(255,255,255,0.52)"
              />
              {/* Branching crystal crack veins */}
              <polyline
                points={`${width * 0.18},0 ${width * 0.4},${height * 0.34} ${width * 0.32},${height * 0.54} ${width * 0.62},${height * 0.88}`}
                fill="none"
                stroke="rgba(255,255,255,0.88)"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={`${width * 0.4},${height * 0.34} ${width * 0.72},${height * 0.22} ${width * 0.88},${height * 0.08}`}
                fill="none"
                stroke="rgba(255,255,255,0.72)"
                strokeWidth={1.25}
                strokeLinecap="round"
              />
              <polyline
                points={`${width * 0.32},${height * 0.54} ${width * 0.12},${height * 0.76}`}
                fill="none"
                stroke={theme.mechanics.iceBorder}
                strokeWidth={1.35}
                opacity={0.78}
              />
              <line
                x1={width * 0.82}
                y1={height * 0.42}
                x2={width * 0.58}
                y2={height * 0.78}
                stroke={theme.mechanics.iceBorder}
                strokeWidth={1.2}
                opacity={0.68}
              />
            </g>
            {/* Compact frosted ice counter pill */}
            <rect
              x={cx - 17}
              y={cy - 10}
              width={34}
              height={20}
              rx={10}
              fill={theme.mechanics.iceBadgeBg}
              stroke="#FFFFFF"
              strokeWidth={1.4}
              style={{ filter: 'drop-shadow(0 2px 4px rgba(2,132,199,0.5))' }}
            />
            <text
              x={cx}
              y={cy + 4}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={900}
              fill="#FFFFFF"
              style={{ fontFamily: 'inherit' }}
            >
              ❄{iceCount}
            </text>
          </g>
        );
      })()}
    </svg>
  );
}

interface MiniPolyominoIconProps {
  shapeId: ShapeId;
  size: number;
  fill: string;
  stroke?: string;
  axisLock?: AxisLock;
}

/**
 * Compact crisp silhouette icon displayed on cartridge drawer handles.
 */
export function MiniPolyominoIcon({
  shapeId,
  size,
  fill,
  stroke = 'rgba(255,255,255,0.65)',
  axisLock,
}: MiniPolyominoIconProps) {
  const shape = getShape(shapeId);
  const maxDim = Math.max(shape.width, shape.height);
  const cell = size / maxDim;
  const gap = Math.max(1, cell * 0.14);
  const offsetX = (size - shape.width * cell) / 2;
  const offsetY = (size - shape.height * cell) / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ display: 'block', flexShrink: 0, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      {shape.cells.map((c) => (
        <rect
          key={`m-${c.dx}-${c.dy}`}
          x={offsetX + c.dx * cell + gap / 2}
          y={offsetY + c.dy * cell + gap / 2}
          width={Math.max(1.8, cell - gap)}
          height={Math.max(1.8, cell - gap)}
          rx={Math.max(1.2, cell * 0.24)}
          fill={fill}
          stroke={stroke}
          strokeWidth={0.75}
        />
      ))}
      {axisLock === 'horizontal' && (
        <line
          x1={2}
          y1={size / 2}
          x2={size - 2}
          y2={size / 2}
          stroke="#FFFFFF"
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      )}
      {axisLock === 'vertical' && (
        <line
          x1={size / 2}
          y1={2}
          x2={size / 2}
          y2={size - 2}
          stroke="#FFFFFF"
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
