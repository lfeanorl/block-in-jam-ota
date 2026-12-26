import type { AxisLock, BlockColorKey, ShapeId } from '../core/types';
import { getShape } from '../core/GridEngine';
import type { ThemeDefinition } from '../core/ThemeConfig';
import type { BlockSkinId } from '../core/CosmeticRegistry';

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
  const inset = Math.max(2, cellSize * theme.metrics.blockInsetRatio);
  const radius =
    skinId === 'retro-pixel'
      ? 2
      : skinId === 'sugar-jelly'
        ? Math.max(10, cellSize * 0.34)
        : skinId === 'cut-crystal'
          ? Math.max(3, cellSize * 0.08)
          : Math.max(7, cellSize * theme.metrics.blockCornerRadiusRatio);
  const depth = Math.max(5, Math.min(7, cellSize * theme.metrics.blockBevelDepthRatio));
  const width = shape.width * cellSize;
  const height = shape.height * cellSize;

  const gradId = `acr-grad-${uniqueId}`;
  const clipId = `acr-clip-${uniqueId}`;
  const glossId = `acr-gloss-${uniqueId}`;

  const topOffsetY = -depth * 0.34;
  const bodyRects = buildMergedRects(shapeId, cellSize, inset, radius, topOffsetY);
  const depthRects = buildMergedRects(shapeId, cellSize, inset, radius, depth * 0.56);

  return (
    <svg
      data-block-skin={skinId}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{
        display: 'block',
        overflow: 'visible',
        transform: isDragging ? 'scale(1.035) translateY(-2px)' : 'scale(1) translateY(0)',
        transformOrigin: 'center center',
        transition: 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1), filter 130ms ease',
        filter: isDragging
          ? `drop-shadow(0 15px 18px rgba(35,38,43,0.28)) drop-shadow(0 4px 8px ${tokens.glow})`
          : `drop-shadow(0 4px 6px rgba(35,38,43,0.18))`,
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
        <linearGradient
          id={glossId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2={width * 0.72}
          y2={height * 0.72}
        >
          <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
          <stop offset="48%" stopColor="rgba(255,255,255,0.08)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>

      {/* Layer 1: 2.5D Extruded Bevel Depth Base (~25% darker) */}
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
      </g>

      {/* Layer 2: Seamless Acrylic Top Body (unified clipPath = zero internal seams!) */}
      <g clipPath={`url(#${clipId})`}>
        <rect x={0} y={-depth} width={width} height={height + depth * 2} fill={`url(#${gradId})`} />

        {/* Layer 3: Polished Diagonal Glass Reflection Band */}
        <polygon
          points={`0,${-depth} ${width * 0.85},${-depth} ${width * 0.2},${height} 0,${height}`}
          fill={`url(#${glossId})`}
        />

        {/* Subtle glossy specular bar near top edge */}
        <rect
          x={inset + 2}
          y={topOffsetY + inset + 2}
          width={width - inset * 2 - 4}
          height={Math.max(4, cellSize * 0.14)}
          rx={skinId === 'retro-pixel' ? 1 : 4}
          fill={skinId === 'liquid-chrome' ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.22)'}
        />

        {/* Skin Overlays */}
        {skinId === 'retro-pixel' && (
          <g>
            {shape.cells.map((c) => {
              const bx = c.dx * cellSize + inset;
              const by = c.dy * cellSize + inset + topOffsetY;
              const sz = cellSize - inset * 2;
              return (
                <g key={`px-${c.dx}-${c.dy}`}>
                  <rect x={bx + 3} y={by + 3} width={6} height={6} fill="rgba(255,255,255,0.68)" />
                  <rect x={bx + 9} y={by + 3} width={4} height={4} fill="rgba(255,255,255,0.4)" />
                  <rect x={bx + sz - 9} y={by + sz - 9} width={6} height={6} fill="rgba(0,0,0,0.28)" />
                  <rect
                    x={bx + 1}
                    y={by + 1}
                    width={sz - 2}
                    height={sz - 2}
                    fill="none"
                    stroke="rgba(0,0,0,0.34)"
                    strokeWidth={2}
                  />
                </g>
              );
            })}
          </g>
        )}

        {skinId === 'sugar-jelly' && (
          <g>
            {shape.cells.map((c) => {
              const cx = c.dx * cellSize + cellSize / 2;
              const cy = c.dy * cellSize + cellSize / 2 + topOffsetY;
              return (
                <g key={`jl-${c.dx}-${c.dy}`}>
                  <ellipse
                    cx={cx - cellSize * 0.14}
                    cy={cy - cellSize * 0.18}
                    rx={cellSize * 0.17}
                    ry={cellSize * 0.09}
                    fill="rgba(255,255,255,0.62)"
                  />
                  <circle
                    cx={cx + cellSize * 0.18}
                    cy={cy + cellSize * 0.16}
                    r={Math.max(2, cellSize * 0.065)}
                    fill="rgba(255,255,255,0.42)"
                  />
                </g>
              );
            })}
          </g>
        )}

        {skinId === 'liquid-chrome' && (
          <g>
            <polygon
              points={`${width * 0.05},${height} ${width * 0.42},${-depth} ${width * 0.62},${-depth} ${width * 0.25},${height}`}
              fill="rgba(255,255,255,0.48)"
            />
            <polygon
              points={`${width * 0.56},${height} ${width * 0.82},${-depth} ${width * 0.92},${-depth} ${width * 0.66},${height}`}
              fill="rgba(255,255,255,0.28)"
            />
          </g>
        )}

        {skinId === 'cut-crystal' && (
          <g>
            {shape.cells.map((c) => {
              const bx = c.dx * cellSize + inset;
              const by = c.dy * cellSize + inset + topOffsetY;
              const sz = cellSize - inset * 2;
              const mx = bx + sz / 2;
              const my = by + sz / 2;
              return (
                <g key={`cr-${c.dx}-${c.dy}`}>
                  <polygon points={`${bx},${by} ${bx + sz},${by} ${mx},${my}`} fill="rgba(255,255,255,0.3)" />
                  <polygon points={`${bx},${by + sz} ${bx + sz},${by + sz} ${mx},${my}`} fill="rgba(0,0,0,0.18)" />
                  <polygon
                    points={`${bx + 5},${by + 5} ${bx + sz - 5},${by + 5} ${bx + sz - 5},${by + sz - 5} ${bx + 5},${by + sz - 5}`}
                    fill="none"
                    stroke="rgba(255,255,255,0.58)"
                    strokeWidth={1.1}
                  />
                  <line x1={bx} y1={by} x2={bx + sz} y2={by + sz} stroke="rgba(255,255,255,0.42)" strokeWidth={1} />
                  <line x1={bx + sz} y1={by} x2={bx} y2={by + sz} stroke="rgba(255,255,255,0.3)" strokeWidth={1} />
                </g>
              );
            })}
          </g>
        )}
      </g>

      {/* Subtle recessed tactile center dimple on non-rail blocks */}
      {!axisLock && (
        <g>
          {shape.cells.map((c) => {
            const cx = c.dx * cellSize + cellSize / 2;
            const cy = c.dy * cellSize + cellSize / 2 + topOffsetY;
            const d = Math.max(4, cellSize * 0.13);
            return (
              <circle
                key={`dim-${c.dx}-${c.dy}`}
                cx={cx}
                cy={cy}
                r={d}
                fill={tokens.innerRecess}
              />
            );
          })}
        </g>
      )}

      {/* Rail Block: Laser-etched track channel + crisp double-headed arrow (↔ / ↕) */}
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
        const arm = Math.max(10, cellSize * 0.3);
        const head = Math.max(4.5, cellSize * 0.125);
        const chanW = axisLock === 'horizontal' ? arm * 2.5 : Math.max(12, cellSize * 0.32);
        const chanH = axisLock === 'horizontal' ? Math.max(12, cellSize * 0.32) : arm * 2.5;

        return (
          <g style={{ pointerEvents: 'none' }}>
            {/* Subtle laser-etched rail groove pill */}
            <rect
              x={cx - chanW / 2}
              y={cy - chanH / 2}
              width={chanW}
              height={chanH}
              rx={Math.min(chanW, chanH) / 2}
              fill={theme.mechanics.railChannel}
              stroke="rgba(255,255,255,0.34)"
              strokeWidth={1}
            />
            {axisLock === 'horizontal' ? (
              <g
                stroke={theme.mechanics.railArrowColor}
                strokeWidth={Math.max(2.2, cellSize * 0.056)}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <line x1={cx - arm} y1={cy} x2={cx + arm} y2={cy} />
                <polyline points={`${cx - arm + head},${cy - head} ${cx - arm},${cy} ${cx - arm + head},${cy + head}`} />
                <polyline points={`${cx + arm - head},${cy - head} ${cx + arm},${cy} ${cx + arm - head},${cy + head}`} />
              </g>
            ) : (
              <g
                stroke={theme.mechanics.railArrowColor}
                strokeWidth={Math.max(2.2, cellSize * 0.056)}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <line x1={cx} y1={cy - arm} x2={cx} y2={cy + arm} />
                <polyline points={`${cx - head},${cy - arm + head} ${cx},${cy - arm} ${cx + head},${cy - arm + head}`} />
                <polyline points={`${cx - head},${cy + arm - head} ${cx},${cy + arm} ${cx + head},${cy + arm - head}`} />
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

      {/* Translucent Crystalline Ice Overlay (iceCount > 0) */}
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
              {/* Faceted crystal sheen lines */}
              <polygon
                points={`0,${-depth} ${width * 0.48},${-depth} ${width * 0.14},${height} 0,${height}`}
                fill="rgba(255,255,255,0.52)"
              />
              <line
                x1={width * 0.25}
                y1={0}
                x2={width * 0.72}
                y2={height}
                stroke="rgba(255,255,255,0.68)"
                strokeWidth={2}
              />
              <line
                x1={width * 0.8}
                y1={0}
                x2={width * 0.3}
                y2={height}
                stroke={theme.mechanics.iceBorder}
                strokeWidth={1.6}
                opacity={0.7}
              />
            </g>
            {/* Compact ice counter pill */}
            <rect
              x={cx - 17}
              y={cy - 10}
              width={34}
              height={20}
              rx={10}
              fill={theme.mechanics.iceBadgeBg}
              stroke="#FFFFFF"
              strokeWidth={1.4}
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
