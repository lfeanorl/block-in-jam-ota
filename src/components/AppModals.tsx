import {
  TOTAL_CAMPAIGN_LEVELS,
  getBoardFillPercent,
  type GameController,
} from '../core/GameController';
import type { GameState } from '../core/types';
import type { ThemeDefinition } from '../core/ThemeConfig';
import {
  CONTINUE_COST_COINS,
  LIVES_REFILL_COST_COINS,
  economyStore,
  type EconomyState,
  type StarChestReward,
} from '../core/EconomyStore';
import { dailyStore } from '../core/DailyChallenge';
import { defaultEconomyService, type ShopSku } from '../core/EconomyHook';
import { wipeAllSavedData } from '../services/persistenceService';
import { loadPlayerProfile } from '../core/LeaderboardService';
import { settingsStore, type GameSettings } from '../core/SettingsStore';
import { savePlayerProfile, syncPlayerLeaderboard, type PlayerProfile } from '../core/LeaderboardService';
import { soundEngine } from '../audio/SoundEngine';
import type { AnnouncementRecord } from '../services/firebaseService';
import type { GiftRewardPayload } from '../services/adminService';
import type { OtaApplyResult, OtaUpdateInfo } from '../services/otaUpdater';
import { SettingsModal } from './SettingsModal';
import { OtaUpdateModal } from './OtaUpdateModal';
import { PauseModal } from './PauseModal';
import { ShopModal, type ShopTab } from './ShopModal';
import { DailyLoginModal } from './DailyLoginModal';
import { SpinWheelModal } from './SpinWheelModal';
import { AchievementsModal } from './progression/AchievementsModal';
import { DailyMissionsModal } from './progression/DailyMissionsModal';
import {
  dailyMissionStore,
  type DailyChestReward,
  type DailyMissionsState,
} from '../core/progression/dailyMissions';
import {
  achievementStore,
  type CareerAchievementDef,
  type CareerAchievementsState,
} from '../core/progression/achievements';
import { LeaderboardModal } from './LeaderboardModal';
import { AnnouncementModal } from './AnnouncementModal';
import { RedeemKeyModal } from './RedeemKeyModal';
import { AdminPanelModal } from './AdminPanelModal';
import { NicknameModal } from './NicknameModal';
import { FailRescueModal, OutOfLivesModal, StarChestModal } from './EconomyModals';
import { WinModal } from './Modals';

interface AppModalsProps {
  screen: 'splash' | 'home' | 'levels' | 'game' | 'endless' | 'color_exit' | 'color_clash' | 'vault_marathon' | 'color_tiles' | 'daily';
  controller: GameController;
  state: GameState;
  economy: EconomyState;
  settings: GameSettings;
  theme: ThemeDefinition;
  profile: PlayerProfile;
  todayKey: string;
  activeDailyDateKey: string | null;
  lifeCountdownText: string;
  remainingBlocks: number;
  isPaused: boolean;
  showSettings: boolean;
  showShop: boolean;
  shopInitialTab: ShopTab;
  showDailyLogin: boolean;
  showDailyMissions: boolean;
  showSpinWheel: boolean;
  showAchievements: boolean;
  dailyMissionsState: DailyMissionsState;
  careerAchievementsState: CareerAchievementsState;
  showLeaderboard: boolean;
  showAnnouncements: boolean;
  showRedeemKey: boolean;
  showAdminPanel: boolean;
  adminUnlockAllLevels: boolean;
  onToggleAdminUnlockAllLevels: (next: boolean) => void;
  pendingOtaUpdate: OtaUpdateInfo | null;
  announcements: AnnouncementRecord[];
  seenAnnouncementIds: string[];
  showOutOfLives: boolean;
  showWinModal: boolean;
  starChestReward: StarChestReward | null;
  dailyLoginReady: boolean;
  nextDailyLoginDay: number;
  spinStatus: { freeAvailable: boolean; adSpinsLeft: number };
  adTrackClaimedStep: number;
  setIsPaused: (v: boolean) => void;
  setShowSettings: (v: boolean) => void;
  setShowShop: (v: boolean) => void;
  setShowDailyLogin: (v: boolean) => void;
  setShowDailyMissions: (v: boolean) => void;
  setShowSpinWheel: (v: boolean) => void;
  setShowAchievements: (v: boolean) => void;
  onClaimDailyMission: (missionId: string) => { coins: number; gems: number } | null;
  onClaimDailyChest: (tier: 2 | 4) => DailyChestReward | null;
  onClaimCareerAchievement: (id: string) => { def: CareerAchievementDef; coins: number; gems: number } | null;
  setShowLeaderboard: (v: boolean) => void;
  setShowAnnouncements: (v: boolean) => void;
  setShowRedeemKey: (v: boolean) => void;
  setShowAdminPanel: (v: boolean) => void;
  onClaimAnnouncement: (ann: AnnouncementRecord) => void;
  onApplyGiftReward: (reward: GiftRewardPayload) => void;
  onManualOtaFound: (update: OtaUpdateInfo) => void;
  onConfirmOtaDownload: () => Promise<OtaApplyResult>;
  onDismissOta: () => void;
  setShowOutOfLives: (v: boolean) => void;
  setShowWinModal: (v: boolean) => void;
  setStarChestReward: (v: StarChestReward | null) => void;
  setProfile: (p: PlayerProfile) => void;
  onColorTilesReset?: () => void;
  showNicknameModal: boolean;
  onSaveNickname: (p: PlayerProfile) => void;
  setActiveDailyDateKey: (k: string | null) => void;
  setScreen: (s: 'splash' | 'home' | 'levels' | 'game' | 'endless' | 'color_exit' | 'color_clash' | 'vault_marathon' | 'color_tiles' | 'daily') => void;
  tryStartLevel: (levelId: number) => void;
  handleAbandonOrGiveUp: (after: 'restart' | 'levels' | 'home') => void;
  handlePurchaseSku: (sku: ShopSku) => Promise<void>;
}

export function AppModals(p: AppModalsProps) {
  return (
    <>
      {p.isPaused && !p.showSettings && !p.showShop && (
        <PauseModal
          levelId={p.state.level.id}
          theme={p.theme}
          onResume={() => p.setIsPaused(false)}
          onRestart={() => p.handleAbandonOrGiveUp('restart')}
          onOpenSettings={() => p.setShowSettings(true)}
          onOpenLevels={() => p.handleAbandonOrGiveUp('levels')}
          onGoHome={() => p.handleAbandonOrGiveUp('home')}
        />
      )}

      {p.showSettings && (
        <SettingsModal
          settings={p.settings}
          theme={p.theme}
          onUpdate={(partial) => settingsStore.updateSettings(partial)}
          onResetProgress={() => {
            void wipeAllSavedData().finally(() => {
              dailyStore.reset();
              dailyMissionStore.reset();
              achievementStore.reset();
              p.controller.resetProgress();
              p.setProfile(loadPlayerProfile());
              p.onColorTilesReset?.();
            });
          }}
          onOpenRedeemKey={() => p.setShowRedeemKey(true)}
          onUpdateAvailable={p.onManualOtaFound}
          onSecretAdminTrigger={() => p.setShowAdminPanel(true)}
          onClose={() => p.setShowSettings(false)}
        />
      )}

      {p.pendingOtaUpdate && (
        <OtaUpdateModal
          update={p.pendingOtaUpdate}
          theme={p.theme}
          onConfirmDownload={p.onConfirmOtaDownload}
          onLater={p.onDismissOta}
        />
      )}

      {p.showShop && (
        <ShopModal
          economy={p.economy}
          theme={p.theme}
          initialTab={p.shopInitialTab}
          adTrackClaimedStep={p.adTrackClaimedStep}
          onAdvanceAdTrack={async () => {
            await defaultEconomyService.watchAd('ad_track');
            const reward = economyStore.claimNextShopAdStep(p.todayKey);
            if (reward) soundEngine.playWinChord();
            return reward;
          }}
          onBuyCoinItem={(id) => economyStore.buyShopItem(id)}
          onBuySpecialBundle={(id) => economyStore.buySpecialBundle(id)}
          onPurchaseSku={p.handlePurchaseSku}
          onBuyOrSelectTheme={(themeId, price, currency) => economyStore.buyTheme(themeId, price, currency)}
          onBuyOrSelectSkin={(skinId, price, currency) => economyStore.buyOrSelectSkin(skinId, price, currency)}
          onBuyOrSelectEffect={(effectId, price, currency) => economyStore.buyOrSelectEffect(effectId, price, currency)}
          onBuyOrSelectFrame={(frameId, price, currency) => economyStore.buyOrSelectFrame(frameId, price, currency)}
          onOpenRedeemKey={() => p.setShowRedeemKey(true)}
          onClose={() => p.setShowShop(false)}
        />
      )}

      {p.showLeaderboard && (
        <LeaderboardModal
          theme={p.theme}
          profile={p.profile}
          activeFrameId={p.economy.activeFrameId}
          ownedFrames={p.economy.ownedFrames}
          endlessHighScore={p.economy.endlessHighScore}
          onSaveProfile={(nextProfile, frameId) => {
            const saved = savePlayerProfile(nextProfile);
            p.setProfile(saved);
            economyStore.selectFrame(frameId);
            void syncPlayerLeaderboard(saved, frameId, p.economy.endlessHighScore, true);
          }}
          onClose={() => p.setShowLeaderboard(false)}
        />
      )}

      {p.showAnnouncements && (
        <AnnouncementModal
          theme={p.theme}
          announcements={p.announcements}
          seenIds={p.seenAnnouncementIds}
          onClaimOrMarkSeen={p.onClaimAnnouncement}
          onClose={() => p.setShowAnnouncements(false)}
        />
      )}

      {p.showRedeemKey && (
        <RedeemKeyModal
          theme={p.theme}
          onApplyReward={p.onApplyGiftReward}
          onClose={() => p.setShowRedeemKey(false)}
        />
      )}

      {p.showAdminPanel && (
        <AdminPanelModal
          theme={p.theme}
          unlockAllLevels={p.adminUnlockAllLevels}
          onToggleUnlockAllLevels={p.onToggleAdminUnlockAllLevels}
          onClose={() => p.setShowAdminPanel(false)}
        />
      )}

      {p.showNicknameModal && (
        <NicknameModal
          theme={p.theme}
          initialCountryCode={p.profile.countryCode}
          onSave={p.onSaveNickname}
        />
      )}

      {p.showDailyLogin && (
        <DailyLoginModal
          theme={p.theme}
          nextDay={p.nextDailyLoginDay}
          canClaim={p.dailyLoginReady}
          onClaim={() => {
            const reward = economyStore.claimDailyLogin(p.todayKey);
            if (reward) soundEngine.playWinChord();
            return reward;
          }}
          onClose={() => p.setShowDailyLogin(false)}
        />
      )}

      {p.showSpinWheel && (
        <SpinWheelModal
          theme={p.theme}
          gems={p.economy.gems}
          freeAvailable={p.spinStatus.freeAvailable}
          adSpinsLeft={p.spinStatus.adSpinsLeft}
          onConsumeSpin={async (mode) => {
            if (mode === 'ad') await defaultEconomyService.watchAd('ad_spin');
            return economyStore.consumeSpinCost(mode, p.todayKey);
          }}
          onGrantReward={(sliceIdx) => economyStore.grantSpinSliceReward(sliceIdx)}
          onClose={() => p.setShowSpinWheel(false)}
        />
      )}

      {p.showDailyMissions && (
        <DailyMissionsModal
          theme={p.theme}
          state={p.dailyMissionsState}
          onClaimMission={p.onClaimDailyMission}
          onClaimChest={p.onClaimDailyChest}
          onOpenDailyVault={() => {
            p.setShowDailyMissions(false);
            p.setScreen('daily');
          }}
          onClose={() => p.setShowDailyMissions(false)}
        />
      )}

      {p.showAchievements && (
        <AchievementsModal
          theme={p.theme}
          state={p.careerAchievementsState}
          onClaim={p.onClaimCareerAchievement}
          onClose={() => p.setShowAchievements(false)}
        />
      )}

      {p.showOutOfLives && (
        <OutOfLivesModal
          coins={p.economy.coins}
          countdownText={p.lifeCountdownText}
          theme={p.theme}
          onRefillWithCoins={() => {
            if (economyStore.spendCoins(LIVES_REFILL_COST_COINS)) {
              economyStore.refillLives();
              p.setShowOutOfLives(false);
            }
          }}
          onWatchAdForLife={async () => {
            await p.handlePurchaseSku('ad_life');
            p.setShowOutOfLives(false);
          }}
          onClose={() => p.setShowOutOfLives(false)}
        />
      )}

      {p.starChestReward && (
        <StarChestModal
          reward={p.starChestReward}
          theme={p.theme}
          onClose={() => p.setStarChestReward(null)}
        />
      )}

      {p.screen === 'game' && p.showWinModal && p.state.status === 'won' && (
        <WinModal
          level={p.state.level}
          movesUsed={p.state.movesUsed}
          stars={p.state.lastWonStars}
          reward={p.state.lastWinReward}
          streak={p.economy.streak}
          theme={p.theme}
          onNext={() => {
            p.setShowWinModal(false);
            if (p.activeDailyDateKey) {
              p.setActiveDailyDateKey(null);
              p.setScreen('daily');
            } else {
              const nextId = p.state.level.id >= TOTAL_CAMPAIGN_LEVELS ? 1 : p.state.level.id + 1;
              p.tryStartLevel(nextId);
            }
          }}
          onReplay={() => {
            p.setShowWinModal(false);
            p.controller.restartLevel();
          }}
        />
      )}

      {p.screen === 'game' && p.state.status === 'lost_moves' && (
        <FailRescueModal
          fillPercent={getBoardFillPercent(p.state)}
          remainingBlocks={p.remainingBlocks}
          streak={p.economy.streak}
          coins={p.economy.coins}
          theme={p.theme}
          onContinueWithCoins={() => {
            if (economyStore.spendCoins(CONTINUE_COST_COINS)) {
              p.controller.continueAfterFail(5);
            }
          }}
          onContinueWithAd={async () => {
            await p.handlePurchaseSku('ad_continue');
            p.controller.continueAfterFail(5);
          }}
          onGiveUp={() => p.handleAbandonOrGiveUp('restart')}
        />
      )}
    </>
  );
}
