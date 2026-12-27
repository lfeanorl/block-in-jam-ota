import {
  MAX_LIVES,
  STAR_CHEST_TARGET,
  type EconomyState,
} from '../core/EconomyStore';
import { getTodayDateKey } from '../core/DailyChallenge';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';
import { BrandLogo } from './BrandLogo';
import { APP_VERSION } from '../utils/appVersion';

interface HomeScreenProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  lifeCountdownText: string;
  completedCount: number;
  continueLevelId: number;
  dailyCompletedToday: boolean;
  dailyLoginReady: boolean;
  spinFreeReady: boolean;
  achievementReady: boolean;
  unreadAnnouncementsCount: number;
  onPlay: (levelId: number) => void;
  onOpenLevels: () => void;
  onOpenShop: () => void;
  onOpenEndless: () => void;
  onOpenColorTiles: () => void;
  onOpenColorTilesMap: () => void;
  colorTilesLevel: number;
  onOpenDaily: () => void;
  onOpenDailyLogin: () => void;
  onOpenSpin: () => void;
  onOpenAchievements: () => void;
  onOpenLeaderboard: () => void;
  onOpenAnnouncements: () => void;
  onClaimStarChest: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({
  theme,
  economy,
  lifeCountdownText,
  completedCount,
  continueLevelId,
  dailyCompletedToday,
  dailyLoginReady,
  spinFreeReady,
  achievementReady,
  unreadAnnouncementsCount,
  onPlay,
  onOpenLevels,
  onOpenShop,
  onOpenEndless,
  onOpenColorTiles,
  onOpenColorTilesMap,
  colorTilesLevel,
  onOpenDaily,
  onOpenDailyLogin,
  onOpenSpin,
  onOpenAchievements,
  onOpenLeaderboard,
  onOpenAnnouncements,
  onClaimStarChest,
  onOpenSettings,
}: HomeScreenProps) {
  const { t, formatDateShort } = useI18n();
  const primaryLabel =
    completedCount > 0 ? t('home.continue', { id: continueLevelId }) : t('common.play');

  const chestReady = economy.starChestProgress >= STAR_CHEST_TARGET;
  const chestPct = Math.min(100, Math.round((economy.starChestProgress / STAR_CHEST_TARGET) * 100));
  const streakLevel = Math.min(5, economy.streak);
  const todayLabel = formatDateShort(getTodayDateKey());

  return (
    <div
      data-testid="home-screen"
      className="ambient-host-layer"
      style={{
        width: '100%',
        height: '100dvh',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        overflow: 'hidden',
        paddingTop: `max(12px, env(safe-area-inset-top))`,
        paddingBottom: `max(14px, env(safe-area-inset-bottom))`,
        paddingInline: 16,
      }}
    >
      {/* Floating translucent 2.5D acrylic silhouettes */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: theme.isDark ? 0.16 : 0.14 }}
        aria-hidden="true"
      >
        <g className="home-float-slow">
          <rect x="20" y="160" width="46" height="46" rx="10" fill={theme.blocks.coral.face} />
          <rect x="20" y="210" width="46" height="46" rx="10" fill={theme.blocks.coral.face} />
          <rect x="70" y="210" width="46" height="46" rx="10" fill={theme.blocks.coral.face} />
        </g>
        <g className="home-float-alt">
          <rect x="292" y="170" width="42" height="42" rx="9" fill={theme.blocks.cobalt.face} />
          <rect x="338" y="170" width="42" height="42" rx="9" fill={theme.blocks.cobalt.face} />
          <rect x="292" y="216" width="42" height="42" rx="9" fill={theme.blocks.cobalt.face} />
          <rect x="338" y="216" width="42" height="42" rx="9" fill={theme.blocks.cobalt.face} />
        </g>
      </svg>

      {/* Top Economy Bar: Coins | Gems | Lives | Settings */}
      <header
        style={{
          width: '100%',
          maxWidth: 420,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 5,
          zIndex: 5,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="home-coins-btn"
            onClick={onOpenShop}
            style={{
              height: 33,
              paddingInline: 8,
              borderRadius: 999,
              backgroundColor: theme.shell.cardBg,
              border: `1.5px solid ${theme.mechanics.coinGold}`,
              boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 11,
              fontWeight: 900,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ color: theme.mechanics.coinGold }}>●</span>
            <span data-testid="home-coins-val">{economy.coins}</span>
            <span style={{ color: theme.text.accent, fontWeight: 900 }}>+</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="home-gems-btn"
            onClick={onOpenShop}
            style={{
              height: 33,
              paddingInline: 8,
              borderRadius: 999,
              backgroundColor: theme.shell.cardBg,
              border: '1.5px solid #0EA5B7',
              boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 11,
              fontWeight: 900,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ fontSize: 10 }}>💎</span>
            <span data-testid="home-gems-val">{economy.gems}</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="home-lives-btn"
            onClick={onOpenShop}
            style={{
              height: 33,
              paddingInline: 8,
              borderRadius: 999,
              backgroundColor: theme.shell.cardBg,
              border: `1.5px solid ${theme.surface.panelBorder}`,
              boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 11,
              fontWeight: 900,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ color: theme.mechanics.lifeHeart }}>♥</span>
            <span data-testid="home-lives-val">
              {economy.lives}/{MAX_LIVES}
            </span>
            {economy.lives < MAX_LIVES && (
              <span style={{ fontSize: 9, color: theme.text.secondary }}>
                {lifeCountdownText}
              </span>
            )}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="home-announcements-btn"
            onClick={onOpenAnnouncements}
            aria-label={t('ann.title')}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
              border: `1px solid ${theme.shell.cardBorder}`,
              boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: theme.text.primary,
              position: 'relative',
              flexShrink: 0,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M18 8A6 6 0 1 0 6 8C6 15 3 17 3 17H21S18 15 18 8Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M13.73 21A2 2 0 0 1 10.27 21"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {unreadAnnouncementsCount > 0 && (
              <span
                data-testid="home-announcements-dot"
                style={{
                  position: 'absolute',
                  top: 5,
                  right: 6,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: '#E5484D',
                  border: '1.5px solid #FFFFFF',
                }}
              />
            )}
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="home-settings-btn"
            onClick={onOpenSettings}
            aria-label={t('settings.title')}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
              border: `1px solid ${theme.shell.cardBorder}`,
              boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: theme.text.primary,
              flexShrink: 0,
            }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="2.1" />
              <path
                d="M19.4 15A1.65 1.65 0 0 0 19.73 16.82L19.79 16.88A2 2 0 1 1 16.96 19.71L16.9 19.65A1.65 1.65 0 0 0 15.08 19.32A1.65 1.65 0 0 0 14.08 20.83V21A2 2 0 1 1 10.08 21V20.91A1.65 1.65 0 0 0 9 19.4A1.65 1.65 0 0 0 7.18 19.73L7.12 19.79A2 2 0 1 1 4.29 16.96L4.35 16.9A1.65 1.65 0 0 0 4.68 15.08A1.65 1.65 0 0 0 3.17 14.08H3A2 2 0 1 1 3 10.08H3.09A1.65 1.65 0 0 0 4.6 9A1.65 1.65 0 0 0 4.27 7.18L4.21 7.12A2 2 0 1 1 7.04 4.29L7.1 4.35A1.65 1.65 0 0 0 8.92 4.68H9A1.65 1.65 0 0 0 10 3.17V3A2 2 0 1 1 14 3V3.09A1.65 1.65 0 0 0 15 4.6A1.65 1.65 0 0 0 16.82 4.27L16.88 4.21A2 2 0 1 1 19.71 7.04L19.65 7.1A1.65 1.65 0 0 0 19.32 8.92V9A1.65 1.65 0 0 0 20.83 10H21A2 2 0 1 1 21 14H20.91A1.65 1.65 0 0 0 19.4 15Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </header>

      {/* Center Hero */}
      <main
        style={{
          width: '100%',
          maxWidth: 360,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 11,
          zIndex: 5,
        }}
      >
        <BrandLogo theme={theme} size="lg" />

        {/* Streak & Star Chest Row */}
        <div style={{ display: 'flex', gap: 9, width: '100%' }}>
          <div
            data-testid="home-streak-card"
            style={{
              flex: 1,
              padding: '8px 11px',
              borderRadius: 14,
              backgroundColor: theme.shell.cardBg,
              border: `1px solid ${theme.shell.cardBorder}`,
              boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 10, fontWeight: 800, color: theme.text.secondary }}>{t('home.streak')}</span>
              <span data-testid="home-streak-val" style={{ fontSize: 12, fontWeight: 900, color: theme.text.accent }}>
                {economy.streak}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 3 }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <span
                  key={i}
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 99,
                    backgroundColor: i <= streakLevel ? theme.mechanics.ledActive : theme.surface.button,
                  }}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            className={chestReady ? 'chest-ready-pulse tactile-btn' : 'tactile-btn'}
            data-testid="home-star-chest"
            onClick={() => chestReady && onClaimStarChest()}
            style={{
              flex: 1.2,
              padding: '8px 11px',
              borderRadius: 14,
              backgroundColor: chestReady
                ? theme.isDark
                  ? 'rgba(245,166,35,0.22)'
                  : '#FFF6E6'
                : theme.shell.cardBg,
              border: `1.5px solid ${chestReady ? theme.mechanics.starFilled : theme.shell.cardBorder}`,
              boxShadow: `0 3px 0 ${chestReady ? '#C78212' : theme.shell.cardLip}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
              cursor: chestReady ? 'pointer' : 'default',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
              <span
                style={{
                  fontSize: 9.5,
                  fontWeight: 800,
                  color: chestReady ? theme.mechanics.coinGold : theme.text.secondary,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {chestReady ? t('home.chestReady') : t('home.starChest')}
              </span>
              <span style={{ fontSize: 10, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap' }}>
                ★{Math.min(economy.starChestProgress, STAR_CHEST_TARGET)}/{STAR_CHEST_TARGET}
              </span>
            </div>
            <div style={{ width: '100%', height: 6, borderRadius: 99, backgroundColor: theme.surface.button, overflow: 'hidden' }}>
              <div style={{ width: `${chestPct}%`, height: '100%', backgroundColor: theme.mechanics.starFilled, borderRadius: 99 }} />
            </div>
          </button>
        </div>

        {/* 4-Icon Compact Quick Access Bar */}
        <div
          data-testid="home-quick-bar"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 8,
            width: '100%',
          }}
        >
          {[
            { id: 'home-daily-login-btn', icon: '🎁', label: t('home.quickDaily'), dot: dailyLoginReady, onClick: onOpenDailyLogin },
            { id: 'home-spin-btn', icon: '🎡', label: t('home.quickSpin'), dot: spinFreeReady, onClick: onOpenSpin },
            { id: 'home-achievements-btn', icon: '🏆', label: t('home.quickAch'), dot: achievementReady, onClick: onOpenAchievements },
            { id: 'home-leaderboard-btn', icon: '📊', label: t('home.quickRank'), dot: false, onClick: onOpenLeaderboard },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              className="tactile-btn"
              data-testid={btn.id}
              onClick={btn.onClick}
              style={{
                height: 54,
                paddingInline: 2,
                borderRadius: 13,
                background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
                border: `1px solid ${theme.shell.cardBorder}`,
                boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                position: 'relative',
                minWidth: 0,
              }}
            >
              {btn.dot && (
                <span
                  data-testid={`${btn.id}-dot`}
                  style={{
                    position: 'absolute',
                    top: 5,
                    right: 7,
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: '#E5484D',
                    border: '1.5px solid #FFFFFF',
                  }}
                />
              )}
              <span style={{ fontSize: 17, lineHeight: 1 }}>{btn.icon}</span>
              <span
                style={{
                  fontSize: 9.2,
                  fontWeight: 800,
                  color: theme.text.primary,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%',
                }}
              >
                {btn.label}
              </span>
            </button>
          ))}
        </div>

        {/* Action Stack */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 7 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="home-play-btn"
            onClick={() => onPlay(continueLevelId)}
            style={{
              width: '100%',
              height: 50,
              paddingInline: 12,
              borderRadius: 16,
              background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
              color: theme.shell.primaryCtaText,
              fontSize: 15,
              fontWeight: 900,
              letterSpacing: '0.03em',
              border: '1px solid rgba(255,255,255,0.28)',
              boxShadow: `0 4.5px 0 ${theme.shell.primaryCtaLip}, 0 10px 20px ${theme.shell.heroGlow}`,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {primaryLabel}
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="home-daily-btn"
            onClick={onOpenDaily}
            style={{
              width: '100%',
              height: 46,
              paddingInline: 14,
              borderRadius: 14,
              background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
              border: `1.5px solid ${dailyCompletedToday ? theme.mechanics.ledActive : theme.shell.cardBorder}`,
              boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <span style={{ fontSize: 17 }}>📅</span>
              <div style={{ textAlign: 'left', minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t('home.dailyVault')}
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: theme.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t('home.dailyVaultSub', { date: todayLabel })}
                </div>
              </div>
            </div>
            <span
              style={{
                padding: '3px 9px',
                borderRadius: 999,
                backgroundColor: dailyCompletedToday ? theme.mechanics.ledActive : theme.text.accent,
                color: '#FFFFFF',
                fontSize: 9.5,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {dailyCompletedToday ? t('common.done') : t('common.play')}
            </span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="home-endless-btn"
            onClick={onOpenEndless}
            style={{
              width: '100%',
              height: 46,
              paddingInline: 14,
              borderRadius: 14,
              background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
              border: `1.5px solid ${theme.blocks.cobalt.face}`,
              boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <span style={{ fontSize: 17 }}>♾</span>
              <div style={{ textAlign: 'left', minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t('home.endless')}
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: theme.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t('home.endlessSub')}
                </div>
              </div>
            </div>
            <span style={{ fontSize: 10.5, fontWeight: 900, color: theme.blocks.cobalt.face, whiteSpace: 'nowrap', flexShrink: 0 }}>
              {t('home.best', { score: economy.endlessHighScore })}
            </span>
          </button>

          <div style={{ display: 'flex', gap: 6, width: '100%' }}>
            <button
              type="button"
              className="tactile-btn"
              data-testid="home-color-tiles-btn"
              onClick={onOpenColorTiles}
              style={{
                flex: 1,
                minWidth: 0,
                height: 46,
                paddingInline: 12,
                borderRadius: 14,
                background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
                border: '1.5px solid #10B981',
                boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                <span
                  style={{
                    width: 22,
                    height: 22,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 2,
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  <span style={{ borderRadius: 3, backgroundColor: '#F59E0B' }} />
                  <span style={{ borderRadius: 3, backgroundColor: '#2563EB' }} />
                  <span style={{ borderRadius: 3, backgroundColor: '#E11D48' }} />
                  <span style={{ borderRadius: 3, backgroundColor: '#10B981' }} />
                </span>
                <div style={{ textAlign: 'left', minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t('home.colorTiles')}
                  </div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: theme.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t('home.colorTilesSub')}
                  </div>
                </div>
              </div>
              <span
                data-testid="home-color-tiles-badge"
                style={{
                  padding: '3px 8px',
                  borderRadius: 999,
                  backgroundColor: theme.isDark ? 'rgba(16,185,129,0.22)' : '#ECFDF5',
                  border: '1px solid #10B981',
                  color: theme.isDark ? '#6EE7B7' : '#047857',
                  fontSize: 9.5,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {t('home.colorTilesBadge', { id: colorTilesLevel })}
              </span>
            </button>

            <button
              type="button"
              className="tactile-btn"
              data-testid="home-color-tiles-map-btn"
              aria-label={t('colorTiles.levelsBtn')}
              onClick={onOpenColorTilesMap}
              style={{
                width: 46,
                height: 46,
                flexShrink: 0,
                borderRadius: 14,
                background: theme.isDark
                  ? 'linear-gradient(180deg, rgba(16,185,129,0.26), rgba(16,185,129,0.16))'
                  : 'linear-gradient(180deg, #ECFDF5, #D1FAE5)',
                border: '1.5px solid #10B981',
                boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
                color: theme.isDark ? '#6EE7B7' : '#047857',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                <rect x="1.5" y="1.5" width="4" height="4" rx="1" />
                <rect x="7" y="1.5" width="4" height="4" rx="1" />
                <rect x="12.5" y="1.5" width="4" height="4" rx="1" />
                <rect x="1.5" y="7" width="4" height="4" rx="1" />
                <rect x="7" y="7" width="4" height="4" rx="1" />
                <rect x="12.5" y="7" width="4" height="4" rx="1" />
                <rect x="1.5" y="12.5" width="4" height="4" rx="1" />
                <rect x="7" y="12.5" width="4" height="4" rx="1" />
                <rect x="12.5" y="12.5" width="4" height="4" rx="1" />
              </svg>
            </button>
          </div>

          <div style={{ display: 'flex', gap: 9 }}>
            <button
              type="button"
              className="tactile-btn"
              data-testid="home-levels-btn"
              onClick={onOpenLevels}
              style={{
                flex: 1.25,
                height: 46,
                paddingInline: 6,
                borderRadius: 14,
                background: `linear-gradient(180deg, ${theme.shell.secondaryCtaTop}, ${theme.shell.secondaryCtaBg})`,
                border: `1px solid ${theme.shell.cardBorder}`,
                boxShadow: `0 3px 0 ${theme.shell.secondaryCtaLip}`,
                color: theme.text.primary,
                fontSize: 12.5,
                fontWeight: 800,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {t('home.levels')}
            </button>

            <button
              type="button"
              className="tactile-btn"
              data-testid="home-shop-btn"
              onClick={onOpenShop}
              style={{
                flex: 1,
                height: 46,
                paddingInline: 6,
                borderRadius: 14,
                background: `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`,
                border: '1px solid rgba(255,255,255,0.4)',
                boxShadow: '0 3px 0 #B87810',
                color: '#23262B',
                fontSize: 12.5,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {t('home.shop')}
            </button>
          </div>
        </div>
      </main>

      <footer
        data-testid="home-version-footer"
        style={{
          zIndex: 5,
          textAlign: 'center',
          fontSize: 11.5,
          fontWeight: 800,
          letterSpacing: '0.12em',
          color: theme.shell.studioMuted,
          userSelect: 'none',
          WebkitUserSelect: 'none',
          padding: '4px 10px',
        }}
      >
        FEANOR GAMES · v{APP_VERSION}
      </footer>
    </div>
  );
}
