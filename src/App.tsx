import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getActiveTheme } from './core/ThemeConfig';
import {
  GameController,
  TOTAL_CAMPAIGN_LEVELS,
  getBoardFillPercent,
} from './core/GameController';
import { getCampaignMetaList } from './core/LevelGenerator';
import { settingsStore, type GameSettings } from './core/SettingsStore';
import {
  CONTINUE_COST_COINS,
  LIVES_REFILL_COST_COINS,
  economyStore,
  type EconomyState,
  type StarChestReward,
} from './core/EconomyStore';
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
  savePlayerProfile,
  type PlayerProfile,
} from './core/LeaderboardService';
import { useI18n } from './i18n';
import { initOtaUpdater } from './services/otaUpdater';
import { registerHardwareBackHandler, syncNativeStatusBar } from './utils/mobileBridge';
import { AmbientBackground } from './components/AmbientBackground';
import { SplashScreen } from './components/SplashScreen';
import { HomeScreen } from './components/HomeScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { EndlessScreen } from './components/EndlessScreen';
import { DailyChallengeScreen } from './components/DailyChallengeScreen';
import { TopBar } from './components/TopBar';
import { GameBoard } from './components/GameBoard';
import { BottomBar } from './components/BottomBar';
import { SettingsModal } from './components/SettingsModal';
import { PauseModal } from './components/PauseModal';
import { ShopModal } from './components/ShopModal';
import { DailyLoginModal } from './components/DailyLoginModal';
import { SpinWheelModal } from './components/SpinWheelModal';
import { AchievementsModal } from './components/AchievementsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import {
  FailRescueModal,
  OutOfLivesModal,
  StarChestModal,
} from './components/EconomyModals';
import { WinModal } from './components/Modals';

type Screen = 'splash' | 'home' | 'levels' | 'game' | 'endless' | 'daily';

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
  const [activeDailyDateKey, setActiveDailyDateKey] = useState<string | null>(null);
  const [lifeCountdownSec, setLifeCountdownSec] = useState(() =>
    economyStore.getNextLifeCountdownSec()
  );

  const [isPaused, setIsPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showDailyLogin, setShowDailyLogin] = useState(false);
  const [showSpinWheel, setShowSpinWheel] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const [showOutOfLives, setShowOutOfLives] = useState(false);
  const [starChestReward, setStarChestReward] = useState<StarChestReward | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const dailyAutoOpenedRef = useRef(false);

  const theme = getActiveTheme(economy.activeThemeId);

  // Live theme CSS variables update + Native Android StatusBar sync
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

  // OTA live version check + offline SW registration (never wipes localStorage saves!)
  useEffect(() => {
    return initOtaUpdater(() => {
      setToastMsg(t('common.otaUpdated'));
      window.setTimeout(() => setToastMsg(null), 3000);
    });
  }, [t]);

  // Android hardware back button handling
  useEffect(() => {
    return registerHardwareBackHandler(() => {
      if (showLeaderboard) { setShowLeaderboard(false); return 'handled'; }
      if (showAchievements) { setShowAchievements(false); return 'handled'; }
      if (showSpinWheel) { setShowSpinWheel(false); return 'handled'; }
      if (showDailyLogin) { setShowDailyLogin(false); return 'handled'; }
      if (showShop) { setShowShop(false); return 'handled'; }
      if (showSettings) { setShowSettings(false); return 'handled'; }
      if (showOutOfLives) { setShowOutOfLives(false); return 'handled'; }
      if (starChestReward) { setStarChestReward(null); return 'handled'; }
      if (screen === 'game') {
        if (isPaused) setIsPaused(false);
        else setIsPaused(true);
        return 'handled';
      }
      if (screen === 'levels' || screen === 'endless' || screen === 'daily') {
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
    isPaused,
    showSettings,
    showShop,
    showDailyLogin,
    showSpinWheel,
    showAchievements,
    showLeaderboard,
    showOutOfLives,
    starChestReward,
    t,
  ]);

  useEffect(() => controller.subscribe(setState), [controller]);
  useEffect(() => economyStore.subscribe(setEconomy), []);
  useEffect(() => dailyStore.subscribe(setDailyState), []);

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

  // Real-time 1s life regen ticker
  useEffect(() => {
    const id = window.setInterval(() => {
      economyStore.syncLifeRegen();
      setLifeCountdownSec(economyStore.getNextLifeCountdownSec());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-open Daily Login Modal ONCE per session on first Home entry if unclaimed
  useEffect(() => {
    if (screen === 'home' && !dailyAutoOpenedRef.current) {
      dailyAutoOpenedRef.current = true;
      const tk = getTodayDateKey();
      if (economyStore.canClaimDailyLogin(tk)) {
        setShowDailyLogin(true);
      }
    }
  }, [screen]);

  // Win chord + Daily completion bonus + 0.55s sheen sweep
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

      const t = window.setTimeout(() => setShowWinModal(true), 550);
      return () => window.clearTimeout(t);
    }
    setShowWinModal(false);
  }, [screen, state.status, activeDailyDateKey]);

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
    const targetId =
      completed === 0 ? 1 : Math.min(TOTAL_CAMPAIGN_LEVELS, state.progress.lastLevelId || 1);
    return { totalStars: stars, completedCount: completed, continueLevelId: targetId };
  }, [state.progress]);

  const maxStars = TOTAL_CAMPAIGN_LEVELS * 3;
  const todayKey = getTodayDateKey();
  const dailyCompletedToday = dailyState.completedDates.includes(todayKey);
  const dailyLoginReady = economyStore.canClaimDailyLogin(todayKey);
  const nextDailyLoginDay = economyStore.getNextDailyLoginDay(todayKey);
  const spinStatus = economyStore.getSpinStatus(todayKey);
  const achievementReady = economyStore.hasClaimableAchievement();
  const adTrackClaimedStep = economyStore.getShopAdTrackStep(todayKey);

  const tryStartLevel = useCallback(
    (levelId: number) => {
      economyStore.syncLifeRegen();
      if (economyStore.getState().lives <= 0) {
        setShowOutOfLives(true);
        return;
      }
      soundEngine.unlock();
      setActiveDailyDateKey(null);
      setShowWinModal(false);
      setIsPaused(false);
      setShowSettings(false);
      setShowShop(false);
      controller.selectLevel(levelId);
      setScreen('game');
    },
    [controller]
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
      if (
        !isDailyFirstTry &&
        (state.status === 'lost_moves' || state.movesUsed > 0)
      ) {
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
  }, []);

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

      {screen === 'splash' && (
        <SplashScreen theme={theme} onFinish={handleSplashFinish} />
      )}

      {screen === 'home' && (
        <HomeScreen
          theme={theme}
          economy={economy}
          lifeCountdownText={formatCountdown(lifeCountdownSec)}
          completedCount={completedCount}
          continueLevelId={continueLevelId}
          dailyCompletedToday={dailyCompletedToday}
          dailyLoginReady={dailyLoginReady}
          spinFreeReady={spinStatus.freeAvailable}
          achievementReady={achievementReady}
          onPlay={tryStartLevel}
          onOpenLevels={() => setScreen('levels')}
          onOpenShop={() => setShowShop(true)}
          onOpenEndless={() => {
            soundEngine.unlock();
            setScreen('endless');
          }}
          onOpenDaily={() => setScreen('daily')}
          onOpenDailyLogin={() => {
            soundEngine.unlock();
            setShowDailyLogin(true);
          }}
          onOpenSpin={() => {
            soundEngine.unlock();
            setShowSpinWheel(true);
          }}
          onOpenAchievements={() => {
            soundEngine.unlock();
            setShowAchievements(true);
          }}
          onOpenLeaderboard={() => {
            soundEngine.unlock();
            setShowLeaderboard(true);
          }}
          onClaimStarChest={handleClaimStarChest}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {screen === 'levels' && (
        <LevelSelectScreen
          levels={levels}
          progress={state.progress}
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
          onRecordHighScore={(score) => economyStore.recordEndlessScore(score)}
          onRecordEndlessProgress={(score, lines, combo) =>
            economyStore.recordEndlessProgress(score, lines, combo)
          }
          onRescueAd={async () => {
            await handlePurchaseSku('ad_continue');
          }}
          onOpenShop={() => setShowShop(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
          onExit={() => setScreen('home')}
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
        <div
          className="ambient-host-layer"
          style={{
            width: '100%',
            height: '100dvh',
            display: 'flex',
            flexDirection: 'column',
            color: theme.text.primary,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <TopBar
            level={state.level}
            movesUsed={state.movesUsed}
            effectiveMoveLimit={state.effectiveMoveLimit}
            coins={economy.coins}
            gems={economy.gems}
            theme={theme}
            onPause={() => {
              soundEngine.unlock();
              setIsPaused(true);
            }}
            onOpenShop={() => setShowShop(true)}
          />

          <main
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
            }}
          >
            {state.streakBonusLabel && !activeDailyDateKey && state.movesUsed === 0 && (
              <div
                style={{
                  padding: '4px 11px',
                  marginTop: 4,
                  borderRadius: 999,
                  backgroundColor: theme.isDark ? 'rgba(16,185,129,0.2)' : '#E5F7EF',
                  border: `1px solid ${theme.mechanics.ledActive}`,
                  color: theme.text.success,
                  fontSize: 11,
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                🔥 {t('topbar.streakBonus', { n: economy.streak, m: economy.streak >= 5 ? 4 : economy.streak === 4 ? 3 : economy.streak === 3 ? 2 : 1 })}
              </div>
            )}

            {state.level.mechanicBanner && state.movesUsed === 0 && (
              <div
                data-mechanic-banner="true"
                className="banner-enter"
                style={{
                  width: 'calc(100% - 36px)',
                  maxWidth: 420,
                  marginTop: 4,
                  padding: '7px 12px',
                  borderRadius: 11,
                  backgroundColor: theme.shell.cardBg,
                  border: `1.5px solid ${theme.surface.panelBorder}`,
                  boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
                  color: theme.text.primary,
                  fontSize: 11.5,
                  fontWeight: 700,
                  textAlign: 'center',
                  flexShrink: 0,
                }}
              >
                {state.level.id === 13 ||
                state.level.id === 19 ||
                state.level.id === 25 ||
                state.level.id === 31 ||
                state.level.id === 37 ||
                state.level.id === 49
                  ? t(`banner.${state.level.id}`)
                  : state.level.mechanicBanner}
              </div>
            )}

            <GameBoard
              gridSize={state.level.gridSize}
              placedPieces={state.placedPieces}
              gates={state.gates}
              heldPiece={state.heldPiece}
              boosterMode={state.boosterMode}
              targetCells={state.level.targetCells}
              pressurePlates={state.level.pressurePlates}
              pillars={state.level.pillars}
              activeHint={state.activeHint}
              targetMismatchCells={state.targetMismatchCells}
              targetMismatchNonce={state.targetMismatchNonce}
              theme={theme}
              skinId={economy.activeSkinId}
              effectId={economy.activeEffectId}
              status={state.status}
              winWaveActive={state.winWaveActive}
              showGhostFootprint={settings.ghostFootprint}
              tapToEnter={settings.tapToEnter}
              onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
              onPullGate={(gateId) => controller.pullFromGate(gateId)}
              onCommitSlide={(pieceId, newX, newY) =>
                controller.commitSlide(pieceId, newX, newY)
              }
              onHoldPickup={(pieceId) => controller.holdPickupPiece(pieceId)}
              onHoldDrop={(x, y) => controller.holdDropPiece(x, y)}
              onOverrideGate={(gateId) => controller.applyOverrideToGate(gateId)}
              onOverridePiece={(pieceId) => controller.applyOverrideToPiece(pieceId)}
            />
          </main>

          <BottomBar
            boosters={economy.boosters}
            boosterMode={state.boosterMode}
            canUndoHistory={state.undoStack.length > 0 && state.status !== 'won'}
            isDeadlocked={state.isDeadlocked}
            hint={
              state.level.id === 1
                ? t('hint.1')
                : state.level.id === 3
                  ? t('hint.3')
                  : state.level.hint
            }
            hintMessage={state.hintMessage ? t('hint.undoFirst') : null}
            movesUsed={state.movesUsed}
            theme={theme}
            onUndo={() => {
              soundEngine.unlock();
              const res = controller.undo();
              if (res.needsShop) setShowShop(true);
            }}
            onHoldToggle={() => {
              soundEngine.unlock();
              if (state.heldPiece) {
                controller.setBoosterMode(
                  state.boosterMode === 'hold_place' ? 'none' : 'hold_place'
                );
              } else {
                controller.setBoosterMode(
                  state.boosterMode === 'hold_pick' ? 'none' : 'hold_pick'
                );
              }
            }}
            onOverrideToggle={() => {
              soundEngine.unlock();
              controller.setBoosterMode(
                state.boosterMode === 'override_pick' ? 'none' : 'override_pick'
              );
            }}
            onHint={() => {
              soundEngine.unlock();
              const res = controller.requestHint();
              if (res.needsShop) setShowShop(true);
            }}
            onCancelMode={() => controller.cancelBoosterMode()}
            onOpenShop={() => setShowShop(true)}
          />
        </div>
      )}

      {isPaused && !showSettings && !showShop && (
        <PauseModal
          levelId={state.level.id}
          theme={theme}
          onResume={() => setIsPaused(false)}
          onRestart={() => handleAbandonOrGiveUp('restart')}
          onOpenSettings={() => setShowSettings(true)}
          onOpenLevels={() => handleAbandonOrGiveUp('levels')}
          onGoHome={() => handleAbandonOrGiveUp('home')}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          theme={theme}
          onUpdate={(partial) => settingsStore.updateSettings(partial)}
          onResetProgress={() => {
            dailyStore.reset();
            controller.resetProgress();
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showShop && (
        <ShopModal
          economy={economy}
          theme={theme}
          adTrackClaimedStep={adTrackClaimedStep}
          onAdvanceAdTrack={async () => {
            await defaultEconomyService.watchAd('ad_track');
            const reward = economyStore.claimNextShopAdStep(todayKey);
            if (reward) soundEngine.playWinChord();
            return reward;
          }}
          onBuyCoinItem={(id) => economyStore.buyShopItem(id)}
          onPurchaseSku={handlePurchaseSku}
          onBuyOrSelectTheme={(themeId, price, currency) =>
            economyStore.buyTheme(themeId, price, currency)
          }
          onBuyOrSelectSkin={(skinId, price, currency) =>
            economyStore.buyOrSelectSkin(skinId, price, currency)
          }
          onBuyOrSelectEffect={(effectId, price, currency) =>
            economyStore.buyOrSelectEffect(effectId, price, currency)
          }
          onBuyOrSelectFrame={(frameId, price, currency) =>
            economyStore.buyOrSelectFrame(frameId, price, currency)
          }
          onClose={() => setShowShop(false)}
        />
      )}

      {showLeaderboard && (
        <LeaderboardModal
          theme={theme}
          profile={profile}
          activeFrameId={economy.activeFrameId}
          ownedFrames={economy.ownedFrames}
          endlessHighScore={economy.endlessHighScore}
          onSaveProfile={(nextProfile, frameId) => {
            const saved = savePlayerProfile(nextProfile);
            setProfile(saved);
            economyStore.selectFrame(frameId);
          }}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {showDailyLogin && (
        <DailyLoginModal
          theme={theme}
          nextDay={nextDailyLoginDay}
          canClaim={dailyLoginReady}
          onClaim={() => {
            const reward = economyStore.claimDailyLogin(todayKey);
            if (reward) soundEngine.playWinChord();
            return reward;
          }}
          onClose={() => setShowDailyLogin(false)}
        />
      )}

      {showSpinWheel && (
        <SpinWheelModal
          theme={theme}
          gems={economy.gems}
          freeAvailable={spinStatus.freeAvailable}
          adSpinsLeft={spinStatus.adSpinsLeft}
          onConsumeSpin={async (mode) => {
            if (mode === 'ad') {
              await defaultEconomyService.watchAd('ad_spin');
            }
            return economyStore.consumeSpinCost(mode, todayKey);
          }}
          onGrantReward={(sliceIdx) => economyStore.grantSpinSliceReward(sliceIdx)}
          onClose={() => setShowSpinWheel(false)}
        />
      )}

      {showAchievements && (
        <AchievementsModal
          theme={theme}
          achievements={economy.achievements}
          onClaim={(id) => {
            const res = economyStore.claimAchievement(id);
            if (res) soundEngine.playWinChord();
            return res;
          }}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {showOutOfLives && (
        <OutOfLivesModal
          coins={economy.coins}
          countdownText={formatCountdown(lifeCountdownSec)}
          theme={theme}
          onRefillWithCoins={() => {
            if (economyStore.spendCoins(LIVES_REFILL_COST_COINS)) {
              economyStore.refillLives();
              setShowOutOfLives(false);
            }
          }}
          onWatchAdForLife={async () => {
            await handlePurchaseSku('ad_life');
            setShowOutOfLives(false);
          }}
          onClose={() => setShowOutOfLives(false)}
        />
      )}

      {starChestReward && (
        <StarChestModal
          reward={starChestReward}
          theme={theme}
          onClose={() => setStarChestReward(null)}
        />
      )}

      {screen === 'game' && showWinModal && state.status === 'won' && (
        <WinModal
          level={state.level}
          movesUsed={state.movesUsed}
          stars={state.lastWonStars}
          reward={state.lastWinReward}
          streak={economy.streak}
          theme={theme}
          onNext={() => {
            setShowWinModal(false);
            if (activeDailyDateKey) {
              setActiveDailyDateKey(null);
              setScreen('daily');
            } else {
              const nextId = state.level.id >= TOTAL_CAMPAIGN_LEVELS ? 1 : state.level.id + 1;
              tryStartLevel(nextId);
            }
          }}
          onReplay={() => {
            setShowWinModal(false);
            controller.restartLevel();
          }}
        />
      )}

      {screen === 'game' && state.status === 'lost_moves' && (
          <FailRescueModal
            fillPercent={getBoardFillPercent(state)}
            remainingBlocks={remainingBlocks}
            streak={economy.streak}
            coins={economy.coins}
            theme={theme}
            onContinueWithCoins={() => {
              if (economyStore.spendCoins(CONTINUE_COST_COINS)) {
                controller.continueAfterFail(5);
              }
            }}
            onContinueWithAd={async () => {
              await handlePurchaseSku('ad_continue');
              controller.continueAfterFail(5);
            }}
            onGiveUp={() => handleAbandonOrGiveUp('restart')}
          />
        )}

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
