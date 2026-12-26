import { useEffect } from 'react';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { BrandLogo } from './BrandLogo';

interface SplashScreenProps {
  theme: ThemeDefinition;
  onFinish: () => void;
}

export function SplashScreen({ theme, onFinish }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(onFinish, 1250);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <div
      data-testid="splash-screen"
      className="ambient-host-layer"
      onClick={onFinish}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onFinish();
      }}
      style={{
        width: '100%',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        overflow: 'hidden',
      }}
    >
      <div
        className="splash-reveal"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
        }}
      >
        {/* Minimalist mechanical vault/block emblem */}
        <div
          style={{
            width: 82,
            height: 82,
            borderRadius: 22,
            background: `linear-gradient(160deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 6px 0 ${theme.shell.cardLip}, 0 18px 34px ${theme.board.frameShadow}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="19" height="19" rx="5" fill={theme.blocks.coral.face} />
            <rect x="25" y="2" width="19" height="42" rx="5" fill={theme.blocks.cobalt.face} />
            <rect x="2" y="25" width="19" height="19" rx="5" fill={theme.blocks.amber.face} />
            <rect x="4" y="4" width="15" height="4" rx="2" fill="rgba(255,255,255,0.45)" />
            <rect x="27" y="4" width="15" height="4" rx="2" fill="rgba(255,255,255,0.45)" />
          </svg>
          <span
            style={{
              position: 'absolute',
              bottom: 7,
              right: 7,
              width: 7,
              height: 7,
              borderRadius: '50%',
              backgroundColor: theme.mechanics.ledActive,
              boxShadow: `0 0 8px ${theme.mechanics.ledActive}`,
            }}
          />
        </div>

        <BrandLogo theme={theme} size="sm" />

        <div style={{ textAlign: 'center', marginTop: 4 }}>
          <h1
            style={{
              fontSize: 18,
              fontWeight: 900,
              letterSpacing: '0.24em',
              color: theme.text.primary,
              marginLeft: '0.24em',
            }}
          >
            FEANOR GAMES
          </h1>
        </div>
      </div>
    </div>
  );
}
