import type { ThemeDefinition } from '../core/ThemeConfig';

interface BrandLogoProps {
  theme: ThemeDefinition;
  size?: 'lg' | 'sm';
}

/**
 * Tactile 2.5D Vector Logo for BLOCK IN JAM.
 * Adapts automatically to the active ThemeRegistry palette.
 */
export function BrandLogo({ theme, size = 'lg' }: BrandLogoProps) {
  const isLg = size === 'lg';
  const topFont = isLg ? 37 : 26;
  const jamFont = isLg ? 42 : 29;
  const inFont = isLg ? 23 : 16;
  const badgeW = isLg ? 48 : 34;
  const badgeH = isLg ? 40 : 28;
  const lip = isLg ? 4 : 3;

  return (
    <div
      data-testid="brand-logo"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        lineHeight: 0.92,
        userSelect: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: isLg ? 8 : 6,
        }}
      >
        <span
          style={{
            fontSize: topFont,
            fontWeight: 900,
            letterSpacing: '0.04em',
            color: theme.text.primary,
            textShadow: theme.isDark
              ? '0 3px 0 rgba(0,0,0,0.55)'
              : '0 2.5px 0 rgba(35,38,43,0.14)',
          }}
        >
          BLOCK
        </span>

        {/* Signal Orange 2.5D Acrylic Badge containing "IN" */}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: badgeW,
            height: badgeH,
            borderRadius: isLg ? 11 : 8,
            background: `radial-gradient(circle at 34% 24%, rgba(255,255,255,0.28), transparent 55%), linear-gradient(175deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
            border: '1.5px solid rgba(255,255,255,0.62)',
            boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.55), 0 ${lip}px 0 ${theme.shell.primaryCtaLip}, 0 8px 18px ${theme.shell.heroGlow}`,
            color: theme.shell.primaryCtaText,
            fontSize: inFont,
            fontWeight: 900,
            letterSpacing: '0.02em',
            position: 'relative',
            transform: 'rotate(-2deg)',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: 2.5,
              left: 5,
              right: 5,
              height: isLg ? 5 : 3.5,
              borderRadius: 99,
              background: 'linear-gradient(180deg, rgba(255,255,255,0.54), rgba(255,255,255,0.12))',
              pointerEvents: 'none',
            }}
          />
          IN
        </span>
      </div>

      <span
        style={{
          fontSize: jamFont,
          fontWeight: 900,
          letterSpacing: '0.14em',
          marginLeft: '0.14em',
          marginTop: isLg ? 3 : 2,
          color: theme.text.primary,
          textShadow: theme.isDark
            ? `0 3.5px 0 rgba(0,0,0,0.6), 0 0 22px ${theme.shell.heroGlow}`
            : '0 3px 0 rgba(35,38,43,0.16)',
        }}
      >
        JAM
      </span>
    </div>
  );
}
