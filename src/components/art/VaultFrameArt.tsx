// BLOCK IN JAM — Mechanical vault frame, recessed socket grid & reactive exit gates
import { useId, type CSSProperties } from 'react';
import type { Wall } from '../../core/types';
import type { ThemeDefinition } from '../../core/ThemeConfig';

export function VaultFrameArt({
  size,
  radius,
  framePad,
  innerRadius,
  theme,
  metal = 'steel',
}: {
  size: number;
  radius: number;
  framePad: number;
  innerRadius: number;
  theme: ThemeDefinition;
  metal?: 'steel' | 'gold';
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const outerBevId = `ta-vf-ob-${uid}`;
  const innerLipId = `ta-vf-il-${uid}`;
  const metalId = `ta-vf-mt-${uid}`;

  const lipOff = Math.max(1.5, framePad - 2.5);
  const arm = Math.min(22, framePad * 1.5);
  const thick = Math.max(3, Math.min(6, framePad * 0.45));
  const cOff = 3;
  const rvR = thick * 0.45;
  const [m0, m1] = metal === 'gold' ? ['#FDE68A', '#B45309'] : ['#F1F5F9', '#64748B'];

  const brackets: Array<{ key: string; transform?: string; rvX: number; rvY: number }> = [
    { key: 'tl', rvX: cOff + thick * 0.52, rvY: cOff + thick * 0.52 },
    { key: 'tr', transform: `translate(${size} 0) scale(-1 1)`, rvX: cOff + thick * 0.52, rvY: cOff + thick * 0.52 },
    { key: 'bl', transform: `translate(0 ${size}) scale(1 -1)`, rvX: cOff + thick * 0.52, rvY: cOff + thick * 0.52 },
    { key: 'br', transform: `translate(${size} ${size}) scale(-1 -1)`, rvX: cOff + thick * 0.52, rvY: cOff + thick * 0.52 },
  ];

  const bPath = `M ${cOff} ${cOff + arm} L ${cOff} ${cOff} L ${cOff + arm} ${cOff} L ${cOff + arm} ${cOff + thick} L ${cOff + thick} ${cOff + thick} L ${cOff + thick} ${cOff + arm} Z`;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={outerBevId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.35)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.3)" />
        </linearGradient>
        <linearGradient id={innerLipId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(0,0,0,0.4)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.28)" />
        </linearGradient>
        <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={m0} />
          <stop offset="100%" stopColor={m1} />
        </linearGradient>
      </defs>

      <rect
        x={1}
        y={1}
        width={size - 2}
        height={size - 2}
        rx={Math.max(2, radius - 1)}
        fill="none"
        stroke={`url(#${outerBevId})`}
        strokeWidth={2}
      />
      <rect
        x={lipOff}
        y={lipOff}
        width={size - lipOff * 2}
        height={size - lipOff * 2}
        rx={innerRadius + 2.5}
        fill="none"
        stroke={`url(#${innerLipId})`}
        strokeWidth={3}
      />

      {brackets.map((br) => (
        <g key={br.key} transform={br.transform} opacity={theme.isDark ? 0.94 : 0.9}>
          <path d={bPath} fill={`url(#${metalId})`} stroke="rgba(15,23,42,0.48)" strokeWidth={0.7} strokeLinejoin="round" />
          <circle cx={br.rvX} cy={br.rvY} r={rvR} fill={m1} stroke="rgba(15,23,42,0.58)" strokeWidth={0.5} />
          <circle cx={br.rvX - rvR * 0.25} cy={br.rvY - rvR * 0.25} r={rvR * 0.35} fill="rgba(255,255,255,0.75)" />
          <circle cx={cOff + arm - thick * 0.65} cy={cOff + thick * 0.52} r={rvR * 0.62} fill={m1} stroke="rgba(15,23,42,0.5)" strokeWidth={0.4} />
          <circle cx={cOff + thick * 0.52} cy={cOff + arm - thick * 0.65} r={rvR * 0.62} fill={m1} stroke="rgba(15,23,42,0.5)" strokeWidth={0.4} />
        </g>
      ))}
    </svg>
  );
}

export function RecessedCellGrid({
  size,
  cellSize,
  pad,
  radius,
  theme,
}: {
  size: number;
  cellSize: number;
  pad: number;
  radius: number;
  theme: ThemeDefinition;
}) {
  const px = size * cellSize;
  const s = cellSize - pad * 2;
  const shadowColor = theme.isDark ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.14)';
  const hiColor = theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.55)';
  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) cells.push({ r, c });
  }

  return (
    <svg width={px} height={px} viewBox={`0 0 ${px} ${px}`} style={{ display: 'block', pointerEvents: 'none' }} aria-hidden="true">
      {cells.map(({ r, c }) => {
        const x = c * cellSize + pad;
        const y = r * cellSize + pad;
        const lx1 = x + radius;
        const lx2 = x + s - radius;
        return (
          <g key={`${r}-${c}`}>
            <rect
              x={x}
              y={y}
              width={s}
              height={s}
              rx={radius}
              fill={theme.board.cellSocketBg}
              stroke={theme.board.cellSocketBorder}
              strokeWidth={1}
            />
            {lx2 > lx1 && (
              <>
                <line x1={lx1} y1={y + 1.2} x2={lx2} y2={y + 1.2} stroke={shadowColor} strokeWidth={1.5} strokeLinecap="round" />
                <line x1={lx1} y1={y + s - 1} x2={lx2} y2={y + s - 1} stroke={hiColor} strokeWidth={1} strokeLinecap="round" />
              </>
            )}
            <circle
              cx={x + s / 2}
              cy={y + s / 2}
              r={Math.max(1.4, Math.min(2.2, cellSize * 0.045))}
              fill={theme.board.cellSocketDot}
              opacity={0.75}
            />
          </g>
        );
      })}
    </svg>
  );
}

function chevronPoints(wall: Wall, size = 5): string {
  const h = size * 0.65;
  switch (wall) {
    case 'top': return `${-h},${h * 0.7} 0,${-h * 0.7} ${h},${h * 0.7}`;
    case 'bottom': return `${-h},${-h * 0.7} 0,${h * 0.7} ${h},${-h * 0.7}`;
    case 'left': return `${h * 0.7},${-h} ${-h * 0.7},0 ${h * 0.7},${h}`;
    case 'right': return `${-h * 0.7},${-h} ${h * 0.7},0 ${-h * 0.7},${h}`;
  }
}

export function VaultExitGate({
  wall,
  color,
  isMatch,
  isDimmed,
  isOpen,
  isOverdrive,
  isDark,
}: {
  wall: Wall;
  color: string;
  isMatch: boolean;
  isDimmed: boolean;
  isOpen: boolean;
  isOverdrive: boolean;
  isDark: boolean;
}) {
  const isHoriz = wall === 'top' || wall === 'bottom';
  const posStyle: CSSProperties =
    wall === 'top'
      ? { top: 2, left: 22, right: 22, height: 16 }
      : wall === 'bottom'
        ? { bottom: 2, left: 22, right: 22, height: 16 }
        : wall === 'left'
          ? { left: 2, top: 22, bottom: 22, width: 16 }
          : { right: 2, top: 22, bottom: 22, width: 16 };

  const stripBg = isOverdrive
    ? 'linear-gradient(90deg, #06B6D4, #A855F7, #F43F5E, #F59E0B, #10B981)'
    : `linear-gradient(${isHoriz ? '90deg' : '180deg'}, ${color}CC, ${color}, ${color}CC)`;

  const slatBg = `repeating-linear-gradient(${isHoriz ? '90deg' : '0deg'}, rgba(255,255,255,0.22) 0 1px, transparent 1px 4px), rgba(15,23,42,0.3)`;
  const shift = isOpen ? 80 : 0;
  const pts = chevronPoints(wall, 5.2);

  return (
    <div
      data-exit-wall={wall}
      data-gate-active={isMatch ? 'true' : 'false'}
      data-gate-open={isOpen ? 'true' : 'false'}
      className={isOverdrive ? 'overdrive-rainbow' : undefined}
      style={{
        position: 'absolute',
        pointerEvents: 'none',
        borderRadius: 7,
        background: `linear-gradient(${isHoriz ? '180deg' : '90deg'}, #334155, #0F172A)`,
        border: '1px solid rgba(255,255,255,0.18)',
        boxShadow: isDark ? 'inset 0 1px 2px rgba(0,0,0,0.65)' : 'inset 0 1px 2px rgba(0,0,0,0.55)',
        opacity: isDimmed ? 0.24 : isMatch ? 1 : 0.85,
        transition: 'opacity 140ms ease',
        ...posStyle,
      }}
    >
      {/* Glow halo */}
      <div
        className={isMatch || isOpen ? 'ta-gate-energize' : undefined}
        style={{
          position: 'absolute',
          inset: -3,
          borderRadius: 9,
          boxShadow: `0 0 14px ${isOverdrive ? '#F59E0B' : color}`,
          opacity: isMatch || isOpen ? 0.95 : 0.35,
          pointerEvents: 'none',
        }}
      />

      {/* Colored energy light strip + shutters */}
      <div style={{ position: 'absolute', inset: 3, borderRadius: 99, overflow: 'hidden', background: stripBg }}>
        <div
          style={{
            position: 'absolute',
            background: slatBg,
            transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
            ...(isHoriz
              ? { left: 0, top: 0, bottom: 0, width: '50%', transform: `translateX(-${shift}%)` }
              : { left: 0, right: 0, top: 0, height: '50%', transform: `translateY(-${shift}%)` }),
          }}
        />
        <div
          style={{
            position: 'absolute',
            background: slatBg,
            transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
            ...(isHoriz
              ? { right: 0, top: 0, bottom: 0, width: '50%', transform: `translateX(${shift}%)` }
              : { left: 0, right: 0, bottom: 0, height: '50%', transform: `translateY(${shift}%)` }),
          }}
        />
      </div>

      {/* Outward flow chevrons */}
      <svg
        className="ta-gate-flow"
        width={isHoriz ? 44 : 10}
        height={isHoriz ? 10 : 44}
        viewBox={isHoriz ? '-22 -5 44 10' : '-5 -22 10 44'}
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          opacity: isMatch ? 1 : 0.5,
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        {[-12, 0, 12].map((off) => (
          <polyline
            key={off}
            transform={isHoriz ? `translate(${off} 0)` : `translate(0 ${off})`}
            points={pts}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>

      {/* End-cap rivets */}
      {[0, 1].map((idx) => (
        <span
          key={idx}
          style={{
            position: 'absolute',
            width: 5,
            height: 5,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 35%, #E2E8F0, #475569)',
            border: '0.6px solid rgba(0,0,0,0.55)',
            ...(isHoriz
              ? { top: '50%', transform: 'translateY(-50%)', [idx === 0 ? 'left' : 'right']: 4 }
              : { left: '50%', transform: 'translateX(-50%)', [idx === 0 ? 'top' : 'bottom']: 4 }),
          }}
        />
      ))}
    </div>
  );
}

export function GateFlowWave({
  wall,
  color,
  cellSize,
}: {
  wall: Wall;
  color: string;
  cellSize: number;
}) {
  const isHoriz = wall === 'top' || wall === 'bottom';
  const pts = chevronPoints(wall, 8);
  const arrowVars: CSSProperties =
    wall === 'top'
      ? ({ '--ax0': '0px', '--ay0': '4px', '--ax1': '0px', '--ay1': '-3px' } as CSSProperties)
      : wall === 'bottom'
        ? ({ '--ax0': '0px', '--ay0': '-4px', '--ax1': '0px', '--ay1': '3px' } as CSSProperties)
        : wall === 'left'
          ? ({ '--ax0': '4px', '--ay0': '0px', '--ax1': '-3px', '--ay1': '0px' } as CSSProperties)
          : ({ '--ax0': '-4px', '--ay0': '0px', '--ax1': '3px', '--ay1': '0px' } as CSSProperties);

  const arrowPos: CSSProperties =
    wall === 'top'
      ? { top: 4, left: 0, right: 0, flexDirection: 'row' }
      : wall === 'bottom'
        ? { bottom: 4, left: 0, right: 0, flexDirection: 'row' }
        : wall === 'left'
          ? { left: 4, top: 0, bottom: 0, flexDirection: 'column' }
          : { right: 4, top: 0, bottom: 0, flexDirection: 'column' };

  const bandThick = cellSize * 1.1;
  const travel = cellSize * 0.6;
  const waveStyle: CSSProperties =
    wall === 'top'
      ? ({
          top: 0, left: 0, right: 0, height: bandThick,
          background: `linear-gradient(0deg, transparent, ${color}73)`,
          '--tw0x': '0px', '--tw0y': `${travel}px`, '--tw1x': '0px', '--tw1y': '0px',
        } as CSSProperties)
      : wall === 'bottom'
        ? ({
            bottom: 0, left: 0, right: 0, height: bandThick,
            background: `linear-gradient(180deg, transparent, ${color}73)`,
            '--tw0x': '0px', '--tw0y': `${-travel}px`, '--tw1x': '0px', '--tw1y': '0px',
          } as CSSProperties)
        : wall === 'left'
          ? ({
              left: 0, top: 0, bottom: 0, width: bandThick,
              background: `linear-gradient(270deg, transparent, ${color}73)`,
              '--tw0x': `${travel}px`, '--tw0y': '0px', '--tw1x': '0px', '--tw1y': '0px',
            } as CSSProperties)
          : ({
              right: 0, top: 0, bottom: 0, width: bandThick,
              background: `linear-gradient(90deg, transparent, ${color}73)`,
              '--tw0x': `${-travel}px`, '--tw0y': '0px', '--tw1x': '0px', '--tw1y': '0px',
            } as CSSProperties);

  const crestStyle: CSSProperties =
    wall === 'top'
      ? { top: 0, left: 0, right: 0, height: 2.5, background: `linear-gradient(90deg, transparent, #FFFFFF, ${color}, #FFFFFF, transparent)` }
      : wall === 'bottom'
        ? { bottom: 0, left: 0, right: 0, height: 2.5, background: `linear-gradient(90deg, transparent, #FFFFFF, ${color}, #FFFFFF, transparent)` }
        : wall === 'left'
          ? { left: 0, top: 0, bottom: 0, width: 2.5, background: `linear-gradient(180deg, transparent, #FFFFFF, ${color}, #FFFFFF, transparent)` }
          : { right: 0, top: 0, bottom: 0, width: 2.5, background: `linear-gradient(180deg, transparent, #FFFFFF, ${color}, #FFFFFF, transparent)` };

  return (
    <>
      <div
        className="ta-wave-flow"
        style={{ position: 'absolute', pointerEvents: 'none', zIndex: 17, ...waveStyle }}
      >
        <div style={{ position: 'absolute', ...crestStyle, opacity: 0.9 }} />
      </div>
      <div
        className="gate-arrow-flow"
        style={{
          position: 'absolute',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-evenly',
          pointerEvents: 'none',
          zIndex: 18,
          ...arrowPos,
          ...arrowVars,
        }}
      >
        {[0, 1, 2].map((i) => (
          <svg
            key={i}
            width={isHoriz ? 16 : 12}
            height={isHoriz ? 12 : 16}
            viewBox="-8 -8 16 16"
            aria-hidden="true"
          >
            <polyline points={pts} fill="none" stroke="rgba(15,23,42,0.72)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={pts} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ))}
      </div>
    </>
  );
}

export function GateLightStrip({
  wall,
  color,
  active,
  flow,
  locked,
}: {
  wall: Wall;
  color: string;
  active: boolean;
  flow: boolean;
  locked: boolean;
}) {
  const isHoriz = wall === 'top' || wall === 'bottom';
  const stripColor = locked ? '#EF4444' : color;
  const inwardWall: Wall =
    wall === 'top' ? 'bottom' : wall === 'bottom' ? 'top' : wall === 'left' ? 'right' : 'left';
  const pts = chevronPoints(inwardWall, 3.8);

  const posStyle: CSSProperties =
    wall === 'top'
      ? { bottom: 3, left: 8, right: 8, height: 7 }
      : wall === 'bottom'
        ? { top: 3, left: 8, right: 8, height: 7 }
        : wall === 'left'
          ? { right: 3, top: 8, bottom: 8, width: 7 }
          : { left: 3, top: 8, bottom: 8, width: 7 };

  return (
    <div
      style={{
        position: 'absolute',
        borderRadius: 99,
        background: `linear-gradient(${isHoriz ? '90deg' : '180deg'}, ${stripColor}CC, ${stripColor}, ${stripColor}CC)`,
        border: '0.75px solid rgba(15,23,42,0.28)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        ...posStyle,
      }}
    >
      <div
        className={active ? 'ta-gate-energize' : undefined}
        style={{
          position: 'absolute',
          inset: -2,
          borderRadius: 99,
          boxShadow: `0 0 ${active ? 18 : 10}px ${stripColor}${active ? ', 0 0 6px rgba(255,255,255,0.65)' : ''}`,
          opacity: active ? 1 : 0.48,
          transition: 'opacity 140ms ease, box-shadow 140ms ease',
          pointerEvents: 'none',
        }}
      />
      {/* Luminous laser filament core strip */}
      <div
        style={{
          position: 'absolute',
          borderRadius: 99,
          backgroundColor: 'rgba(255,255,255,0.55)',
          opacity: active ? 0.92 : 0.38,
          transition: 'opacity 140ms ease',
          pointerEvents: 'none',
          ...(isHoriz
            ? { left: 6, right: 6, height: 1.5, top: '50%', transform: 'translateY(-50%)' }
            : { top: 6, bottom: 6, width: 1.5, left: '50%', transform: 'translateX(-50%)' }),
        }}
      />
      {flow && (
        <svg
          className="ta-gate-flow"
          width={isHoriz ? 30 : 7}
          height={isHoriz ? 7 : 30}
          viewBox={isHoriz ? '-15 -3.5 30 7' : '-3.5 -15 7 30'}
          style={{ position: 'relative', pointerEvents: 'none' }}
          aria-hidden="true"
        >
          {[-8.5, 0, 8.5].map((off) => (
            <polyline
              key={off}
              transform={isHoriz ? `translate(${off} 0)` : `translate(0 ${off})`}
              points={pts}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </svg>
      )}
    </div>
  );
}
