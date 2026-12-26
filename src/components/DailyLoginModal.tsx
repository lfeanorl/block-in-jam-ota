import { useState } from 'react';
import {
  DAILY_LOGIN_REWARDS,
  type DailyLoginRewardSpec,
} from '../core/EconomyStore';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';

interface DailyLoginModalProps {
  theme: ThemeDefinition;
  nextDay: number; // 1..7
  canClaim: boolean;
  onClaim: () => DailyLoginRewardSpec | null;
  onClose: () => void;
}

function getRewardIcon(r: DailyLoginRewardSpec): string {
  if (r.isGrand) return '🎁';
  if (r.gems) return '💎';
  if (r.coins) return '●';
  if (r.boosters?.hold || r.boosters?.override) return '🧲';
  if (r.boosters?.hint) return '💡';
  return '↩';
}

export function DailyLoginModal({
  theme,
  nextDay,
  canClaim,
  onClaim,
  onClose,
}: DailyLoginModalProps) {
  const { t } = useI18n();
  const [claimedReward, setClaimedReward] = useState<DailyLoginRewardSpec | null>(null);

  const handleClaim = () => {
    const res = onClaim();
    if (res) {
      setClaimedReward(res);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 130,
      }}
    >
      <div
        className="modal-card"
        data-testid="daily-login-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 368,
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.34)`,
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 19, fontWeight: 900, color: theme.text.primary }}>
              {t('login.title')}
            </h2>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: theme.text.secondary }}>
              {t('login.sub')}
            </span>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid="daily-login-close-btn"
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
              fontSize: 18,
              fontWeight: 800,
              color: theme.text.primary,
            }}
          >
            ×
          </button>
        </div>

        {claimedReward && (
          <div
            data-testid="daily-login-claimed-banner"
            style={{
              padding: '8px 12px',
              borderRadius: 12,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.22)' : '#E5F7EF',
              border: `1.5px solid ${theme.mechanics.ledActive}`,
              color: theme.text.success,
              fontSize: 12.5,
              fontWeight: 900,
              textAlign: 'center',
            }}
          >
            {t('login.claimedBanner', { n: claimedReward.day, reward: t(`login.r${claimedReward.day}`) })}
          </div>
        )}

        {/* Days 1–6 (3×2) + Day 7 Grand Chest */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {DAILY_LOGIN_REWARDS.slice(0, 6).map((spec) => {
            const isPastClaimed = canClaim ? spec.day < nextDay : spec.day <= nextDay;
            const isToday = canClaim && spec.day === nextDay;

            return (
              <div
                key={spec.day}
                data-login-day={spec.day}
                style={{
                  padding: '10px 6px',
                  borderRadius: 14,
                  backgroundColor: isPastClaimed
                    ? theme.isDark
                      ? 'rgba(16,185,129,0.16)'
                      : '#E5F7EF'
                    : isToday
                      ? theme.isDark
                        ? 'rgba(245,166,35,0.22)'
                        : '#FFF6E6'
                      : theme.shell.cardTop,
                  border: isToday
                    ? `2px solid ${theme.text.accent}`
                    : isPastClaimed
                      ? `1.5px solid ${theme.mechanics.ledActive}`
                      : `1px solid ${theme.surface.panelBorder}`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 4,
                  position: 'relative',
                }}
              >
                <span style={{ fontSize: 10, fontWeight: 900, color: theme.text.secondary }}>
                  {t('login.day', { n: spec.day })}
                </span>
                <span
                  style={{
                    fontSize: 20,
                    lineHeight: 1.1,
                    color: spec.coins ? theme.mechanics.coinGold : theme.text.primary,
                  }}
                >
                  {getRewardIcon(spec)}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    color: theme.text.primary,
                    lineHeight: 1.2,
                  }}
                >
                  {t(`login.r${spec.day}`)}
                </span>
                {isPastClaimed && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 6,
                      fontSize: 10,
                      fontWeight: 900,
                      color: theme.mechanics.ledActive,
                    }}
                  >
                    ✓
                  </span>
                )}
              </div>
            );
          })}

          {/* Day 7 Wide Grand Chest Card */}
          {(() => {
            const isPastClaimed = !canClaim && nextDay === 7;
            const isToday = canClaim && nextDay === 7;
            return (
              <div
                data-login-day={7}
                style={{
                  gridColumn: '1 / -1',
                  padding: '12px 14px',
                  borderRadius: 16,
                  background: isToday
                    ? 'linear-gradient(135deg, rgba(245,166,35,0.28), rgba(14,165,183,0.22))'
                    : theme.shell.cardTop,
                  border: `2px solid ${isPastClaimed ? theme.mechanics.ledActive : theme.mechanics.starFilled}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 28 }}>🎁</span>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: 12, fontWeight: 900, color: theme.mechanics.coinGold }}>
                      {t('login.grand')}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: theme.text.primary }}>
                      {t('login.r7')}
                    </div>
                  </div>
                </div>
                {isPastClaimed && (
                  <span style={{ fontSize: 14, fontWeight: 900, color: theme.mechanics.ledActive }}>
                    ✓
                  </span>
                )}
              </div>
            );
          })()}
        </div>

        {/* Action Button */}
        <button
          type="button"
          className="tactile-btn"
          data-testid="daily-login-claim-btn"
          onClick={() => (canClaim ? handleClaim() : onClose())}
          style={{
            width: '100%',
            height: 48,
            borderRadius: 14,
            background: canClaim
              ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
              : theme.shell.secondaryCtaBg,
            boxShadow: canClaim ? `0 4px 0 ${theme.shell.primaryCtaLip}` : 'none',
            border: canClaim ? 'none' : `1px solid ${theme.surface.panelBorder}`,
            color: canClaim ? theme.shell.primaryCtaText : theme.text.primary,
            fontSize: 14.5,
            fontWeight: 900,
          }}
        >
          {canClaim ? t('login.claim', { n: nextDay }) : t('login.tomorrow')}
        </button>
      </div>
    </div>
  );
}
