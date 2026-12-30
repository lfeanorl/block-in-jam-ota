import type { LevelConfig, WinRewardSummary } from '../core/types';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { TOTAL_LEVELS } from '../core/LevelGenerator';
import { useI18n } from '../i18n';
import {
  CoinIcon,
  GemIcon,
  MetallicStar3D,
  StreakFlameIcon,
  VictoryBurstOverlay,
} from './art/UiIllustrationKit';

interface WinModalProps {
  level: LevelConfig;
  movesUsed: number;
  stars: 1 | 2 | 3;
  reward: WinRewardSummary | null;
  streak: number;
  theme: ThemeDefinition;
  onNext: () => void;
  onReplay: () => void;
  onGoHome: () => void;
}

export function WinModal({
  level,
  movesUsed,
  stars,
  reward,
  streak,
  theme,
  onNext,
  onReplay,
  onGoHome,
}: WinModalProps) {
  const { t } = useI18n();
  const isDailyLevel = level.id > TOTAL_LEVELS;
  const isFinalLevel = level.id === TOTAL_LEVELS;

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
        padding: 22,
        zIndex: 100,
      }}
    >
      <div
        className="modal-card"
        data-testid="win-modal"
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 350,
          borderRadius: 26,
          backgroundColor: theme.surface.modalCard,
          border: `2px solid ${theme.surface.modalBorder}`,
          padding: 24,
          boxShadow: `0 7px 0 ${theme.surface.modalLip}, 0 26px 56px rgba(35,38,43,0.34)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 11,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <VictoryBurstOverlay accent={theme.mechanics.starFilled} />
        <div
          style={{
            padding: '4px 12px',
            borderRadius: 999,
            backgroundColor: theme.isDark ? 'rgba(16,185,129,0.2)' : '#E5F7EF',
            border: `1.5px solid ${theme.mechanics.ledActive}`,
            color: theme.text.success,
            fontSize: 11.5,
            fontWeight: 900,
            letterSpacing: '0.06em',
            position: 'relative',
            zIndex: 1,
          }}
        >
          {t('win.full')}
        </div>

        <div data-earned-stars={stars} style={{ display: 'flex', alignItems: 'flex-end', gap: 10, paddingTop: 6, position: 'relative', zIndex: 1 }}>
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className="star-pop"
              style={{
                animationDelay: `${n * 90}ms`,
                transform: n === 2 ? 'translateY(-6px)' : undefined,
                display: 'inline-flex',
              }}
            >
              <MetallicStar3D filled={n <= stars} size={n === 2 ? 52 : 42} />
            </span>
          ))}
        </div>

        <h2 style={{ fontSize: 21, fontWeight: 900, color: theme.text.primary, position: 'relative', zIndex: 1 }}>
          {isDailyLevel ? t('topbar.dailyVault') : isFinalLevel ? t('win.final') : t('win.done', { id: level.id })}
        </h2>

        {/* Coin, Gem & Booster Reward Summary */}
        {reward && (reward.totalCoins > 0 || reward.gemsEarned > 0 || Boolean(reward.boosterEarned)) && (
          <div
            data-testid="win-coin-reward"
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 13,
              backgroundColor: theme.isDark ? 'rgba(245,166,35,0.16)' : '#FFF6E6',
              border: `1.5px solid ${theme.mechanics.coinGold}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              fontSize: 12.5,
              fontWeight: 800,
              color: theme.isDark ? theme.mechanics.coinGold : '#9A6305',
              position: 'relative',
              zIndex: 1,
            }}
          >
            <span>
              {reward.isReplay
                ? t('win.replayReward')
                : reward.gemsEarned > 0
                  ? t('win.bossReward')
                  : reward.starBonusCoins > 0
                    ? t('win.starBonus', { base: reward.baseCoins, bonus: reward.starBonusCoins })
                    : t('win.vaultReward')}
            </span>
            <span style={{ fontSize: 14, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              {reward.totalCoins > 0 && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  +{reward.totalCoins} <CoinIcon size={15} />
                </span>
              )}
              {reward.gemsEarned > 0 && (
                <span style={{ color: '#0EA5B7', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  +{reward.gemsEarned} <GemIcon size={15} />
                </span>
              )}
              {reward.boosterEarned && (
                <span style={{ color: theme.text.success, fontSize: 12, whiteSpace: 'nowrap' }}>
                  +1 {t(`booster.${reward.boosterEarned}`)}
                </span>
              )}
            </span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, width: '100%', position: 'relative', zIndex: 1 }}>
          <div
            style={{
              flex: 1,
              padding: '8px 6px',
              borderRadius: 12,
              backgroundColor: theme.background.app,
              border: `1px solid ${theme.surface.panelBorder}`,
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 700, color: theme.text.secondary }}>{t('win.moves')}</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: theme.text.primary }}>{movesUsed}</div>
          </div>
          <div
            style={{
              flex: 1,
              padding: '8px 6px',
              borderRadius: 12,
              backgroundColor: theme.background.app,
              border: `1px solid ${theme.surface.panelBorder}`,
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 700, color: theme.text.secondary }}>{t('win.streak')}</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: theme.text.success, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
              {streak} <StreakFlameIcon size={16} />
            </div>
          </div>
        </div>

        <button
          type="button"
          className="tactile-btn"
          data-testid="win-next-btn"
          data-ui-sound="confirm"
          onClick={onNext}
          style={{
            width: '100%',
            height: 50,
            borderRadius: 14,
            background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
            boxShadow: `0 4px 0 ${theme.shell.primaryCtaLip}, 0 10px 20px rgba(240,93,35,0.24)`,
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: 900,
            position: 'relative',
            zIndex: 1,
          }}
        >
          {isFinalLevel ? t('win.playAgain') : t('win.next')}
        </button>

        <div style={{ display: 'flex', gap: 8, width: '100%', position: 'relative', zIndex: 1 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="win-home-btn"
            data-ui-sound="back"
            onClick={onGoHome}
            style={{
              flex: 1,
              height: 40,
              borderRadius: 11,
              backgroundColor: theme.background.app,
              border: `1px solid ${theme.surface.panelBorder}`,
              color: theme.text.primary,
              fontSize: 12.5,
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              whiteSpace: 'nowrap',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 10.5L12 3L21 10.5V20A1 1 0 0 1 20 21H15V14H9V21H4A1 1 0 0 1 3 20V10.5Z"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
            </svg>
            {t('win.home')}
          </button>
          <button
            type="button"
            className="tactile-btn"
            data-testid="win-replay-btn"
            onClick={onReplay}
            style={{
              flex: 1,
              height: 40,
              borderRadius: 11,
              backgroundColor: theme.background.app,
              border: `1px solid ${theme.surface.panelBorder}`,
              color: theme.text.secondary,
              fontSize: 12.5,
              fontWeight: 800,
              whiteSpace: 'nowrap',
            }}
          >
            {t('win.replay')}
          </button>
        </div>
      </div>
    </div>
  );
}
