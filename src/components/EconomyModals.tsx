import type { BoosterType } from '../core/types';
import {
  CONTINUE_COST_COINS,
  LIVES_REFILL_COST_COINS,
  type StarChestReward,
} from '../core/EconomyStore';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';
import {
  CoinIcon,
  GemIcon,
  HeartIcon,
  RewardChestIcon,
} from './art/UiIllustrationKit';

const BOOSTER_KEY: Record<BoosterType, string> = {
  undo: 'booster.undo',
  hold: 'booster.hold',
  override: 'booster.overrideFull',
  hint: 'booster.hint',
};

interface FailRescueModalProps {
  fillPercent: number;
  remainingBlocks: number;
  streak: number;
  coins: number;
  theme: ThemeDefinition;
  onContinueWithCoins: () => void;
  onContinueWithAd: () => void;
  onGiveUp: () => void;
}

export function FailRescueModal({
  fillPercent,
  remainingBlocks,
  streak,
  coins,
  theme,
  onContinueWithCoins,
  onContinueWithAd,
  onGiveUp,
}: FailRescueModalProps) {
  const { t } = useI18n();
  const canAfford = coins >= CONTINUE_COST_COINS;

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
        zIndex: 115,
      }}
    >
      <div
        className="modal-card"
        data-testid="fail-rescue-modal"
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 350,
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `2px solid ${theme.text.danger}`,
          padding: 22,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(35,38,43,0.3)`,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            alignSelf: 'center',
            padding: '4px 12px',
            borderRadius: 999,
            backgroundColor: theme.isDark ? 'rgba(229,72,77,0.2)' : '#FEECEC',
            color: theme.text.danger,
            border: `1px solid ${theme.text.danger}44`,
            fontSize: 11.5,
            fontWeight: 900,
          }}
        >
          {t('fail.badge')}
        </div>

        <h2 style={{ fontSize: 22, fontWeight: 900, color: theme.text.primary }}>
          {t('fail.title')}
        </h2>

        <div style={{ display: 'flex', gap: 10 }}>
          <div
            style={{
              flex: 1,
              padding: '10px 8px',
              borderRadius: 12,
              backgroundColor: theme.background.app,
              border: `1px solid ${theme.surface.panelBorder}`,
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary }}>
              {t('fail.fill')}
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: theme.text.success }}>
              %{fillPercent}
            </div>
          </div>
          <div
            style={{
              flex: 1,
              padding: '10px 8px',
              borderRadius: 12,
              backgroundColor: theme.background.app,
              border: `1px solid ${theme.surface.panelBorder}`,
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary }}>
              {t('fail.remaining')}
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: theme.text.primary }}>
              {remainingBlocks}
            </div>
          </div>
        </div>

        {streak >= 2 && (
          <div
            style={{
              padding: '8px 10px',
              borderRadius: 11,
              backgroundColor: theme.isDark ? 'rgba(245,166,35,0.16)' : '#FFF6E6',
              border: `1.5px solid ${theme.mechanics.starFilled}`,
              color: theme.isDark ? '#FDE047' : '#9A6305',
              fontSize: 12,
              fontWeight: 800,
              lineHeight: 1.35,
            }}
          >
            {t('fail.streakWarn', { n: streak })}
          </div>
        )}

        <button
          type="button"
          className="tactile-btn"
          data-testid="rescue-continue-btn"
          disabled={!canAfford}
          onClick={onContinueWithCoins}
          style={{
            width: '100%',
            height: 52,
            borderRadius: 14,
            background: canAfford
              ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
              : theme.surface.buttonDisabled,
            boxShadow: canAfford ? `0 4px 0 ${theme.shell.primaryCtaLip}` : 'none',
            color: canAfford ? '#FFFFFF' : theme.text.muted,
            fontSize: 14,
            fontWeight: 900,
            cursor: canAfford ? 'pointer' : 'not-allowed',
          }}
        >
          {t('fail.continue', { cost: CONTINUE_COST_COINS })}
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="rescue-ad-btn"
          onClick={onContinueWithAd}
          style={{
            width: '100%',
            height: 42,
            borderRadius: 12,
            backgroundColor: theme.isDark ? 'rgba(16,185,129,0.2)' : '#E5F7EF',
            border: `1.5px solid ${theme.mechanics.ledActive}`,
            color: theme.text.success,
            fontSize: 13,
            fontWeight: 800,
          }}
        >
          {t('fail.watchAd')}
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="rescue-giveup-btn"
          onClick={onGiveUp}
          style={{
            width: '100%',
            height: 40,
            borderRadius: 11,
            backgroundColor: theme.background.app,
            border: `1px solid ${theme.surface.panelBorder}`,
            color: theme.text.secondary,
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {t('fail.giveUp')}
        </button>
      </div>
    </div>
  );
}

interface OutOfLivesModalProps {
  coins: number;
  countdownText: string;
  theme: ThemeDefinition;
  onRefillWithCoins: () => void;
  onWatchAdForLife: () => void;
  onClose: () => void;
}

export function OutOfLivesModal({
  coins,
  countdownText,
  theme,
  onRefillWithCoins,
  onWatchAdForLife,
  onClose,
}: OutOfLivesModalProps) {
  const { t } = useI18n();
  const canAfford = coins >= LIVES_REFILL_COST_COINS;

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
        data-testid="out-of-lives-modal"
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 340,
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          padding: 24,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(35,38,43,0.3)`,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center' }}><HeartIcon size={42} /></div>
        <h2 style={{ fontSize: 21, fontWeight: 900, color: theme.text.primary }}>
          {t('lives.title')}
        </h2>
        <p style={{ fontSize: 13, color: theme.text.secondary }}>
          {t('lives.next')} <strong>{countdownText}</strong>
        </p>

        <button
          type="button"
          className="tactile-btn"
          disabled={!canAfford}
          onClick={onRefillWithCoins}
          style={{
            width: '100%',
            height: 48,
            borderRadius: 13,
            background: canAfford
              ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
              : theme.surface.buttonDisabled,
            boxShadow: canAfford ? `0 3.5px 0 ${theme.shell.primaryCtaLip}` : 'none',
            color: canAfford ? '#FFFFFF' : theme.text.muted,
            fontSize: 14,
            fontWeight: 900,
          }}
        >
          {t('lives.refill', { cost: LIVES_REFILL_COST_COINS })}
        </button>

        <button
          type="button"
          className="tactile-btn"
          onClick={onWatchAdForLife}
          style={{
            width: '100%',
            height: 44,
            borderRadius: 12,
            backgroundColor: theme.isDark ? 'rgba(16,185,129,0.2)' : '#E5F7EF',
            border: `1.5px solid ${theme.mechanics.ledActive}`,
            color: theme.text.success,
            fontSize: 13.5,
            fontWeight: 800,
          }}
        >
          {t('lives.watchAd')}
        </button>

        <button
          type="button"
          className="tactile-btn"
          onClick={onClose}
          style={{
            width: '100%',
            height: 40,
            borderRadius: 11,
            backgroundColor: theme.background.app,
            border: `1px solid ${theme.surface.panelBorder}`,
            color: theme.text.secondary,
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {t('common.close')}
        </button>
      </div>
    </div>
  );
}

interface StarChestModalProps {
  reward: StarChestReward;
  theme: ThemeDefinition;
  onClose: () => void;
}

export function StarChestModal({ reward, theme, onClose }: StarChestModalProps) {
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
        zIndex: 125,
      }}
    >
      <div
        className="modal-card"
        data-testid="star-chest-modal"
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 330,
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `2px solid ${theme.mechanics.starFilled}`,
          padding: 24,
          boxShadow: `0 6px 0 #C78212, 0 24px 54px rgba(245,166,35,0.28)`,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <RewardChestIcon tier="grand" state="open" size={58} />
        <h2 style={{ fontSize: 21, fontWeight: 900, color: theme.text.primary }}>
          {t('chest.title')}
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, width: '100%' }}>
          <div
            style={{
              padding: '9px 12px',
              borderRadius: 12,
              backgroundColor: theme.isDark ? 'rgba(245,166,35,0.16)' : '#FFF6E6',
              border: `1px solid ${theme.mechanics.starFilled}`,
              fontSize: 15,
              fontWeight: 900,
              color: theme.isDark ? theme.mechanics.coinGold : '#9A6305',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            +{reward.coins} <CoinIcon size={17} />
          </div>
          {reward.gems > 0 && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 12,
                backgroundColor: theme.isDark ? 'rgba(14,165,183,0.18)' : '#E6FAFD',
                border: '1px solid #0EA5B7',
                fontSize: 15,
                fontWeight: 900,
                color: theme.isDark ? '#38BDF8' : '#0B7285',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              +{reward.gems} <GemIcon size={17} />
            </div>
          )}
          {reward.boosters.map((b, i) => (
            <div
              key={`${b.type}-${i}`}
              style={{
                padding: '8px 12px',
                borderRadius: 12,
                backgroundColor: theme.background.app,
                border: `1px solid ${theme.surface.panelBorder}`,
                fontSize: 13.5,
                fontWeight: 800,
                color: theme.text.primary,
              }}
            >
              +{b.count} {t(BOOSTER_KEY[b.type])}
            </div>
          ))}
        </div>

        <button
          type="button"
          className="tactile-btn"
          onClick={onClose}
          style={{
            width: '100%',
            height: 46,
            borderRadius: 13,
            background: `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`,
            boxShadow: '0 3.5px 0 #B87810',
            color: '#23262B',
            fontSize: 14.5,
            fontWeight: 900,
            marginTop: 4,
          }}
        >
          {t('chest.great')}
        </button>
      </div>
    </div>
  );
}
