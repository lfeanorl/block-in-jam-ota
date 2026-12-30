import type { ThemeDefinition } from '../../core/ThemeConfig';
import { ENDLESS_RESCUE_COST } from '../../core/EndlessEngine';
import { useI18n } from '../../i18n';

interface EndlessGameOverModalProps {
  theme: ThemeDefinition;
  score: number;
  coinReward: number;
  isNewRecord: boolean;
  rescueUsed: boolean;
  titleOverride?: string;
  rescueLabelOverride?: string;
  rescueAdLabelOverride?: string;
  onRescueCoins: () => void;
  onRescueAd: () => Promise<void>;
  onOpenLeaderboard: () => void;
  onFinishSession: () => void;
}

export function EndlessGameOverModal({
  theme,
  score,
  coinReward,
  isNewRecord,
  rescueUsed,
  titleOverride,
  rescueLabelOverride,
  rescueAdLabelOverride,
  onRescueCoins,
  onRescueAd,
  onOpenLeaderboard,
  onFinishSession,
}: EndlessGameOverModalProps) {
  const { t } = useI18n();
  return (
    <div
      className="modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        zIndex: 120,
      }}
    >
      <div
        className="modal-card"
        data-testid="endless-gameover-modal"
        style={{
          width: '100%',
          maxWidth: 340,
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}`,
          padding: 22,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <h2 style={{ fontSize: 22, fontWeight: 900, color: theme.text.primary }}>
          {titleOverride ?? t('endless.gameOver')}
        </h2>
        {isNewRecord && (
          <span
            style={{
              alignSelf: 'center',
              padding: '3px 10px',
              borderRadius: 99,
              backgroundColor: theme.mechanics.coinGold,
              color: '#23262B',
              fontSize: 11,
              fontWeight: 900,
            }}
          >
            {t('endless.newRecord')}
          </span>
        )}
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ flex: 1, padding: 10, borderRadius: 12, backgroundColor: theme.surface.button }}>
            <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t('endless.score')}</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: theme.text.primary }}>{score}</div>
          </div>
          <div style={{ flex: 1, padding: 10, borderRadius: 12, backgroundColor: theme.surface.button }}>
            <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t('endless.coins')}</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: theme.mechanics.coinGold }}>
              +{coinReward} ●
            </div>
          </div>
        </div>

        {!rescueUsed && (
          <>
            <button
              type="button"
              className="tactile-btn"
              data-testid="endless-rescue-btn"
              onClick={onRescueCoins}
              style={{
                width: '100%',
                height: 48,
                borderRadius: 13,
                background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
                boxShadow: `0 4px 0 ${theme.shell.primaryCtaLip}`,
                color: theme.shell.primaryCtaText,
                fontSize: 13.5,
                fontWeight: 900,
              }}
            >
              {rescueLabelOverride ?? t('endless.rescue', { cost: ENDLESS_RESCUE_COST })}
            </button>
            <button
              type="button"
              className="tactile-btn"
              onClick={onRescueAd}
              style={{
                width: '100%',
                height: 40,
                borderRadius: 11,
                backgroundColor: theme.text.success,
                color: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 800,
              }}
            >
              {rescueAdLabelOverride ?? t('endless.rescueAd')}
            </button>
          </>
        )}

        <button
          type="button"
          className="tactile-btn"
          data-testid="endless-leaderboard-btn"
          onClick={onOpenLeaderboard}
          style={{
            width: '100%',
            height: 42,
            borderRadius: 12,
            background: 'linear-gradient(180deg, #22D3EE, #0891B2)',
            color: '#FFFFFF',
            fontSize: 13.5,
            fontWeight: 900,
          }}
        >
          {t('endless.rankBtn')}
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="endless-finish-btn"
          data-ui-sound="back"
          onClick={onFinishSession}
          style={{
            width: '100%',
            height: 42,
            borderRadius: 12,
            backgroundColor: theme.shell.secondaryCtaBg,
            border: `1px solid ${theme.surface.panelBorder}`,
            color: theme.text.primary,
            fontSize: 13.5,
            fontWeight: 800,
          }}
        >
          {t('endless.finishBtn')}
        </button>
      </div>
    </div>
  );
}
