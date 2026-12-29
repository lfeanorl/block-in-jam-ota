import { useEffect, useState } from 'react';
import { soundEngine } from '../../audio/SoundEngine';
import {
  formatCountdownHMS,
  getDailyMissionsForDate,
  getLocalDateKey,
  getSecondsUntilNextLocalMidnight,
  type DailyChestReward,
  type DailyMissionsState,
} from '../../core/progression/dailyMissions';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { useI18n } from '../../i18n';
import {
  ClockTimerIcon,
  MissionSlotIcon,
  RewardChestIcon,
  VaultCalendarIcon,
} from '../art/UiIllustrationKit';

interface DailyMissionsModalProps {
  theme: ThemeDefinition;
  state: DailyMissionsState;
  onClaimMission: (missionId: string) => { coins: number; gems: number } | null;
  onClaimChest: (tier: 2 | 4) => DailyChestReward | null;
  onOpenDailyVault: () => void;
  onClose: () => void;
}

export function DailyMissionsModal({
  theme,
  state,
  onClaimMission,
  onClaimChest,
  onOpenDailyVault,
  onClose,
}: DailyMissionsModalProps) {
  const { t } = useI18n();
  const [countdownSec, setCountdownSec] = useState(() => getSecondsUntilNextLocalMidnight());
  const [todayKey, setTodayKey] = useState(() => getLocalDateKey());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdownSec(getSecondsUntilNextLocalMidnight());
      setTodayKey(getLocalDateKey());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const missions = getDailyMissionsForDate(todayKey);
  const isSameDay = state.dateKey === todayKey;
  const progressById = isSameDay ? state.progressById : {};
  const claimedIds = isSameDay ? state.claimedMissionIds : [];
  const completedCount = missions.filter((m) => (progressById[m.id] ?? 0) >= m.target).length;
  const chest2Claimed = isSameDay && state.claimedChest2;
  const chest4Claimed = isSameDay && state.claimedChest4;
  const chest2Ready = !chest2Claimed && completedCount >= 2;
  const chest4Ready = !chest4Claimed && completedCount >= 4;
  const trackPct = Math.min(100, Math.round((completedCount / 4) * 100));

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.isDark ? 'rgba(4, 8, 18, 0.78)' : 'rgba(22, 26, 34, 0.6)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        zIndex: 130,
      }}
    >
      <div
        className="modal-card"
        data-testid="daily-missions-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 382,
          maxHeight: '88dvh',
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.4)`,
          padding: 15,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          overflow: 'hidden',
        }}
      >
        {/* Sticky Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexShrink: 0 }}>
          <div style={{ minWidth: 0 }}>
            <h2 style={{ fontSize: 18.5, fontWeight: 900, color: theme.text.primary, lineHeight: 1.1 }}>
              {t('dm.title')}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 10.5, fontWeight: 800, color: theme.text.secondary }}>
                {t('dm.completedSub', { done: completedCount, streak: state.streakDays })}
              </span>
              <span
                data-testid="dm-countdown"
                style={{
                  fontSize: 10.2,
                  fontWeight: 900,
                  color: theme.text.accent,
                  backgroundColor: theme.surface.button,
                  padding: '2px 7px',
                  borderRadius: 999,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  whiteSpace: 'nowrap',
                }}
              >
                <ClockTimerIcon size={12} /> {t('dm.resetsIn', { time: formatCountdownHMS(countdownSec) })}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid="dm-close-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              fontSize: 18,
              fontWeight: 800,
              color: theme.text.primary,
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        {/* Daily Bonus Progress Track (2/4 Mid Chest & 4/4 Grand Chest) */}
        <section
          data-testid="dm-bonus-track"
          style={{
            padding: 11,
            borderRadius: 16,
            background: theme.isDark
              ? 'linear-gradient(135deg, rgba(245,166,35,0.16), rgba(14,165,183,0.14))'
              : 'linear-gradient(135deg, #FFF7E6, #E6FAFD)',
            border: `1.5px solid ${theme.mechanics.starFilled}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11.2, fontWeight: 900, color: theme.text.primary }}>
              {t('dm.bonusTitle')}
            </span>
            <span style={{ fontSize: 11, fontWeight: 900, color: theme.text.accent }}>
              {completedCount}/4
            </span>
          </div>

          <div
            style={{
              width: '100%',
              height: 8,
              borderRadius: 99,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${trackPct}%`,
                height: '100%',
                borderRadius: 99,
                background: 'linear-gradient(90deg, #F59E0B, #10B981)',
                transition: 'width 240ms ease',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
            <button
              type="button"
              className={chest2Ready ? 'chest-ready-pulse tactile-btn' : 'tactile-btn'}
              data-testid="dm-chest-2"
              disabled={!chest2Ready}
              onClick={() => {
                const res = onClaimChest(2);
                if (res) {
                  soundEngine.playCoinEarn();
                  showToast(t('dm.chestClaimed', { reward: t('dm.rewardCoins', { coins: res.coins }) }));
                }
              }}
              style={{
                padding: '7px 8px',
                borderRadius: 12,
                background: chest2Ready
                  ? 'linear-gradient(180deg, #FBC04E, #F59E0B)'
                  : chest2Claimed
                    ? theme.mechanics.ledActive
                    : theme.shell.cardTop,
                border: `1.5px solid ${chest2Ready ? '#FDE047' : chest2Claimed ? theme.mechanics.ledActive : theme.surface.panelBorder}`,
                color: chest2Ready ? '#23262B' : chest2Claimed ? '#FFFFFF' : theme.text.primary,
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                cursor: chest2Ready ? 'pointer' : 'default',
                textAlign: 'left',
              }}
            >
              <RewardChestIcon tier="mid" state={chest2Claimed ? 'open' : chest2Ready ? 'ready' : 'closed'} size={30} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 10, fontWeight: 900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t('dm.chest2')}
                </div>
                <div style={{ fontSize: 9.5, fontWeight: 800, opacity: 0.9 }}>
                  {chest2Claimed ? t('dm.claimed') : t('dm.rewardCoins', { coins: 120 })}
                </div>
              </div>
            </button>

            <button
              type="button"
              className={chest4Ready ? 'chest-ready-pulse tactile-btn' : 'tactile-btn'}
              data-testid="dm-chest-4"
              disabled={!chest4Ready}
              onClick={() => {
                const res = onClaimChest(4);
                if (res) {
                  soundEngine.playDiamondEarn();
                  showToast(t('dm.chestClaimed', { reward: t('dm.rewardChest4') }));
                }
              }}
              style={{
                padding: '7px 8px',
                borderRadius: 12,
                background: chest4Ready
                  ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                  : chest4Claimed
                    ? theme.mechanics.ledActive
                    : theme.shell.cardTop,
                border: `1.5px solid ${chest4Ready ? '#67E8F9' : chest4Claimed ? theme.mechanics.ledActive : theme.surface.panelBorder}`,
                color: chest4Ready || chest4Claimed ? '#FFFFFF' : theme.text.primary,
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                cursor: chest4Ready ? 'pointer' : 'default',
                textAlign: 'left',
              }}
            >
              <RewardChestIcon tier="grand" state={chest4Claimed ? 'open' : chest4Ready ? 'ready' : 'closed'} size={30} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 10, fontWeight: 900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t('dm.chest4')}
                </div>
                <div style={{ fontSize: 9.5, fontWeight: 800, opacity: 0.9 }}>
                  {chest4Claimed ? t('dm.claimed') : t('dm.rewardChest4')}
                </div>
              </div>
            </button>
          </div>
        </section>

        {toast && (
          <div
            data-testid="dm-feedback-toast"
            style={{
              padding: '7px 10px',
              borderRadius: 10,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.22)' : '#E5F7EF',
              border: `1.5px solid ${theme.mechanics.ledActive}`,
              color: theme.text.success,
              fontSize: 11.5,
              fontWeight: 900,
              textAlign: 'center',
              flexShrink: 0,
            }}
          >
            {toast}
          </div>
        )}

        {/* 4 Daily Mission Cards */}
        <div
          className="level-grid-scroll"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            paddingRight: 2,
          }}
        >
          {missions.map((def) => {
            const cur = progressById[def.id] ?? 0;
            const claimed = claimedIds.includes(def.id);
            const ready = !claimed && cur >= def.target;
            const pct = Math.min(100, Math.round((cur / def.target) * 100));
            const rewardText =
              def.gems > 0
                ? t('dm.rewardGems', { gems: def.gems })
                : t('dm.rewardCoins', { coins: def.coins });

            return (
              <div
                key={def.id}
                data-dm-card={def.id}
                style={{
                  padding: '10px 11px',
                  borderRadius: 15,
                  backgroundColor: ready
                    ? theme.isDark
                      ? 'rgba(16,185,129,0.16)'
                      : '#ECFDF5'
                    : theme.shell.cardTop,
                  border: `1.5px solid ${
                    ready ? '#10B981' : claimed ? theme.mechanics.ledActive : theme.surface.panelBorder
                  }`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 11,
                    backgroundColor: theme.surface.button,
                    border: `1px solid ${theme.surface.panelBorder}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <MissionSlotIcon slot={def.slot} size={24} />
                </div>

                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t(`dm.m.${def.id}.t`)}
                  </div>
                  <div style={{ fontSize: 10.3, fontWeight: 600, color: theme.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t(`dm.m.${def.id}.d`)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1 }}>
                    <div
                      style={{
                        flex: 1,
                        height: 6,
                        borderRadius: 99,
                        backgroundColor: theme.surface.button,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          borderRadius: 99,
                          backgroundColor: claimed || ready ? '#10B981' : theme.text.accent,
                          transition: 'width 200ms ease',
                        }}
                      />
                    </div>
                    <span
                      data-dm-progress={def.id}
                      style={{ fontSize: 9.8, fontWeight: 900, color: theme.text.secondary, whiteSpace: 'nowrap' }}
                    >
                      {Math.min(cur, def.target)}/{def.target}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className={ready ? 'chest-ready-pulse tactile-btn' : undefined}
                  data-dm-claim={def.id}
                  disabled={!ready}
                  onClick={() => {
                    const res = onClaimMission(def.id);
                    if (res) {
                      if (res.gems > 0) soundEngine.playDiamondEarn();
                      else soundEngine.playCoinEarn();
                      showToast(t('dm.toastClaimed'));
                    }
                  }}
                  style={{
                    minWidth: 68,
                    height: 36,
                    paddingInline: 8,
                    borderRadius: 10,
                    background: ready
                      ? 'linear-gradient(180deg, #10B981, #059669)'
                      : claimed
                        ? theme.mechanics.ledActive
                        : theme.surface.button,
                    border: ready || claimed ? 'none' : `1px solid ${theme.surface.panelBorder}`,
                    color: ready || claimed ? '#FFFFFF' : theme.text.primary,
                    fontSize: 10.2,
                    fontWeight: 900,
                    cursor: ready ? 'pointer' : 'default',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: 1.15,
                    flexShrink: 0,
                  }}
                >
                  {claimed ? (
                    <span>{t('dm.claimed')}</span>
                  ) : ready ? (
                    <>
                      <span>{t('dm.claim')}</span>
                      <span style={{ fontSize: 8.8, opacity: 0.92 }}>{rewardText}</span>
                    </>
                  ) : (
                    <span>{rewardText}</span>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Shortcut to Daily 5×5 Vault Calendar */}
        <button
          type="button"
          className="tactile-btn"
          data-testid="dm-open-vault-btn"
          onClick={() => {
            soundEngine.playUiClick();
            onOpenDailyVault();
          }}
          style={{
            width: '100%',
            height: 38,
            borderRadius: 12,
            backgroundColor: theme.shell.cardBg,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
            fontSize: 11.8,
            fontWeight: 900,
            color: theme.text.primary,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            flexShrink: 0,
          }}
        >
          <VaultCalendarIcon size={16} />
          {t('dm.dailyVaultBtn')}
        </button>
      </div>
    </div>
  );
}
