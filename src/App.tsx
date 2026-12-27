import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getActiveTheme } from './core/ThemeConfig';
import { GameController, TOTAL_CAMPAIGN_LEVELS, computeUnlockedCampaignLevel } from './core/GameController';
import { getCampaignMetaList } from './core/LevelGenerator';
import { settingsStore, type GameSettings } from './core/SettingsStore';
import { economyStore, type EconomyState, type StarChestReward } from './core/EconomyStore';
import {
  DAILY_FIRST_WIN_COINS,
  DAILY_UNLOCK_PAST_COST,
  dailyStore,
  generateDailyLevel,
  getTodayDateKey,
  type DailyMilestone,
  type DailySaveState,
} from './core/DailyChallenge';
import { defaultEconomyService, type ShopSku } from './core/EconomyHook';
import { soundEngine } from './audio/SoundEngine';
import type { BoosterType } from './core/types';
import {
  loadPlayerProfile,
  needsNicknameSetup,
  savePlayerProfile,
  syncPlayerLeaderboard,
  type PlayerProfile,
} from './core/LeaderboardService';
import { useI18n } from './i18n';
import { applyOtaUpdate, initOtaUpdater, type OtaUpdateInfo } from './services/otaUpdater';
import { hydrateFromCloud } from './services/persistenceService';
import { reloadLanguageFromStorage } from './i18n';
import { shouldIgnoreBackButton } from './utils/backButtonGuard';
import {
  ensureAnonymousAuth,
  loadSeenAnnouncementIds,
  markAnnouncementSeen,
  subscribeAnnouncements,
  type AnnouncementRecord,
} from './services/firebaseService';
import type { GiftRewardPayload } from './services/adminService';
import { registerHardwareBackHandler, syncNativeStatusBar } from './utils/mobileBridge';
import { AmbientBackground } from './components/AmbientBackground';
import { SplashScreen } from './components/SplashScreen';
import { HomeScreen } from './components/HomeScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { EndlessScreen } from './components/EndlessScreen';
import { ColorExitScreen } from './components/endless/ColorExitScreen';
import { ColorClashScreen } from './components/endless/ColorClashScreen';
import { VaultMarathonScreen } from './components/endless/VaultMarathonScreen';
import { EndlessHubModal } from './components/endless/EndlessHubModal';
import { ColorTilesScreen } from './components/colorTiles/ColorTilesScreen';
import { loadColorTilesProgress, type ColorTilesProgress } from './core/colorTiles/colorTilesTypes';
import { DailyChallengeScreen } from './components/DailyChallengeScreen';
import { CampaignGameView } from './components/CampaignGameView';
import { AppModals } from './components/AppModals';
import { AchievementToast } from './components/progression/AchievementToast';
import type { ShopTab } from './components/ShopModal';
import {
  dailyMissionStore,
  getLocalDateKey,
  type DailyChestReward,
  type DailyMissionsState,
} from './core/progression/dailyMissions';
import {
  achievementStore,
  type CareerAchievementDef,
  type CareerAchievementsState,
} from './core/progression/achievements';
import type { BoosterInventory } from './core/EconomyStore';

type Screen = 'splash' | 'home' | 'levels' | 'game' | 'endless' | 'color_exit' | 'color_clash' | 'vault_marathon' | 'color_tiles' | 'daily';

function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function App() {
  const levels = useMemo(() => getCampaignMetaList(), []);
  const controllerRef = useRef<GameController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = new GameController();
  }
  const controller = controllerRef.current;

  const { t } = useI18n();
  const [screen, setScreen] = useState<Screen>('splash');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const lastBackPressRef = useRef(0);
  const [state, setState] = useState(() => controller.getState());
  const [settings, setSettings] = useState<GameSettings>(() => settingsStore.getSettings());
  const [economy, setEconomy] = useState<EconomyState>(() => economyStore.getState());
  const [dailyState, setDailyState] = useState<DailySaveState>(() => dailyStore.getState());
  const [colorTilesProgress, setColorTilesProgress] = useState<ColorTilesProgress>(() =>
    loadColorTilesProgress()
  );
  const [colorTilesInitialMap, setColorTilesInitialMap] = useState(false);
  const [activeDailyDateKey, setActiveDailyDateKey] = useState<string | null>(null);
  const [lifeCountdownSec, setLifeCountdownSec] = useState(() =>
    economyStore.getNextLifeCountdownSec()
  );

  const [isPaused, setIsPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState<ShopTab>('themes');
  const openShop = useCallback((tab: ShopTab = 'themes') => {
    setShopInitialTab(tab);
    setShowShop(true);
  }, []);
  const [showDailyLogin, setShowDailyLogin] = useState(false);
  const [showDailyMissions, setShowDailyMissions] = useState(false);
  const [showSpinWheel, setShowSpinWheel] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [dailyMissionsState, setDailyMissionsState] = useState<DailyMissionsState>(() =>
    dailyMissionStore.getState()
  );
  const [careerAchievementsState, setCareerAchievementsState] = useState<CareerAchievementsState>(() =>
    achievementStore.getState()
  );
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showAnnouncements, setShowAnnouncements] = useState(false);
  const [showRedeemKey, setShowRedeemKey] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminUnlockAllLevels, setAdminUnlockAllLevels] = useState(false);
  const [showEndlessHub, setShowEndlessHub] = useState(false);
  const [pendingOtaUpdate, setPendingOtaUpdate] = useState<OtaUpdateInfo | null>(null);
  const dismissedOtaVersionRef = useRef<string | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [seenAnnouncementIds, setSeenAnnouncementIds] = useState<string[]>(() =>
    loadSeenAnnouncementIds()
  );
  const [profile, setProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const [needsNickname, setNeedsNickname] = useState<boolean>(() =>
    needsNicknameSetup(loadPlayerProfile())
  );
  const [showOutOfLives, setShowOutOfLives] = useState(false);
  const [starChestReward, setStarChestReward] = useState<StarChestReward | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const dailyAutoOpenedRef = useRef(false);
  const annAutoOpenedIdsRef = useRef<Set<string>>(new Set());

  const theme = getActiveTheme(economy.activeThemeId);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--bg-app', theme.background.app);
    root.style.setProperty('--bg-app-end', theme.background.appGradientEnd);
    root.style.setProperty('--bg-radial', theme.background.radialGlow);
    root.style.setProperty('--bg-grain', theme.background.grainDot);
    root.style.color = theme.text.primary;
    document.body.style.backgroundColor = theme.background.app;
    document.body.style.color = theme.text.primary;
    syncNativeStatusBar(theme.background.app, theme.isDark);
  }, [theme]);

  useEffect(() => {
    try {
      void ensureAnonymousAuth()
        .then(async (user) => {
          if (!user) return;
          const restored = await hydrateFromCloud();
          if (restored) {
            economyStore.reloadFromStorage();
            dailyStore.reloadFromStorage();
            settingsStore.reloadFromStorage();
            controller.reloadFromStorage();
            reloadLanguageFromStorage();
            const freshProfile = loadPlayerProfile();
            setProfile(freshProfile);
            setNeedsNickname(needsNicknameSetup(freshProfile));
            setSeenAnnouncementIds(loadSeenAnnouncementIds());
            setColorTilesProgress(loadColorTilesProgress());
            dailyMissionStore.reloadFromStorage();
            achievementStore.reloadFromStorage();
          }
        })
        .catch(() => {});
      return subscribeAnnouncements((list) => {
        setAnnouncements(list);
      });
    } catch {
      return undefined;
    }
  }, [controller]);

  const unreadAnnouncements = useMemo(
    () => announcements.filter((a) => !seenAnnouncementIds.includes(a.id)),
    [announcements, seenAnnouncementIds]
  );

  useEffect(() => {
    if (screen === 'splash' || showAdminPanel || needsNickname) return;
    const fresh = unreadAnnouncements.find((a) => !annAutoOpenedIdsRef.current.has(a.id));
    if (fresh) {
      annAutoOpenedIdsRef.current.add(fresh.id);
      setShowAnnouncements(true);
    }
  }, [screen, unreadAnnouncements, showAdminPanel, needsNickname]);

  const handleClaimAnnouncement = useCallback(
    (ann: AnnouncementRecord) => {
      if (seenAnnouncementIds.includes(ann.id)) return;
      if (ann.rewardCoins > 0 || ann.rewardGems > 0) {
        economyStore.grantGiftRewards({
          coins: ann.rewardCoins,
          gems: ann.rewardGems,
        });
        soundEngine.playWinChord();
      }
      setSeenAnnouncementIds(markAnnouncementSeen(ann.id));
    },
    [seenAnnouncementIds]
  );

  const handleApplyGiftReward = useCallback((reward: GiftRewardPayload) => {
    economyStore.grantGiftRewards({
      coins: reward.coins,
      gems: reward.gems,
      boosters: reward.boosters,
      themeId: reward.themeId,
    });
    soundEngine.playWinChord();
  }, []);

  useEffect(() => {
    return initOtaUpdater({
      onUpdatedToast: () => {
        setToastMsg(t('common.otaUpdated'));
        window.setTimeout(() => setToastMsg(null), 3000);
      },
      onUpdateAvailable: (update) => {
        if (dismissedOtaVersionRef.current !== update.version) {
          setPendingOtaUpdate(update);
        }
      },
    });
  }, [t]);

  useEffect(() => {
    return registerHardwareBackHandler(() => {
      if (showAdminPanel) { setShowAdminPanel(false); return 'handled'; }
      if (showEndlessHub) { setShowEndlessHub(false); return 'handled'; }
      if (showRedeemKey) { setShowRedeemKey(false); return 'handled'; }
      if (showAnnouncements) { setShowAnnouncements(false); return 'handled'; }
      if (showLeaderboard) { setShowLeaderboard(false); return 'handled'; }
      if (showAchievements) { setShowAchievements(false); return 'handled'; }
      if (showDailyMissions) { setShowDailyMissions(false); return 'handled'; }
      if (showSpinWheel) { setShowSpinWheel(false); return 'handled'; }
      if (showDailyLogin) { setShowDailyLogin(false); return 'handled'; }
      if (showShop) { setShowShop(false); return 'handled'; }
      if (showSettings) { setShowSettings(false); return 'handled'; }
      if (showOutOfLives) { setShowOutOfLives(false); return 'handled'; }
      if (starChestReward) { setStarChestReward(null); return 'handled'; }
      if (screen === 'game') {
        if (shouldIgnoreBackButton(450)) return 'handled';
        setIsPaused((prev) => !prev);
        return 'handled';
      }
      if (screen === 'endless' || screen === 'color_exit' || screen === 'color_clash' || screen === 'vault_marathon' || screen === 'color_tiles') {
        if (shouldIgnoreBackButton(450)) return 'handled';
        setScreen('home');
        return 'handled';
      }
      if (screen === 'levels' || screen === 'daily') {
        setScreen('home');
        return 'handled';
      }
      if (screen === 'home') {
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) return 'exit';
        lastBackPressRef.current = now;
        setToastMsg(t('common.exitToast'));
        window.setTimeout(() => setToastMsg(null), 1900);
        return 'handled';
      }
      return 'handled';
    });
  }, [
    screen,
    showSettings,
    showShop,
    showDailyLogin,
    showDailyMissions,
    showSpinWheel,
    showAchievements,
    showLeaderboard,
    showAnnouncements,
    showRedeemKey,
    showAdminPanel,
    showEndlessHub,
    showOutOfLives,
    starChestReward,
    t,
  ]);

  useEffect(() => controller.subscribe(setState), [controller]);
  useEffect(() => economyStore.subscribe(setEconomy), []);
  useEffect(() => dailyStore.subscribe(setDailyState), []);
  useEffect(() => dailyMissionStore.subscribe(setDailyMissionsState), []);
  useEffect(() => achievementStore.subscribe(setCareerAchievementsState), []);
  useEffect(() => {
    const syncStreak = dailyMissionStore.subscribeStreak((streak) => {
      achievementStore.setStatMax('dailyMissionStreak', streak);
    });
    achievementStore.setStatMax('dailyMissionStreak', dailyMissionStore.getState().streakDays);
    return syncStreak;
  }, []);

  useEffect(() => {
    const syncAudio = (s: GameSettings) => {
      soundEngine.setMuted(!s.sfxEnabled);
      soundEngine.setVolume(s.sfxVolume);
    };
    syncAudio(settingsStore.getSettings());
    return settingsStore.subscribe((next) => {
      setSettings(next);
      syncAudio(next);
    });
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      economyStore.syncLifeRegen();
      setLifeCountdownSec(economyStore.getNextLifeCountdownSec());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (screen === 'home' && !dailyAutoOpenedRef.current && !needsNickname) {
      dailyAutoOpenedRef.current = true;
      const tk = getTodayDateKey();
      if (economyStore.canClaimDailyLogin(tk)) {
        setShowDailyLogin(true);
      }
    }
  }, [screen, needsNickname]);

  useEffect(() => {
    if (screen === 'game' && state.status === 'won') {
      soundEngine.playWinChord();
      settingsStore.triggerHaptic([20, 40, 30]);

      if (activeDailyDateKey) {
        const isFirst = dailyStore.markCompleted(activeDailyDateKey);
        if (isFirst) {
          const pool: BoosterType[] = ['undo', 'hold', 'override', 'hint'];
          const pick = pool[Math.floor(Math.random() * pool.length)];
          economyStore.addCoins(DAILY_FIRST_WIN_COINS);
          economyStore.addBooster(pick, 1);
        }
      }

      const timer = window.setTimeout(() => setShowWinModal(true), 550);
      return () => window.clearTimeout(timer);
    }
    setShowWinModal(false);
  }, [screen, state.status, activeDailyDateKey]);

  const unlockedCampaignLevel = adminUnlockAllLevels
    ? TOTAL_CAMPAIGN_LEVELS
    : computeUnlockedCampaignLevel(state.progress);

  const { totalStars, completedCount, continueLevelId } = useMemo(() => {
    let stars = 0;
    let completed = 0;
    for (let id = 1; id <= TOTAL_CAMPAIGN_LEVELS; id++) {
      const rec = state.progress.levels[id];
      if (rec?.completed) {
        completed++;
        stars += rec.stars ?? 1;
      }
    }
    const rawTarget =
      completed === 0 ? 1 : Math.min(TOTAL_CAMPAIGN_LEVELS, state.progress.lastLevelId || 1);
    const targetId = Math.min(unlockedCampaignLevel, rawTarget);
    return { totalStars: stars, completedCount: completed, continueLevelId: targetId };
  }, [state.progress, unlockedCampaignLevel]);

  const maxStars = TOTAL_CAMPAIGN_LEVELS * 3;
  const todayKey = getTodayDateKey();
  const dailyCompletedToday = dailyState.completedDates.includes(todayKey);
  const dailyLoginReady = economyStore.canClaimDailyLogin(todayKey);
  const nextDailyLoginDay = economyStore.getNextDailyLoginDay(todayKey);
  const spinStatus = economyStore.getSpinStatus(todayKey);
  const localTodayKey = getLocalDateKey();
  const unclaimedMissionsCount = dailyMissionStore.getUnclaimedCount(localTodayKey);
  const unclaimedAchievementsCount = achievementStore.getUnclaimedCount();
  const achievementReady = unclaimedAchievementsCount > 0;
  const adTrackClaimedStep = economyStore.getShopAdTrackStep(todayKey);

  const tryStartLevel = useCallback(
    (levelId: number) => {
      const maxAllowed = adminUnlockAllLevels
        ? TOTAL_CAMPAIGN_LEVELS
        : computeUnlockedCampaignLevel(controller.getState().progress);
      if (levelId < 1 || levelId > maxAllowed) {
        soundEngine.playBumpThud();
        return;
      }
      economyStore.syncLifeRegen();
      if (economyStore.getState().lives <= 0) {
        setShowOutOfLives(true);
        return;
      }
      soundEngine.unlock();
      const started = controller.selectLevel(levelId, adminUnlockAllLevels);
      if (!started) return;
      setActiveDailyDateKey(null);
      setShowWinModal(false);
      setIsPaused(false);
      setShowSettings(false);
      setShowShop(false);
      setScreen('game');
    },
    [controller, adminUnlockAllLevels]
  );

  const handleStartDaily = useCallback(
    (dateKey: string) => {
      soundEngine.unlock();
      const dailyLevel = generateDailyLevel(dateKey);
      setActiveDailyDateKey(dateKey);
      setShowWinModal(false);
      setIsPaused(false);
      setShowSettings(false);
      setShowShop(false);
      controller.selectCustomLevel(dailyLevel);
      setScreen('game');
    },
    [controller]
  );

  const handleAbandonOrGiveUp = useCallback(
    (after: 'restart' | 'levels' | 'home') => {
      const isDailyFirstTry = Boolean(activeDailyDateKey && activeDailyDateKey === todayKey);
      if (!isDailyFirstTry && (state.status === 'lost_moves' || state.movesUsed > 0)) {
        economyStore.consumeLife();
        economyStore.resetStreak();
      }
      setIsPaused(false);
      setShowWinModal(false);
      if (after === 'restart') {
        if (!isDailyFirstTry && economyStore.getState().lives <= 0) {
          setShowOutOfLives(true);
          setScreen('home');
        } else {
          controller.restartLevel();
        }
      } else if (activeDailyDateKey && after === 'levels') {
        setActiveDailyDateKey(null);
        setScreen('daily');
      } else {
        setActiveDailyDateKey(null);
        setScreen(after);
      }
    },
    [controller, activeDailyDateKey, todayKey, state.status, state.movesUsed]
  );

  const handlePurchaseSku = useCallback(async (sku: ShopSku) => {
    const res = await defaultEconomyService.purchase(sku);
    if (!res.ok) return;
    if (res.coinsAdded > 0) economyStore.addCoins(res.coinsAdded);
    if (res.gemsAdded > 0) economyStore.addGems(res.gemsAdded);
    if (res.livesAdded > 0) economyStore.addLife(res.livesAdded);
    for (const [k, v] of Object.entries(res.boostersAdded)) {
      if (v && v > 0) economyStore.addBooster(k as BoosterType, v);
    }
    if (!sku.startsWith('ad_')) {
      achievementStore.incrementStat('shopBundlesBought', 1);
    }
  }, []);

  const handleClaimDailyMission = useCallback(
    (missionId: string): { coins: number; gems: number } | null => {
      const reward = dailyMissionStore.claimMission(missionId);
      if (!reward) return null;
      if (reward.coins > 0) economyStore.addCoins(reward.coins);
      if (reward.gems > 0) economyStore.addGems(reward.gems);
      return reward;
    },
    []
  );

  const handleClaimDailyChest = useCallback((tier: 2 | 4): DailyChestReward | null => {
    const reward = dailyMissionStore.claimChest(tier);
    if (!reward) return null;
    if (reward.coins > 0) economyStore.addCoins(reward.coins);
    if (reward.gems > 0) economyStore.addGems(reward.gems);
    if (reward.booster) economyStore.addBooster(reward.booster as keyof BoosterInventory, 1);
    return reward;
  }, []);

  const handleClaimCareerAchievement = useCallback(
    (id: string): { def: CareerAchievementDef; coins: number; gems: number } | null => {
      const reward = achievementStore.claim(id);
      if (!reward) return null;
      if (reward.coins > 0) economyStore.addCoins(reward.coins);
      if (reward.gems > 0) economyStore.addGems(reward.gems);
      return reward;
    },
    []
  );

  const handleClaimStarChest = useCallback(() => {
    const reward = economyStore.claimStarChest();
    if (reward) {
      soundEngine.playWinChord();
      setStarChestReward(reward);
    }
  }, []);

  const handleClaimDailyMilestone = useCallback(
    (monthPrefix: string, daysRequired: number): DailyMilestone | null => {
      const m = dailyStore.claimMilestone(monthPrefix, daysRequired);
      if (!m) return null;
      soundEngine.playWinChord();
      economyStore.addCoins(m.coins);
      economyStore.addGems(m.gems);
      for (const [k, v] of Object.entries(m.boosters)) {
        if (v && v > 0) economyStore.addBooster(k as BoosterType, v);
      }
      return m;
    },
    []
  );

  const handleSplashFinish = useCallback(() => {
    setScreen((cur) => (cur === 'splash' ? 'home' : cur));
  }, []);

  const remainingBlocks =
    state.gates.reduce((s, g) => s + g.queue.length, 0) + (state.heldPiece ? 1 : 0);

  return (
    <div
      className="stone-surface"
      style={{
        width: '100%',
        height: '100dvh',
        position: 'relative',
        overflow: 'hidden',
        color: theme.text.primary,
      }}
    >
      <AmbientBackground themeId={theme.id} enabled={settings.animatedBackground} />

      {screen === 'splash' && <SplashScreen theme={theme} onFinish={handleSplashFinish} />}

      {screen === 'home' && (
        <HomeScreen
          theme={theme}
          economy={economy}
          profile={profile}
          lifeCountdownText={formatCountdown(lifeCountdownSec)}
          completedCount={completedCount}
          continueLevelId={continueLevelId}
          dailyCompletedToday={dailyCompletedToday}
          dailyLoginReady={dailyLoginReady}
          spinFreeReady={spinStatus.freeAvailable}
          achievementReady={achievementReady}
          unclaimedMissionsCount={unclaimedMissionsCount}
          unclaimedAchievementsCount={unclaimedAchievementsCount}
          unreadAnnouncementsCount={unreadAnnouncements.length}
          colorTilesLevel={colorTilesProgress.currentLevel}
          colorTilesCompletedCount={colorTilesProgress.completedLevels.length}
          onPlay={tryStartLevel}
          onOpenLevels={() => setScreen('levels')}
          onOpenShop={(tab) => openShop(tab ?? 'themes')}
          onOpenProfile={() => { soundEngine.unlock(); setShowLeaderboard(true); }}
          onOpenEndless={() => { soundEngine.unlock(); setShowEndlessHub(true); }}
          onOpenColorTiles={() => { soundEngine.unlock(); setColorTilesInitialMap(false); setScreen('color_tiles'); }}
          onOpenColorTilesMap={() => { soundEngine.unlock(); setColorTilesInitialMap(true); setScreen('color_tiles'); }}
          onOpenDaily={() => {
            soundEngine.unlock();
            dailyMissionStore.ensureDate();
            setShowDailyMissions(true);
          }}
          onOpenDailyLogin={() => { soundEngine.unlock(); setShowDailyLogin(true); }}
          onOpenSpin={() => { soundEngine.unlock(); setShowSpinWheel(true); }}
          onOpenAchievements={() => { soundEngine.unlock(); setShowAchievements(true); }}
          onOpenLeaderboard={() => { soundEngine.unlock(); setShowLeaderboard(true); }}
          onOpenAnnouncements={() => { soundEngine.unlock(); setShowAnnouncements(true); }}
          onClaimStarChest={handleClaimStarChest}
          onOpenSettings={() => setShowSettings(true)}
          onSecretAdminTrigger={() => setShowAdminPanel(true)}
        />
      )}

      {screen === 'levels' && (
        <LevelSelectScreen
          levels={levels}
          progress={state.progress}
          unlockedLevel={unlockedCampaignLevel}
          nextTargetLevelId={continueLevelId}
          starChestProgress={economy.starChestProgress}
          totalStars={totalStars}
          maxStars={maxStars}
          theme={theme}
          onSelectLevel={tryStartLevel}
          onClaimStarChest={handleClaimStarChest}
          onBack={() => setScreen('home')}
        />
      )}

      {screen === 'endless' && (
        <EndlessScreen
          theme={theme}
          economy={economy}
          skinId={economy.activeSkinId}
          effectId={economy.activeEffectId}
          onConsumeBooster={(type) => economyStore.consumeBooster(type)}
          onSpendCoins={(amt) => economyStore.spendCoins(amt)}
          onAddCoins={(amt) => economyStore.addCoins(amt)}
          onRecordHighScore={(score) => {
            const isNew = economyStore.recordEndlessScore(score);
            if (isNew) {
              void syncPlayerLeaderboard(profile, economyStore.getState().activeFrameId, score);
            }
            return isNew;
          }}
          onRecordEndlessProgress={(score, lines, combo) =>
            economyStore.recordEndlessProgress(score, lines, combo)
          }
          onRescueAd={async () => { await handlePurchaseSku('ad_continue'); }}
          onOpenShop={() => openShop('boosters')}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
          onExit={() => setScreen('home')}
        />
      )}

      {screen === 'color_exit' && (
        <ColorExitScreen
          theme={theme}
          economy={economy}
          skinId={economy.activeSkinId}
          effectId={economy.activeEffectId}
          onConsumeBooster={(type) => economyStore.consumeBooster(type)}
          onSpendCoins={(amt) => economyStore.spendCoins(amt)}
          onAddCoins={(amt) => economyStore.addCoins(amt)}
          onRecordEndlessProgress={(score, exits, combo) =>
            economyStore.recordEndlessProgress(score, exits, combo)
          }
          onRescueAd={async () => { await handlePurchaseSku('ad_continue'); }}
          onOpenShop={() => openShop('boosters')}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
          onExit={() => setScreen('home')}
        />
      )}

      {screen === 'color_clash' && (
        <ColorClashScreen
          theme={theme}
          economy={economy}
          skinId={economy.activeSkinId}
          effectId={economy.activeEffectId}
          onConsumeBooster={(type) => economyStore.consumeBooster(type)}
          onSpendCoins={(amt) => economyStore.spendCoins(amt)}
          onAddCoins={(amt) => economyStore.addCoins(amt)}
          onRecordEndlessProgress={(score, matched, combo) =>
            economyStore.recordEndlessProgress(score, matched, combo)
          }
          onRescueAd={async () => { await handlePurchaseSku('ad_continue'); }}
          onOpenShop={() => openShop('boosters')}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
          onExit={() => setScreen('home')}
        />
      )}

      {screen === 'vault_marathon' && (
        <VaultMarathonScreen
          theme={theme}
          economy={economy}
          settings={settings}
          skinId={economy.activeSkinId}
          effectId={economy.activeEffectId}
          onConsumeBooster={(type) => economyStore.consumeBooster(type)}
          onAddBooster={(type, amount) => economyStore.addBooster(type, amount)}
          onSpendCoins={(amt) => economyStore.spendCoins(amt)}
          onAddCoins={(amt) => economyStore.addCoins(amt)}
          onRecordEndlessProgress={(score, cleared, combo) =>
            economyStore.recordEndlessProgress(score, cleared, combo)
          }
          onRescueAd={async () => { await handlePurchaseSku('ad_continue'); }}
          onOpenShop={() => openShop('boosters')}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
          onExit={() => setScreen('home')}
        />
      )}

      {screen === 'color_tiles' && (
        <ColorTilesScreen
          theme={theme}
          coins={economy.coins}
          boosters={{
            ctExtraMoves: economy.boosters.ctExtraMoves,
            ctSwap: economy.boosters.ctSwap,
            ctColorMagnet: economy.boosters.ctColorMagnet,
          }}
          progress={colorTilesProgress}
          unlockAllLevels={adminUnlockAllLevels}
          initialShowMap={colorTilesInitialMap}
          onProgressChange={setColorTilesProgress}
          onAddCoins={(amt) => economyStore.addCoins(amt)}
          onSpendCoins={(amt) => economyStore.spendCoins(amt)}
          onConsumeCtBooster={(type) => economyStore.consumeColorTilesBooster(type)}
          onOpenShop={() => openShop('packs')}
          onOpenShopForBooster={() => openShop('boosters')}
          onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
          onExit={() => setScreen('home')}
        />
      )}

      {showEndlessHub && (
        <EndlessHubModal
          theme={theme}
          classicBestScore={economy.endlessHighScore}
          onSelectMode={(mode) => {
            soundEngine.unlock();
            setShowEndlessHub(false);
            setScreen(mode === 'classic' ? 'endless' : mode);
          }}
          onClose={() => setShowEndlessHub(false)}
        />
      )}

      {screen === 'daily' && (
        <DailyChallengeScreen
          theme={theme}
          dailyState={dailyState}
          coins={economy.coins}
          onStartDaily={handleStartDaily}
          onUnlockPastWithCoins={(dateKey) => {
            if (!economyStore.spendCoins(DAILY_UNLOCK_PAST_COST)) return false;
            dailyStore.unlockPastDate(dateKey);
            return true;
          }}
          onUnlockPastWithAd={async (dateKey) => {
            await handlePurchaseSku('ad_life');
            dailyStore.unlockPastDate(dateKey);
          }}
          onClaimMilestone={handleClaimDailyMilestone}
          onBack={() => setScreen('home')}
        />
      )}

      {screen === 'game' && (
        <CampaignGameView
          controller={controller}
          state={state}
          economy={economy}
          settings={settings}
          theme={theme}
          activeDailyDateKey={activeDailyDateKey}
          onPause={() => setIsPaused(true)}
          onOpenShop={() => openShop('boosters')}
        />
      )}

      <AppModals
        screen={screen}
        controller={controller}
        state={state}
        economy={economy}
        settings={settings}
        theme={theme}
        profile={profile}
        todayKey={todayKey}
        activeDailyDateKey={activeDailyDateKey}
        lifeCountdownText={formatCountdown(lifeCountdownSec)}
        remainingBlocks={remainingBlocks}
        isPaused={isPaused}
        showSettings={showSettings}
        showShop={showShop}
        shopInitialTab={shopInitialTab}
        showDailyLogin={showDailyLogin}
        showDailyMissions={showDailyMissions}
        showSpinWheel={showSpinWheel}
        showAchievements={showAchievements}
        dailyMissionsState={dailyMissionsState}
        careerAchievementsState={careerAchievementsState}
        showLeaderboard={showLeaderboard}
        showAnnouncements={showAnnouncements}
        showRedeemKey={showRedeemKey}
        showAdminPanel={showAdminPanel}
        adminUnlockAllLevels={adminUnlockAllLevels}
        onToggleAdminUnlockAllLevels={setAdminUnlockAllLevels}
        pendingOtaUpdate={pendingOtaUpdate}
        announcements={announcements}
        seenAnnouncementIds={seenAnnouncementIds}
        showOutOfLives={showOutOfLives}
        showWinModal={showWinModal}
        starChestReward={starChestReward}
        dailyLoginReady={dailyLoginReady}
        nextDailyLoginDay={nextDailyLoginDay}
        spinStatus={spinStatus}
        adTrackClaimedStep={adTrackClaimedStep}
        setIsPaused={setIsPaused}
        setShowSettings={setShowSettings}
        setShowShop={setShowShop}
        setShowDailyLogin={setShowDailyLogin}
        setShowDailyMissions={setShowDailyMissions}
        setShowSpinWheel={setShowSpinWheel}
        setShowAchievements={setShowAchievements}
        onClaimDailyMission={handleClaimDailyMission}
        onClaimDailyChest={handleClaimDailyChest}
        onClaimCareerAchievement={handleClaimCareerAchievement}
        setShowLeaderboard={setShowLeaderboard}
        setShowAnnouncements={setShowAnnouncements}
        setShowRedeemKey={setShowRedeemKey}
        setShowAdminPanel={setShowAdminPanel}
        onClaimAnnouncement={handleClaimAnnouncement}
        onApplyGiftReward={handleApplyGiftReward}
        onManualOtaFound={(update) => {
          dismissedOtaVersionRef.current = null;
          setPendingOtaUpdate(update);
        }}
        onConfirmOtaDownload={async () => {
          if (!pendingOtaUpdate) {
            return { ok: false, isOffline: false, errorMessage: 'No pending update' };
          }
          return applyOtaUpdate(pendingOtaUpdate);
        }}
        onDismissOta={() => {
          dismissedOtaVersionRef.current = pendingOtaUpdate?.version ?? null;
          setPendingOtaUpdate(null);
        }}
        setShowOutOfLives={setShowOutOfLives}
        setShowWinModal={setShowWinModal}
        setStarChestReward={setStarChestReward}
        setProfile={setProfile}
        onColorTilesReset={() => setColorTilesProgress(loadColorTilesProgress())}
        showNicknameModal={screen !== 'splash' && needsNickname}
        onSaveNickname={(nextProfile) => {
          const saved = savePlayerProfile(nextProfile);
          setProfile(saved);
          setNeedsNickname(false);
          void syncPlayerLeaderboard(
            saved,
            economyStore.getState().activeFrameId,
            economyStore.getState().endlessHighScore,
            true
          );
        }}
        setActiveDailyDateKey={setActiveDailyDateKey}
        setScreen={setScreen}
        tryStartLevel={tryStartLevel}
        handleAbandonOrGiveUp={handleAbandonOrGiveUp}
        handlePurchaseSku={handlePurchaseSku}
      />

      <AchievementToast theme={theme} />

      {toastMsg && (
        <div
          className="toast-pop"
          style={{
            position: 'fixed',
            bottom: 36,
            left: '50%',
            padding: '8px 16px',
            borderRadius: 999,
            backgroundColor: theme.text.primary,
            color: theme.isDark ? '#0B101D' : '#FFFFFF',
            fontSize: 12,
            fontWeight: 800,
            whiteSpace: 'nowrap',
            zIndex: 200,
            boxShadow: '0 8px 22px rgba(0,0,0,0.32)',
          }}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default App;
