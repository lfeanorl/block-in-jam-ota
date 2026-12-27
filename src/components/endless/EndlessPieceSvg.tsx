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

export interface EndlessPieceRenderOpts {
  distinctOutline?: boolean;
  riskCountdown?: number;
  petrifiedTurns?: number;
  specialKind?: 'lightning' | 'prism';
}

export function renderEndlessPieceSvg(
  piece: Pick<EndlessPiece, 'id' | 'cells' | 'width' | 'height' | 'colorKey' | 'axisLock' | 'iceCount'>,
  cellSize: number,
  theme: ThemeDefinition,
  skinId: BlockSkinId,
  isDragging = false,
  opts?: EndlessPieceRenderOpts
) {
  const tokens = theme.blocks[piece.colorKey];
  const cellSet = new Set(piece.cells.map((c) => `${c.dx},${c.dy}`));
  const distinctOutline = Boolean(opts?.distinctOutline);
  const riskCountdown = opts?.riskCountdown ?? 0;
  const petrifiedTurns = opts?.petrifiedTurns ?? 0;
  const specialKind = opts?.specialKind;
  const isPetrified = petrifiedTurns > 0;
  const isPrism = specialKind === 'prism';
  const isLightning = specialKind === 'lightning';
  const inset = distinctOutline
    ? Math.max(2.6, cellSize * 0.085)
    : Math.max(1.5, cellSize * 0.055);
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
  const prismId = `ep-prism-${uid}`;
  const stoneId = `ep-stone-${uid}`;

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

  const outerEdges: Array<{ key: string; x1: number; y1: number; x2: number; y2: number }> = [];
  if (distinctOutline) {
    for (const c of piece.cells) {
      const xL = c.dx * cellSize + inset;
      const xR = (c.dx + 1) * cellSize - inset;
      const yT = c.dy * cellSize + inset + topOffsetY;
      const yB = (c.dy + 1) * cellSize - inset + topOffsetY;
      if (!cellSet.has(`${c.dx},${c.dy - 1}`)) outerEdges.push({ key: `t-${c.dx}-${c.dy}`, x1: xL, y1: yT, x2: xR, y2: yT });
      if (!cellSet.has(`${c.dx},${c.dy + 1}`)) outerEdges.push({ key: `b-${c.dx}-${c.dy}`, x1: xL, y1: yB, x2: xR, y2: yB });
      if (!cellSet.has(`${c.dx - 1},${c.dy}`)) outerEdges.push({ key: `l-${c.dx}-${c.dy}`, x1: xL, y1: yT, x2: xL, y2: yB });
      if (!cellSet.has(`${c.dx + 1},${c.dy}`)) outerEdges.push({ key: `r-${c.dx}-${c.dy}`, x1: xR, y1: yT, x2: xR, y2: yB });
    }
  }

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
        {isPrism && (
          <linearGradient id={prismId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h}>
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="30%" stopColor="#A78BFA" />
            <stop offset="60%" stopColor="#F472B6" />
            <stop offset="85%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
        )}
        {isPetrified && (
          <linearGradient id={stoneId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h}>
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="55%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        )}
        <BlockSkinDefs skinId={skinId} uniqueId={`e-${uid}`} width={w} height={h} />
      </defs>

      <g>
        {depthRects.map((rc) => (
          <rect
            key={`d-${rc.key}`}
            x={rc.x}
            y={rc.y}
            width={rc.w}
            height={rc.h}
            rx={rc.r}
            ry={rc.r}
            fill={isPetrified ? '#334155' : isPrism ? '#5B21B6' : tokens.sideDepth}
          />
        ))}
      </g>

      <g clipPath={`url(#${clipId})`}>
        <rect
          x={0}
          y={-depth}
          width={w}
          height={h + depth * 2}
          fill={isPetrified ? `url(#${stoneId})` : isPrism ? `url(#${prismId})` : `url(#${gradId})`}
        />
        <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${radId})`} />
        <polygon points={`0,${-depth} ${w * 0.85},${-depth} ${w * 0.22},${h} 0,${h}`} fill={`url(#${glossId})`} />

        {isLightning && (
          <g>
            <rect x={0} y={-depth} width={w} height={h + depth * 2} fill="rgba(56,189,248,0.22)" />
            <line x1={0} y1={topOffsetY} x2={w} y2={h + topOffsetY} stroke="rgba(254,240,138,0.75)" strokeWidth={3} />
            <line x1={w} y1={topOffsetY} x2={0} y2={h + topOffsetY} stroke="rgba(255,255,255,0.6)" strokeWidth={1.8} />
          </g>
        )}

        {isPrism && (
          <g opacity={0.78}>
            <polygon points={`${w / 2},${topOffsetY + inset} ${w - inset},${h / 2 + topOffsetY} ${w / 2},${h - inset + topOffsetY} ${inset},${h / 2 + topOffsetY}`} fill="rgba(255,255,255,0.34)" stroke="rgba(255,255,255,0.9)" strokeWidth={1.2} />
          </g>
        )}

        {isPetrified && (
          <g stroke="rgba(15,23,42,0.55)" strokeWidth={1.4} fill="none" strokeLinecap="round">
            <polyline points={`${w * 0.16},${h * 0.12} ${w * 0.44},${h * 0.42} ${w * 0.35},${h * 0.68} ${w * 0.66},${h * 0.88}`} />
            <line x1={w * 0.44} y1={h * 0.42} x2={w * 0.82} y2={h * 0.26} />
          </g>
        )}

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

      {distinctOutline && (
        <g pointerEvents="none">
          {outerEdges.map((ed) => (
            <line
              key={`od-${ed.key}`}
              x1={ed.x1}
              y1={ed.y1}
              x2={ed.x2}
              y2={ed.y2}
              stroke={theme.isDark ? 'rgba(6,10,20,0.92)' : 'rgba(22,26,34,0.72)'}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          ))}
          {outerEdges.map((ed) => (
            <line
              key={`oi-${ed.key}`}
              x1={ed.x1}
              y1={ed.y1}
              x2={ed.x2}
              y2={ed.y2}
              stroke="rgba(255,255,255,0.42)"
              strokeWidth={0.9}
              strokeLinecap="round"
            />
          ))}
        </g>
      )}

      {!piece.axisLock && !isPetrified && !isLightning && !isPrism && riskCountdown <= 0 &&
        piece.cells.map((c) => (
          <circle
            key={`dim-${c.dx}-${c.dy}`}
            cx={c.dx * cellSize + cellSize / 2}
            cy={c.dy * cellSize + cellSize / 2 + topOffsetY}
            r={Math.max(2.2, cellSize * 0.11)}
            fill={tokens.innerRecess}
          />
        ))}

      {riskCountdown > 0 && !isPetrified && (
        <g>
          <circle
            cx={ax}
            cy={ay}
            r={Math.max(10, cellSize * 0.34)}
            fill={riskCountdown <= 2 ? '#DC2626' : '#0F172A'}
            fillOpacity={0.86}
            stroke={riskCountdown <= 2 ? '#FCA5A5' : '#FDE047'}
            strokeWidth={2.2}
          />
          <text
            x={ax}
            y={ay + Math.max(4, cellSize * 0.12)}
            textAnchor="middle"
            fontSize={Math.max(11, cellSize * 0.36)}
            fontWeight={900}
            fill="#FFFFFF"
          >
            {riskCountdown}
          </text>
        </g>
      )}

      {isPetrified && (
        <g>
          <rect
            x={ax - 14}
            y={ay - 9}
            width={28}
            height={18}
            rx={9}
            fill="#1E293B"
            stroke="#CBD5E1"
            strokeWidth={1.3}
          />
          <text x={ax} y={ay + 4} textAnchor="middle" fontSize={10} fontWeight={900} fill="#F8FAFC">
            ⛨{petrifiedTurns}
          </text>
        </g>
      )}

      {isLightning && (
        <g>
          <circle cx={ax} cy={ay} r={Math.max(10, cellSize * 0.33)} fill="#0284C7" stroke="#FEF08A" strokeWidth={2} />
          <text x={ax} y={ay + Math.max(4, cellSize * 0.14)} textAnchor="middle" fontSize={Math.max(13, cellSize * 0.42)} fontWeight={900} fill="#FEF08A">
            ⚡
          </text>
        </g>
      )}

      {isPrism && (
        <g>
          <circle cx={ax} cy={ay} r={Math.max(10, cellSize * 0.33)} fill="rgba(15,23,42,0.58)" stroke="#FFFFFF" strokeWidth={2} />
          <text x={ax} y={ay + Math.max(4, cellSize * 0.14)} textAnchor="middle" fontSize={Math.max(13, cellSize * 0.42)} fontWeight={900} fill="#FFFFFF">
            ✦
          </text>
        </g>
      )}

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
