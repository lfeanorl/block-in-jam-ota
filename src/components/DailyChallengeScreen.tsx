import { useMemo, useState } from 'react';
import {
  DAILY_UNLOCK_PAST_COST,
  MONTHLY_MILESTONES,
  getTodayDateKey,
  type DailyMilestone,
  type DailySaveState,
} from '../core/DailyChallenge';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';

interface DailyChallengeScreenProps {
  theme: ThemeDefinition;
  dailyState: DailySaveState;
  coins: number;
  todayKey?: string;
  onStartDaily: (dateKey: string) => void;
  onUnlockPastWithCoins: (dateKey: string) => boolean;
  onUnlockPastWithAd: (dateKey: string) => Promise<boolean>;
  onClaimMilestone: (monthPrefix: string, daysRequired: number) => DailyMilestone | null;
  onBack: () => void;
}

export function DailyChallengeScreen({
  theme,
  dailyState,
  coins,
  todayKey: todayKeyProp,
  onStartDaily,
  onUnlockPastWithCoins,
  onUnlockPastWithAd,
  onClaimMilestone,
  onBack,
}: DailyChallengeScreenProps) {
  const { t, formatDateShort, formatMonthYear, weekdays } = useI18n();
  const todayKey = todayKeyProp ?? getTodayDateKey();
  const { year, month0, todayNum, monthPrefix } = useMemo(() => {
    const [y, m, d] = todayKey.split('-').map(Number);
    return {
      year: y,
      month0: (m || 1) - 1,
      todayNum: d || 1,
      monthPrefix: `${y}-${String(m || 1).padStart(2, '0')}`,
    };
  }, [todayKey]);

  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2200);
  };

  // Build calendar grid starting Monday
  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month0, 1).getDay(); // 0=Sun..6=Sat
    const leadingBlanks = (firstDay + 6) % 7;
    const totalDays = new Date(year, month0 + 1, 0).getDate();
    const cells: Array<{ day: number; dateKey: string } | null> = [];
    for (let i = 0; i < leadingBlanks; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      cells.push({
        day: d,
        dateKey: `${monthPrefix}-${String(d).padStart(2, '0')}`,
      });
    }
    return cells;
  }, [year, month0, monthPrefix]);

  const monthCompleted = dailyState.completedDates.filter((d) =>
    d.startsWith(monthPrefix)
  ).length;

  const isSelectedToday = selectedDateKey === todayKey;
  const isSelectedDone = dailyState.completedDates.includes(selectedDateKey);
  const isSelectedUnlocked = dailyState.unlockedPastDates.includes(selectedDateKey);
  const canPlaySelected = isSelectedToday || isSelectedDone || isSelectedUnlocked;

  return (
    <div
      data-testid="daily-screen"
      className="ambient-host-layer"
      style={{
        width: '100%',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        color: theme.text.primary,
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <header
        style={{
          width: '100%',
          paddingTop: `max(12px, env(safe-area-inset-top))`,
          paddingBottom: 11,
          paddingInline: 14,
          backgroundColor: theme.surface.topBar,
          borderBottom: `1.5px solid ${theme.surface.panelBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          className="tactile-btn"
          data-testid="daily-back-btn"
          onClick={onBack}
          style={{
            height: 36,
            paddingInline: 11,
            borderRadius: 10,
            backgroundColor: theme.shell.cardBg,
            border: `1px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
            fontSize: 12,
            fontWeight: 800,
            color: theme.text.primary,
          }}
        >
          {t('common.backHome')}
        </button>

        <h1 style={{ fontSize: 16, fontWeight: 900, color: theme.text.primary }}>
          {t('daily.title')}
        </h1>

        <div
          style={{
            height: 32,
            paddingInline: 10,
            borderRadius: 999,
            backgroundColor: theme.shell.cardBg,
            border: `1px solid ${theme.mechanics.coinGold}`,
            fontSize: 11.5,
            fontWeight: 900,
            color: theme.mechanics.coinGold,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <span>●</span>
          <span>{coins}</span>
        </div>
      </header>

      <main
        className="level-grid-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          paddingInline: 16,
          paddingTop: 14,
          paddingBottom: `max(24px, env(safe-area-inset-bottom))`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        {toast && (
          <div
            style={{
              width: '100%',
              maxWidth: 400,
              padding: '8px 12px',
              borderRadius: 11,
              backgroundColor: theme.text.success,
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 800,
              textAlign: 'center',
            }}
          >
            {toast}
          </div>
        )}

        {/* Monthly Trophy Progress Card (3 / 10 / 20) */}
        <section
          data-testid="daily-trophy-bar"
          style={{
            width: '100%',
            maxWidth: 400,
            padding: 14,
            borderRadius: 18,
            backgroundColor: theme.shell.cardBg,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 4px 0 ${theme.shell.cardLip}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary }}>
              {t('daily.trophy', { month: formatMonthYear(year, month0) })}
            </span>
            <span style={{ fontSize: 12, fontWeight: 800, color: theme.text.accent }}>
              {t('daily.daysCount', { n: monthCompleted })}
            </span>
          </div>

          {/* Progress track */}
          <div
            style={{
              width: '100%',
              height: 8,
              borderRadius: 99,
              backgroundColor: theme.board.cavityBg,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${Math.min(100, (monthCompleted / 20) * 100)}%`,
                height: '100%',
                backgroundColor: theme.mechanics.starFilled,
                borderRadius: 99,
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {MONTHLY_MILESTONES.map((m) => {
              const claimed = Boolean(
                dailyState.claimedMilestones[monthPrefix]?.includes(m.daysRequired)
              );
              const ready = monthCompleted >= m.daysRequired && !claimed;
              const medalIcon = m.medal === 'bronze' ? '🥉' : m.medal === 'silver' ? '🥈' : '🥇';

              return (
                <button
                  key={m.daysRequired}
                  type="button"
                  className={ready ? 'chest-ready-pulse tactile-btn' : undefined}
                  onClick={() => {
                    if (!ready) return;
                    const res = onClaimMilestone(monthPrefix, m.daysRequired);
                    if (res) showToast(`${res.title} açıldı! +${res.coins} Altın · +${res.gems} 💎`);
                  }}
                  style={{
                    padding: '7px 4px',
                    borderRadius: 11,
                    backgroundColor: claimed
                      ? theme.isDark
                        ? 'rgba(16,185,129,0.2)'
                        : '#E5F7EF'
                      : ready
                        ? '#FFF6E6'
                        : theme.board.cavityBg,
                    border: `1px solid ${
                      ready ? theme.mechanics.starFilled : claimed ? theme.text.success : theme.surface.panelBorder
                    }`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 2,
                    cursor: ready ? 'pointer' : 'default',
                  }}
                >
                  <span style={{ fontSize: 16 }}>{medalIcon}</span>
                  <span style={{ fontSize: 10.5, fontWeight: 900, color: ready ? '#9A6305' : theme.text.primary }}>
                    {m.daysRequired}
                  </span>
                  <span style={{ fontSize: 8.5, fontWeight: 700, color: theme.text.secondary, textAlign: 'center', lineHeight: 1.2 }}>
                    {claimed ? t('common.claimed') : `+${m.coins}● +${m.gems}💎`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Calendar Grid */}
        <section
          style={{
            width: '100%',
            maxWidth: 400,
            padding: 14,
            borderRadius: 18,
            backgroundColor: theme.shell.cardBg,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 4px 0 ${theme.shell.cardLip}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {weekdays.map((wd) => (
              <div
                key={wd}
                style={{
                  textAlign: 'center',
                  fontSize: 10,
                  fontWeight: 800,
                  color: theme.text.secondary,
                  paddingBottom: 4,
                }}
              >
                {wd}
              </div>
            ))}

            {calendarDays.map((cell, idx) => {
              if (!cell) return <div key={`b-${idx}`} />;
              const isFuture = cell.day > todayNum;
              const isToday = cell.dateKey === todayKey;
              const isDone = dailyState.completedDates.includes(cell.dateKey);
              const isSelected = cell.dateKey === selectedDateKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  disabled={isFuture}
                  data-daily-cell={cell.dateKey}
                  data-daily-today={isToday ? 'true' : undefined}
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  style={{
                    height: 40,
                    borderRadius: 10,
                    backgroundColor: isDone
                      ? theme.isDark
                        ? 'rgba(245,166,35,0.24)'
                        : '#FFF6E6'
                      : isSelected
                        ? theme.text.accent
                        : theme.board.cavityBg,
                    border: isToday
                      ? `2px solid ${theme.text.accent}`
                      : isDone
                        ? `1.5px solid ${theme.mechanics.starFilled}`
                        : `1px solid ${theme.surface.panelBorder}`,
                    color: isFuture
                      ? theme.text.muted
                      : isSelected && !isDone
                        ? theme.shell.primaryCtaText
                        : theme.text.primary,
                    opacity: isFuture ? 0.42 : 1,
                    fontSize: 12.5,
                    fontWeight: 900,
                    position: 'relative',
                    cursor: isFuture ? 'not-allowed' : 'pointer',
                  }}
                >
                  <span>{cell.day}</span>
                  {isDone && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 1,
                        right: 3,
                        fontSize: 9,
                        color: theme.mechanics.starFilled,
                      }}
                    >
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Launch Selected Day Card */}
        <div
          style={{
            width: '100%',
            maxWidth: 400,
            padding: 14,
            borderRadius: 18,
            backgroundColor: theme.shell.cardBg,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 4px 0 ${theme.shell.cardLip}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 900, color: theme.text.primary }}>
            {t('daily.cardTitle', { date: formatDateShort(selectedDateKey) })}
          </div>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: theme.text.secondary }}>
            {isSelectedDone ? t('daily.doneSub') : t('daily.firstSub')}
          </div>

          {canPlaySelected ? (
            <button
              type="button"
              className="tactile-btn"
              data-testid="daily-play-btn"
              onClick={() => onStartDaily(selectedDateKey)}
              style={{
                width: '100%',
                height: 50,
                borderRadius: 14,
                background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
                boxShadow: `0 4px 0 ${theme.shell.primaryCtaLip}`,
                color: theme.shell.primaryCtaText,
                fontSize: 15,
                fontWeight: 900,
              }}
            >
              {isSelectedDone ? t('daily.replay') : t('daily.play')}
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => {
                  const ok = onUnlockPastWithCoins(selectedDateKey);
                  showToast(ok ? t('daily.unlockedMsg') : t('common.lowCoins'));
                }}
                style={{
                  flex: 1,
                  height: 46,
                  borderRadius: 13,
                  background: `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`,
                  color: '#23262B',
                  fontSize: 13,
                  fontWeight: 900,
                }}
              >
                {t('daily.unlock', { cost: DAILY_UNLOCK_PAST_COST })}
              </button>
              <button
                type="button"
                className="tactile-btn"
                onClick={async () => {
                  const ok = await onUnlockPastWithAd(selectedDateKey);
                  if (ok) showToast(t('daily.unlockedMsg'));
                }}
                style={{
                  flex: 1,
                  height: 46,
                  borderRadius: 13,
                  backgroundColor: theme.text.success,
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 900,
                }}
              >
                {t('daily.unlockAd')}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
