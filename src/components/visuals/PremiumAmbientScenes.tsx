import { useMemo } from 'react';
import type { ThemeId } from '../../core/ThemeConfig';

interface PremiumAmbientScenesProps {
  themeId: ThemeId;
}

/**
 * 60 FPS GPU-composited (`transform`/`opacity` only) ambient backdrops for the
 * 5 new live premium themes:
 * obsidian-gold, aurora-borealis, glacier-crystal, sahara-sunset, abyssal-coral.
 * Strictly pointer-events: none so drags & clicks are never intercepted.
 */
export function PremiumAmbientScenes({ themeId }: PremiumAmbientScenesProps) {
  const goldDust = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        left: `${(i * 4.6 + 3) % 97}%`,
        top: `${(i * 17.3 + 6) % 92}%`,
        size: i % 4 === 0 ? 3.4 : i % 2 === 0 ? 2.2 : 1.5,
        duration: `${6.5 + (i % 5) * 1.6}s`,
        delay: `-${(i * 0.9) % 8}s`,
        opacity: i % 3 === 0 ? 0.65 : 0.38,
      })),
    []
  );

  const polarStars = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        left: `${(i * 11.7 + 4) % 96}%`,
        top: `${(i * 13.1 + 3) % 62}%`,
        size: i % 5 === 0 ? 2.6 : 1.6,
        duration: `${2.8 + (i % 4) * 0.8}s`,
        delay: `-${(i * 0.65) % 4}s`,
      })),
    []
  );

  const iceFacets = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        left: `${(i * 6.3 + 2) % 96}%`,
        size: 10 + (i % 4) * 4,
        duration: `${10 + (i % 5) * 2.2}s`,
        delay: `-${(i * 1.35) % 12}s`,
        opacity: i % 2 === 0 ? 0.44 : 0.28,
      })),
    []
  );

  const sunsetEmbers = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        top: `${(i * 4.9 + 8) % 92}%`,
        size: 2.2 + (i % 3) * 1.3,
        duration: `${8.5 + (i % 5) * 1.9}s`,
        delay: `-${(i * 1.15) % 10}s`,
        opacity: 0.32 + (i % 3) * 0.14,
        color: i % 2 === 0 ? '#FDBA74' : '#FDE68A',
      })),
    []
  );

  const coralBubbles = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        left: `${(i * 4.5 + 3) % 97}%`,
        size: i % 3 === 0 ? 10 + (i % 3) * 3 : 4.5 + (i % 3) * 2,
        duration: `${7.5 + (i % 6) * 1.7}s`,
        delay: `-${(i * 1.25) % 10}s`,
        isCoral: i % 4 === 0,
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

  if (themeId === 'obsidian-gold') {
    return (
      <div data-ambient-theme="obsidian-gold" aria-hidden="true" style={wrapperStyle}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse at 50% 0%, rgba(226,186,99,0.16), transparent 52%), radial-gradient(ellipse at 85% 92%, rgba(199,155,63,0.1), transparent 48%)',
          }}
        />
        {goldDust.map((d, i) => (
          <span
            key={i}
            className="ambient-gold-float"
            style={{
              position: 'absolute',
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              borderRadius: '50%',
              backgroundColor: i % 3 === 0 ? '#FFF2C6' : '#E2BA63',
              boxShadow: '0 0 8px rgba(226,186,99,0.68)',
              opacity: d.opacity,
              animationDuration: d.duration,
              animationDelay: d.delay,
              willChange: 'transform, opacity',
            }}
          />
        ))}
      </div>
    );
  }

  if (themeId === 'aurora-borealis') {
    return (
      <div data-ambient-theme="aurora-borealis" aria-hidden="true" style={wrapperStyle}>
        <div
          className="ambient-aurora-wave"
          style={{
            position: 'absolute',
            top: '-14%',
            left: '-18%',
            width: '136%',
            height: '58%',
            borderRadius: '50%',
            background:
              'linear-gradient(120deg, transparent 15%, rgba(52,211,153,0.22) 38%, rgba(45,212,191,0.2) 55%, rgba(167,139,250,0.18) 74%, transparent 90%)',
            willChange: 'transform, opacity',
          }}
        />
        <div
          className="ambient-aurora-wave"
          style={{
            position: 'absolute',
            top: '6%',
            left: '-22%',
            width: '144%',
            height: '46%',
            borderRadius: '50%',
            background:
              'linear-gradient(108deg, transparent 18%, rgba(167,139,250,0.16) 44%, rgba(94,234,212,0.18) 64%, transparent 86%)',
            animationDuration: '16s',
            animationDelay: '-6s',
            willChange: 'transform, opacity',
          }}
        />
        {polarStars.map((st, i) => (
          <span
            key={i}
            className="ambient-star-twinkle"
            style={{
              position: 'absolute',
              left: st.left,
              top: st.top,
              width: st.size,
              height: st.size,
              borderRadius: '50%',
              backgroundColor: i % 3 === 0 ? '#A7F3D0' : '#FFFFFF',
              boxShadow: '0 0 6px rgba(186,230,253,0.8)',
              animationDuration: st.duration,
              animationDelay: st.delay,
            }}
          />
        ))}
      </div>
    );
  }

  if (themeId === 'glacier-crystal') {
    return (
      <div data-ambient-theme="glacier-crystal" aria-hidden="true" style={wrapperStyle}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse at 20% 0%, rgba(255,255,255,0.86), transparent 52%), radial-gradient(ellipse at 90% 95%, rgba(56,189,248,0.16), transparent 50%)',
          }}
        />
        {iceFacets.map((f, i) => (
          <svg
            key={i}
            className="ambient-ice-drift"
            width={f.size}
            height={f.size}
            viewBox="0 0 20 20"
            style={{
              position: 'absolute',
              top: '-6%',
              left: f.left,
              opacity: f.opacity,
              animationDuration: f.duration,
              animationDelay: f.delay,
              willChange: 'transform, opacity',
            }}
          >
            <polygon
              points="10,1 19,10 10,19 1,10"
              fill={i % 2 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(125,211,252,0.55)'}
              stroke="rgba(2,132,199,0.28)"
              strokeWidth="0.9"
            />
          </svg>
        ))}
      </div>
    );
  }

  if (themeId === 'sahara-sunset') {
    return (
      <div data-ambient-theme="sahara-sunset" aria-hidden="true" style={wrapperStyle}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '12%',
            width: 320,
            height: 220,
            transform: 'translateX(-50%)',
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(251,146,60,0.34) 0%, rgba(217,119,6,0.16) 46%, transparent 74%)',
          }}
        />
        <div
          className="ambient-mirage-shimmer"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '28%',
            background:
              'linear-gradient(to top, rgba(154,52,18,0.26), rgba(234,88,12,0.1) 55%, transparent)',
            willChange: 'transform, opacity',
          }}
        />
        {sunsetEmbers.map((m, i) => (
          <span
            key={i}
            className="ambient-sand-drift"
            style={{
              position: 'absolute',
              top: m.top,
              left: '-6%',
              width: m.size,
              height: m.size,
              borderRadius: '50%',
              backgroundColor: m.color,
              boxShadow: `0 0 6px ${m.color}`,
              opacity: m.opacity,
              animationDuration: m.duration,
              animationDelay: m.delay,
              willChange: 'transform',
            }}
          />
        ))}
      </div>
    );
  }

  if (themeId === 'abyssal-coral') {
    return (
      <div data-ambient-theme="abyssal-coral" aria-hidden="true" style={wrapperStyle}>
        {[18, 52, 78].map((leftPct, i) => (
          <div
            key={i}
            className="ambient-ocean-ray"
            style={{
              position: 'absolute',
              top: '-10%',
              left: `${leftPct}%`,
              width: i === 1 ? 128 : 88,
              height: '92vh',
              background:
                'linear-gradient(180deg, rgba(45,212,191,0.22) 0%, rgba(20,184,166,0.06) 55%, transparent 100%)',
              transformOrigin: 'top center',
              animationDelay: `-${i * 2.1}s`,
              willChange: 'transform, opacity',
            }}
          />
        ))}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '28%',
            background:
              'linear-gradient(to top, rgba(255,122,107,0.12), rgba(4,26,33,0.45) 55%, transparent)',
          }}
        />
        {coralBubbles.map((b, i) => (
          <span
            key={i}
            className="ambient-bubble-rise"
            style={{
              position: 'absolute',
              bottom: '-6%',
              left: b.left,
              width: b.size,
              height: b.size,
              borderRadius: '50%',
              border: b.isCoral
                ? '1.2px solid rgba(255,122,107,0.68)'
                : '1.2px solid rgba(94,234,212,0.62)',
              background: b.isCoral
                ? 'radial-gradient(circle at 32% 30%, rgba(255,220,214,0.45) 0%, rgba(255,122,107,0.14) 55%, transparent 78%)'
                : 'radial-gradient(circle at 32% 30%, rgba(255,255,255,0.42) 0%, rgba(45,212,191,0.12) 55%, transparent 78%)',
              opacity: 0.72,
              animationDuration: b.duration,
              animationDelay: b.delay,
              willChange: 'transform',
            }}
          />
        ))}
      </div>
    );
  }

  return null;
}
