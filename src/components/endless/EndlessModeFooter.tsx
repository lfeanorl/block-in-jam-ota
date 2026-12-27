import type { ThemeDefinition } from '../../core/ThemeConfig';
import type { EconomyState } from '../../core/EconomyStore';
import { useI18n } from '../../i18n';

interface EndlessModeFooterProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  canUndo: boolean;
  vaporizeMode: boolean;
  onUndo: () => void;
  onVaporizeToggle: () => void;
  onCancelVaporize: () => void;
}

export function EndlessModeFooter({
  theme,
  economy,
  canUndo,
  vaporizeMode,
  onUndo,
  onVaporizeToggle,
  onCancelVaporize,
}: EndlessModeFooterProps) {
  const { t } = useI18n();
  return (
    <footer
      style={{
        width: '100%',
        paddingTop: 2,
        paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
        paddingInline: 12,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        flexShrink: 0,
      }}
    >
      {vaporizeMode && (
        <div
          style={{
            width: '100%',
            maxWidth: 380,
            padding: '6px 10px',
            borderRadius: 10,
            backgroundColor: theme.text.primary,
            color: theme.isDark ? '#0B101D' : '#FFFFFF',
            fontSize: 11.5,
            fontWeight: 800,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{t('booster.vaporizePick')}</span>
          <button type="button" onClick={onCancelVaporize} style={{ fontWeight: 900 }}>
            {t('common.cancel')}
          </button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, width: '100%', maxWidth: 380 }}>
        <button
          type="button"
          className="tactile-btn"
          data-testid="mode-undo-btn"
          disabled={!canUndo && economy.boosters.undo > 0}
          onClick={onUndo}
          style={{
            flex: 1,
            height: 46,
            borderRadius: 13,
            backgroundColor: theme.shell.cardBg,
            border: `1px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
            color: theme.text.primary,
            fontSize: 11.5,
            fontWeight: 800,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            opacity: !canUndo && economy.boosters.undo > 0 ? 0.55 : 1,
          }}
        >
          <span>↩ {t('booster.undo')}</span>
          <span style={{ color: theme.text.secondary, fontSize: 10 }}>
            {economy.boosters.undo}
          </span>
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="mode-vaporize-btn"
          onClick={onVaporizeToggle}
          style={{
            flex: 1,
            height: 46,
            borderRadius: 13,
            backgroundColor: vaporizeMode ? theme.text.danger : theme.shell.cardBg,
            border: `1px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
            color: vaporizeMode ? '#FFFFFF' : theme.text.primary,
            fontSize: 11.5,
            fontWeight: 800,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
          }}
        >
          <span>⚡ {t('booster.vaporize')}</span>
          <span style={{ fontSize: 10, opacity: 0.78 }}>{economy.boosters.override}</span>
        </button>
      </div>
    </footer>
  );
}
