import type { TileColorId } from '../../core/colorTiles/colorTilesTypes';
import type { ThemeDefinition } from '../../core/ThemeConfig';

interface TileVisualSpec {
  face: string;
  gradEnd: string;
  lip: string;
  border: string;
  glow: string;
  symbolColor: string;
}

export const TILE_VISUALS: Record<TileColorId, TileVisualSpec> = {
  1: {
    face: '#FCD34D',
    gradEnd: '#F59E0B',
    lip: '#B45309',
    border: '#FFFBEB',
    glow: 'rgba(245, 158, 11, 0.55)',
    symbolColor: '#FFFFFF',
  },
  2: {
    face: '#FB7185',
    gradEnd: '#E11D48',
    lip: '#9F1239',
    border: '#FFF1F2',
    glow: 'rgba(225, 29, 72, 0.52)',
    symbolColor: '#FFFFFF',
  },
  3: {
    face: '#60A5FA',
    gradEnd: '#2563EB',
    lip: '#1E40AF',
    border: '#EFF6FF',
    glow: 'rgba(37, 99, 235, 0.52)',
    symbolColor: '#FFFFFF',
  },
  4: {
    face: '#FB923C',
    gradEnd: '#EA580C',
    lip: '#9A3412',
    border: '#FFF7ED',
    glow: 'rgba(234, 88, 12, 0.52)',
    symbolColor: '#FFFFFF',
  },
  5: {
    face: '#34D399',
    gradEnd: '#059669',
    lip: '#065F46',
    border: '#ECFDF5',
    glow: 'rgba(5, 150, 105, 0.52)',
    symbolColor: '#FFFFFF',
  },
  6: {
    face: '#C084FC',
    gradEnd: '#7C3AED',
    lip: '#5B21B6',
    border: '#FAF5FF',
    glow: 'rgba(124, 58, 237, 0.52)',
    symbolColor: '#FFFFFF',
  },
};

function renderSymbol(color: TileColorId, fill: string) {
  switch (color) {
    case 1:
      // Yellow: Filled Square
      return <rect x="11" y="11" width="14" height="14" rx="2.5" fill={fill} />;
    case 2:
      // Red: Hollow Ring
      return <circle cx="18" cy="18" r="8" fill="none" stroke={fill} strokeWidth="3.4" />;
    case 3:
      // Blue: Filled Circle
      return <circle cx="18" cy="18" r="8.2" fill={fill} />;
    case 4:
      // Orange: Geometric Hourglass SVG
      return (
        <g fill={fill}>
          <polygon points="10.5,9.5 25.5,9.5 18,18" />
          <polygon points="18,18 25.5,26.5 10.5,26.5" />
          <rect x="9.5" y="8" width="17" height="2.4" rx="1.2" />
          <rect x="9.5" y="25.6" width="17" height="2.4" rx="1.2" />
        </g>
      );
    case 5:
      // Green: Filled Diamond
      return <polygon points="18,8.5 27,18 18,27.5 9,18" fill={fill} />;
    case 6:
      // Purple: Filled Triangle
      return <polygon points="18,8.5 27.5,25.5 8.5,25.5" fill={fill} />;
  }
}

export interface TileLinkFlags {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export function ColorTileGlyph({
  color,
  size,
  links,
}: {
  color: TileColorId;
  size: number;
  links?: TileLinkFlags;
}) {
  const v = TILE_VISUALS[color];
  const radius = Math.max(8, Math.round(size * 0.22));
  const flatR = 3;
  const lipH = Math.max(3, Math.round(size * 0.085));
  const iconPx = Math.round(size * 0.62);
  const up = links?.up ?? false;
  const down = links?.down ?? false;
  const left = links?.left ?? false;
  const right = links?.right ?? false;
  const bCol = `${v.border}AA`;

  return (
    <div
      data-ct-color={color}
      style={{
        width: '100%',
        height: '100%',
        borderTopLeftRadius: up || left ? flatR : radius,
        borderTopRightRadius: up || right ? flatR : radius,
        borderBottomLeftRadius: down || left ? flatR : radius,
        borderBottomRightRadius: down || right ? flatR : radius,
        background: `linear-gradient(165deg, ${v.face}, ${v.gradEnd})`,
        borderStyle: 'solid',
        borderColor: bCol,
        borderTopWidth: up ? 0 : 1.5,
        borderBottomWidth: down ? 0 : 1.5,
        borderLeftWidth: left ? 0 : 1.5,
        borderRightWidth: right ? 0 : 1.5,
        boxShadow: down
          ? '0 4px 10px rgba(0,0,0,0.16), inset 0 1px 0 rgba(255,255,255,0.22)'
          : `0 ${lipH}px 0 ${v.lip}, 0 6px 12px rgba(0,0,0,0.22), inset 0 2px 0 rgba(255,255,255,${up ? 0.18 : 0.52})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {!up && (
        <div
          style={{
            position: 'absolute',
            left: left ? 0 : '10%',
            right: right ? 0 : '10%',
            top: 2,
            height: '22%',
            borderRadius: 99,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.45), rgba(255,255,255,0))',
            pointerEvents: 'none',
          }}
        />
      )}
      <svg
        width={iconPx}
        height={iconPx}
        viewBox="0 0 36 36"
        style={{
          filter: 'drop-shadow(0 1.5px 2px rgba(0,0,0,0.24))',
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        {renderSymbol(color, v.symbolColor)}
      </svg>
    </div>
  );
}

export function ObstacleTileCell({
  size,
  theme,
}: {
  size: number;
  theme: ThemeDefinition;
}) {
  const radius = Math.max(7, Math.round(size * 0.2));
  const lipH = Math.max(3, Math.round(size * 0.08));
  return (
    <div
      data-ct-obstacle="true"
      style={{
        width: '100%',
        height: '100%',
        borderRadius: radius,
        background: theme.isDark
          ? 'linear-gradient(160deg, #475569, #1E293B)'
          : 'linear-gradient(160deg, #78716C, #57534E)',
        border: `1.5px solid ${theme.isDark ? '#64748B' : '#A8A29E'}`,
        boxShadow: `0 ${lipH}px 0 ${theme.isDark ? '#0F172A' : '#44403C'}, inset 0 2px 0 rgba(255,255,255,0.2)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: '46%',
          height: '46%',
          borderRadius: 5,
          backgroundColor: theme.isDark ? 'rgba(15,23,42,0.45)' : 'rgba(28,25,23,0.28)',
          border: '1px solid rgba(255,255,255,0.16)',
        }}
      />
    </div>
  );
}
