import type { ThemeSurfaceStyle } from '../../core/ThemeConfig';
import { PremiumSurfaceTextures } from './PremiumSurfaceTextures';

interface BoardSurfaceTextureProps {
  surfaceStyle: ThemeSurfaceStyle;
  width: number;
  height: number;
  radius: number;
  isDark: boolean;
}

/**
 * Subtle bespoke SVG surface texture etched onto the vault frame for all 12 themes.
 * Strictly pointer-events: none and clipped to the outer frame radius.
 */
export function BoardSurfaceTexture({
  surfaceStyle,
  width,
  height,
  radius,
  isDark,
}: BoardSurfaceTextureProps) {
  const clipId = `bst-clip-${surfaceStyle}-${Math.round(width)}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        borderRadius: radius,
        overflow: 'hidden',
      }}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={0} width={width} height={height} rx={radius} ry={radius} />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {surfaceStyle === 'stone' && (
          <g opacity={0.18}>
            {Array.from({ length: 18 }).map((_, i) => (
              <circle
                key={i}
                cx={((i * 73) % width) + 6}
                cy={((i * 47) % height) + 6}
                r={i % 3 === 0 ? 1.5 : 0.9}
                fill="#4B463C"
              />
            ))}
            {Array.from({ length: 6 }).map((_, i) => (
              <path
                key={`st-${i}`}
                d={`M0,${i * 58 + 20} Q${width * 0.5},${i * 58 + (i % 2 === 0 ? 28 : 12)} ${width},${i * 58 + 22}`}
                fill="none"
                stroke="#8D877A"
                strokeWidth={0.8}
              />
            ))}
          </g>
        )}

        {surfaceStyle === 'prism' && (
          <g opacity={0.18}>
            <polygon points={`0,0 ${width * 0.52},0 0,${height * 0.52}`} fill="#38BDF8" />
            <polygon points={`${width},${height} ${width * 0.48},${height} ${width},${height * 0.48}`} fill="#06B6D4" />
            <line x1={0} y1={height * 0.25} x2={width * 0.25} y2={0} stroke="#67E8F9" strokeWidth={1.1} />
            <line x1={width * 0.75} y1={height} x2={width} y2={height * 0.75} stroke="#67E8F9" strokeWidth={1.1} />
          </g>
        )}

        {surfaceStyle === 'wood' && (
          <g opacity={0.24}>
            {Array.from({ length: 15 }).map((_, i) => (
              <path
                key={i}
                d={`M0,${i * 25 + 7} Q${width * 0.38},${i * 25 + (i % 2 === 0 ? 13 : 3)} ${width},${i * 25 + 9}`}
                fill="none"
                stroke="#2C1E14"
                strokeWidth={1.25}
              />
            ))}
            <rect
              x={3.5}
              y={3.5}
              width={width - 7}
              height={height - 7}
              rx={Math.max(4, radius - 3)}
              fill="none"
              stroke="#E5BF5D"
              strokeWidth={1}
              opacity={0.55}
            />
          </g>
        )}

        {surfaceStyle === 'obsidian' && (
          <g opacity={0.2}>
            {Array.from({ length: 24 }).map((_, i) => (
              <line
                key={i}
                x1={0}
                y1={i * 16 + 4}
                x2={width}
                y2={i * 16 + 4}
                stroke={i % 2 === 0 ? '#FFFFFF' : '#000000'}
                strokeWidth={0.65}
              />
            ))}
            <path d="M 14 2 L 2 14 M 346 2 L 358 14" stroke="#FF6B2B" strokeWidth={1.4} opacity={0.6} />
          </g>
        )}

        {surfaceStyle === 'matrix' && (
          <g opacity={0.22} stroke="#00FF66" strokeWidth={1} fill="none">
            <path d={`M 16 4 H 56 L 64 12 H 110`} />
            <path d={`M ${width - 16} ${height - 4} H ${width - 62} L ${width - 70} ${height - 12}`} />
            <path d={`M 4 42 V 92 L 10 98`} />
            <path d={`M ${width - 4} ${height - 42} V ${height - 92}`} />
            <circle cx={110} cy={12} r={2} fill="#00FF66" />
            <circle cx={width - 70} cy={height - 12} r={2} fill="#00FF66" />
          </g>
        )}

        {surfaceStyle === 'christmas' && (
          <g opacity={0.34}>
            <rect
              x={3.5}
              y={3.5}
              width={width - 7}
              height={height - 7}
              rx={Math.max(4, radius - 3)}
              fill="none"
              stroke="#FEF08A"
              strokeWidth={1}
              strokeDasharray="6 4"
            />
            {[
              [14, 14],
              [width - 14, 14],
              [14, height - 14],
              [width - 14, height - 14],
            ].map(([sx, sy], i) => (
              <path
                key={i}
                d={`M ${sx} ${sy - 4} L ${sx} ${sy + 4} M ${sx - 4} ${sy} L ${sx + 4} ${sy}`}
                stroke="#FEF08A"
                strokeWidth={1.1}
              />
            ))}
          </g>
        )}

        {surfaceStyle === 'sakura' && (
          <g opacity={0.22}>
            {Array.from({ length: 10 }).map((_, i) => (
              <path
                key={i}
                d={`M ${((i * 53) % width) - 10},${(i * 41) % height} q 22,-8 44,4`}
                fill="none"
                stroke="#EC4899"
                strokeWidth={0.9}
              />
            ))}
          </g>
        )}

        {surfaceStyle === 'cyber' && (
          <g opacity={0.26}>
            {Array.from({ length: 22 }).map((_, i) => (
              <line
                key={i}
                x1={0}
                y1={i * 17}
                x2={width}
                y2={i * 17}
                stroke="#00F0FF"
                strokeWidth={0.55}
              />
            ))}
            <path d="M 3 22 V 3 H 22" fill="none" stroke="#00F0FF" strokeWidth={1.8} />
            <path d={`M ${width - 3} 22 V 3 H ${width - 22}`} fill="none" stroke="#FF2E93" strokeWidth={1.8} />
            <path d={`M 3 ${height - 22} V ${height - 3} H 22`} fill="none" stroke="#FF2E93" strokeWidth={1.8} />
            <path d={`M ${width - 3} ${height - 22} V ${height - 3} H ${width - 22}`} fill="none" stroke="#00F0FF" strokeWidth={1.8} />
          </g>
        )}

        {surfaceStyle === 'ocean' && (
          <g opacity={0.22} fill="none" stroke="#5EEAD4">
            {Array.from({ length: 8 }).map((_, i) => (
              <path
                key={i}
                d={`M -10,${i * 48 + 18} Q ${width * 0.28},${i * 48 + 6} ${width * 0.56},${i * 48 + 20} T ${width + 10},${i * 48 + 16}`}
                strokeWidth={1.05}
              />
            ))}
          </g>
        )}

        {surfaceStyle === 'nebula' && (
          <g opacity={0.26}>
            <circle cx={width * 0.5} cy={height * 0.5} r={width * 0.44} fill="none" stroke="#C084FC" strokeWidth={0.8} strokeDasharray="4 6" />
            {Array.from({ length: 20 }).map((_, i) => (
              <circle
                key={i}
                cx={((i * 89) % width) + 4}
                cy={((i * 61) % height) + 4}
                r={i % 4 === 0 ? 1.5 : 0.9}
                fill={i % 2 === 0 ? '#E9D5FF' : '#67E8F9'}
              />
            ))}
          </g>
        )}

        {surfaceStyle === 'mirage' && (
          <g opacity={0.28} fill="none" stroke="#F4CF67">
            <rect
              x={3.5}
              y={3.5}
              width={width - 7}
              height={height - 7}
              rx={Math.max(4, radius - 3)}
              strokeWidth={1.1}
            />
            {Array.from({ length: 7 }).map((_, i) => (
              <path
                key={i}
                d={`M 0,${i * 52 + 12} Q ${width * 0.5},${i * 52 + 26} ${width},${i * 52 + 10}`}
                strokeWidth={0.9}
                opacity={0.7}
              />
            ))}
          </g>
        )}

        {surfaceStyle === 'bamboo' && (
          <g opacity={0.22}>
            {Array.from({ length: 16 }).map((_, i) => (
              <line
                key={i}
                x1={i * 24 + 8}
                y1={0}
                x2={i * 24 + 8}
                y2={height}
                stroke={i % 2 === 0 ? '#172A1F' : '#A9CEB4'}
                strokeWidth={1}
              />
            ))}
            <line x1={0} y1={height * 0.34} x2={width} y2={height * 0.34} stroke="#172A1F" strokeWidth={1.2} opacity={0.4} />
            <line x1={0} y1={height * 0.68} x2={width} y2={height * 0.68} stroke="#172A1F" strokeWidth={1.2} opacity={0.4} />
          </g>
        )}

        <PremiumSurfaceTextures
          surfaceStyle={surfaceStyle}
          width={width}
          height={height}
          radius={radius}
        />

        {/* Universal subtle corner chamfer inner ring */}
        <rect
          x={1}
          y={1}
          width={width - 2}
          height={height - 2}
          rx={Math.max(4, radius - 1)}
          fill="none"
          stroke={isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.52)'}
          strokeWidth={1}
        />
      </g>
    </svg>
  );
}
