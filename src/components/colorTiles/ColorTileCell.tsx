// BLOCK IN JAM — 2.5D ceramic/enamel color tile cells with fused seam glints
import type { TileColorId } from '../../core/colorTiles/colorTilesTypes';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { CeramicSymbol, ObstacleArt } from '../art/CeramicTileArt';

interface TileVisualSpec {
  face: string;
  mid: string;
  gradEnd: string;
  lip: string;
  border: string;
  glow: string;
  symbolColor: string;
}

export const TILE_VISUALS: Record<TileColorId, TileVisualSpec> = {
  1: {
    face: '#FCD34D',
    mid: '#F8BA2C',
    gradEnd: '#F59E0B',
    lip: '#B45309',
    border: '#FFFBEB',
    glow: 'rgba(245, 158, 11, 0.55)',
    symbolColor: '#FFFFFF',
  },
  2: {
    face: '#FB7185',
    mid: '#EE4767',
    gradEnd: '#E11D48',
    lip: '#9F1239',
    border: '#FFF1F2',
    glow: 'rgba(225, 29, 72, 0.52)',
    symbolColor: '#FFFFFF',
  },
  3: {
    face: '#60A5FA',
    mid: '#4284F2',
    gradEnd: '#2563EB',
    lip: '#1E40AF',
    border: '#EFF6FF',
    glow: 'rgba(37, 99, 235, 0.52)',
    symbolColor: '#FFFFFF',
  },
  4: {
    face: '#FB923C',
    mid: '#F27524',
    gradEnd: '#EA580C',
    lip: '#9A3412',
    border: '#FFF7ED',
    glow: 'rgba(234, 88, 12, 0.52)',
    symbolColor: '#FFFFFF',
  },
  5: {
    face: '#34D399',
    mid: '#1DB481',
    gradEnd: '#059669',
    lip: '#065F46',
    border: '#ECFDF5',
    glow: 'rgba(5, 150, 105, 0.52)',
    symbolColor: '#FFFFFF',
  },
  6: {
    face: '#C084FC',
    mid: '#9E5FF5',
    gradEnd: '#7C3AED',
    lip: '#5B21B6',
    border: '#FAF5FF',
    glow: 'rgba(124, 58, 237, 0.52)',
    symbolColor: '#FFFFFF',
  },
};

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
  locked = false,
}: {
  color: TileColorId;
  size: number;
  links?: TileLinkFlags;
  locked?: boolean;
}) {
  const v = TILE_VISUALS[color];
  const radius = Math.max(8, Math.round(size * 0.22));
  const flatR = 0;
  const lipH = Math.max(3, Math.round(size * 0.085));
  const iconPx = Math.round(size * 0.62);
  const up = links?.up ?? false;
  const down = links?.down ?? false;
  const left = links?.left ?? false;
  const right = links?.right ?? false;
  const bCol = `${v.border}AA`;
  const isConnected = up || down || left || right;
  const bgGradient = isConnected
    ? `linear-gradient(180deg, ${v.mid}, ${v.mid})`
    : `radial-gradient(120% 90% at 28% 16%, rgba(255,255,255,0.52), rgba(255,255,255,0) 44%), linear-gradient(165deg, ${v.face}, ${v.gradEnd})`;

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
        background: bgGradient,
        borderStyle: 'solid',
        borderColor: bCol,
        borderTopWidth: up ? 0 : 1.5,
        borderBottomWidth: down ? 0 : 1.5,
        borderLeftWidth: left ? 0 : 1.5,
        borderRightWidth: right ? 0 : 1.5,
        boxShadow: down
          ? 'inset 0 1px 0 rgba(255,255,255,0.18)'
          : `0 ${lipH}px 0 ${v.lip}, 0 ${lipH + 3}px 6px rgba(0,0,0,0.22), inset 0 2px 0 rgba(255,255,255,${up ? 0.14 : 0.56}), inset 0 -2px 0 rgba(0,0,0,0.12)`,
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
            background: 'linear-gradient(180deg, rgba(255,255,255,0.48), rgba(255,255,255,0))',
            pointerEvents: 'none',
          }}
        />
      )}
      {!up && !left && (
        <div
          style={{
            position: 'absolute',
            left: 5,
            top: 4,
            width: Math.max(8, size * 0.28),
            height: Math.max(4, size * 0.12),
            borderRadius: 99,
            transform: 'rotate(-16deg)',
            background: 'linear-gradient(180deg, rgba(255,255,255,0.68), rgba(255,255,255,0))',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Single subtle fused-seam glint on right/down shared edges (avoids double-stacking) */}
      {down && (
        <div
          className="ta-seam-glint"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 1.5,
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.85), transparent)',
            pointerEvents: 'none',
          }}
        />
      )}
      {right && (
        <div
          className="ta-seam-glint"
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 1.5,
            background: 'linear-gradient(180deg, transparent, rgba(255,255,255,0.85), transparent)',
            pointerEvents: 'none',
          }}
        />
      )}

      <CeramicSymbol color={color} size={iconPx} />

      {locked && (
        <div
          data-ct-locked-tile="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            border: '2px solid rgba(15,23,42,0.55)',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.45)',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: 2,
              right: 2,
              width: Math.max(13, Math.round(size * 0.34)),
              height: Math.max(13, Math.round(size * 0.34)),
              borderRadius: 5,
              backgroundColor: 'rgba(15,23,42,0.82)',
              border: '1px solid rgba(255,255,255,0.72)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: Math.max(8, Math.round(size * 0.2)),
              lineHeight: 1,
              color: '#FDE68A',
            }}
          >
            🔒
          </span>
        </div>
      )}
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
  return (
    <div
      data-ct-obstacle="true"
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ObstacleArt size={size} theme={theme} />
    </div>
  );
}
