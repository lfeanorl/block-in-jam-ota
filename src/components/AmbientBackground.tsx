import { useMemo } from 'react';
import type { ThemeId } from '../core/ThemeConfig';

interface AmbientBackgroundProps {
  themeId: ThemeId;
  enabled: boolean;
}

const MATRIX_GLYPHS = '01アイウエオカキクケコサシスセソ79ΔλΩ';

/**
 * Lightweight 60 FPS GPU-composited ambient backdrop for live animated themes.
 * Strictly `pointer-events: none` so board drags & clicks are never intercepted.
 */
export function AmbientBackground({ themeId, enabled }: AmbientBackgroundProps) {
  const matrixCols = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const text = Array.from(
          { length: 14 },
          (_, k) => MATRIX_GLYPHS[(i * 7 + k * 3) % MATRIX_GLYPHS.length]
        ).join('\n');
        return {
          left: `${(i / 16) * 100 + 1.5}%`,
          duration: `${7.5 + (i % 5) * 1.9}s`,
          delay: `-${(i * 1.4) % 9}s`,
          opacity: 0.16 + (i % 3) * 0.04,
          text,
        };
      }),
    []
  );

  const snowflakes = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        left: `${(i * 3.9 + 1) % 100}%`,
        size: 3 + (i % 4) * 1.5,
        duration: `${8 + (i % 6) * 1.8}s`,
        delay: `-${(i * 1.1) % 10}s`,
        opacity: 0.35 + (i % 4) * 0.12,
      })),
    []
  );

  const sakuraPetals = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        left: `${(i * 5.7 + 2) % 100}%`,
        size: 10 + (i % 3) * 4,
        duration: `${9 + (i % 5) * 1.9}s`,
        delay: `-${(i * 1.35) % 11}s`,
        color: i % 2 === 0 ? '#F9A8D4' : '#FBCFE8',
      })),
    []
  );

  if (!enabled) return null;

  if (themeId === 'matrix-code') {
    return (
      <div
        data-ambient-theme="matrix-code"
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
          overflow: 'hidden',
        }}
      >
        {matrixCols.map((col, idx) => (
          <pre
            key={idx}
            className="ambient-matrix-col"
            style={{
              position: 'absolute',
              top: '-38%',
              left: col.left,
              margin: 0,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 12,
              lineHeight: 1.55,
              fontWeight: 700,
              color: '#00FF66',
              opacity: col.opacity,
              textShadow: '0 0 6px rgba(0, 255, 102, 0.45)',
              animationDuration: col.duration,
              animationDelay: col.delay,
              willChange: 'transform',
            }}
          >
            {col.text}
          </pre>
        ))}
      </div>
    );
  }

  if (themeId === 'christmas-night') {
    return (
      <div
        data-ambient-theme="christmas-night"
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
          overflow: 'hidden',
        }}
      >
        {/* Subtle warm golden garland glow along top edge */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 110,
            background:
              'radial-gradient(ellipse at 20% 0%, rgba(234,179,8,0.22), transparent 55%), radial-gradient(ellipse at 80% 0%, rgba(234,179,8,0.2), transparent 55%)',
          }}
        />
        {snowflakes.map((sf, idx) => (
          <span
            key={idx}
            className="ambient-snow-flake"
            style={{
              position: 'absolute',
              top: '-5%',
              left: sf.left,
              width: sf.size,
              height: sf.size,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              opacity: sf.opacity,
              boxShadow: '0 0 6px rgba(255,255,255,0.65)',
              animationDuration: sf.duration,
              animationDelay: sf.delay,
              willChange: 'transform',
            }}
          />
        ))}
      </div>
    );
  }

  if (themeId === 'sakura-garden') {
    return (
      <div
        data-ambient-theme="sakura-garden"
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
          overflow: 'hidden',
        }}
      >
        {sakuraPetals.map((pt, idx) => (
          <svg
            key={idx}
            className="ambient-sakura-petal"
            width={pt.size}
            height={pt.size}
            viewBox="0 0 20 20"
            style={{
              position: 'absolute',
              top: '-6%',
              left: pt.left,
              opacity: 0.72,
              animationDuration: pt.duration,
              animationDelay: pt.delay,
              willChange: 'transform',
            }}
          >
            <path
              d="M10 1 C14 5, 17 11, 10 19 C3 11, 6 5, 10 1 Z"
              fill={pt.color}
              stroke="rgba(236,72,153,0.35)"
              strokeWidth="0.8"
            />
          </svg>
        ))}
      </div>
    );
  }

  if (themeId === 'cyber-neon') {
    return (
      <div
        data-ambient-theme="cyber-neon"
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
          overflow: 'hidden',
        }}
      >
        {/* Horizon magenta-cyan glow */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: '22%',
            height: 160,
            background:
              'radial-gradient(ellipse at 50% 80%, rgba(255,46,147,0.28) 0%, rgba(0,240,255,0.12) 45%, transparent 72%)',
          }}
        />
        {/* Synthwave scrolling perspective grid */}
        <div
          style={{
            position: 'absolute',
            left: '-25%',
            right: '-25%',
            bottom: '-8%',
            height: '38%',
            perspective: '260px',
            overflow: 'hidden',
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.88) 40%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.88) 40%, transparent 100%)',
          }}
        >
          <div
            className="ambient-cyber-grid"
            style={{
              width: '100%',
              height: '200%',
              transform: 'rotateX(62deg)',
              transformOrigin: 'center bottom',
              backgroundImage:
                'linear-gradient(to right, rgba(0,240,255,0.26) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,46,147,0.34) 1px, transparent 1px)',
              backgroundSize: '42px 38px',
              willChange: 'background-position',
            }}
          />
        </div>
      </div>
    );
  }

  return null;
}
