import type { ThemeDefinition } from '../../core/ThemeConfig';
import type { BlockSkinId } from '../../core/CosmeticRegistry';
import type { EndlessPiece } from '../../core/EndlessEngine';
import {
  BlockSkinDefs,
  BlockSkinOverlay,
  getSkinCornerRadius,
} from '../visuals/BlockSkinOverlay';

interface MergedRectSpec {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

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

export function renderEndlessPieceSvg(
  piece: Pick<EndlessPiece, 'id' | 'cells' | 'width' | 'height' | 'colorKey' | 'axisLock' | 'iceCount'>,
  cellSize: number,
  theme: ThemeDefinition,
  skinId: BlockSkinId,
  isDragging = false
) {
  const tokens = theme.blocks[piece.colorKey];
  const cellSet = new Set(piece.cells.map((c) => `${c.dx},${c.dy}`));
  const inset = Math.max(1.5, cellSize * 0.055);
  const r = getSkinCornerRadius(skinId, cellSize, 0.2, 5);
  const depth = Math.max(4, Math.min(6, cellSize * 0.135));
  const w = piece.width * cellSize;
  const h = piece.height * cellSize;
  const topOffsetY = -depth * 0.36;
  const uid = piece.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `ep-clip-${uid}`;
  const gradId = `ep-grad-${uid}`;
  const radId = `ep-rad-${uid}`;
  const glossId = `ep-gloss-${uid}`;
  const railId = `ep-rail-${uid}`;

  const bodyRects = buildMergedCells(piece.cells, cellSize, inset, r, topOffsetY);
  const depthRects = buildMergedCells(piece.cells, cellSize, inset, r, depth * 0.58);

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
        transform: isDragging ? 'scale(1.045) translateY(-2.5px)' : 'scale(1)',
        transition: 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)',
        filter: isDragging
          ? `drop-shadow(0 11px 16px rgba(0,0,0,0.36)) drop-shadow(0 0 10px ${tokens.glow})`
          : `drop-shadow(0 3px 5px ${theme.isDark ? tokens.glow : 'rgba(0,0,0,0.22)'})`,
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
        <radialGradient id={radId} cx="32%" cy="26%" r="76%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.26)" />
          <stop offset="56%" stopColor="rgba(255,255,255,0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.18)" />
        </radialGradient>
        <linearGradient id={glossId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w * 0.72} y2={h * 0.72}>
          <stop offset="0%" stopColor="rgba(255,255,255,0.38)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.08)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        {piece.axisLock && (
          <linearGradient id={railId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="50%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        )}
        <BlockSkinDefs skinId={skinId} uniqueId={`e-${uid}`} width={w} height={h} />
      </defs>

      <g>
        {depthRects.map((rc) => (
          <rect key={`d-${rc.key}`} x={rc.x} y={rc.y} width={rc.w} height={rc.h} rx={rc.r} ry={rc.r} fill={tokens.sideDepth} />
        ))}
      </g>

      <g clipPath={`url(#${clipId})`}>
        <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${gradId})`} />
        <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${radId})`} />
        <polygon points={`0,${-depth} ${w * 0.85},${-depth} ${w * 0.22},${h} 0,${h}`} fill={`url(#${glossId})`} />

        {/* Crisp top acrylic catchlight strip on top-exposed cells */}
        {piece.cells.map((c) => {
          if (cellSet.has(`${c.dx},${c.dy - 1}`)) return null;
          return (
            <rect
              key={`ts-${c.dx}-${c.dy}`}
              x={c.dx * cellSize + inset + r * 0.4}
              y={c.dy * cellSize + inset + topOffsetY + 1}
              width={Math.max(4, cellSize - inset * 2 - r * 0.8)}
              height={Math.max(1.8, cellSize * 0.06)}
              rx={1.5}
              fill="rgba(255,255,255,0.56)"
            />
          );
        })}

        <BlockSkinOverlay
          skinId={skinId}
          cells={piece.cells}
          cellSize={cellSize}
          inset={inset}
          width={w}
          height={h}
          depth={depth}
          topOffsetY={topOffsetY}
          uniqueId={`e-${uid}`}
        />

        {(piece.iceCount ?? 0) > 0 && (
          <g>
            <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={theme.mechanics.iceBg} />
            <polyline
              points={`${w * 0.2},0 ${w * 0.42},${h * 0.36} ${w * 0.34},${h * 0.58} ${w * 0.64},${h * 0.9}`}
              fill="none"
              stroke="rgba(255,255,255,0.84)"
              strokeWidth={1.4}
              strokeLinecap="round"
            />
            <line
              x1={w * 0.42}
              y1={h * 0.36}
              x2={w * 0.78}
              y2={h * 0.16}
              stroke="rgba(255,255,255,0.68)"
              strokeWidth={1}
            />
          </g>
        )}
      </g>

      {!piece.axisLock &&
        piece.cells.map((c) => (
          <circle
            key={`dim-${c.dx}-${c.dy}`}
            cx={c.dx * cellSize + cellSize / 2}
            cy={c.dy * cellSize + cellSize / 2 + topOffsetY}
            r={Math.max(2.2, cellSize * 0.11)}
            fill={tokens.innerRecess}
          />
        ))}

      {piece.axisLock && (() => {
        const horiz = piece.axisLock === 'horizontal';
        const gw = horiz ? Math.max(20, cellSize * 0.72) : Math.max(10, cellSize * 0.36);
        const gh = horiz ? Math.max(10, cellSize * 0.36) : Math.max(20, cellSize * 0.72);
        return (
          <g>
            <rect
              x={ax - gw / 2}
              y={ay - gh / 2}
              width={gw}
              height={gh}
              rx={Math.min(gw, gh) / 2}
              fill={`url(#${railId})`}
              stroke="rgba(15,23,42,0.5)"
              strokeWidth={0.8}
            />
            <rect
              x={ax - gw / 2 + 1.2}
              y={ay - gh / 2 + 1.2}
              width={gw - 2.4}
              height={gh - 2.4}
              rx={Math.min(gw, gh) / 2}
              fill={theme.mechanics.railChannel}
            />
            <text
              x={ax}
              y={ay + 4}
              textAnchor="middle"
              fontSize={Math.max(11, cellSize * 0.4)}
              fontWeight={900}
              fill="#FFFFFF"
            >
              {horiz ? '↔' : '↕'}
            </text>
          </g>
        );
      })()}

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

export function renderMiniShape(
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
