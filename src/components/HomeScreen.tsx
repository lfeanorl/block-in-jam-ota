import {
  STAR_CHEST_TARGET,
  type EconomyState,
} from '../core/EconomyStore';
import { getProfileFrameMeta } from '../core/CosmeticRegistry';
import { ENABLE_ADMIN_PANEL } from '../config/featureFlags';
import {
  DEFAULT_NICKNAME_KEY,
  isPlaceholderNickname,
  type PlayerProfile,
} from '../core/LeaderboardService';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';
import { APP_VERSION } from '../utils/appVersion';
import { useEasySecretAdminTrigger } from '../utils/secretAdminTrigger';
import { BrandLogo } from './BrandLogo';
import type { ShopTab } from './ShopModal';
import { HomeModeCards } from './home/HomeModeCards';
import {
  CoinIcon,
  GemIcon,
  MetallicStar3D,
  MissionsScrollIcon,
  RankPodiumIcon,
  RewardChestIcon,
  ShopBagIcon,
  SpinWheelIcon,
  StreakFlameIcon,
  TrophyCupIcon,
} from './art/UiIllustrationKit';
import type { ReactNode } from 'react';

interface HomeScreenProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  profile: PlayerProfile;
  lifeCountdownText: string;
  completedCount: number;
  continueLevelId: number;
  dailyCompletedToday: boolean;
  dailyLoginReady: boolean;
  spinFreeReady: boolean;
  achievementReady: boolean;
  unclaimedMissionsCount: number;
  unclaimedAchievementsCount: number;
  unreadAnnouncementsCount: number;
  colorTilesStage: number;
  colorTilesLevel: number;
  colorTilesCompletedCount: number;
  colorTilesTotalStars: number;
  colorTilesLives: number;
  onPlay: (levelId: number) => void;
  onOpenLevels: () => void;
  onOpenShop: (tab?: ShopTab) => void;
  onOpenProfile: () => void;
  onOpenEndless: () => void;
  onOpenColorTiles: () => void;
  onOpenColorTilesMap: () => void;
  onOpenDaily: () => void;
  onOpenDailyLogin: () => void;
  onOpenSpin: () => void;
  onOpenAchievements: () => void;
  onOpenLeaderboard: () => void;
  onOpenAnnouncements: () => void;
  onClaimStarChest: () => void;
  onOpenSettings: () => void;
  onSecretAdminTrigger: () => void;
}

export function HomeScreen({
  theme,
  economy,
  profile,
  lifeCountdownText,
  completedCount,
  continueLevelId,
  dailyCompletedToday: _dailyCompletedToday,
  dailyLoginReady,
  spinFreeReady,
  achievementReady,
  unclaimedMissionsCount,
  unclaimedAchievementsCount,
  unreadAnnouncementsCount,
  colorTilesStage,
  colorTilesLevel,
  colorTilesCompletedCount,
  colorTilesTotalStars,
  colorTilesLives,
  onPlay,
  onOpenLevels,
  onOpenShop,
  onOpenProfile,
  onOpenEndless,
  onOpenColorTiles,
  onOpenColorTilesMap,
  onOpenDaily,
  onOpenDailyLogin,
  onOpenSpin,
  onOpenAchievements,
  onOpenLeaderboard,
  onOpenAnnouncements,
  onClaimStarChest,
  onOpenSettings,
  onSecretAdminTrigger,
}: HomeScreenProps) {
  const { t } = useI18n();
  const secretTrigger = useEasySecretAdminTrigger(onSecretAdminTrigger, ENABLE_ADMIN_PANEL);
  const chestReady = economy.starChestProgress >= STAR_CHEST_TARGET;
  const frameMeta = getProfileFrameMeta(economy.activeFrameId);
  const displayNick = isPlaceholderNickname(profile.nickname)
    ? t(DEFAULT_NICKNAME_KEY)
    : profile.nickname.trim();
  const avatarChar = displayNick.charAt(0).toUpperCase() || 'P';

  const dockItems: ReadonlyArray<{
    id: string;
    icon: ReactNode;
    label: string;
    dot: boolean;
    badgeCount?: number;
    badgeBg?: string;
    badgeColor?: string;
    onClick: () => void;
  }> = [
    { id: 'home-shop-btn', icon: <ShopBagIcon size={21} />, label: t('home.dockShop'), dot: false, onClick: () => onOpenShop('themes') },
    {
      id: 'home-daily-btn',
      icon: <MissionsScrollIcon size={21} />,
      label: t('home.dockDaily'),
      dot: false,
      badgeCount: unclaimedMissionsCount,
      badgeBg: '#E5484D',
      badgeColor: '#FFFFFF',
      onClick: onOpenDaily,
    },
    {
      id: 'home-achievements-btn',
      icon: <TrophyCupIcon size={21} />,
      label: t('home.dockAch'),
      dot: achievementReady && unclaimedAchievementsCount === 0,
      badgeCount: unclaimedAchievementsCount,
      badgeBg: '#F59E0B',
      badgeColor: '#23262B',
      onClick: onOpenAchievements,
    },
    { id: 'home-leaderboard-btn', icon: <RankPodiumIcon size={21} />, label: t('home.dockRank'), dot: false, onClick: onOpenLeaderboard },
    { id: 'home-spin-btn', icon: <SpinWheelIcon size={21} />, label: t('home.dockSpin'), dot: spinFreeReady, onClick: onOpenSpin },
  ];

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
        overflowY: 'auto',
        overflowX: 'hidden',
        paddingTop: 'max(10px, env(safe-area-inset-top))',
        paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
        paddingInline: 12,
        gap: 8,
      }}
    >
      {/* Floating translucent 2.5D acrylic silhouettes */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: theme.isDark ? 0.14 : 0.12 }}
        aria-hidden="true"
      >
        <g className="home-float-slow">
          <rect x="18" y="150" width="44" height="44" rx="10" fill={theme.blocks.coral.face} />
          <rect x="18" y="198" width="44" height="44" rx="10" fill={theme.blocks.coral.face} />
          <rect x="66" y="198" width="44" height="44" rx="10" fill={theme.blocks.coral.face} />
        </g>
        <g className="home-float-alt">
          <rect x="294" y="165" width="40" height="40" rx="9" fill={theme.blocks.cobalt.face} />
          <rect x="338" y="165" width="40" height="40" rx="9" fill={theme.blocks.cobalt.face} />
          <rect x="294" y="209" width="40" height="40" rx="9" fill={theme.blocks.cobalt.face} />
        </g>
      </svg>

      {/* Top Bar: Profile Badge (Left) | Coins + Gems + Bell + Settings (Right) */}
      <header
        style={{
          width: '100%',
          maxWidth: 400,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          zIndex: 5,
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          className="tactile-btn"
          data-testid="home-profile-btn"
          onClick={onOpenProfile}
          style={{
            height: 36,
            maxWidth: 132,
            minWidth: 0,
            padding: '0 9px 0 4px',
            borderRadius: 999,
            background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span
            className={frameMeta.animatedClass}
            style={{
              width: 26,
              height: 26,
              borderRadius: '50%',
              border: frameMeta.border,
              boxShadow: frameMeta.shadow,
              backgroundColor: '#1E293B',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {avatarChar}
          </span>
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 900,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {displayNick}
          </span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="home-coins-btn"
            onClick={() => onOpenShop('packs')}
            style={{
              height: 32,
              paddingInline: 7,
              borderRadius: 999,
              backgroundColor: theme.shell.cardBg,
              border: `1.5px solid ${theme.mechanics.coinGold}`,
              boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 10.8,
              fontWeight: 900,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
            }}
          >
            <CoinIcon size={14} />
            <span data-testid="home-coins-val">{economy.coins}</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="home-gems-btn"
            onClick={() => onOpenShop('packs')}
            style={{
              height: 32,
              paddingInline: 7,
              borderRadius: 999,
              backgroundColor: theme.shell.cardBg,
              border: '1.5px solid #0EA5B7',
              boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 10.8,
              fontWeight: 900,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
            }}
          >
            <GemIcon size={14} />
            <span data-testid="home-gems-val">{economy.gems}</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="home-announcements-btn"
            onClick={onOpenAnnouncements}
            aria-label={t('ann.title')}
            style={{
              width: 32,
              height: 32,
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
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
                  top: 4,
                  right: 5,
                  width: 7,
                  height: 7,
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
              width: 32,
              height: 32,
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
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

      {/* Center Section: Logo + Compact Utility Row + 3 Mode Cards */}
      <main
        style={{
          width: '100%',
          maxWidth: 372,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 11,
          zIndex: 5,
        }}
      >
        <BrandLogo theme={theme} size="md" />

        {/* Compact Utility Row: Streak | Star Chest | Daily Gift */}
        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: '0.85fr 1.25fr 1fr',
            gap: 7,
          }}
        >
          <div
            data-testid="home-streak-card"
            style={{
              height: 36,
              paddingInline: 8,
              borderRadius: 12,
              backgroundColor: theme.shell.cardBg,
              border: `1px solid ${theme.shell.cardBorder}`,
              boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              fontSize: 11,
              fontWeight: 900,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
            }}
          >
            <StreakFlameIcon size={16} />
            <span data-testid="home-streak-val" style={{ color: theme.text.accent }}>
              {economy.streak}
            </span>
          </div>

          <button
            type="button"
            className={chestReady ? 'chest-ready-pulse tactile-btn' : 'tactile-btn'}
            data-testid="home-star-chest"
            onClick={() => chestReady && onClaimStarChest()}
            style={{
              height: 36,
              paddingInline: 8,
              borderRadius: 12,
              backgroundColor: chestReady
                ? theme.isDark
                  ? 'rgba(245,166,35,0.22)'
                  : '#FFF6E6'
                : theme.shell.cardBg,
              border: `1.5px solid ${chestReady ? theme.mechanics.starFilled : theme.shell.cardBorder}`,
              boxShadow: `0 2.5px 0 ${chestReady ? '#C78212' : theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              fontSize: 10.2,
              fontWeight: 900,
              color: chestReady ? theme.mechanics.coinGold : theme.text.primary,
              cursor: chestReady ? 'pointer' : 'default',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
            }}
          >
            {chestReady ? <RewardChestIcon tier="grand" state="ready" size={20} /> : <MetallicStar3D filled size={17} />}
            <span>
              {chestReady
                ? t('home.chestReady')
                : `${Math.min(economy.starChestProgress, STAR_CHEST_TARGET)}/${STAR_CHEST_TARGET}`}
            </span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="home-daily-login-btn"
            onClick={onOpenDailyLogin}
            style={{
              height: 36,
              paddingInline: 8,
              borderRadius: 12,
              backgroundColor: theme.shell.cardBg,
              border: `1.5px solid ${dailyLoginReady ? '#F59E0B' : theme.shell.cardBorder}`,
              boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              fontSize: 10.5,
              fontWeight: 900,
              color: theme.text.primary,
              position: 'relative',
              whiteSpace: 'nowrap',
            }}
          >
            {dailyLoginReady && (
              <span
                data-testid="home-daily-login-btn-dot"
                style={{
                  position: 'absolute',
                  top: -3,
                  right: -2,
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  backgroundColor: '#E5484D',
                  border: '1.5px solid #FFFFFF',
                }}
              />
            )}
            <RewardChestIcon tier="mid" state={dailyLoginReady ? 'ready' : 'closed'} size={19} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{t('home.quickDaily')}</span>
          </button>
        </div>

        <HomeModeCards
          theme={theme}
          economy={economy}
          lifeCountdownText={lifeCountdownText}
          completedCount={completedCount}
          continueLevelId={continueLevelId}
          colorTilesStage={colorTilesStage}
          colorTilesLevel={colorTilesLevel}
          colorTilesCompletedCount={colorTilesCompletedCount}
          colorTilesTotalStars={colorTilesTotalStars}
          colorTilesLives={colorTilesLives}
          onPlay={onPlay}
          onOpenLevels={onOpenLevels}
          onOpenEndless={onOpenEndless}
          onOpenColorTiles={onOpenColorTiles}
          onOpenColorTilesMap={onOpenColorTilesMap}
          onOpenShopForLives={() => onOpenShop('boosters')}
        />
      </main>

      {/* Bottom 5-Icon Action Dock + Hidden Admin Footer */}
      <div
        style={{
          width: '100%',
          maxWidth: 372,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
          zIndex: 5,
          flexShrink: 0,
        }}
      >
        <nav
          data-testid="home-bottom-dock"
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 6,
          }}
        >
          {dockItems.map((btn) => (
            <button
              key={btn.id}
              type="button"
              className="tactile-btn"
              data-testid={btn.id}
              onClick={btn.onClick}
              style={{
                height: 54,
                paddingInline: 2,
                borderRadius: 14,
                background:
                  btn.id === 'home-shop-btn'
                    ? `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`
                    : `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
                border:
                  btn.id === 'home-shop-btn'
                    ? '1px solid rgba(255,255,255,0.45)'
                    : `1px solid ${theme.shell.cardBorder}`,
                boxShadow:
                  btn.id === 'home-shop-btn'
                    ? '0 3px 0 #B87810'
                    : `0 3px 0 ${theme.shell.cardLip}`,
                color: btn.id === 'home-shop-btn' ? '#23262B' : theme.text.primary,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                position: 'relative',
                minWidth: 0,
              }}
            >
              {btn.badgeCount && btn.badgeCount > 0 ? (
                <span
                  data-testid={`${btn.id}-badge`}
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -2,
                    minWidth: 18,
                    height: 18,
                    paddingInline: 4,
                    borderRadius: 999,
                    backgroundColor: btn.badgeBg ?? '#E5484D',
                    color: btn.badgeColor ?? '#FFFFFF',
                    border: '1.5px solid #FFFFFF',
                    fontSize: 9.5,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.28)',
                  }}
                >
                  {btn.badgeCount > 99 ? '99+' : btn.badgeCount}
                </span>
              ) : btn.dot ? (
                <span
                  data-testid={`${btn.id}-dot`}
                  style={{
                    position: 'absolute',
                    top: 4,
                    right: 5,
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: '#E5484D',
                    border: '1.5px solid #FFFFFF',
                  }}
                />
              ) : null}
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 22 }}>{btn.icon}</span>
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%',
                  paddingInline: 1,
                }}
              >
                {btn.label}
              </span>
            </button>
          ))}
        </nav>

        <footer
          data-testid="home-version-footer"
          {...(ENABLE_ADMIN_PANEL ? secretTrigger : {})}
          style={{
            textAlign: 'center',
            fontSize: 10.5,
            fontWeight: 800,
            letterSpacing: '0.12em',
            color: theme.shell.studioMuted,
            userSelect: 'none',
            WebkitUserSelect: 'none',
            padding: '2px 10px',
            touchAction: 'manipulation',
          }}
        >
          FEANOR GAMES · v{APP_VERSION}
        </footer>
      </div>
    </div>
  );
}
