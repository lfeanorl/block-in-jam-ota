import { Capacitor } from '@capacitor/core';
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
  logEvent,
  setAnalyticsCollectionEnabled,
  setUserProperties,
  type Analytics,
} from 'firebase/analytics';
import { getFirebaseApp } from './firebaseService';

export interface TelemetryUserProps {
  campaignLevel?: number;
  prismLevel?: number;
  isPayer?: boolean;
  noAds?: boolean;
}

interface NativeCrashlyticsPlugin {
  recordException?: (options: { message: string }) => Promise<void>;
  setEnabled?: (options: { enabled: boolean }) => Promise<void>;
  setCustomKey?: (options: { key: string; value: string; type?: 'string' | 'int' | 'boolean' }) => Promise<void>;
}

let analyticsInstance: Analytics | null = null;
let analyticsReadyPromise: Promise<Analytics | null> | null = null;
let telemetryEnabled = true;
let globalErrorHandlersBound = false;
let lastErrorReportedAtMs = 0;

function getNativeCrashlytics(): NativeCrashlyticsPlugin | null {
  if (Capacitor.getPlatform() === 'web') return null;
  const plugins = (Capacitor as unknown as { Plugins?: Record<string, unknown> }).Plugins;
  const raw = plugins?.FirebaseCrashlytics;
  if (!raw || typeof raw !== 'object') return null;
  return raw as NativeCrashlyticsPlugin;
}

async function resolveAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined' || !telemetryEnabled) return null;
  if (analyticsInstance) return analyticsInstance;
  if (analyticsReadyPromise) return analyticsReadyPromise;

  analyticsReadyPromise = (async () => {
    try {
      const app = getFirebaseApp();
      if (!app) return null;
      const supported = await isAnalyticsSupported();
      if (!supported) return null;
      analyticsInstance = getAnalytics(app);
      setAnalyticsCollectionEnabled(analyticsInstance, telemetryEnabled);
      return analyticsInstance;
    } catch {
      return null;
    }
  })().finally(() => {
    analyticsReadyPromise = null;
  });
  return analyticsReadyPromise;
}

function recordCrashlyticsError(message: string, fatal = false): void {
  if (!telemetryEnabled) return;
  const now = Date.now();
  if (now - lastErrorReportedAtMs < 2000) return;
  lastErrorReportedAtMs = now;
  const shortMsg = message.replace(/\s+/g, ' ').trim().slice(0, 220) || 'unknown_error';

  const native = getNativeCrashlytics();
  if (native && typeof native.recordException === 'function') {
    void native.recordException({ message: shortMsg }).catch(() => {});
  }
  void resolveAnalytics().then((an) => {
    if (!an || !telemetryEnabled) return;
    try {
      logEvent(an, 'exception', { description: shortMsg.slice(0, 100), fatal });
    } catch {
      // Ignore analytics errors
    }
  });
}

function emitEvent(name: string, params?: Record<string, string | number | boolean>): void {
  if (!telemetryEnabled || typeof window === 'undefined') return;
  void resolveAnalytics().then((an) => {
    if (!an || !telemetryEnabled) return;
    try {
      logEvent(an, name, params);
    } catch {
      // Never break gameplay on telemetry failures
    }
  });
}

export function initTelemetry(enabled: boolean): void {
  telemetryEnabled = enabled;
  if (typeof window === 'undefined') return;
  setTelemetryEnabled(enabled);

  if (!globalErrorHandlersBound) {
    globalErrorHandlersBound = true;
    window.addEventListener('error', (event) => {
      recordCrashlyticsError(event.message || String(event.error ?? 'window_error'), true);
    });
    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      const msg = reason instanceof Error ? reason.message : String(reason ?? 'unhandled_rejection');
      recordCrashlyticsError(msg, false);
    });
  }
}

export function setTelemetryEnabled(enabled: boolean): void {
  telemetryEnabled = enabled;
  if (analyticsInstance) {
    try {
      setAnalyticsCollectionEnabled(analyticsInstance, enabled);
    } catch {
      // Ignore
    }
  }
  const native = getNativeCrashlytics();
  if (native && typeof native.setEnabled === 'function') {
    void native.setEnabled({ enabled }).catch(() => {});
  }
}

export function syncUserProperties(props: TelemetryUserProps): void {
  if (!telemetryEnabled || typeof window === 'undefined') return;
  const serialized: Record<string, string> = {};
  if (props.campaignLevel !== undefined) serialized.campaign_level = String(props.campaignLevel);
  if (props.prismLevel !== undefined) serialized.prism_level = String(props.prismLevel);
  if (props.isPayer !== undefined) serialized.is_payer = props.isPayer ? '1' : '0';
  if (props.noAds !== undefined) serialized.no_ads = props.noAds ? '1' : '0';
  if (Object.keys(serialized).length === 0) return;

  const native = getNativeCrashlytics();
  if (native && typeof native.setCustomKey === 'function') {
    for (const [key, value] of Object.entries(serialized)) {
      void native.setCustomKey({ key, value, type: 'string' }).catch(() => {});
    }
  }

  void resolveAnalytics().then((an) => {
    if (!an || !telemetryEnabled) return;
    try {
      setUserProperties(an, serialized);
    } catch {
      // Ignore
    }
  });
}

// --- Typed Product Events ---
export function trackSessionStart(platform: string): void {
  emitEvent('session_start', { platform });
}

export function trackLevelStart(levelId: number, mode: 'campaign' | 'daily' | 'prism' = 'campaign'): void {
  emitEvent('level_start', { level_id: levelId, mode });
}

export function trackLevelComplete(params: {
  levelId: number;
  durationSec: number;
  movesLeft: number;
  boostersUsed: number;
  stars: number;
}): void {
  emitEvent('level_complete', {
    level_id: params.levelId,
    duration_sec: Math.max(0, Math.round(params.durationSec)),
    moves_left: Math.max(0, Math.floor(params.movesLeft)),
    boosters_used: Math.max(0, Math.floor(params.boostersUsed)),
    stars: Math.max(0, Math.floor(params.stars)),
  });
}

export function trackLevelFail(levelId: number, movesUsed: number): void {
  emitEvent('level_fail', { level_id: levelId, moves_used: Math.max(0, Math.floor(movesUsed)) });
}

export function trackLevelAbandon(levelId: number, reason: 'restart' | 'levels' | 'home'): void {
  emitEvent('level_abandon', { level_id: levelId, reason });
}

export function trackAdImpression(adFormat: 'rewarded' | 'interstitial', placement: string): void {
  emitEvent('ad_impression', { ad_format: adFormat, placement });
}

export function trackAdRewardedComplete(placement: string): void {
  emitEvent('ad_rewarded_complete', { placement });
}

export function trackIapView(tab: string): void {
  emitEvent('iap_view', { tab });
}

export function trackIapPurchaseSuccess(sku: string, source: string): void {
  emitEvent('iap_purchase_success', { sku, source });
}

export function trackIapRestore(restored: boolean): void {
  emitEvent('iap_restore', { restored });
}
