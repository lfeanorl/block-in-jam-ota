import type { ThemeDefinition } from '../../core/ThemeConfig';

interface EndlessTempoBarProps {
  theme: ThemeDefinition;
  movesTaken: number;
  onboardingHint: string;
  meterFill: number;
  meterLabel: string;
  isOverdrive?: boolean;
  overdriveTurnsLeft?: number;
  multiplier: number;
  nextWaveLabel: string;
  maxWidth?: number;
}

export function EndlessTempoBar({
  theme,
  movesTaken,
  onboardingHint,
  meterFill,
  meterLabel,
  isOverdrive = false,
  overdriveTurnsLeft = 0,
  multiplier,
  nextWaveLabel,
  maxWidth = 376,
}: EndlessTempoBarProps) {
  const showOnboarding = movesTaken < 2;
  const clampedFill = Math.max(0, Math.min(1, isOverdrive ? 1 : meterFill));
  const isHotMult = multiplier >= 2;

  return (
    <div
      style={{
        width: '100%',
        maxWidth,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
        flexShrink: 0,
      }}
    >
      {showOnboarding && (
        <div
          data-testid="endless-onboarding-hint"
          className="banner-enter"
          style={{
            fontSize: 10.5,
            fontWeight: 800,
            color: theme.text.secondary,
            textAlign: 'center',
            lineHeight: 1.25,
            paddingInline: 6,
          }}
        >
          {onboardingHint}
        </div>
      )}

      <div
        data-testid="endless-tempo-bar"
        className={isOverdrive ? 'overdrive-rainbow' : undefined}
        style={{
          width: '100%',
          height: 32,
          paddingInline: 8,
          borderRadius: 12,
          backgroundColor: theme.shell.cardBg,
          border: `1.5px solid ${
            isOverdrive ? '#F59E0B' : theme.surface.panelBorder
          }`,
          boxShadow: isOverdrive
            ? '0 0 16px rgba(245,158,11,0.45), 0 2px 6px rgba(0,0,0,0.12)'
            : '0 2px 6px rgba(0,0,0,0.08)',
          display: 'flex',
          alignItems: 'center',
          gap: 7,
        }}
      >
        {/* Live Combo / Overdrive Charge Bar */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            height: 18,
            borderRadius: 999,
            backgroundColor: theme.isDark
              ? 'rgba(15,23,42,0.72)'
              : 'rgba(15,23,42,0.1)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${Math.round(clampedFill * 100)}%`,
              borderRadius: 999,
              background: isOverdrive
                ? 'linear-gradient(90deg, #06B6D4, #A855F7, #F43F5E, #F59E0B, #10B981)'
                : `linear-gradient(90deg, ${theme.text.accent}, #F59E0B)`,
              transition: 'width 200ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
          <span
            style={{
              position: 'relative',
              zIndex: 2,
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 9.5,
              fontWeight: 900,
              letterSpacing: 0.3,
              color:
                clampedFill > 0.45 || isOverdrive
                  ? '#FFFFFF'
                  : theme.text.primary,
              textShadow:
                clampedFill > 0.45 || isOverdrive
                  ? '0 1px 2px rgba(0,0,0,0.45)'
                  : 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {isOverdrive ? `${meterLabel} (${overdriveTurnsLeft})` : meterLabel}
          </span>
        </div>

        {/* Active Multiplier Pill */}
        <span
          data-testid="tempo-multiplier"
          style={{
            height: 22,
            minWidth: 34,
            paddingInline: 7,
            borderRadius: 999,
            backgroundColor: isHotMult
              ? theme.text.accent
              : theme.isDark
                ? 'rgba(148,163,184,0.18)'
                : 'rgba(15,23,42,0.08)',
            color: isHotMult ? '#FFFFFF' : theme.text.secondary,
            fontSize: 10.5,
            fontWeight: 900,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: isHotMult ? '0 0 8px rgba(240,93,35,0.4)' : 'none',
          }}
        >
          x{multiplier}
        </span>

        {/* Next Wave / Spawn Counter Pill */}
        <span
          data-testid="tempo-next-wave"
          style={{
            height: 22,
            paddingInline: 8,
            borderRadius: 999,
            backgroundColor: theme.isDark
              ? 'rgba(14,165,183,0.22)'
              : '#E6FAFD',
            border: `1px solid ${theme.isDark ? '#38BDF8' : '#0EA5B7'}`,
            color: theme.isDark ? '#7DD3FC' : '#0B7285',
            fontSize: 10,
            fontWeight: 900,
            display: 'inline-flex',
            alignItems: 'center',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {nextWaveLabel}
        </span>
      </div>
    </div>
  );
}
