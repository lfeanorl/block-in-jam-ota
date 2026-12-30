import { proSoundEngine } from './proSoundEngine';
import type { SoundEffectId, SoundProfileMode } from './soundProfiles';

export type { SoundEffectId, SoundProfileMode };

/**
 * Backward-compatible facade over `proSoundEngine`.
 * Preserves every existing call site across Campaign, Endless & modals while exposing
 * the full tactile acrylic & vault sound signature suite.
 */
class SoundEngineBridge {
  setMuted(muted: boolean): void {
    proSoundEngine.setMuted(muted);
  }

  setVolume(volumePercent: number): void {
    proSoundEngine.setVolume(volumePercent);
  }

  getVolume(): number {
    return proSoundEngine.getVolume();
  }

  isMuted(): boolean {
    return proSoundEngine.isMuted();
  }

  setUiSoundsEnabled(enabled: boolean): void {
    proSoundEngine.setUiSoundsEnabled(enabled);
  }

  isUiSoundsEnabled(): boolean {
    return proSoundEngine.isUiSoundsEnabled();
  }

  setSoundProfile(mode: SoundProfileMode): void {
    proSoundEngine.setSoundProfile(mode);
  }

  getSoundProfile(): SoundProfileMode {
    return proSoundEngine.getSoundProfile();
  }

  unlock(): void {
    proSoundEngine.unlock();
  }

  play(id: SoundEffectId, opts?: { combo?: number; velocity?: number }): void {
    proSoundEngine.play(id, opts);
  }

  // Legacy aliases routed cleanly to studio profiles
  playDrawerSlide(): void {
    proSoundEngine.play('slideStep');
  }

  playLatchClick(): void {
    proSoundEngine.play('uiClick');
  }

  playBlockClack(): void {
    proSoundEngine.play('snapLock');
  }

  playBumpThud(): void {
    proSoundEngine.play('wallBump');
  }

  playWinChord(): void {
    proSoundEngine.play('levelWin');
  }

  playComboClear(combo: number): void {
    proSoundEngine.play('combo', { combo });
  }

  playFlickWhoosh(): void {
    proSoundEngine.play('doorExit');
  }

  playSpecialBlast(): void {
    proSoundEngine.play('specialTrigger');
  }

  // Studio-quality named signature methods
  playGrab(): void {
    proSoundEngine.play('blockGrab');
  }

  playCellStep(velocityPxPerSec = 420): void {
    const velocity = Math.max(0.1, Math.min(1, velocityPxPerSec / 1400));
    proSoundEngine.play('cellStep', { velocity });
  }

  playSlideStep(): void {
    proSoundEngine.play('slideStep');
  }

  playDragFriction(velocityPxPerSec = 400): void {
    proSoundEngine.playDragFriction(velocityPxPerSec);
  }

  playSnapLock(): void {
    proSoundEngine.play('snapLock');
  }

  playWallBump(velocityNorm = 0.6): void {
    proSoundEngine.play('wallBump', { velocity: velocityNorm });
  }

  playDoorExit(combo = 1): void {
    proSoundEngine.play('doorExit', { combo });
  }

  playBoosterUndo(): void {
    proSoundEngine.play('boosterUndo');
  }

  playBoosterHold(): void {
    proSoundEngine.play('boosterHold');
  }

  playBoosterOverride(): void {
    proSoundEngine.play('boosterOverride');
  }

  playBoosterHint(): void {
    proSoundEngine.play('boosterHint');
  }

  playDeadlock(): void {
    proSoundEngine.play('deadlock');
  }

  playColorMerge(combo = 1): void {
    proSoundEngine.play('colorMerge', { combo });
  }

  playColorTilesSlide(): void {
    proSoundEngine.play('colorTilesSlide');
  }

  playColorTilesClear(combo = 1): void {
    proSoundEngine.play('colorTilesClear', { combo });
  }

  playSpecialTrigger(): void {
    proSoundEngine.play('specialTrigger');
  }

  playLevelWin(): void {
    proSoundEngine.play('levelWin');
  }

  playLevelFail(): void {
    proSoundEngine.play('levelFail');
  }

  playUiClick(): void {
    proSoundEngine.play('uiClick');
  }

  playUiConfirm(): void {
    proSoundEngine.play('uiConfirm');
  }

  playUiBack(): void {
    proSoundEngine.play('uiBack');
  }

  playModalOpen(): void {
    proSoundEngine.play('modalOpen');
  }

  playCoinEarn(): void {
    proSoundEngine.play('coinEarn');
  }

  playDiamondEarn(): void {
    proSoundEngine.play('diamondEarn');
  }

  playShopBuy(): void {
    proSoundEngine.play('shopBuy');
  }

  playAchievementUnlock(): void {
    proSoundEngine.play('achievementUnlock');
  }

  playLockedShake(): void {
    proSoundEngine.play('lockedShake');
  }
}

export const soundEngine = new SoundEngineBridge();
