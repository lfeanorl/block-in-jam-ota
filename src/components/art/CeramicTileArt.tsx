// BLOCK IN JAM — Enamel/ceramic embossed symbols, themed obstacles & clear bursts
import { useId } from 'react';
import type { TileColorId } from '../../core/colorTiles/colorTilesTypes';
import type { ThemeDefinition } from '../../core/ThemeConfig';

const SYMBOL_LIP: Record<TileColorId, string> = {
  1: '#B45309',
  2: '#9F1239',
  3: '#1E40AF',
  4: '#9A3412',
  5: '#065F46',
  6: '#5B21B6',
};

const SYMBOL_FACE: Record<TileColorId, { face: string; gradEnd: string }> = {
  1: { face: '#FCD34D', gradEnd: '#F59E0B' },
  2: { face: '#FB7185', gradEnd: '#E11D48' },
  3: { face: '#60A5FA', gradEnd: '#2563EB' },
  4: { face: '#FB923C', gradEnd: '#EA580C' },
  5: { face: '#34D399', gradEnd: '#059669' },
  6: { face: '#C084FC', gradEnd: '#7C3AED' },
};

function SymbolShape({ color, fill, isStroke = false }: { color: TileColorId; fill: string; isStroke?: boolean }) {
  const sf = isStroke ? 'none' : fill;
  switch (color) {
    case 1:
      return <rect x="11" y="11" width="14" height="14" rx="3" fill={sf} stroke={fill} strokeWidth="1.2" strokeLinejoin="round" />;
    case 2:
      return (
        <g fill="none" stroke={fill} strokeLinecap="round">
          <circle cx="18" cy="18" r="8.2" strokeWidth="3.6" />
          {!isStroke && <circle cx="18" cy="18" r="6.8" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />}
        </g>
      );
    case 3:
      return <circle cx="18" cy="18" r="8.2" fill={sf} stroke={fill} strokeWidth="1.2" />;
    case 4:
      return (
        <g fill={sf} stroke={fill} strokeWidth="1.1" strokeLinejoin="round">
          <polygon points="10.8,10.2 25.2,10.2 18,17.8" />
          <polygon points="18,18.2 25.2,25.8 10.8,25.8" />
          <rect x="9.5" y="8" width="17" height="2.4" rx="1.2" />
          <rect x="9.5" y="25.6" width="17" height="2.4" rx="1.2" />
          {!isStroke && <polygon points="18,19.4 22.6,24.8 13.4,24.8" fill="rgba(255,255,255,0.35)" stroke="none" />}
        </g>
      );
    case 5:
      return <polygon points="18,8.8 26.8,18 18,27.2 9.2,18" fill={sf} stroke={fill} strokeWidth="1.2" strokeLinejoin="round" />;
    case 6:
      return <polygon points="18,8.8 27.2,25.2 8.8,25.2" fill={sf} stroke={fill} strokeWidth="1.2" strokeLinejoin="round" />;
  }
}

export function CeramicSymbol({ color, size }: { color: TileColorId; size: number }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `ta-cs-g-${uid}`;
  const clipId = `ta-cs-c-${uid}`;

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" style={{ pointerEvents: 'none', display: 'block' }} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="36" height="18" />
        </clipPath>
      </defs>

      {/* Subtle upper engraved bevel trace */}
      <g transform="translate(0 -0.9)" opacity={0.34}>
        <SymbolShape color={color} fill={SYMBOL_LIP[color]} />
      </g>
      {/* Engraved lip shadow pass */}
      <g transform="translate(0 1.6)" opacity={0.72}>
        <SymbolShape color={color} fill={SYMBOL_LIP[color]} />
      </g>
      {/* Main ceramic ivory face */}
      <SymbolShape color={color} fill={`url(#${gradId})`} />
      {/* Upper-half enamel sheen */}
      <g clipPath={`url(#${clipId})`} opacity={0.62}>
        {color === 2 ? (
          <path d="M 10.6 18 A 7.4 7.4 0 0 1 25.4 18" fill="none" stroke="#FFFFFF" strokeWidth={1.7} strokeLinecap="round" />
        ) : (
          <SymbolShape color={color} fill="#FFFFFF" />
        )}
      </g>
    </svg>
  );
}

type ObstacleKind = 'moss' | 'crystal' | 'obsidian';

function getObstacleKind(surfaceStyle: ThemeDefinition['surfaceStyle']): ObstacleKind {
  if (
    surfaceStyle === 'wood' ||
    surfaceStyle === 'bamboo' ||
    surfaceStyle === 'sakura' ||
    surfaceStyle === 'stone' ||
    surfaceStyle === 'sahara' ||
    surfaceStyle === 'mirage'
  ) {
    return 'moss';
  }
  if (
    surfaceStyle === 'glacier' ||
    surfaceStyle === 'prism' ||
    surfaceStyle === 'aurora' ||
    surfaceStyle === 'christmas' ||
    surfaceStyle === 'ocean' ||
    surfaceStyle === 'abyssal-coral'
  ) {
    return 'crystal';
  }
  return 'obsidian';
}

export function ObstacleArt({ size, theme }: { size: number; theme: ThemeDefinition }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const kind = getObstacleKind(theme.surfaceStyle);
  const bgId = `ta-ob-bg-${uid}`;
  const mossId = `ta-ob-ms-${uid}`;
  const isGold = theme.surfaceStyle === 'obsidian-gold';
  const rivetFill = isGold ? '#F59E0B' : '#94A3B8';

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ display: 'block', pointerEvents: 'none' }} aria-hidden="true">
      <defs>
        {kind === 'moss' && (
          <>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A8A29E" />
              <stop offset="55%" stopColor="#78716C" />
              <stop offset="100%" stopColor="#44403C" />
            </linearGradient>
            <radialGradient id={mossId} cx="40%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#86EFAC" />
              <stop offset="100%" stopColor="#15803D" />
            </radialGradient>
          </>
        )}
        {kind === 'crystal' && (
          <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="52%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#312E81" />
          </linearGradient>
        )}
        {kind === 'obsidian' && (
          <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E1B2E" />
            <stop offset="100%" stopColor="#05050A" />
          </linearGradient>
        )}
      </defs>

      <rect
        x="2"
        y="2"
        width="96"
        height="96"
        rx="20"
        fill={`url(#${bgId})`}
        stroke={kind === 'crystal' ? 'rgba(255,255,255,0.62)' : kind === 'moss' ? '#57534E' : isGold ? 'rgba(245,158,11,0.55)' : 'rgba(148,163,184,0.35)'}
        strokeWidth="2.5"
      />

      {kind === 'moss' && (
        <g>
          <polyline points="22,68 42,56 54,66 78,44" fill="none" stroke="rgba(28,25,23,0.42)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="56,34 66,46 80,48" fill="none" stroke="rgba(28,25,23,0.32)" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="26" cy="18" rx="18" ry="10" fill={`url(#${mossId})`} />
          <ellipse cx="52" cy="14" rx="16" ry="9" fill={`url(#${mossId})`} />
          <ellipse cx="74" cy="22" rx="13" ry="8" fill={`url(#${mossId})`} />
        </g>
      )}

      {kind === 'crystal' && (
        <g>
          <polygon points="50,8 88,28 50,48 12,28" fill="rgba(255,255,255,0.34)" />
          <polygon points="12,28 50,48 28,90 8,66" fill="rgba(255,255,255,0.14)" />
          <polygon points="88,28 92,66 72,90 50,48" fill="rgba(15,23,42,0.22)" />
          <polygon points="50,48 72,90 28,90" fill="rgba(255,255,255,0.18)" />
          <polygon points="50,8 88,28 50,48" fill="rgba(255,255,255,0.45)" opacity="0.5" />
          <polyline points="12,28 50,48 88,28" fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="1.8" />
          <line x1="50" y1="48" x2="50" y2="90" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
        </g>
      )}

      {kind === 'obsidian' && (
        <g>
          <polygon points="12,8 52,8 18,92 6,92" fill="rgba(167,139,250,0.18)" />
          <polygon points="62,8 78,8 42,92 30,92" fill="rgba(167,139,250,0.09)" />
          {[
            [18, 18],
            [82, 18],
            [18, 82],
            [82, 82],
          ].map(([rx, ry], i) => (
            <g key={i}>
              <circle cx={rx} cy={ry} r="5.5" fill={rivetFill} stroke="#05050A" strokeWidth="1.4" />
              <circle cx={rx - 1.6} cy={ry - 1.6} r="1.8" fill="rgba(255,255,255,0.6)" />
            </g>
          ))}
        </g>
      )}

      {/* Top bevel highlight and bottom lip */}
      <line x1="20" y1="6" x2="80" y2="6" stroke="rgba(255,255,255,0.34)" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="20" y1="93" x2="80" y2="93" stroke="rgba(0,0,0,0.38)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function TileClearBurst({
  col,
  row,
  cellSize,
  color,
  showPlusOne = true,
}: {
  col: number;
  row: number;
  cellSize: number;
  color: TileColorId;
  showPlusOne?: boolean;
}) {
  const cx = (col + 0.5) * cellSize;
  const cy = (row + 0.5) * cellSize;
  const v = SYMBOL_FACE[color];
  const radius = cellSize * 0.75;

  return (
    <>
      <div
        className="ta-clear-flash"
        style={{
          position: 'absolute',
          left: cx,
          top: cy,
          width: cellSize * 0.95,
          height: cellSize * 0.95,
          borderRadius: '50%',
          background: `radial-gradient(circle, #FFFFFF 0%, ${v.face} 48%, transparent 78%)`,
          pointerEvents: 'none',
          zIndex: 26,
        }}
      />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ang = (Math.PI / 3) * i;
        const sx = Math.cos(ang) * radius;
        const sy = Math.sin(ang) * radius;
        const sz = i % 2 === 0 ? 10 : 8;
        return (
          <svg
            key={i}
            className="ta-spark-fly"
            width={sz}
            height={sz}
            viewBox="-10 -10 20 20"
            style={{
              position: 'absolute',
              left: cx,
              top: cy,
              pointerEvents: 'none',
              zIndex: 26,
              ['--sx' as string]: `${sx.toFixed(1)}px`,
              ['--sy' as string]: `${sy.toFixed(1)}px`,
            }}
            aria-hidden="true"
          >
            <path
              d="M 0 -9 L 2.2 -2.2 L 9 0 L 2.2 2.2 L 0 9 L -2.2 2.2 L -9 0 L -2.2 -2.2 Z"
              fill={v.face}
              stroke="#FFFFFF"
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
      {showPlusOne && <TileClearPlusOne cx={cx} cy={cy - 6} color={color} />}
    </>
  );
}

export function TileClearPlusOne({
  cx,
  cy,
  color,
}: {
  cx: number;
  cy: number;
  color: TileColorId;
}) {
  const v = SYMBOL_FACE[color];
  return (
    <div
      className="ta-plus-one"
      style={{
        position: 'absolute',
        left: cx,
        top: cy,
        padding: '1.5px 7px',
        borderRadius: 999,
        backgroundColor: v.gradEnd,
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: 900,
        lineHeight: 1.25,
        border: '1.5px solid rgba(255,255,255,0.8)',
        pointerEvents: 'none',
        zIndex: 34,
        whiteSpace: 'nowrap',
      }}
    >
      +1
    </div>
  );
}
