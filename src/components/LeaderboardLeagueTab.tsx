import { useEffect, useState } from 'react';
import {
  LEAGUE_GROUP_SIZE,
  claimWeeklyLeagueReward,
  fetchWeeklyLeague,
  type LeagueTier,
  type PendingLeagueReward,
  type WeeklyLeagueResult,
} from '../core/leagues/leagueService';
import type { ProfileFrameId } from '../core/CosmeticRegistry';
import type { PlayerProfile } from '../core/LeaderboardService';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';

interface LeaderboardLeagueTabProps {
  theme: ThemeDefinition;
  profile: PlayerProfile;
  activeFrameId: ProfileFrameId;
  onClaimReward: (reward: PendingLeagueReward) => void;
}

const TIER_META: Record<LeagueTier, { icon: string; color: string }> = {
  bronze: { icon: '🥉', color: '#CD7F32' },
  silver: { icon: '🥈', color: '#94A3B8' },
  gold: { icon: '🥇', color: '#F59E0B' },
  platinum: { icon: '💠', color: '#06B6D4' },
  diamond: { icon: '💎', color: '#8B5CF6' },
};

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function LeaderboardLeagueTab({
  theme,
  profile,
  activeFrameId,
  onClaimReward,
}: LeaderboardLeagueTabProps) {
  const { t, lang } = useI18n();
  const [data, setData] = useState<WeeklyLeagueResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    void fetchWeeklyLeague(profile, activeFrameId).then((res) => {
      if (!alive) return;
      setData(res);
      setSecondsLeft(res.secondsLeft);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [profile, activeFrameId]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (loading || !data) {
    return (
      <div style={{ padding: '32px 14px', textAlign: 'center', fontSize: 12.5, fontWeight: 700, color: theme.text.secondary }}>
        {t('lb.loading')}
      </div>
    );
  }

  const tierMeta = TIER_META[data.tier];
  const pending = data.pendingReward;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0, flex: 1 }}>
      {/* Tier + Live Countdown Header */}
      <div
        data-testid="league-header"
        style={{
          padding: '9px 11px',
          borderRadius: 13,
          backgroundColor: theme.shell.cardTop,
          border: `1.5px solid ${tierMeta.color}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
          <span style={{ fontSize: 22 }}>{tierMeta.icon}</span>
          <div style={{ minWidth: 0 }}>
            <div data-testid="league-tier-badge" style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary }}>
              {t(`league.tier.${data.tier}`)}
            </div>
            <div style={{ fontSize: 9.8, fontWeight: 700, color: theme.text.secondary }}>
              {data.weekKey} · {data.entries.length}/{LEAGUE_GROUP_SIZE}
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: 9, fontWeight: 800, color: theme.text.secondary }}>{t('league.timeLeft')}</div>
          <div data-testid="league-countdown" style={{ fontSize: 11.5, fontWeight: 900, color: tierMeta.color }}>
            {formatDuration(secondsLeft)}
          </div>
        </div>
      </div>

      {/* Pending Week-End Reward */}
      {pending && (
        <div
          data-testid="league-reward-card"
          style={{
            padding: 10,
            borderRadius: 12,
            backgroundColor: theme.isDark ? 'rgba(245,166,35,0.16)' : '#FFFBEB',
            border: `1.5px solid ${theme.mechanics.starFilled}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11.5, fontWeight: 900, color: theme.text.primary }}>{t('league.rewardTitle')}</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: theme.text.secondary }}>
              {t('league.rewardSub', { coins: pending.coins, gems: pending.gems })}
            </div>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid="league-claim-btn"
            onClick={() => {
              const claimed = claimWeeklyLeagueReward();
              if (!claimed) return;
              onClaimReward(claimed);
              setData({ ...data, pendingReward: null });
              setToast(t('league.claimedToast'));
              window.setTimeout(() => setToast(null), 2200);
            }}
            style={{
              height: 32,
              paddingInline: 11,
              borderRadius: 9,
              backgroundColor: theme.mechanics.ledActive,
              color: '#FFFFFF',
              fontSize: 11,
              fontWeight: 900,
              whiteSpace: 'nowrap',
            }}
          >
            {t('league.claimBtn')}
          </button>
        </div>
      )}

      {toast && (
        <div style={{ fontSize: 11, fontWeight: 900, color: theme.text.success, textAlign: 'center', flexShrink: 0 }}>
          {toast}
        </div>
      )}

      {/* Zone Legend */}
      <div style={{ display: 'flex', gap: 6, fontSize: 9.5, fontWeight: 800, flexShrink: 0 }}>
        <span style={{ color: '#10B981' }}>▲ {t('league.promoteZone')}</span>
        <span style={{ color: '#EF4444', marginLeft: 'auto' }}>▼ {t('league.demoteZone')}</span>
      </div>

      {/* Scrollable 30-Seat List */}
      <div
        className="level-grid-scroll"
        style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4, paddingRight: 2 }}
      >
        {data.entries.map((entry) => {
          const isPromote = entry.zone === 'promote';
          const isDemote = entry.zone === 'demote';
          const borderColor = entry.isCurrentPlayer
            ? theme.text.accent
            : isPromote
              ? '#10B981'
              : isDemote
                ? '#EF4444'
                : theme.surface.panelBorder;
          const bgColor = entry.isCurrentPlayer
            ? theme.isDark
              ? 'rgba(240,93,35,0.2)'
              : '#FFF2EB'
            : isPromote
              ? theme.isDark
                ? 'rgba(16,185,129,0.1)'
                : '#ECFDF5'
              : isDemote
                ? theme.isDark
                  ? 'rgba(239,68,68,0.1)'
                  : '#FEF2F2'
                : theme.shell.cardTop;

          return (
            <div
              key={entry.uid}
              data-league-rank={entry.rank}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 9px',
                borderRadius: 11,
                backgroundColor: bgColor,
                border: `${entry.isCurrentPlayer ? 1.5 : 1}px solid ${borderColor}`,
              }}
            >
              <span
                style={{
                  width: 24,
                  textAlign: 'center',
                  fontSize: 11,
                  fontWeight: 900,
                  color: isPromote ? '#10B981' : isDemote ? '#EF4444' : theme.text.secondary,
                  flexShrink: 0,
                }}
              >
                #{entry.rank}
              </span>
              <span style={{ flex: 1, fontSize: 12, fontWeight: 800, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {entry.countryFlag} {entry.name}
              </span>
              <span style={{ fontSize: 12, fontWeight: 900, color: theme.text.accent, flexShrink: 0 }}>
                {entry.score.toLocaleString(lang)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
