import { notifyLocalSaveWrite } from '../services/persistenceService';
import {
  triggerImpactHaptic,
  triggerPatternHaptic,
  type HapticImpactStyle,
} from '../utils/hapticsBridge';

export interface GameSettings {
  sfxEnabled: boolean;
  uiSoundsEnabled: boolean;
  sfxVolume: number; // 0..100
  hapticsEnabled: boolean;
  ghostFootprint: boolean;
  tapToEnter: boolean;
  animatedBackground: boolean;
  analyticsEnabled: boolean;
}

const SETTINGS_STORAGE_KEY = 'pack_in_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  sfxEnabled: true,
  uiSoundsEnabled: true,
  sfxVolume: 80,
  hapticsEnabled: true,
  ghostFootprint: true,
  tapToEnter: true,
  animatedBackground: true,
  analyticsEnabled: true,
};

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS.sfxVolume;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function loadSettings(): GameSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_SETTINGS };
    }
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      sfxEnabled:
        typeof parsed.sfxEnabled === 'boolean'
          ? parsed.sfxEnabled
          : DEFAULT_SETTINGS.sfxEnabled,
      uiSoundsEnabled:
        typeof parsed.uiSoundsEnabled === 'boolean'
          ? parsed.uiSoundsEnabled
          : DEFAULT_SETTINGS.uiSoundsEnabled,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? clampVolume(parsed.sfxVolume)
          : DEFAULT_SETTINGS.sfxVolume,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean'
          ? parsed.hapticsEnabled
          : DEFAULT_SETTINGS.hapticsEnabled,
      ghostFootprint:
        typeof parsed.ghostFootprint === 'boolean'
          ? parsed.ghostFootprint
          : DEFAULT_SETTINGS.ghostFootprint,
      tapToEnter:
        typeof parsed.tapToEnter === 'boolean'
          ? parsed.tapToEnter
          : DEFAULT_SETTINGS.tapToEnter,
      animatedBackground:
        typeof parsed.animatedBackground === 'boolean'
          ? parsed.animatedBackground
          : DEFAULT_SETTINGS.animatedBackground,
      analyticsEnabled:
        typeof parsed.analyticsEnabled === 'boolean'
          ? parsed.analyticsEnabled
          : DEFAULT_SETTINGS.analyticsEnabled,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    notifyLocalSaveWrite();
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export type SettingsListener = (settings: GameSettings) => void;

export class SettingsStore {
  private settings: GameSettings;
  private listeners = new Set<SettingsListener>();

  constructor() {
    this.settings = loadSettings();
  }

  getSettings(): GameSettings {
    return this.settings;
  }

  updateSettings(partial: Partial<GameSettings>): GameSettings {
    const next: GameSettings = {
      ...this.settings,
      ...partial,
      sfxVolume:
        partial.sfxVolume !== undefined
          ? clampVolume(partial.sfxVolume)
          : this.settings.sfxVolume,
    };
    this.settings = next;
    saveSettings(next);
    for (const listener of this.listeners) {
      listener(this.settings);
    }
    return next;
  }

  subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  triggerHaptic(pattern: number | number[] = 12): void {
    if (!this.settings.hapticsEnabled) return;
    triggerPatternHaptic(pattern);
  }

  triggerImpact(style: HapticImpactStyle = 'light'): void {
    if (!this.settings.hapticsEnabled) return;
    triggerImpactHaptic(style);
  }

  reloadFromStorage(): void {
    this.settings = loadSettings();
    for (const listener of this.listeners) {
      listener(this.settings);
    }
  }
}

export const settingsStore = new SettingsStore();
