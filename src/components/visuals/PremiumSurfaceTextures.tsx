import type { ThemeSurfaceStyle } from '../../core/ThemeConfig';

interface PremiumSurfaceTexturesProps {
  surfaceStyle: ThemeSurfaceStyle;
  width: number;
  height: number;
  radius: number;
}

/**
 * Etched SVG vault-frame surface textures for the 6 new premium themes.
 * Rendered inside BoardSurfaceTexture's clipPath.
 */
export function PremiumSurfaceTextures({
  surfaceStyle,
  width,
  height,
  radius,
}: PremiumSurfaceTexturesProps) {
  if (surfaceStyle === 'obsidian-gold') {
    return (
      <g opacity={0.28}>
        {Array.from({ length: 20 }).map((_, i) => (
          <line
            key={i}
            x1={0}
            y1={i * 18 + 6}
            x2={width}
            y2={i * 18 + 6}
            stroke={i % 2 === 0 ? 'rgba(226,186,99,0.22)' : 'rgba(0,0,0,0.4)'}
            strokeWidth={0.7}
          />
        ))}
        <rect
          x={4}
          y={4}
          width={width - 8}
          height={height - 8}
          rx={Math.max(4, radius - 4)}
          fill="none"
          stroke="#E2BA63"
          strokeWidth={1.1}
          opacity={0.72}
        />
      </g>
    );
  }

  if (surfaceStyle === 'aurora') {
    return (
      <g opacity={0.26} fill="none">
        <path
          d={`M -10 ${height * 0.25} Q ${width * 0.35} ${height * 0.08} ${width * 0.65} ${height * 0.28} T ${width + 10} ${height * 0.16}`}
          stroke="#34D399"
          strokeWidth={1.6}
        />
        <path
          d={`M -10 ${height * 0.78} Q ${width * 0.35} ${height * 0.62} ${width * 0.68} ${height * 0.82} T ${width + 10} ${height * 0.7}`}
          stroke="#A78BFA"
          strokeWidth={1.4}
        />
      </g>
    );
  }

  if (surfaceStyle === 'glacier') {
    return (
      <g opacity={0.24}>
        <polygon points={`0,0 ${width * 0.44},0 0,${height * 0.44}`} fill="#7DD3FC" />
        <polygon points={`${width},${height} ${width * 0.56},${height} ${width},${height * 0.56}`} fill="#38BDF8" />
        <line x1={0} y1={height * 0.2} x2={width * 0.2} y2={0} stroke="#FFFFFF" strokeWidth={1.4} />
        <line x1={width * 0.8} y1={height} x2={width} y2={height * 0.8} stroke="#FFFFFF" strokeWidth={1.4} />
      </g>
    );
  }

  if (surfaceStyle === 'sahara') {
    return (
      <g opacity={0.24} fill="none" stroke="#FDBA74">
        {Array.from({ length: 7 }).map((_, i) => (
          <path
            key={i}
            d={`M -8,${i * 54 + 14} Q ${width * 0.48},${i * 54 + (i % 2 === 0 ? 30 : 2)} ${width + 8},${i * 54 + 16}`}
            strokeWidth={1.05}
          />
        ))}
      </g>
    );
  }

  if (surfaceStyle === 'abyssal-coral') {
    return (
      <g opacity={0.24} fill="none">
        {Array.from({ length: 7 }).map((_, i) => (
          <path
            key={i}
            d={`M -8,${i * 52 + 18} Q ${width * 0.3},${i * 52 + 6} ${width * 0.6},${i * 52 + 22} T ${width + 8},${i * 52 + 16}`}
            stroke={i % 2 === 0 ? '#2DD4BF' : '#FF7A6B'}
            strokeWidth={1.1}
          />
        ))}
      </g>
    );
  }

  if (surfaceStyle === 'studio') {
    return (
      <g opacity={0.18} fill="none" stroke="#18181B">
        <line x1={16} y1={4} x2={16} y2={height - 4} strokeWidth={0.5} strokeDasharray="3 5" />
        <line x1={width - 16} y1={4} x2={width - 16} y2={height - 4} strokeWidth={0.5} strokeDasharray="3 5" />
        <rect x={4} y={4} width={width - 8} height={height - 8} rx={Math.max(4, radius - 4)} strokeWidth={0.8} />
      </g>
    );
  }

  return null;
}
