import { useMemo } from 'react';
import type { ThemeId } from '../core/ThemeConfig';
import { ExtraAmbientScene } from './visuals/AmbientScenes';
import { PremiumAmbientScenes } from './visuals/PremiumAmbientScenes';
import { ThemeBackdrop } from './art/ThemeBackdrops';

interface AmbientBackgroundProps {
  themeId: ThemeId;
  enabled: boolean;
}

const MATRIX_GLYPHS = '01アイウエオカキクケコサシスセソ79ΔλΩ';

/**
 * Lightweight 60 FPS GPU-composited ambient backdrop for all 8 live animated themes.
 * Strictly `pointer-events: none` so board drags & clicks are never intercepted.
 */
export function AmbientBackground({ themeId, enabled }: AmbientBackgroundProps) {
  const matrixCols = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const text = Array.from(
          { length: 15 },
          (_, k) => MATRIX_GLYPHS[(i * 7 + k * 3) % MATRIX_GLYPHS.length]
        ).join('\n');
        const foreground = i % 2 === 0;
        return {
          left: `${(i / 18) * 100 + 1}%`,
          duration: `${(foreground ? 6.8 : 10.5) + (i % 4) * 1.6}s`,
          delay: `-${(i * 1.35) % 9}s`,
          opacity: foreground ? 0.24 + (i % 3) * 0.04 : 0.1 + (i % 2) * 0.03,
          fontSize: foreground ? 12.5 : 10.5,
          foreground,
          text,
        };
      }),
    []
  );

  const snowflakes = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        left: `${(i * 3.4 + 1) % 99}%`,
        size: i % 3 === 0 ? 5.5 + (i % 2) * 1.5 : 2.8 + (i % 3) * 1.1,
        duration: `${(i % 3 === 0 ? 7.5 : 11) + (i % 5) * 1.6}s`,
        delay: `-${(i * 1.15) % 11}s`,
        opacity: i % 3 === 0 ? 0.68 : 0.34,
        near: i % 3 === 0,
      })),
    []
  );

  const sakuraPetals = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        left: `${(i * 4.7 + 2) % 98}%`,
        size: i % 3 === 0 ? 15 + (i % 2) * 3 : 9 + (i % 3) * 2.5,
        duration: `${(i % 3 === 0 ? 8.5 : 11.5) + (i % 4) * 1.8}s`,
        delay: `-${(i * 1.35) % 12}s`,
        opacity: i % 3 === 0 ? 0.84 : 0.52,
        color: i % 3 === 0 ? '#F9A8D4' : i % 3 === 1 ? '#FBCFE8' : '#F472B6',
      })),
    []
  );

  const cyberSparks = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        left: `${(i * 8.4 + 4) % 96}%`,
        duration: `${4.2 + (i % 4) * 1.1}s`,
        delay: `-${(i * 0.9) % 5}s`,
        color: i % 2 === 0 ? '#00F0FF' : '#FF2E93',
      })),
    []
  );

  const wrapperStyle = {
    position: 'fixed' as const,
    inset: 0,
    pointerEvents: 'none' as const,
    zIndex: 1,
    overflow: 'hidden' as const,
  };

  const renderAnimatedOverlay = () => {
    if (!enabled) return null;

    if (themeId === 'matrix-code') {
    return (
      <div data-ambient-theme="matrix-code" aria-hidden="true" style={wrapperStyle}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse at 50% 0%, rgba(0,255,102,0.12), transparent 52%), radial-gradient(ellipse at 50% 100%, rgba(0,229,255,0.08), transparent 50%)',
          }}
        />
        {matrixCols.map((col, idx) => (
          <pre
            key={idx}
            className="ambient-matrix-col"
            style={{
              position: 'absolute',
              top: '-42%',
              left: col.left,
              margin: 0,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: col.fontSize,
              lineHeight: 1.5,
              fontWeight: col.foreground ? 800 : 600,
              color: col.foreground ? '#00FF66' : '#00B84C',
              opacity: col.opacity,
              textShadow: col.foreground
                ? '0 0 8px rgba(0, 255, 102, 0.58)'
                : 'none',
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
      <div data-ambient-theme="christmas-night" aria-hidden="true" style={wrapperStyle}>
        {/* Warm golden garland bokeh lights along top edge */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 130,
            background:
              'radial-gradient(ellipse at 18% 0%, rgba(234,179,8,0.28), transparent 52%), radial-gradient(ellipse at 52% 0%, rgba(254,240,138,0.18), transparent 48%), radial-gradient(ellipse at 82% 0%, rgba(234,179,8,0.24), transparent 52%)',
          }}
        />
        {[12, 28, 46, 64, 80, 92].map((pct, i) => (
          <span
            key={`bk-${i}`}
            className="ambient-star-twinkle"
            style={{
              position: 'absolute',
              top: 10 + (i % 2) * 14,
              left: `${pct}%`,
              width: i % 2 === 0 ? 7 : 5,
              height: i % 2 === 0 ? 7 : 5,
              borderRadius: '50%',
              backgroundColor: i % 3 === 0 ? '#FEF08A' : '#FDE047',
              boxShadow: '0 0 12px 2px rgba(250,204,21,0.72)',
              animationDuration: `${2.4 + (i % 3) * 0.8}s`,
              animationDelay: `-${i * 0.6}s`,
            }}
          />
        ))}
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
              boxShadow: sf.near ? '0 0 8px rgba(255,255,255,0.82)' : '0 0 4px rgba(255,255,255,0.45)',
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
      <div data-ambient-theme="sakura-garden" aria-hidden="true" style={wrapperStyle}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse at 85% 6%, rgba(244,114,182,0.22), transparent 48%), radial-gradient(ellipse at 12% 94%, rgba(251,207,232,0.38), transparent 52%)',
          }}
        />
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
              opacity: pt.opacity,
              animationDuration: pt.duration,
              animationDelay: pt.delay,
              willChange: 'transform',
            }}
          >
            <path
              d="M10 18 C4 13, 2 7, 6 2 C8 1, 9.4 2.8, 10 4.2 C10.6 2.8, 12 1, 14 2 C18 7, 16 13, 10 18 Z"
              fill={pt.color}
              stroke="rgba(219,39,119,0.28)"
              strokeWidth="0.7"
            />
          </svg>
        ))}
      </div>
    );
  }

  if (themeId === 'cyber-neon') {
    return (
      <div data-ambient-theme="cyber-neon" aria-hidden="true" style={wrapperStyle}>
        {/* Retro synthwave sunset orb with horizontal slice cutouts */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '28%',
            width: 170,
            height: 170,
            transform: 'translateX(-50%)',
            borderRadius: '50%',
            background:
              'linear-gradient(180deg, rgba(255,230,0,0.42) 0%, rgba(255,46,147,0.52) 56%, rgba(157,78,221,0.18) 100%)',
            maskImage:
              'linear-gradient(to bottom, #000 0% 56%, transparent 56% 60%, #000 60% 70%, transparent 70% 75%, #000 75% 84%, transparent 84% 90%, #000 90% 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, #000 0% 56%, transparent 56% 60%, #000 60% 70%, transparent 70% 75%, #000 75% 84%, transparent 84% 90%, #000 90% 100%)',
            opacity: 0.56,
            boxShadow: '0 0 42px rgba(255,46,147,0.38)',
          }}
        />
        {/* Horizon magenta-cyan bloom */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: '22%',
            height: 180,
            background:
              'radial-gradient(ellipse at 50% 80%, rgba(255,46,147,0.34) 0%, rgba(0,240,255,0.16) 46%, transparent 72%)',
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
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.92) 42%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.92) 42%, transparent 100%)',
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
                'linear-gradient(to right, rgba(0,240,255,0.32) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,46,147,0.4) 1px, transparent 1px)',
              backgroundSize: '42px 38px',
              willChange: 'background-position',
            }}
          />
        </div>
        {cyberSparks.map((sp, i) => (
          <span
            key={`cs-${i}`}
            className="ambient-bubble-rise"
            style={{
              position: 'absolute',
              bottom: '2%',
              left: sp.left,
              width: 3,
              height: 3,
              borderRadius: '50%',
              backgroundColor: sp.color,
              boxShadow: `0 0 8px ${sp.color}`,
              opacity: 0.7,
              animationDuration: sp.duration,
              animationDelay: sp.delay,
              willChange: 'transform',
            }}
          />
        ))}
      </div>
    );
  }

    if (
      themeId === 'obsidian-gold' ||
      themeId === 'aurora-borealis' ||
      themeId === 'glacier-crystal' ||
      themeId === 'sahara-sunset' ||
      themeId === 'abyssal-coral'
    ) {
      return <PremiumAmbientScenes themeId={themeId} />;
    }

    return <ExtraAmbientScene themeId={themeId} />;
  };

  return (
    <>
      <ThemeBackdrop themeId={themeId} />
      {renderAnimatedOverlay()}
    </>
  );
}
