import { proSoundEngine } from './proSoundEngine';
import type { SoundEffectId } from './soundProfiles';

export type { SoundEffectId };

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

  unlock(): void {
    proSoundEngine.unlock();
  }

  play(id: SoundEffectId, opts?: { combo?: number }): void {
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
  playSlideStep(): void {
    proSoundEngine.play('slideStep');
  }

  playDragFriction(velocityPxPerSec = 400): void {
    proSoundEngine.playDragFriction(velocityPxPerSec);
  }

  playSnapLock(): void {
    proSoundEngine.play('snapLock');
  }

  playWallBump(): void {
    proSoundEngine.play('wallBump');
  }

  playDoorExit(): void {
    proSoundEngine.play('doorExit');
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
