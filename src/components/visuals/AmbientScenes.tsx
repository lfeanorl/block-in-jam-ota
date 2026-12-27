import { useMemo } from 'react';
import type { ThemeId } from '../../core/ThemeConfig';

interface ExtraAmbientSceneProps {
  themeId: ThemeId;
}

/**
 * 60 FPS GPU-composited live animated scenes for the 4 Phase 8B themes:
 * deep-ocean, cosmic-nebula, golden-mirage, bamboo-zen.
 * Strictly pointer-events: none so UI clicks & board drags are never blocked.
 */
export function ExtraAmbientScene({ themeId }: ExtraAmbientSceneProps) {
  const oceanBubbles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        left: `${(i * 4.3 + 2) % 98}%`,
        size: i % 3 === 0 ? 11 + (i % 4) * 3 : 5 + (i % 3) * 2,
        duration: `${7.5 + (i % 6) * 1.9}s`,
        delay: `-${(i * 1.3) % 10}s`,
        near: i % 3 === 0,
      })),
    []
  );

  const nebulaStars = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        left: `${(i * 13.7 + 4) % 98}%`,
        top: `${(i * 19.3 + 3) % 96}%`,
        size: i % 5 === 0 ? 3.2 : i % 2 === 0 ? 2.1 : 1.4,
        duration: `${2.4 + (i % 5) * 0.9}s`,
        delay: `-${(i * 0.7) % 4}s`,
        color: i % 4 === 0 ? '#E9D5FF' : i % 3 === 0 ? '#67E8F9' : '#FFFFFF',
      })),
    []
  );

  const sandMotes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        top: `${(i * 4.2 + 4) % 94}%`,
        size: 2.5 + (i % 4) * 1.4,
        duration: `${8 + (i % 5) * 2.1}s`,
        delay: `-${(i * 1.2) % 11}s`,
        opacity: 0.28 + (i % 4) * 0.12,
        color: i % 2 === 0 ? '#F59E0B' : '#FDE68A',
      })),
    []
  );

  const bambooLeaves = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        left: `${(i * 6.4 + 3) % 96}%`,
        size: 13 + (i % 3) * 4,
        duration: `${9.5 + (i % 5) * 2}s`,
        delay: `-${(i * 1.4) % 12}s`,
        color: i % 2 === 0 ? '#4ADE80' : '#22C55E',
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

  if (themeId === 'deep-ocean') {
    return (
      <div data-ambient-theme="deep-ocean" aria-hidden="true" style={wrapperStyle}>
        {[14, 48, 76].map((leftPct, i) => (
          <div
            key={i}
            className="ambient-ocean-ray"
            style={{
              position: 'absolute',
              top: '-10%',
              left: `${leftPct}%`,
              width: i === 1 ? 140 : 95,
              height: '92vh',
              background:
                'linear-gradient(180deg, rgba(45,212,191,0.22) 0%, rgba(0,229,255,0.06) 55%, transparent 100%)',
              transformOrigin: 'top center',
              animationDelay: `-${i * 2.2}s`,
              willChange: 'transform',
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
            background: 'linear-gradient(to top, rgba(2,14,24,0.68), transparent)',
          }}
        />
        {oceanBubbles.map((b, i) => (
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
              border: b.near
                ? '1.4px solid rgba(103,232,249,0.72)'
                : '1px solid rgba(45,212,191,0.38)',
              background: b.near
                ? 'radial-gradient(circle at 32% 30%, rgba(255,255,255,0.52) 0%, rgba(0,229,255,0.12) 45%, transparent 72%)'
                : 'rgba(103,232,249,0.16)',
              opacity: b.near ? 0.78 : 0.48,
              animationDuration: b.duration,
              animationDelay: b.delay,
              willChange: 'transform',
            }}
          />
        ))}
      </div>
    );
  }

  if (themeId === 'cosmic-nebula') {
    return (
      <div data-ambient-theme="cosmic-nebula" aria-hidden="true" style={wrapperStyle}>
        <div
          className="ambient-nebula-drift"
          style={{
            position: 'absolute',
            top: '-14%',
            left: '-18%',
            width: '92%',
            height: '58%',
            borderRadius: '50%',
            background:
              'radial-gradient(ellipse at center, rgba(168,85,247,0.32) 0%, rgba(244,114,182,0.14) 45%, transparent 72%)',
            willChange: 'transform',
          }}
        />
        <div
          className="ambient-nebula-drift"
          style={{
            position: 'absolute',
            bottom: '-18%',
            right: '-20%',
            width: '95%',
            height: '62%',
            borderRadius: '50%',
            background:
              'radial-gradient(ellipse at center, rgba(56,189,248,0.22) 0%, rgba(124,58,237,0.16) 45%, transparent 72%)',
            animationDelay: '-6s',
            willChange: 'transform',
          }}
        />
        {nebulaStars.map((st, i) => (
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
              backgroundColor: st.color,
              boxShadow: `0 0 ${st.size * 2.5}px ${st.color}`,
              animationDuration: st.duration,
              animationDelay: st.delay,
            }}
          />
        ))}
        {[0, 1].map((i) => (
          <div
            key={`shoot-${i}`}
            className="ambient-shooting-star"
            style={{
              position: 'absolute',
              top: `${16 + i * 32}%`,
              left: '-15%',
              width: 78,
              height: 2,
              borderRadius: 99,
              background: 'linear-gradient(90deg, transparent, #E9D5FF, #FFFFFF)',
              boxShadow: '0 0 8px rgba(255,255,255,0.8)',
              animationDelay: `${i * 4.5 + 1.2}s`,
              willChange: 'transform, opacity',
            }}
          />
        ))}
      </div>
    );
  }

  if (themeId === 'golden-mirage') {
    return (
      <div data-ambient-theme="golden-mirage" aria-hidden="true" style={wrapperStyle}>
        <div
          style={{
            position: 'absolute',
            top: '-10%',
            left: '50%',
            width: 340,
            height: 260,
            transform: 'translateX(-50%)',
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(253,230,138,0.52) 0%, rgba(245,158,11,0.18) 46%, transparent 72%)',
          }}
        />
        <div
          className="ambient-mirage-shimmer"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '32%',
            background:
              'linear-gradient(to top, rgba(217,119,6,0.18), rgba(253,230,138,0.14) 55%, transparent)',
            willChange: 'opacity, transform',
          }}
        />
        {sandMotes.map((m, i) => (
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
              opacity: m.opacity,
              boxShadow: `0 0 5px ${m.color}`,
              animationDuration: m.duration,
              animationDelay: m.delay,
              willChange: 'transform',
            }}
          />
        ))}
      </div>
    );
  }

  if (themeId === 'bamboo-zen') {
    return (
      <div data-ambient-theme="bamboo-zen" aria-hidden="true" style={wrapperStyle}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '26%',
            background: 'linear-gradient(to top, rgba(255,255,255,0.55), transparent)',
          }}
        />
        {/* Minimal swaying left & right bamboo stalks */}
        <svg
          className="ambient-bamboo-sway"
          width="88"
          height="100%"
          viewBox="0 0 88 844"
          preserveAspectRatio="none"
          style={{ position: 'absolute', left: -8, top: 0, bottom: 0, opacity: 0.2 }}
        >
          <rect x="20" y="0" width="12" height="844" rx="6" fill="#2F4C3B" />
          <rect x="18" y="180" width="16" height="6" rx="2" fill="#172A1F" />
          <rect x="18" y="390" width="16" height="6" rx="2" fill="#172A1F" />
          <rect x="18" y="610" width="16" height="6" rx="2" fill="#172A1F" />
          <rect x="48" y="100" width="8" height="744" rx="4" fill="#3F624D" />
        </svg>
        <svg
          className="ambient-bamboo-sway"
          width="88"
          height="100%"
          viewBox="0 0 88 844"
          preserveAspectRatio="none"
          style={{ position: 'absolute', right: -8, top: 0, bottom: 0, opacity: 0.18, animationDelay: '-3s' }}
        >
          <rect x="54" y="0" width="12" height="844" rx="6" fill="#2F4C3B" />
          <rect x="52" y="210" width="16" height="6" rx="2" fill="#172A1F" />
          <rect x="52" y="470" width="16" height="6" rx="2" fill="#172A1F" />
          <rect x="28" y="160" width="8" height="684" rx="4" fill="#3F624D" />
        </svg>
        {bambooLeaves.map((lf, i) => (
          <svg
            key={i}
            className="ambient-leaf-drift"
            width={lf.size}
            height={lf.size * 0.65}
            viewBox="0 0 24 14"
            style={{
              position: 'absolute',
              top: '-6%',
              left: lf.left,
              opacity: 0.54,
              animationDuration: lf.duration,
              animationDelay: lf.delay,
              willChange: 'transform',
            }}
          >
            <path d="M1 7 C6 1, 16 1, 23 7 C16 13, 6 13, 1 7 Z" fill={lf.color} />
            <line x1="3" y1="7" x2="21" y2="7" stroke="#14532D" strokeWidth="0.7" opacity="0.45" />
          </svg>
        ))}
      </div>
    );
  }

  return null;
}
