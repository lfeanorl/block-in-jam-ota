import type { AxisLock, BlockColorKey, ShapeId } from '../core/types';
import { getShape } from '../core/GridEngine';
import type { ThemeDefinition } from '../core/ThemeConfig';
import type { BlockSkinId } from '../core/CosmeticRegistry';
import {
  BlockSkinDefs,
  BlockSkinOverlay,
  getSkinCornerRadius,
} from './visuals/BlockSkinOverlay';
import {
  AcrylicBase,
  AcrylicDefs,
  AcrylicFace,
  acrylicIds,
  buildMergedCellRects,
  contourColor,
} from './art/AcrylicLayers';
import { IceArt } from './art/BlockArt';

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
  isSettling?: boolean;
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
  isSettling = false,
  uniqueId,
}: PolyominoSvgProps) {
  const shape = getShape(shapeId);
  const tokens = theme.blocks[colorKey];
  const cellSet = new Set(shape.cells.map((c) => `${c.dx},${c.dy}`));
  const inset = Math.max(2, cellSize * theme.metrics.blockInsetRatio);
  const radius = getSkinCornerRadius(skinId, cellSize, theme.metrics.blockCornerRadiusRatio, 7);
  const bevelH = Math.max(4, Math.min(6.5, Math.round(cellSize * 0.125)));
  const shadowH = 2;
  const topY = Math.max(1.5, inset * 0.65);
  const faceH = Math.max(8, cellSize - topY - bevelH - shadowH);
  const depth = bevelH;
  const width = shape.width * cellSize;
  const height = shape.height * cellSize;

  const clipId = `acr-clip-${uniqueId}`;
  const railMetalId = `acr-rail-${uniqueId}`;
  const aIds = acrylicIds(uniqueId);

  const topOffsetY = topY + faceH / 2 - cellSize / 2;
  const bodyRects = buildMergedCellRects(shape.cells, cellSize, inset, radius, 0, faceH, topY);
  const depthRects = buildMergedCellRects(shape.cells, cellSize, inset, radius, bevelH, faceH, topY);

  return (
    <svg
      data-block-skin={skinId}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{
        display: 'block',
        overflow: 'visible',
        transform: isDragging ? 'scale(1.03) translateY(-3px)' : 'scale(1)',
        transformOrigin: 'center center',
        transition: 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)',
        filter: isDragging ? 'drop-shadow(0 12px 14px rgba(10,14,22,0.32))' : 'none',
        pointerEvents: 'none',
      }}
    >
      <defs>
        <clipPath id={clipId}>
          {bodyRects.map((r) => (
            <rect key={`cp-${r.key}`} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.r} ry={r.r} />
          ))}
        </clipPath>
        <AcrylicDefs uid={uniqueId} w={width} h={height} tokens={tokens} />
        {axisLock && (
          <linearGradient id={railMetalId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="45%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        )}
        <BlockSkinDefs skinId={skinId} uniqueId={uniqueId} width={width} height={height} />
      </defs>

      {/* Layer 1: Settle glow, contact shadow, union contour & 2.5D bevel cheek */}
      <AcrylicBase
        bodyRects={bodyRects}
        depthRects={depthRects}
        depth={depth}
        sideFill={tokens.sideDepth}
        cheekId={aIds.cheek}
        contour={contourColor(theme)}
        settling={isSettling}
        isDragging={isDragging}
        shadowOffset={shadowH}
      />

      {/* Layer 2: Seamless Acrylic Top Body (unified clipPath = zero internal seams) */}
      <g clipPath={`url(#${clipId})`}>
        <AcrylicFace
          ids={aIds}
          w={width}
          h={height}
          depth={depth}
          cells={shape.cells}
          cellSet={cellSet}
          cellSize={cellSize}
          inset={inset}
          radius={radius}
          topOffsetY={topOffsetY}
          faceH={faceH}
          topY={topY}
        />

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
          <IceArt
            uid={uniqueId}
            clipId={clipId}
            w={width}
            h={height}
            depth={depth}
            topOffsetY={topOffsetY}
            cx={cx}
            cy={cy}
            cellSize={cellSize}
            inset={inset}
            iceCount={iceCount ?? 0}
            mechanics={theme.mechanics}
            compact={false}
            cells={shape.cells}
          />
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
