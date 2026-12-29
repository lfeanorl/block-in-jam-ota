// BLOCK IN JAM — Special block SVG illustrations (ice, risk, lightning, prism)
import type { ThemeDefinition } from '../../core/ThemeConfig';

export { TitaniumPlate, TitaniumPillarArt } from './TitaniumArt';

const ICE_CRACKS: ReadonlyArray<{ pts: ReadonlyArray<[number, number]>; sw: number; op: number }> = [
  { pts: [[0.18, 0.04], [0.42, 0.34], [0.33, 0.56], [0.62, 0.92]], sw: 1.9, op: 0.95 },
  { pts: [[0.42, 0.34], [0.72, 0.22], [0.9, 0.08]], sw: 1.45, op: 0.86 },
  { pts: [[0.33, 0.56], [0.12, 0.78], [0.05, 0.91]], sw: 1.45, op: 0.84 },
  { pts: [[0.86, 0.4], [0.58, 0.64], [0.76, 0.89]], sw: 1.35, op: 0.82 },
  { pts: [[0.2, 0.22], [0.54, 0.46], [0.82, 0.66]], sw: 1.25, op: 0.8 },
];

function getOccupiedOuterCorners(
  cells: ReadonlyArray<{ dx: number; dy: number }> | undefined,
  w: number,
  h: number,
  cellSize: number,
  cPad: number,
  topOffsetY: number
): Array<[number, number, 'tl' | 'tr' | 'bl' | 'br']> {
  if (!cells || cells.length === 0) {
    return [
      [cPad, topOffsetY + cPad, 'tl'],
      [w - cPad, topOffsetY + cPad, 'tr'],
      [cPad, topOffsetY + h - cPad, 'bl'],
      [w - cPad, topOffsetY + h - cPad, 'br'],
    ];
  }
  const set = new Set(cells.map((c) => `${c.dx},${c.dy}`));
  const found: Array<[number, number, 'tl' | 'tr' | 'bl' | 'br']> = [];
  for (const c of cells) {
    const hasU = set.has(`${c.dx},${c.dy - 1}`);
    const hasD = set.has(`${c.dx},${c.dy + 1}`);
    const hasL = set.has(`${c.dx - 1},${c.dy}`);
    const hasR = set.has(`${c.dx + 1},${c.dy}`);
    const x0 = c.dx * cellSize + cPad;
    const x1 = (c.dx + 1) * cellSize - cPad;
    const y0 = c.dy * cellSize + topOffsetY + cPad;
    const y1 = (c.dy + 1) * cellSize + topOffsetY - cPad;
    if (!hasU && !hasL) found.push([x0, y0, 'tl']);
    if (!hasU && !hasR) found.push([x1, y0, 'tr']);
    if (!hasD && !hasL) found.push([x0, y1, 'bl']);
    if (!hasD && !hasR) found.push([x1, y1, 'br']);
  }
  if (found.length <= 4) return found;
  // Prefer up to 4 well-spaced corners across the piece
  const picked: Array<[number, number, 'tl' | 'tr' | 'bl' | 'br']> = [];
  for (const kind of ['tl', 'tr', 'bl', 'br'] as const) {
    const match = found.find((f) => f[2] === kind);
    if (match) picked.push(match);
  }
  return picked.slice(0, 4);
}

function SnowflakeGlyph({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const d = r * 0.866;
  const h = r * 0.5;
  return (
    <g stroke="#FFFFFF" strokeWidth={1.35} strokeLinecap="round" aria-hidden="true">
      <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} />
      <line x1={cx - d} y1={cy - h} x2={cx + d} y2={cy + h} />
      <line x1={cx - d} y1={cy + h} x2={cx + d} y2={cy - h} />
    </g>
  );
}

export function IceArt({
  uid,
  clipId,
  w,
  h,
  depth,
  topOffsetY,
  cx,
  cy,
  cellSize,
  inset = 2,
  iceCount,
  mechanics,
  compact = false,
  cells,
}: {
  uid: string;
  clipId: string;
  w: number;
  h: number;
  depth: number;
  topOffsetY: number;
  cx: number;
  cy: number;
  cellSize: number;
  inset?: number;
  iceCount: number;
  mechanics: ThemeDefinition['mechanics'];
  compact?: boolean;
  cells?: ReadonlyArray<{ dx: number; dy: number }>;
}) {
  const frostId = `ta-frost-${uid}`;
  // Stage progression: iceCount >= 3 -> 1 crack, 2 -> 3 cracks, <= 1 -> 5 spiderweb cracks + bright edge glow
  const crackCount = iceCount >= 3 ? 1 : iceCount === 2 ? 3 : ICE_CRACKS.length;
  const isCritical = iceCount <= 1;
  const arm = Math.max(3.8, cellSize * 0.11);
  const cPad = inset + 5.5;
  const corners = getOccupiedOuterCorners(cells, w, h, cellSize, cPad, topOffsetY);
  const pillW = compact ? 26 : 34;
  const pillH = compact ? 16 : 20;

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <radialGradient id={frostId} cx="50%" cy="50%" r="65%">
          <stop offset="40%" stopColor="rgba(255,255,255,0)" />
          <stop offset="100%" stopColor={isCritical ? 'rgba(224,242,254,0.72)' : 'rgba(255,255,255,0.48)'} />
        </radialGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={mechanics.iceBg} />
        <polygon
          points={`0,${-depth} ${w * 0.48},${-depth} ${w * 0.14},${h} 0,${h}`}
          fill="rgba(255,255,255,0.48)"
        />
        <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${frostId})`} />

        {/* Faceted corner frost crystal wedges on occupied outer corners */}
        {corners.map(([kx, ky, kind], idx) => {
          const sx = kind === 'tl' || kind === 'bl' ? -1 : 1;
          const sy = kind === 'tl' || kind === 'tr' ? -1 : 1;
          const d = arm * 1.45;
          return (
            <g key={`kc-${idx}`}>
              <polygon
                points={`${kx + sx * 4},${ky + sy * 4} ${kx - sx * d * 0.4},${ky + sy * 4} ${kx + sx * 4},${ky - sy * d * 0.4}`}
                fill="rgba(255,255,255,0.52)"
              />
              <SnowflakeGlyph cx={kx} cy={ky} r={arm} />
            </g>
          );
        })}

        {ICE_CRACKS.slice(0, crackCount).map((cr, idx) => {
          const pts = cr.pts.map(([px, py]) => `${px * w},${topOffsetY + py * h}`).join(' ');
          return (
            <g key={idx}>
              <polyline
                points={pts}
                fill="none"
                stroke="rgba(14,116,144,0.45)"
                strokeWidth={cr.sw + 1.1}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={pts}
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity={isCritical ? 1 : cr.op}
                strokeWidth={cr.sw}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}

        {isCritical && (
          <rect
            x={inset}
            y={topOffsetY + inset}
            width={Math.max(4, w - inset * 2)}
            height={Math.max(4, h - inset * 2)}
            rx={6}
            fill="none"
            stroke="rgba(224,242,254,0.9)"
            strokeWidth={2}
          />
        )}
      </g>

      {/* Frosted ice counter pill with vector snowflake */}
      <rect
        x={cx - pillW / 2}
        y={cy - pillH / 2}
        width={pillW}
        height={pillH}
        rx={pillH / 2}
        fill={mechanics.iceBadgeBg}
        stroke="#FFFFFF"
        strokeWidth={compact ? 1.2 : 1.4}
      />
      <SnowflakeGlyph cx={cx - (compact ? 5.2 : 6.5)} cy={cy} r={compact ? 3.5 : 4.2} />
      <text
        x={cx + (compact ? 5.2 : 6.2)}
        y={cy + (compact ? 3.6 : 4)}
        textAnchor="middle"
        fontSize={compact ? 10 : 11}
        fontWeight={900}
        fill="#FFFFFF"
      >
        {iceCount}
      </text>
    </g>
  );
}

export function RiskCounterArt({
  uid,
  cx,
  cy,
  cellSize,
  count,
}: {
  uid: string;
  cx: number;
  cy: number;
  cellSize: number;
  count: number;
}) {
  const R = Math.max(10, cellSize * 0.36);
  const isDanger = count <= 2;
  const accent = isDanger ? '#F43F5E' : '#FACC15';
  const bezelId = `ta-rk-bez-${uid}`;
  const glowId = `ta-rk-glw-${uid}`;
  const rivets: Array<[number, number]> = [
    [cx - R * 0.68, cy - R * 0.68],
    [cx + R * 0.68, cy - R * 0.68],
    [cx - R * 0.68, cy + R * 0.68],
    [cx + R * 0.68, cy + R * 0.68],
  ];

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <linearGradient id={bezelId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.65" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>

      {isDanger && (
        <circle
          cx={cx}
          cy={cy}
          r={R * 1.12}
          fill="none"
          stroke="#F43F5E"
          strokeWidth={1.8}
          className="ta-core-pulse"
        />
      )}
      <circle cx={cx} cy={cy} r={R} fill={`url(#${bezelId})`} stroke="rgba(15,23,42,0.78)" strokeWidth={1.1} />
      {rivets.map(([rx, ry], i) => (
        <circle key={i} cx={rx} cy={ry} r={Math.max(0.9, R * 0.08)} fill="#0F172A" opacity={0.55} />
      ))}
      <g className="ta-spin-slow">
        <circle
          cx={cx}
          cy={cy}
          r={R * 0.78}
          fill="none"
          stroke={accent}
          strokeWidth={R * 0.16}
          strokeDasharray={`${R * 0.5} ${R * 0.22}`}
          strokeLinecap="round"
        />
      </g>
      <circle cx={cx} cy={cy} r={R * 0.65} fill={`url(#${glowId})`} className="ta-core-pulse" />
      <rect
        x={cx - R * 0.6}
        y={cy - R * 0.43}
        width={R * 1.2}
        height={R * 0.86}
        rx={3}
        fill="#0B1220"
        stroke={isDanger ? 'rgba(244,63,94,0.8)' : 'rgba(255,255,255,0.4)'}
        strokeWidth={1}
      />
      <rect
        x={cx - R * 0.5}
        y={cy - R * 0.36}
        width={R}
        height={Math.max(1.5, R * 0.18)}
        rx={1.5}
        fill="rgba(255,255,255,0.2)"
      />
      <text
        x={cx}
        y={cy + R * 0.26}
        textAnchor="middle"
        fontSize={R * 0.72}
        fontWeight={900}
        fill={accent}
        style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
      >
        {count}
      </text>
    </g>
  );
}

export function LightningArt({
  uid,
  clipId,
  w,
  h,
  cx,
  cy,
  cellSize,
  inset,
  topOffsetY,
}: {
  uid: string;
  clipId: string;
  w: number;
  h: number;
  cx: number;
  cy: number;
  cellSize: number;
  inset: number;
  topOffsetY: number;
}) {
  const R = Math.max(10, cellSize * 0.33);
  const haloId = `ta-lt-h-${uid}`;
  const targets: Array<[number, number]> = [
    [inset + 3, topOffsetY + inset + 3],
    [w - inset - 3, topOffsetY + inset + 3],
    [inset + 3, topOffsetY + h - inset - 3],
    [w - inset - 3, topOffsetY + h - inset - 3],
  ];
  const jitter = [3.2, -3.4, 2.8, -2.9];

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#FDE047" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#FDE047" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x={0} y={topOffsetY - 6} width={w} height={h + 12} fill="rgba(56,189,248,0.2)" />
        {targets.map(([tx, ty], i) => {
          const j = jitter[i];
          const m1x = cx + (tx - cx) * 0.36 + j;
          const m1y = cy + (ty - cy) * 0.36 - j * 0.7;
          const m2x = cx + (tx - cx) * 0.68 - j * 0.8;
          const m2y = cy + (ty - cy) * 0.68 + j * 0.6;
          const pts = `${cx},${cy} ${m1x},${m1y} ${m2x},${m2y} ${tx},${ty}`;
          return (
            <g
              key={i}
              className="ta-spark-flicker"
              style={{ animationDelay: `${i * 0.2}s` }}
            >
              <polyline
                points={pts}
                fill="none"
                stroke="#38BDF8"
                strokeOpacity={0.65}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={pts}
                fill="none"
                stroke="#FEF9C3"
                strokeWidth={1.1}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}
      </g>

      <circle cx={cx} cy={cy} r={R * 1.3} fill={`url(#${haloId})`} className="ta-core-pulse" />
      <circle cx={cx} cy={cy} r={R} fill="#0C4A6E" stroke="#FDE047" strokeWidth={1.8} />
      <polygon
        transform={`translate(${cx} ${cy}) scale(${R / 10})`}
        points="2,-9 -5,1 -0.5,1 -2,9 5,-1.5 0.5,-1.5"
        fill="#FDE047"
        stroke="#FFFFFF"
        strokeWidth={0.8}
        strokeLinejoin="round"
      />
    </g>
  );
}

export function PrismArt({
  uid,
  clipId,
  w,
  h,
  cx,
  cy,
  cellSize,
  depth,
}: {
  uid: string;
  clipId: string;
  w: number;
  h: number;
  cx: number;
  cy: number;
  cellSize: number;
  depth: number;
}) {
  const R = Math.max(10, cellSize * 0.33);
  const sweepId = `ta-pr-sw-${uid}`;
  const gemId = `ta-pr-gm-${uid}`;
  const midX = w / 2;
  const midY = h / 2;
  const hexPts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${cx + Math.cos(a) * R},${cy + Math.sin(a) * R}`;
  }).join(' ');

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <linearGradient id={sweepId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(255,255,255,0)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.7)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        <linearGradient id={gemId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="36%" stopColor="#A78BFA" />
          <stop offset="70%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <polygon points={`${midX},${midY} 0,${-depth} ${w},${-depth}`} fill="rgba(255,255,255,0.28)" />
        <polygon points={`${midX},${midY} ${w},${-depth} ${w},${h}`} fill="rgba(255,255,255,0.06)" />
        <polygon points={`${midX},${midY} ${w},${h} 0,${h}`} fill="rgba(255,255,255,0.18)" />
        <polygon points={`${midX},${midY} 0,${h} 0,${-depth}`} fill="rgba(255,255,255,0.03)" />
        {/* Softly rotating holographic facet star behind crystal */}
        <g className="ta-spin-slow">
          <polygon
            transform={`translate(${cx} ${cy})`}
            points={`0,${-R * 1.65} ${R * 0.32},${-R * 0.32} ${R * 1.65},0 ${R * 0.32},${R * 0.32} 0,${R * 1.65} ${-R * 0.32},${R * 0.32} ${-R * 1.65},0 ${-R * 0.32},${-R * 0.32}`}
            fill="rgba(255,255,255,0.24)"
          />
        </g>
        <g transform="skewX(-18)">
          <rect
            className="ta-prism-sweep"
            x={-w * 0.4}
            y={-depth}
            width={w * 0.35}
            height={h + depth * 2}
            fill={`url(#${sweepId})`}
          />
        </g>
      </g>

      <polygon points={hexPts} fill={`url(#${gemId})`} stroke="#FFFFFF" strokeWidth={1.6} strokeLinejoin="round" />
      <g stroke="rgba(255,255,255,0.65)" strokeWidth={0.9}>
        <line x1={cx} y1={cy - R} x2={cx} y2={cy} />
        <line x1={cx + R * 0.866} y1={cy - R * 0.5} x2={cx} y2={cy} />
        <line x1={cx - R * 0.866} y1={cy + R * 0.5} x2={cx} y2={cy} />
        <line x1={cx + R * 0.866} y1={cy + R * 0.5} x2={cx} y2={cy} />
      </g>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        return (
          <circle
            key={i}
            cx={cx + Math.cos(a) * R}
            cy={cy + Math.sin(a) * R}
            r={1.15}
            fill="#FFFFFF"
            opacity={0.92}
          />
        );
      })}
    </g>
  );
}
