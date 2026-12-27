import type { ThemeDefinition } from '../../core/ThemeConfig';
import type { EconomyState } from '../../core/EconomyStore';
import { useI18n } from '../../i18n';

interface EndlessTopBarProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  score: number;
  wave: number;
  onFinishClick: () => void;
}

export function EndlessTopBar({
  theme,
  economy,
  score,
  wave,
  onFinishClick,
}: EndlessTopBarProps) {
  const { t } = useI18n();
  return (
    <header
      style={{
        width: '100%',
        paddingTop: `max(10px, env(safe-area-inset-top))`,
        paddingBottom: 9,
        paddingInline: 12,
        backgroundColor: theme.surface.topBar,
        borderBottom: `1.5px solid ${theme.surface.panelBorder}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 6,
        flexShrink: 0,
      }}
    >
      <button
        type="button"
        className="tactile-btn"
        data-testid="endless-exit-btn"
        onClick={onFinishClick}
        style={{
          height: 34,
          paddingInline: 10,
          borderRadius: 10,
          backgroundColor: theme.shell.cardBg,
          border: `1px solid ${theme.shell.cardBorder}`,
          boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
          fontSize: 12,
          fontWeight: 800,
          color: theme.text.primary,
          whiteSpace: 'nowrap',
        }}
      >
        {t('common.finish')}
      </button>

      <div style={{ textAlign: 'center', minWidth: 0 }}>
        <div
          data-testid="endless-score"
          style={{ fontSize: 18, fontWeight: 900, lineHeight: 1.05, color: theme.text.primary }}
        >
          {score}
        </div>
        <div style={{ fontSize: 9.5, fontWeight: 700, color: theme.text.secondary, whiteSpace: 'nowrap' }}>
          {t('endless.meta', { best: Math.max(economy.endlessHighScore, score), wave })}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
        <div
          style={{
            height: 28,
            paddingInline: 7,
            borderRadius: 999,
            backgroundColor: theme.isDark ? 'rgba(245,166,35,0.16)' : '#FFF6E6',
            border: `1px solid ${theme.mechanics.coinGold}`,
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            fontSize: 10.5,
            fontWeight: 900,
            color: theme.isDark ? theme.mechanics.coinGold : '#9A6305',
          }}
        >
          <span style={{ color: theme.mechanics.coinGold }}>●</span>
          <span>{economy.coins}</span>
        </div>
        <div
          style={{
            height: 28,
            paddingInline: 7,
            borderRadius: 999,
            backgroundColor: theme.isDark ? 'rgba(14,165,183,0.18)' : '#E6FAFD',
            border: '1px solid #0EA5B7',
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            fontSize: 10.5,
            fontWeight: 900,
            color: theme.isDark ? '#38BDF8' : '#0B7285',
          }}
        >
          <span style={{ fontSize: 9.5 }}>💎</span>
          <span>{economy.gems}</span>
        </div>
      </div>
    </header>
  );
}

interface EndlessBoosterDockProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  boosterMode: 'none' | 'hold_pick' | 'vaporize_pick';
  hasHeldPiece: boolean;
  canUndo: boolean;
  onUndo: () => void;
  onHoldToggle: () => void;
  onVaporizeToggle: () => void;
  onCancelMode: () => void;
}

export function EndlessBoosterDock({
  theme,
  economy,
  boosterMode,
  hasHeldPiece,
  canUndo,
  onUndo,
  onHoldToggle,
  onVaporizeToggle,
  onCancelMode,
}: EndlessBoosterDockProps) {
  const { t } = useI18n();
  return (
    <footer
      style={{
        width: '100%',
        paddingTop: 6,
        paddingBottom: `max(16px, env(safe-area-inset-bottom))`,
        paddingInline: 14,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        flexShrink: 0,
      }}
    >
      {boosterMode !== 'none' && (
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
          <span>
            {boosterMode === 'hold_pick' ? t('booster.holdPick') : t('booster.vaporizePick')}
          </span>
          <button type="button" onClick={onCancelMode} style={{ fontWeight: 900 }}>
            {t('common.cancel')}
          </button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 9, width: '100%', maxWidth: 380 }}>
        <button
          type="button"
          className="tactile-btn"
          data-testid="endless-undo-btn"
          disabled={!canUndo && economy.boosters.undo > 0}
          onClick={onUndo}
          style={{
            flex: 1,
            height: 50,
            borderRadius: 13,
            backgroundColor: theme.shell.cardBg,
            border: `1px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
            color: theme.text.primary,
            fontSize: 11,
            fontWeight: 800,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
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
          data-testid="endless-hold-btn"
          onClick={onHoldToggle}
          style={{
            flex: 1,
            height: 50,
            borderRadius: 13,
            backgroundColor: boosterMode === 'hold_pick' ? theme.text.accent : theme.shell.cardBg,
            border: `1px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
            color: boosterMode === 'hold_pick' ? '#FFFFFF' : theme.text.primary,
            fontSize: 11,
            fontWeight: 800,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
          }}
        >
          <span>🧲 {hasHeldPiece ? t('endless.drop') : t('booster.hold')}</span>
          <span style={{ fontSize: 10, opacity: 0.78 }}>{economy.boosters.hold}</span>
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="endless-vaporize-btn"
          onClick={onVaporizeToggle}
          style={{
            flex: 1,
            height: 50,
            borderRadius: 13,
            backgroundColor:
              boosterMode === 'vaporize_pick' ? theme.text.danger : theme.shell.cardBg,
            border: `1px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
            color: boosterMode === 'vaporize_pick' ? '#FFFFFF' : theme.text.primary,
            fontSize: 11,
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
