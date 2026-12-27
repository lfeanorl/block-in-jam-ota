import type { BlockSkinId } from '../../core/CosmeticRegistry';

interface CellCoord {
  dx: number;
  dy: number;
}

export function getSkinCornerRadius(
  skinId: BlockSkinId,
  cellSize: number,
  defaultRatio: number,
  minRadius = 6
): number {
  if (skinId === 'retro-pixel') return 2;
  if (skinId === 'sugar-jelly') return Math.max(8, cellSize * 0.34);
  if (skinId === 'cut-crystal') return Math.max(2.5, cellSize * 0.08);
  if (skinId === 'carbon-weave') return Math.max(4.5, cellSize * 0.14);
  return Math.max(minRadius, cellSize * defaultRatio);
}

interface BlockSkinDefsProps {
  skinId: BlockSkinId;
  uniqueId: string;
  width: number;
  height: number;
}

export function BlockSkinDefs({ skinId, uniqueId, width, height }: BlockSkinDefsProps) {
  if (skinId === 'carbon-weave') {
    const patId = `cw-pat-${uniqueId}`;
    return (
      <pattern id={patId} width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <rect width={8} height={8} fill="rgba(0,0,0,0.06)" />
        <rect x={0} y={0} width={4} height={4} fill="rgba(0,0,0,0.22)" />
        <rect x={4} y={4} width={4} height={4} fill="rgba(0,0,0,0.22)" />
        <rect x={4} y={0} width={4} height={4} fill="rgba(255,255,255,0.12)" />
        <rect x={0} y={4} width={4} height={4} fill="rgba(255,255,255,0.1)" />
      </pattern>
    );
  }

  if (skinId === 'hologram-prism') {
    const holoId = `hl-grad-${uniqueId}`;
    return (
      <linearGradient
        id={holoId}
        gradientUnits="userSpaceOnUse"
        x1={0}
        y1={0}
        x2={width}
        y2={height}
      >
        <stop offset="0%" stopColor="rgba(255,46,147,0.34)" />
        <stop offset="28%" stopColor="rgba(255,230,0,0.28)" />
        <stop offset="56%" stopColor="rgba(0,240,255,0.36)" />
        <stop offset="82%" stopColor="rgba(168,85,247,0.34)" />
        <stop offset="100%" stopColor="rgba(255,255,255,0.42)" />
      </linearGradient>
    );
  }

  return null;
}

interface BlockSkinOverlayProps {
  skinId: BlockSkinId;
  cells: ReadonlyArray<CellCoord>;
  cellSize: number;
  inset: number;
  width: number;
  height: number;
  depth: number;
  topOffsetY: number;
  uniqueId: string;
}

/**
 * Shared clipped SVG surface overlays for all 8 block skins.
 * Used identically by Campaign PolyominoSvg and EndlessPieceSvg.
 */
export function BlockSkinOverlay({
  skinId,
  cells,
  cellSize,
  inset,
  width,
  height,
  depth,
  topOffsetY,
  uniqueId,
}: BlockSkinOverlayProps) {
  const compact = cellSize < 34;

  if (skinId === 'classic-acrylic') {
    return (
      <g>
        {cells.map((c) => {
          const bx = c.dx * cellSize + inset;
          const by = c.dy * cellSize + inset + topOffsetY;
          const sz = cellSize - inset * 2;
          return (
            <path
              key={`cl-${c.dx}-${c.dy}`}
              d={`M ${bx + sz * 0.16} ${by + sz * 0.24} Q ${bx + sz * 0.5} ${by + sz * 0.1} ${bx + sz * 0.84} ${by + sz * 0.22}`}
              fill="none"
              stroke="rgba(255,255,255,0.34)"
              strokeWidth={compact ? 1 : 1.4}
              strokeLinecap="round"
            />
          );
        })}
      </g>
    );
  }

  if (skinId === 'retro-pixel') {
    const px = compact ? 4.5 : 6;
    return (
      <g>
        {cells.map((c) => {
          const bx = c.dx * cellSize + inset;
          const by = c.dy * cellSize + inset + topOffsetY;
          const sz = cellSize - inset * 2;
          return (
            <g key={`px-${c.dx}-${c.dy}`}>
              <rect x={bx + 2.5} y={by + 2.5} width={px} height={px} fill="rgba(255,255,255,0.72)" />
              <rect x={bx + 2.5 + px} y={by + 2.5} width={px * 0.66} height={px * 0.66} fill="rgba(255,255,255,0.44)" />
              <rect x={bx + sz - px - 2.5} y={by + sz - px - 2.5} width={px} height={px} fill="rgba(0,0,0,0.3)" />
              <rect
                x={bx + 1}
                y={by + 1}
                width={sz - 2}
                height={sz - 2}
                fill="none"
                stroke="rgba(0,0,0,0.34)"
                strokeWidth={compact ? 1.5 : 2}
              />
            </g>
          );
        })}
      </g>
    );
  }

  if (skinId === 'sugar-jelly') {
    return (
      <g>
        {cells.map((c) => {
          const cx = c.dx * cellSize + cellSize / 2;
          const cy = c.dy * cellSize + cellSize / 2 + topOffsetY;
          return (
            <g key={`jl-${c.dx}-${c.dy}`}>
              <ellipse
                cx={cx - cellSize * 0.14}
                cy={cy - cellSize * 0.18}
                rx={cellSize * 0.18}
                ry={cellSize * 0.095}
                fill="rgba(255,255,255,0.66)"
              />
              <circle
                cx={cx + cellSize * 0.18}
                cy={cy + cellSize * 0.16}
                r={Math.max(1.8, cellSize * 0.068)}
                fill="rgba(255,255,255,0.46)"
              />
              <path
                d={`M ${cx - cellSize * 0.22} ${cy + cellSize * 0.25} Q ${cx} ${cy + cellSize * 0.34} ${cx + cellSize * 0.22} ${cy + cellSize * 0.25}`}
                fill="none"
                stroke="rgba(255,255,255,0.32)"
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            </g>
          );
        })}
      </g>
    );
  }

  if (skinId === 'liquid-chrome') {
    return (
      <g>
        <polygon
          points={`${width * 0.04},${height} ${width * 0.4},${-depth} ${width * 0.56},${-depth} ${width * 0.2},${height}`}
          fill="rgba(255,255,255,0.56)"
        />
        <polygon
          points={`${width * 0.36},${height} ${width * 0.58},${-depth} ${width * 0.68},${-depth} ${width * 0.46},${height}`}
          fill="rgba(0,0,0,0.16)"
        />
        <polygon
          points={`${width * 0.58},${height} ${width * 0.84},${-depth} ${width * 0.94},${-depth} ${width * 0.68},${height}`}
          fill="rgba(255,255,255,0.36)"
        />
        <rect
          x={inset + 2}
          y={topOffsetY + inset + 2}
          width={Math.max(4, width - inset * 2 - 4)}
          height={2.2}
          rx={1.1}
          fill="rgba(255,255,255,0.85)"
        />
      </g>
    );
  }

  if (skinId === 'cut-crystal') {
    return (
      <g>
        {cells.map((c) => {
          const bx = c.dx * cellSize + inset;
          const by = c.dy * cellSize + inset + topOffsetY;
          const sz = cellSize - inset * 2;
          const mx = bx + sz / 2;
          const my = by + sz / 2;
          const pad = compact ? 4 : 5;
          return (
            <g key={`cr-${c.dx}-${c.dy}`}>
              <polygon points={`${bx},${by} ${bx + sz},${by} ${mx},${my}`} fill="rgba(255,255,255,0.34)" />
              <polygon points={`${bx},${by + sz} ${bx + sz},${by + sz} ${mx},${my}`} fill="rgba(0,0,0,0.2)" />
              <polygon points={`${bx},${by} ${bx},${by + sz} ${mx},${my}`} fill="rgba(255,255,255,0.14)" />
              <polygon
                points={`${bx + pad},${by + pad} ${bx + sz - pad},${by + pad} ${bx + sz - pad},${by + sz - pad} ${bx + pad},${by + sz - pad}`}
                fill="none"
                stroke="rgba(255,255,255,0.6)"
                strokeWidth={1.05}
              />
              <line x1={bx} y1={by} x2={bx + sz} y2={by + sz} stroke="rgba(255,255,255,0.44)" strokeWidth={0.95} />
              <line x1={bx + sz} y1={by} x2={bx} y2={by + sz} stroke="rgba(255,255,255,0.32)" strokeWidth={0.95} />
            </g>
          );
        })}
      </g>
    );
  }

  if (skinId === 'royal-marble') {
    return (
      <g>
        <rect x={0} y={-depth} width={width} height={height + depth * 2} fill="rgba(255,250,238,0.14)" />
        {cells.map((c) => {
          const bx = c.dx * cellSize + inset;
          const by = c.dy * cellSize + inset + topOffsetY;
          const sz = cellSize - inset * 2;
          return (
            <g key={`mb-${c.dx}-${c.dy}`}>
              <path
                d={`M ${bx - 2} ${by + sz * 0.28} Q ${bx + sz * 0.36} ${by + sz * 0.14} ${bx + sz * 0.56} ${by + sz * 0.54} T ${bx + sz + 2} ${by + sz * 0.78}`}
                fill="none"
                stroke="#FDE68A"
                strokeWidth={compact ? 1.5 : 2.1}
                strokeLinecap="round"
                opacity={0.76}
              />
              <path
                d={`M ${bx + sz * 0.2} ${by + sz * 0.96} Q ${bx + sz * 0.52} ${by + sz * 0.62} ${bx + sz * 0.88} ${by + sz * 0.18}`}
                fill="none"
                stroke="#D4A73F"
                strokeWidth={compact ? 0.9 : 1.25}
                strokeLinecap="round"
                opacity={0.7}
              />
              <circle cx={bx + sz * 0.66} cy={by + sz * 0.34} r={compact ? 1.1 : 1.5} fill="#FEF08A" opacity={0.8} />
            </g>
          );
        })}
      </g>
    );
  }

  if (skinId === 'carbon-weave') {
    return (
      <g>
        <rect
          x={0}
          y={-depth}
          width={width}
          height={height + depth * 2}
          fill={`url(#cw-pat-${uniqueId})`}
        />
        <polygon
          points={`${width * 0.1},${height} ${width * 0.48},${-depth} ${width * 0.62},${-depth} ${width * 0.24},${height}`}
          fill="rgba(255,255,255,0.22)"
        />
        <rect
          x={inset + 1}
          y={topOffsetY + inset + 1}
          width={Math.max(4, width - inset * 2 - 2)}
          height={Math.max(4, height - inset * 2 - 2)}
          rx={3}
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth={1}
        />
      </g>
    );
  }

  if (skinId === 'hologram-prism') {
    return (
      <g>
        <rect
          x={0}
          y={-depth}
          width={width}
          height={height + depth * 2}
          fill={`url(#hl-grad-${uniqueId})`}
        />
        <polygon
          points={`0,${height * 0.72} ${width * 0.68},${-depth} ${width * 0.84},${-depth} ${width * 0.12},${height}`}
          fill="rgba(255,255,255,0.44)"
        />
        <polygon
          points={`${width * 0.44},${height} ${width},${height * 0.08} ${width},${height * 0.28} ${width * 0.6},${height}`}
          fill="rgba(0,240,255,0.28)"
        />
        {cells.map((c) => {
          const sx = c.dx * cellSize + cellSize * 0.28;
          const sy = c.dy * cellSize + cellSize * 0.3 + topOffsetY;
          const r = compact ? 3 : 4.2;
          return (
            <path
              key={`hg-${c.dx}-${c.dy}`}
              d={`M ${sx} ${sy - r} L ${sx + r * 0.3} ${sy - r * 0.3} L ${sx + r} ${sy} L ${sx + r * 0.3} ${sy + r * 0.3} L ${sx} ${sy + r} L ${sx - r * 0.3} ${sy + r * 0.3} L ${sx - r} ${sy} L ${sx - r * 0.3} ${sy - r * 0.3} Z`}
              fill="#FFFFFF"
              opacity={0.86}
            />
          );
        })}
      </g>
    );
  }

  return null;
}
