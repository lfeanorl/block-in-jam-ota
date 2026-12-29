// BLOCK IN JAM — Machined titanium pillar & petrified armor plate SVGs
import { useId } from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';

export function TitaniumPlate({
  uid,
  clipId,
  w,
  h,
  depth,
  cells,
  cellSize,
  inset,
  topOffsetY,
  ax,
  ay,
  turns,
}: {
  uid: string;
  clipId: string;
  w: number;
  h: number;
  depth: number;
  cells: ReadonlyArray<{ dx: number; dy: number }>;
  cellSize: number;
  inset: number;
  topOffsetY: number;
  ax: number;
  ay: number;
  turns: number;
}) {
  const metalId = `ta-ti-grad-${uid}`;
  const patId = `ta-ti-pat-${uid}`;
  const rivetR = Math.max(1.6, cellSize * 0.05);
  const rivetPad = inset + 4;

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <linearGradient id={metalId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h}>
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="52%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <pattern id={patId} width="6" height="3" patternUnits="userSpaceOnUse">
          <line x1="0" y1="1" x2="6" y2="1" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        </pattern>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${metalId})`} />
        <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${patId})`} />
        {/* Hairline brushed seam lines */}
        <line x1={0} y1={topOffsetY + 2} x2={w} y2={topOffsetY + 2} stroke="rgba(255,255,255,0.2)" strokeWidth={1} />
        <line x1={w * 0.14} y1={h * 0.14} x2={w * 0.86} y2={h * 0.86} stroke="rgba(15,23,42,0.42)" strokeWidth={1.3} />
        {cells.map((c) => {
          const x0 = c.dx * cellSize + rivetPad;
          const x1 = (c.dx + 1) * cellSize - rivetPad;
          const y0 = c.dy * cellSize + rivetPad + topOffsetY;
          const y1 = (c.dy + 1) * cellSize - rivetPad + topOffsetY;
          const pts: Array<[number, number]> = [
            [x0, y0],
            [x1, y0],
            [x0, y1],
            [x1, y1],
          ];
          return pts.map(([rx, ry], ri) => (
            <g key={`rv-${c.dx}-${c.dy}-${ri}`}>
              <circle cx={rx} cy={ry} r={rivetR} fill="#94A3B8" stroke="#0F172A" strokeWidth={0.6} />
              <circle cx={rx - rivetR * 0.28} cy={ry - rivetR * 0.28} r={rivetR * 0.35} fill="rgba(255,255,255,0.5)" />
            </g>
          ));
        })}
      </g>

      {/* Shield turn badge */}
      <g>
        <rect x={ax - 15} y={ay - 9.5} width={30} height={19} rx={9.5} fill="#0F172A" stroke="#CBD5E1" strokeWidth={1.3} />
        <path
          d={`M ${ax - 7} ${ay - 4.5} L ${ax - 3} ${ay - 5.8} L ${ax + 1} ${ay - 4.5} L ${ax + 1} ${ay - 0.5} Q ${ax + 1} ${ay + 3.5} ${ax - 3} ${ay + 5.2} Q ${ax - 7} ${ay + 3.5} ${ax - 7} ${ay - 0.5} Z`}
          fill="#94A3B8"
          stroke="#FFFFFF"
          strokeWidth={0.7}
        />
        <text x={ax + 6.5} y={ay + 3.8} textAnchor="middle" fontSize={10} fontWeight={900} fill="#F8FAFC">
          {turns}
        </text>
      </g>
    </g>
  );
}

export function TitaniumPillarArt({
  size,
  theme,
}: {
  size: number;
  theme: ThemeDefinition;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `ta-pil-g-${uid}`;
  const patId = `ta-pil-p-${uid}`;
  const bossId = `ta-pil-b-${uid}`;

  const corners: Array<[number, number]> = [
    [16, 16],
    [84, 16],
    [16, 84],
    [84, 84],
  ];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ display: 'block', pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={theme.mechanics.pillarTop} />
          <stop offset="100%" stopColor={theme.mechanics.pillarBg} />
        </linearGradient>
        <pattern id={patId} width="10" height="4" patternUnits="userSpaceOnUse">
          <line x1="0" y1="2" x2="10" y2="2" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        </pattern>
        <radialGradient id={bossId} cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.35)" />
        </radialGradient>
      </defs>

      <rect x="2" y="2" width="96" height="96" rx="16" fill={`url(#${gradId})`} stroke={theme.mechanics.pillarBorder} strokeWidth="2.4" />
      <rect x="4" y="4" width="92" height="92" rx="14" fill={`url(#${patId})`} />

      {/* Diagonal machined sheen lines */}
      <line x1="16" y1="84" x2="84" y2="16" stroke="rgba(255,255,255,0.11)" strokeWidth="8" strokeLinecap="round" />
      <line x1="14" y1="54" x2="54" y2="14" stroke="rgba(255,255,255,0.08)" strokeWidth="4" strokeLinecap="round" />

      {/* Top and bottom bevel lines */}
      <line x1="16" y1="5.5" x2="84" y2="5.5" stroke="rgba(255,255,255,0.3)" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="16" y1="94.5" x2="84" y2="94.5" stroke="rgba(0,0,0,0.35)" strokeWidth="2.8" strokeLinecap="round" />

      {/* Central recessed mechanical seal */}
      <circle cx="50" cy="50" r="21" fill="rgba(0,0,0,0.35)" stroke={theme.mechanics.pillarBorder} strokeWidth="2.4" />
      <circle cx="50" cy="50" r="16" fill={`url(#${bossId})`} stroke="rgba(255,255,255,0.24)" strokeWidth="1.5" />
      <line x1="41" y1="50" x2="59" y2="50" stroke="rgba(0,0,0,0.45)" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="50" y1="41" x2="50" y2="59" stroke="rgba(0,0,0,0.45)" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="41" y1="49" x2="59" y2="49" stroke="rgba(255,255,255,0.18)" strokeWidth="1" strokeLinecap="round" />

      {/* 4 corner rivets */}
      {corners.map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="6.2" fill={theme.mechanics.pillarBolt} stroke="rgba(0,0,0,0.45)" strokeWidth="1.4" />
          <circle cx={cx - 1.8} cy={cy - 1.8} r="2" fill="rgba(255,255,255,0.42)" />
          <line x1={cx - 3.2} y1={cy - 3.2} x2={cx + 3.2} y2={cy + 3.2} stroke="rgba(0,0,0,0.4)" strokeWidth="1.4" />
        </g>
      ))}
    </svg>
  );
}
