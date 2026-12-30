import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ENABLE_ADMIN_PANEL,
  ENABLE_EXPERIMENTAL_MODES,
  ENABLE_OTA_UPDATES,
} from './config/featureFlags';
import { getActiveTheme } from './core/ThemeConfig';
import { GameController, TOTAL_CAMPAIGN_LEVELS, computeUnlockedCampaignLevel } from './core/GameController';
import { getCampaignMetaList } from './core/LevelGenerator';
import { settingsStore, type GameSettings } from './core/SettingsStore';
import { economyStore, type EconomyState, type StarChestReward } from './core/EconomyStore';
import {
  DAILY_FIRST_WIN_COINS,
  dailyStore,
  getTodayDateKey,
  type DailySaveState,
} from './core/DailyChallenge';
import { defaultEconomyService, type PurchaseResult, type ShopSku } from './core/EconomyHook';
import { recordWeeklyLeaguePoints } from './core/leagues/leagueService';
import { soundEngine, type SoundProfileMode } from './audio/SoundEngine';
import { installUiSoundDelegator } from './audio/uiSoundDelegator';
import type { BoosterType, WinRewardSummary } from './core/types';
import {
  loadPlayerProfile,
  needsNicknameSetup,
  savePlayerProfile,
  syncPlayerLeaderboard,
  type PlayerProfile,
} from './core/LeaderboardService';
import { useI18n } from './i18n';
import {
  applyOtaUpdate,
  initOtaUpdater,
  isOtaEnabledRuntime,
  type OtaUpdateInfo,
} from './services/otaUpdater';
import {
  initTelemetry,
  setTelemetryEnabled,
  syncUserProperties,
  trackIapPurchaseSuccess,
  trackIapRestore,
  trackIapView,
  trackLevelAbandon,
  trackLevelComplete,
  trackLevelFail,
  trackLevelStart,
  trackSessionStart,
} from './services/telemetryService';
import { Capacitor } from '@capacitor/core';
import { forceCloudBackupSoon, hydrateFromCloud } from './services/persistenceService';
import { reloadLanguageFromStorage } from './i18n';
import { clearBoardInteractions, shouldIgnoreBackButton } from './utils/backButtonGuard';
import {
  ensureAnonymousAuth,
  loadSeenAnnouncementIds,
  markAnnouncementSeen,
  subscribeAnnouncements,
  type AnnouncementRecord,
} from './services/firebaseService';
import {
  callClaimAnnouncementReward,
  callGetServerTimeAndDaily,
} from './services/serverAuthorityService';
import {
  dequeueMatchingPendingGiftReward,
  drainPendingGiftRewards,
  type GiftRewardPayload,
} from './services/adminService';
import { registerHardwareBackHandler, syncNativeStatusBar } from './utils/mobileBridge';
import { AmbientBackground } from './components/AmbientBackground';
import { SplashScreen } from './components/SplashScreen';
import { HomeScreen } from './components/HomeScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { EndlessScreen } from './components/EndlessScreen';
import {
  getStageForLevel,
  getTotalColorTilesStars,
  loadColorTilesProgress,
  type ColorTilesProgress,
} from './core/colorTiles/colorTilesTypes';

const LazyColorExitScreen = ENABLE_EXPERIMENTAL_MODES
  ? lazy(() => import('./components/endless/ColorExitScreen').then((m) => ({ default: m.ColorExitScreen })))
  : null;
const LazyColorClashScreen = ENABLE_EXPERIMENTAL_MODES
  ? lazy(() => import('./components/endless/ColorClashScreen').then((m) => ({ default: m.ColorClashScreen })))
  : null;
const LazyVaultMarathonScreen = ENABLE_EXPERIMENTAL_MODES
  ? lazy(() => import('./components/endless/VaultMarathonScreen').then((m) => ({ default: m.VaultMarathonScreen })))
  : null;
const LazyEndlessHubModal = lazy(() =>
  import('./components/endless/EndlessHubModal').then((m) => ({ default: m.EndlessHubModal }))
);
const LazyColorTilesScreen = lazy(() =>
  import('./components/colorTiles/ColorTilesScreen').then((m) => ({ default: m.ColorTilesScreen }))
);
import { CampaignGameView } from './components/CampaignGameView';
import { AppModals } from './components/AppModals';
import { TestAdOverlay } from './components/TestAdOverlay';
import type { LegalDocType } from './components/LegalDocumentModal';
import {
  INTERSTITIAL_LEVEL_INTERVAL,
  isTestAdOpen,
  showInterstitialIfAllowed,
} from './services/adService';
import { AchievementToast } from './components/progression/AchievementToast';
import type { ShopTab } from './components/ShopModal';
import {
  dailyMissionStore,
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

function countCompletedLevels(progress: { levels: Record<number, { completed?: boolean } | undefined> }): number {
  let completed = 0;
  for (let id = 1; id <= TOTAL_CAMPAIGN_LEVELS; id++) {
    if (progress.levels[id]?.completed) completed++;
  }
  return completed;
}

function isEligibleForAutoPopups(progress: { levels: Record<number, { completed?: boolean } | undefined> }): boolean {
  return countCompletedLevels(progress) >= 2;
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
  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string, durationMs = 2500) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMsg(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);
  const [todayKey, setTodayKey] = useState<string>(() => getTodayDateKey());
  const todayKeyRef = useRef(todayKey);
  useEffect(() => {
    todayKeyRef.current = todayKey;
  }, [todayKey]);
  useEffect(() => {
    const syncDate = () => {
      const next = getTodayDateKey();
      if (next !== todayKeyRef.current) {
        todayKeyRef.current = next;
        setTodayKey(next);
        dailyMissionStore.ensureDate(next);
      }
    };
    const onVis = () => {
      if (document.visibilityState === 'visible') syncDate();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', syncDate);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', syncDate);
    };
  }, []);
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
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType | null>(null);
  const [showShop, setShowShop] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState<ShopTab>('themes');
  const openShop = useCallback((tab: ShopTab = 'themes') => {
    setShopInitialTab(tab);
    setShowShop(true);
    trackIapView(tab);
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
  const [queuedOtaUpdate, setQueuedOtaUpdate] = useState<OtaUpdateInfo | null>(null);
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
  const [showNicknamePrompt, setShowNicknamePrompt] = useState(false);
  const [pendingOpenLeaderboard, setPendingOpenLeaderboard] = useState(false);
  const [showOutOfLives, setShowOutOfLives] = useState(false);
  const [starChestReward, setStarChestReward] = useState<StarChestReward | null>(null);
  const levelStartedAtRef = useRef<number>(Date.now());
  const boostersUsedInLevelRef = useRef<number>(0);
  const lastFailedLevelRef = useRef<number | null>(null);
  const campaignWinsSinceInterstitialRef = useRef(0);
  const telemetryBootedRef = useRef(false);

  const [showWinModal, setShowWinModal] = useState(false);
  const [dailyWinReward, setDailyWinReward] = useState<WinRewardSummary | null>(null);
  const [sessionAutoPopupEligible, setSessionAutoPopupEligible] = useState<boolean>(() =>
    isEligibleForAutoPopups(controller.getState().progress)
  );
  const autoPopupShownThisSessionRef = useRef(false);
  const annAutoOpenedIdsRef = useRef<Set<string>>(new Set());
  const claimingAnnouncementsRef = useRef<Set<string>>(new Set());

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

  const reloadAllLocalStores = useCallback(() => {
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
  }, [controller]);

  useEffect(() => {
    try {
      void ensureAnonymousAuth()
        .then(async (user) => {
          if (!user) return;
          const restored = await hydrateFromCloud();
          if (restored) {
            reloadAllLocalStores();
            setSessionAutoPopupEligible(isEligibleForAutoPopups(controller.getState().progress));
          }
          const serverTime = await callGetServerTimeAndDaily(getTodayDateKey());
          if (serverTime && serverTime.utcDateKey) {
            todayKeyRef.current = serverTime.utcDateKey;
            setTodayKey(serverTime.utcDateKey);
            dailyMissionStore.ensureDate(serverTime.utcDateKey);
          }
          const pendingRewards = drainPendingGiftRewards();
          if (pendingRewards.length > 0) {
            for (const item of pendingRewards) {
              economyStore.grantGiftRewards(item.reward);
            }
            forceCloudBackupSoon();
          }
        })
        .catch(() => {});
      return subscribeAnnouncements((list) => {
        setAnnouncements(list);
      });
    } catch {
      return undefined;
    }
  }, [controller, reloadAllLocalStores]);

  const unreadAnnouncements = useMemo(
    () => announcements.filter((a) => !seenAnnouncementIds.includes(a.id)),
    [announcements, seenAnnouncementIds]
  );

  // Single-modal session coordinator:
  // - Never fires before Level 2+ was completed in a prior session (keeps FTUE spotless).
  // - Fires strictly AT MOST ONE auto-popup (OTA > DailyLogin > Announcement) per session.
  useEffect(() => {
    if (screen !== 'home' || !sessionAutoPopupEligible || autoPopupShownThisSessionRef.current) {
      return;
    }
    const anyModalOpen =
      showAdminPanel ||
      showSettings ||
      showShop ||
      showLeaderboard ||
      showDailyMissions ||
      showAchievements ||
      showSpinWheel ||
      showRedeemKey ||
      showEndlessHub ||
      showNicknamePrompt ||
      showDailyLogin ||
      showAnnouncements ||
      Boolean(pendingOtaUpdate) ||
      showOutOfLives ||
      Boolean(starChestReward);
    if (anyModalOpen) return;

    if (
      ENABLE_OTA_UPDATES &&
      queuedOtaUpdate &&
      dismissedOtaVersionRef.current !== queuedOtaUpdate.version
    ) {
      autoPopupShownThisSessionRef.current = true;
      setPendingOtaUpdate(queuedOtaUpdate);
      setQueuedOtaUpdate(null);
      return;
    }

    if (economyStore.canClaimDailyLogin(todayKey)) {
      autoPopupShownThisSessionRef.current = true;
      setShowDailyLogin(true);
      return;
    }

    const fresh = unreadAnnouncements.find((a) => !annAutoOpenedIdsRef.current.has(a.id));
    if (fresh) {
      autoPopupShownThisSessionRef.current = true;
      annAutoOpenedIdsRef.current.add(fresh.id);
      setShowAnnouncements(true);
    }
  }, [
    screen,
    sessionAutoPopupEligible,
    queuedOtaUpdate,
    todayKey,
    unreadAnnouncements,
    showAdminPanel,
    showSettings,
    showShop,
    showLeaderboard,
    showDailyMissions,
    showAchievements,
    showSpinWheel,
    showRedeemKey,
    showEndlessHub,
    showNicknamePrompt,
    showDailyLogin,
    showAnnouncements,
    pendingOtaUpdate,
    showOutOfLives,
    starChestReward,
  ]);

  const handleClaimAnnouncement = useCallback(
    (ann: AnnouncementRecord) => {
      if (seenAnnouncementIds.includes(ann.id) || claimingAnnouncementsRef.current.has(ann.id)) {
        return;
      }
      claimingAnnouncementsRef.current.add(ann.id);
      if (ann.rewardCoins > 0 || ann.rewardGems > 0) {
        void callClaimAnnouncementReward(ann.id).then((res) => {
          if (res.ok) {
            if (res.rewardCoins > 0 || res.rewardGems > 0) {
              economyStore.grantGiftRewards({
                coins: res.rewardCoins,
                gems: res.rewardGems,
              });
              soundEngine.playWinChord();
              forceCloudBackupSoon();
            }
          } else if (res.reason === 'not_deployed') {
            // Safe local fallback only while Cloud Functions are not yet deployed.
            economyStore.grantGiftRewards({
              coins: ann.rewardCoins,
              gems: ann.rewardGems,
            });
            soundEngine.playWinChord();
            forceCloudBackupSoon();
          }
          setSeenAnnouncementIds(markAnnouncementSeen(ann.id));
        });
        return;
      }
      setSeenAnnouncementIds(markAnnouncementSeen(ann.id));
    },
    [seenAnnouncementIds]
  );

  const handleApplyGiftReward = useCallback((reward: GiftRewardPayload) => {
    dequeueMatchingPendingGiftReward(reward);
    economyStore.grantGiftRewards({
      coins: reward.coins,
      gems: reward.gems,
      boosters: reward.boosters,
      themeId: reward.themeId,
    });
    soundEngine.playWinChord();
    forceCloudBackupSoon();
  }, []);

  useEffect(() => {
    if (!isOtaEnabledRuntime()) return undefined;
    return initOtaUpdater({
      onUpdatedToast: () => {
        showToast(t('common.otaUpdated'), 3000);
      },
      onUpdateAvailable: (update) => {
        if (dismissedOtaVersionRef.current !== update.version) {
          setQueuedOtaUpdate(update);
        }
      },
    });
  }, [t]);

  useEffect(() => {
    return registerHardwareBackHandler(() => {
      if (isTestAdOpen()) return 'handled';
      if (showAdminPanel) { setShowAdminPanel(false); return 'handled'; }
      if (showNicknamePrompt) {
        setShowNicknamePrompt(false);
        setPendingOpenLeaderboard(false);
        return 'handled';
      }
      if (showEndlessHub) { setShowEndlessHub(false); return 'handled'; }
      if (showRedeemKey) { setShowRedeemKey(false); return 'handled'; }
      if (showAnnouncements) { setShowAnnouncements(false); return 'handled'; }
      if (showLeaderboard) { setShowLeaderboard(false); return 'handled'; }
      if (showAchievements) { setShowAchievements(false); return 'handled'; }
      if (showDailyMissions) { setShowDailyMissions(false); return 'handled'; }
      if (showSpinWheel) { setShowSpinWheel(false); return 'handled'; }
      if (showDailyLogin) { setShowDailyLogin(false); return 'handled'; }
      if (showShop) { setShowShop(false); return 'handled'; }
      if (activeLegalDoc) { setActiveLegalDoc(null); return 'handled'; }
      if (showSettings) { setShowSettings(false); return 'handled'; }
      if (showOutOfLives) { setShowOutOfLives(false); return 'handled'; }
      if (starChestReward) { setStarChestReward(null); return 'handled'; }
      if (screen === 'game') {
        if (state.status === 'won') return 'handled';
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
        showToast(t('common.exitToast'), 1900);
        return 'handled';
      }
      return 'handled';
    });
  }, [
    screen,
    state.status,
    showToast,
    showSettings,
    activeLegalDoc,
    showShop,
    showDailyLogin,
    showDailyMissions,
    showSpinWheel,
    showAchievements,
    showLeaderboard,
    showAnnouncements,
    showRedeemKey,
    showAdminPanel,
    showNicknamePrompt,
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
      soundEngine.setUiSoundsEnabled(s.uiSoundsEnabled);
      setTelemetryEnabled(s.analyticsEnabled);
    };
    const initial = settingsStore.getSettings();
    syncAudio(initial);
    const uninstallUiAudio = installUiSoundDelegator();
    if (!telemetryBootedRef.current) {
      telemetryBootedRef.current = true;
      initTelemetry(initial.analyticsEnabled);
      trackSessionStart(Capacitor.getPlatform());
    }
    const unsubSettings = settingsStore.subscribe((next) => {
      setSettings(next);
      syncAudio(next);
    });
    return () => {
      uninstallUiAudio();
      unsubSettings();
    };
  }, []);

  useEffect(() => {
    const mode: SoundProfileMode =
      screen === 'game' || screen === 'daily'
        ? 'campaign'
        : screen === 'color_tiles'
          ? 'prism'
          : screen === 'endless' ||
              screen === 'color_exit' ||
              screen === 'color_clash' ||
              screen === 'vault_marathon'
            ? 'endless'
            : 'menu';
    soundEngine.setSoundProfile(mode);
  }, [screen]);

  useEffect(() => {
    const id = window.setInterval(() => {
      economyStore.syncLifeRegen();
      setLifeCountdownSec(economyStore.getNextLifeCountdownSec());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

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
          setDailyWinReward({
            baseCoins: DAILY_FIRST_WIN_COINS,
            starBonusCoins: 0,
            totalCoins: DAILY_FIRST_WIN_COINS,
            gemsEarned: 0,
            newStars: 0,
            isReplay: false,
            boosterEarned: pick,
          });
        } else {
          setDailyWinReward({
            baseCoins: 0,
            starBonusCoins: 0,
            totalCoins: 0,
            gemsEarned: 0,
            newStars: 0,
            isReplay: true,
          });
        }
      } else {
        setDailyWinReward(null);
        const durationSec = Math.max(0, Math.round((Date.now() - levelStartedAtRef.current) / 1000));
        const movesLeft = Math.max(0, (state.level.moveLimit ?? 0) - state.movesUsed);
        trackLevelComplete({
          levelId: state.level.id,
          durationSec,
          movesLeft,
          boostersUsed: boostersUsedInLevelRef.current,
          stars: state.lastWonStars,
        });
        void recordWeeklyLeaguePoints(
          25 + state.lastWonStars * 10,
          profile,
          economyStore.getState().activeFrameId
        );
      }
      forceCloudBackupSoon();

      setShowWinModal(false);
      const timer = window.setTimeout(() => setShowWinModal(true), 750);
      return () => window.clearTimeout(timer);
    }
    setShowWinModal(false);
  }, [screen, state.status, activeDailyDateKey]);

  const effectiveAdminUnlock = ENABLE_ADMIN_PANEL && adminUnlockAllLevels;
  const unlockedCampaignLevel = effectiveAdminUnlock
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
  const dailyCompletedToday = dailyState.completedDates.includes(todayKey);
  const dailyLoginReady = economyStore.canClaimDailyLogin(todayKey);
  const nextDailyLoginDay = economyStore.getNextDailyLoginDay(todayKey);
  const spinStatus = economyStore.getSpinStatus(todayKey);
  const unclaimedMissionsCount = dailyMissionStore.getUnclaimedCount(todayKey);
  const unclaimedAchievementsCount = achievementStore.getUnclaimedCount();
  const achievementReady = unclaimedAchievementsCount > 0;
  const adTrackClaimedStep = economyStore.getShopAdTrackStep(todayKey);

  useEffect(() => {
    if (screen === 'game' && state.status === 'lost_moves' && lastFailedLevelRef.current !== state.level.id) {
      lastFailedLevelRef.current = state.level.id;
      trackLevelFail(state.level.id, state.movesUsed);
    } else if (state.status !== 'lost_moves') {
      lastFailedLevelRef.current = null;
    }
  }, [screen, state.status, state.level.id, state.movesUsed]);

  useEffect(() => {
    const isPayer = economy.noAds || economy.ownedThemes.length > 1;
    syncUserProperties({
      campaignLevel: unlockedCampaignLevel,
      prismLevel: colorTilesProgress.currentLevel,
      isPayer,
      noAds: economy.noAds,
    });
  }, [unlockedCampaignLevel, colorTilesProgress.currentLevel, economy.noAds, economy.ownedThemes.length]);

  const tryStartLevel = useCallback(
    (levelId: number) => {
      const maxAllowed = effectiveAdminUnlock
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
      const started = controller.selectLevel(levelId, effectiveAdminUnlock);
      if (!started) return;
      levelStartedAtRef.current = Date.now();
      boostersUsedInLevelRef.current = 0;
      trackLevelStart(levelId, 'campaign');
      setActiveDailyDateKey(null);
      setDailyWinReward(null);
      setShowWinModal(false);
      setIsPaused(false);
      setShowSettings(false);
      setShowShop(false);
      setScreen('game');
    },
    [controller, effectiveAdminUnlock]
  );

  const handleRequestLeaderboard = useCallback(() => {
    soundEngine.unlock();
    if (needsNickname || needsNicknameSetup(profile)) {
      setPendingOpenLeaderboard(true);
      setShowNicknamePrompt(true);
      return;
    }
    setShowLeaderboard(true);
  }, [needsNickname, profile]);

  const handleAbandonOrGiveUp = useCallback(
    (after: 'restart' | 'levels' | 'home') => {
      if (state.status === 'won') return;
      const isDailyVault = Boolean(activeDailyDateKey);
      if (!isDailyVault && (state.status === 'lost_moves' || state.movesUsed > 0)) {
        economyStore.consumeLife();
        economyStore.resetStreak();
        trackLevelAbandon(state.level.id, after);
      }
      setIsPaused(false);
      setShowWinModal(false);
      setDailyWinReward(null);
      if (after === 'restart') {
        if (!isDailyVault && economyStore.getState().lives <= 0) {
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
    [controller, activeDailyDateKey, state.status, state.movesUsed]
  );

  const handlePurchaseSku = useCallback(async (sku: ShopSku): Promise<PurchaseResult> => {
    const res = await defaultEconomyService.purchase(sku, todayKey);
    if (!res.ok) return res;
    if (res.noAdsGranted) economyStore.grantNoAds();
    if (res.coinsAdded > 0) economyStore.addCoins(res.coinsAdded);
    if (res.gemsAdded > 0) economyStore.addGems(res.gemsAdded);
    if (res.livesAdded > 0) economyStore.addLife(res.livesAdded);
    for (const [k, v] of Object.entries(res.boostersAdded)) {
      if (v && v > 0) economyStore.addBooster(k as BoosterType, v);
    }
    if (!sku.startsWith('ad_')) {
      achievementStore.incrementStat('shopBundlesBought', 1);
      trackIapPurchaseSuccess(sku, res.source);
    }
    if (res.noAdsGranted || res.coinsAdded > 0 || res.gemsAdded > 0 || Object.keys(res.boostersAdded).length > 0) {
      forceCloudBackupSoon();
    }
    return res;
  }, [todayKey]);

  const handleRestorePurchases = useCallback(async (): Promise<boolean> => {
    const ok = await defaultEconomyService.restorePurchases();
    trackIapRestore(ok);
    if (ok) forceCloudBackupSoon();
    return ok;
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
          colorTilesStage={getStageForLevel(colorTilesProgress.currentLevel)}
          colorTilesLevel={colorTilesProgress.currentLevel}
          colorTilesCompletedCount={colorTilesProgress.completedLevels.length}
          colorTilesTotalStars={getTotalColorTilesStars(colorTilesProgress)}
          colorTilesLives={colorTilesProgress.prismLives}
          onPlay={tryStartLevel}
          onOpenLevels={() => setScreen('levels')}
          onOpenShop={(tab) => openShop(tab ?? 'themes')}
          onOpenProfile={handleRequestLeaderboard}
          onOpenEndless={() => {
            soundEngine.unlock();
            setShowEndlessHub(true);
          }}
          onOpenColorTiles={() => {
            soundEngine.unlock();
            setColorTilesInitialMap(false);
            setScreen('color_tiles');
          }}
          onOpenColorTilesMap={() => {
            soundEngine.unlock();
            setColorTilesInitialMap(true);
            setScreen('color_tiles');
          }}
          onOpenDaily={() => {
            soundEngine.unlock();
            dailyMissionStore.ensureDate();
            setShowDailyMissions(true);
          }}
          onOpenDailyLogin={() => { soundEngine.unlock(); setShowDailyLogin(true); }}
          onOpenSpin={() => { soundEngine.unlock(); setShowSpinWheel(true); }}
          onOpenAchievements={() => { soundEngine.unlock(); setShowAchievements(true); }}
          onOpenLeaderboard={handleRequestLeaderboard}
          onOpenAnnouncements={() => { soundEngine.unlock(); setShowAnnouncements(true); }}
          onClaimStarChest={handleClaimStarChest}
          onOpenSettings={() => setShowSettings(true)}
          onSecretAdminTrigger={() => {
            if (ENABLE_ADMIN_PANEL) setShowAdminPanel(true);
          }}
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
          onRecordEndlessProgress={(score, lines, combo) => {
            economyStore.recordEndlessProgress(score, lines, combo, 'classic');
            if (lines > 0) {
              void recordWeeklyLeaguePoints(lines * 10, profile, economyStore.getState().activeFrameId);
            }
          }}
          onRescueAd={async () => (await handlePurchaseSku('ad_continue')).ok}
          onOpenShop={() => openShop('boosters')}
          onOpenLeaderboard={handleRequestLeaderboard}
          onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
          onExit={() => setScreen('home')}
        />
      )}

      {ENABLE_EXPERIMENTAL_MODES && LazyColorExitScreen && screen === 'color_exit' && (
        <Suspense fallback={null}>
          <LazyColorExitScreen
            theme={theme}
            economy={economy}
            skinId={economy.activeSkinId}
            effectId={economy.activeEffectId}
            onConsumeBooster={(type) => economyStore.consumeBooster(type)}
            onSpendCoins={(amt) => economyStore.spendCoins(amt)}
            onAddCoins={(amt) => economyStore.addCoins(amt)}
            onRecordEndlessProgress={(score, exits, combo) =>
              economyStore.recordEndlessProgress(score, exits, combo, 'color_exit')
            }
            onRescueAd={async () => (await handlePurchaseSku('ad_continue')).ok}
            onOpenShop={() => openShop('boosters')}
            onOpenLeaderboard={() => setShowLeaderboard(true)}
            onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
            onExit={() => setScreen('home')}
          />
        </Suspense>
      )}

      {ENABLE_EXPERIMENTAL_MODES && LazyColorClashScreen && screen === 'color_clash' && (
        <Suspense fallback={null}>
          <LazyColorClashScreen
            theme={theme}
            economy={economy}
            skinId={economy.activeSkinId}
            effectId={economy.activeEffectId}
            onConsumeBooster={(type) => economyStore.consumeBooster(type)}
            onSpendCoins={(amt) => economyStore.spendCoins(amt)}
            onAddCoins={(amt) => economyStore.addCoins(amt)}
            onRecordEndlessProgress={(score, matched, combo) =>
              economyStore.recordEndlessProgress(score, matched, combo, 'color_clash')
            }
            onRescueAd={async () => (await handlePurchaseSku('ad_continue')).ok}
            onOpenShop={() => openShop('boosters')}
            onOpenLeaderboard={() => setShowLeaderboard(true)}
            onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
            onExit={() => setScreen('home')}
          />
        </Suspense>
      )}

      {ENABLE_EXPERIMENTAL_MODES && LazyVaultMarathonScreen && screen === 'vault_marathon' && (
        <Suspense fallback={null}>
          <LazyVaultMarathonScreen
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
              economyStore.recordEndlessProgress(score, cleared, combo, 'vault_marathon')
            }
            onRescueAd={async () => (await handlePurchaseSku('ad_continue')).ok}
            onOpenShop={() => openShop('boosters')}
            onOpenLeaderboard={() => setShowLeaderboard(true)}
            onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
            onExit={() => setScreen('home')}
          />
        </Suspense>
      )}

      {screen === 'color_tiles' && (
        <Suspense fallback={null}>
          <LazyColorTilesScreen
            theme={theme}
            coins={economy.coins}
            gems={economy.gems}
            boosters={{
              undo: economy.boosters.undo,
              hint: economy.boosters.hint,
              ctExtraMoves: economy.boosters.ctExtraMoves,
              ctSwap: economy.boosters.ctSwap,
              ctColorMagnet: economy.boosters.ctColorMagnet,
            }}
            progress={colorTilesProgress}
            unlockAllLevels={effectiveAdminUnlock}
            initialShowMap={colorTilesInitialMap}
            onProgressChange={setColorTilesProgress}
            onAddCoins={(amt) => economyStore.addCoins(amt)}
            onAddGems={(amt) => economyStore.addGems(amt)}
            onSpendCoins={(amt) => economyStore.spendCoins(amt)}
            onSpendGems={(amt) => economyStore.spendGems(amt)}
            onConsumeSharedBooster={(type) => economyStore.consumeBooster(type)}
            onConsumeCtBooster={(type) => economyStore.consumeColorTilesBooster(type)}
            onAddBooster={(type, count) => economyStore.addBooster(type, count)}
            onBuyShopItem={(itemId, payWith) => economyStore.buyShopItem(itemId, payWith)}
            onWatchAd={async (placement) => (await handlePurchaseSku(placement)).ok}
            onOpenShop={() => openShop('packs')}
            onOpenShopForBooster={() => openShop('boosters')}
            onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
            onExit={() => setScreen('home')}
          />
        </Suspense>
      )}

      {showEndlessHub && (
        <Suspense fallback={null}>
          <LazyEndlessHubModal
            theme={theme}
            classicBestScore={economy.endlessHighScore}
            onSelectMode={(mode) => {
              if (mode !== 'classic' && !ENABLE_EXPERIMENTAL_MODES) return;
              soundEngine.unlock();
              setShowEndlessHub(false);
              setScreen(mode === 'classic' ? 'endless' : mode);
            }}
            onClose={() => setShowEndlessHub(false)}
          />
        </Suspense>
      )}

      {screen === 'game' && (
        <CampaignGameView
          controller={controller}
          state={state}
          economy={economy}
          settings={settings}
          theme={theme}
          activeDailyDateKey={activeDailyDateKey}
          onPause={() => {
            if (state.status !== 'won') setIsPaused(true);
          }}
          onDeadlockRestart={() => {
            if (state.status !== 'playing') return;
            clearBoardInteractions();
            setIsPaused(false);
            setShowWinModal(false);
            levelStartedAtRef.current = Date.now();
            boostersUsedInLevelRef.current = 0;
            controller.restartLevel();
          }}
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
        activeLegalDoc={activeLegalDoc}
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
        dailyWinReward={dailyWinReward}
        starChestReward={starChestReward}
        dailyLoginReady={dailyLoginReady}
        nextDailyLoginDay={nextDailyLoginDay}
        spinStatus={spinStatus}
        adTrackClaimedStep={adTrackClaimedStep}
        setIsPaused={setIsPaused}
        setShowSettings={setShowSettings}
        setActiveLegalDoc={setActiveLegalDoc}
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
          if (!isOtaEnabledRuntime()) return;
          dismissedOtaVersionRef.current = null;
          setPendingOtaUpdate(update);
        }}
        onConfirmOtaDownload={async () => {
          if (!isOtaEnabledRuntime() || !pendingOtaUpdate) {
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
        onReloadAllStores={reloadAllLocalStores}
        showNicknameModal={showNicknamePrompt}
        onSaveNickname={(nextProfile) => {
          const saved = savePlayerProfile(nextProfile);
          setProfile(saved);
          setNeedsNickname(false);
          setShowNicknamePrompt(false);
          void syncPlayerLeaderboard(
            saved,
            economyStore.getState().activeFrameId,
            economyStore.getState().endlessHighScore,
            true
          );
          if (pendingOpenLeaderboard) {
            setPendingOpenLeaderboard(false);
            setShowLeaderboard(true);
          }
        }}
        onCloseNickname={() => {
          setShowNicknamePrompt(false);
          setPendingOpenLeaderboard(false);
        }}
        setActiveDailyDateKey={setActiveDailyDateKey}
        setScreen={setScreen}
        tryStartLevel={tryStartLevel}
        onNextCampaignLevel={(nextId) => {
          campaignWinsSinceInterstitialRef.current += 1;
          if (
            completedCount >= 10 &&
            !economy.noAds &&
            campaignWinsSinceInterstitialRef.current >= INTERSTITIAL_LEVEL_INTERVAL
          ) {
            campaignWinsSinceInterstitialRef.current = 0;
            void showInterstitialIfAllowed(completedCount, economy.noAds).finally(() => {
              tryStartLevel(nextId);
            });
            return;
          }
          tryStartLevel(nextId);
        }}
        onWinGoHome={() => {
          clearBoardInteractions();
          setShowWinModal(false);
          setIsPaused(false);
          setActiveDailyDateKey(null);
          setDailyWinReward(null);
          setScreen('home');
        }}
        handleAbandonOrGiveUp={handleAbandonOrGiveUp}
        handlePurchaseSku={handlePurchaseSku}
        handleRestorePurchases={handleRestorePurchases}
      />

      <AchievementToast theme={theme} />

      <TestAdOverlay theme={theme} />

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
