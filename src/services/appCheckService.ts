import type { FirebaseApp } from 'firebase/app';
import {
  CustomProvider,
  ReCaptchaV3Provider,
  initializeAppCheck,
  type AppCheck,
} from 'firebase/app-check';
import { Capacitor } from '@capacitor/core';

export type AppCheckProviderKind = 'play-integrity' | 'app-attest' | 'recaptcha-v3' | 'debug' | 'none';

export interface AppCheckInitResult {
  initialized: boolean;
  provider: AppCheckProviderKind;
}

interface NativeAppCheckPlugin {
  getToken?: (options?: { forceRefresh?: boolean }) => Promise<{ token?: string; expireTimeMillis?: number }>;
  initialize?: (options?: { debug?: boolean }) => Promise<void>;
}

let appCheckInstance: AppCheck | null = null;
let warnedMissing = false;

function getNativeAppCheckPlugin(): NativeAppCheckPlugin | null {
  const plugins = (Capacitor as unknown as { Plugins?: Record<string, unknown> }).Plugins;
  const raw = plugins?.FirebaseAppCheck;
  if (!raw || typeof raw !== 'object') return null;
  return raw as NativeAppCheckPlugin;
}

function configureDebugTokenIfPresent(): boolean {
  const debugToken = String(import.meta.env.VITE_APPCHECK_DEBUG_TOKEN ?? '').trim();
  if (!debugToken || typeof globalThis === 'undefined') return false;
  (globalThis as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN =
    debugToken === 'true' ? true : debugToken;
  return true;
}

/**
 * Safely initializes Firebase App Check:
 * - Android: Play Integrity (via Capacitor.Plugins.FirebaseAppCheck when bundled)
 * - iOS: App Attest (via Capacitor.Plugins.FirebaseAppCheck when bundled)
 * - Web: reCAPTCHA v3 (VITE_RECAPTCHA_V3_SITE_KEY)
 * - Local dev: VITE_APPCHECK_DEBUG_TOKEN
 * Never throws if env/plugins are missing — logs a single warning and continues.
 */
export function initAppCheckSafe(app: FirebaseApp): AppCheckInitResult {
  if (appCheckInstance) {
    return { initialized: true, provider: 'none' };
  }
  if (typeof window === 'undefined') {
    return { initialized: false, provider: 'none' };
  }

  try {
    const hasDebug = configureDebugTokenIfPresent();
    const platform = Capacitor.getPlatform();
    const nativePlugin = platform !== 'web' ? getNativeAppCheckPlugin() : null;

    if (nativePlugin && typeof nativePlugin.getToken === 'function') {
      const providerKind: AppCheckProviderKind =
        platform === 'android' ? 'play-integrity' : 'app-attest';
      if (typeof nativePlugin.initialize === 'function') {
        void nativePlugin.initialize({ debug: hasDebug }).catch(() => {});
      }
      appCheckInstance = initializeAppCheck(app, {
        provider: new CustomProvider({
          getToken: async () => {
            const res = await nativePlugin.getToken!({ forceRefresh: false });
            if (!res?.token) {
              throw new Error('native_appcheck_empty_token');
            }
            return {
              token: res.token,
              expireTimeMillis: res.expireTimeMillis ?? Date.now() + 55 * 60 * 1000,
            };
          },
        }),
        isTokenAutoRefreshEnabled: true,
      });
      return { initialized: true, provider: hasDebug ? 'debug' : providerKind };
    }

    const siteKey = String(import.meta.env.VITE_RECAPTCHA_V3_SITE_KEY ?? '').trim();
    if (siteKey) {
      appCheckInstance = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(siteKey),
        isTokenAutoRefreshEnabled: true,
      });
      return { initialized: true, provider: hasDebug ? 'debug' : 'recaptcha-v3' };
    }

    if (!warnedMissing) {
      warnedMissing = true;
      console.warn(
        '[AppCheck] Not initialized (missing VITE_RECAPTCHA_V3_SITE_KEY or native FirebaseAppCheck plugin). Continuing safely.'
      );
    }
    return { initialized: false, provider: 'none' };
  } catch (err) {
    if (!warnedMissing) {
      warnedMissing = true;
      console.warn('[AppCheck] Initialization skipped safely:', err);
    }
    return { initialized: false, provider: 'none' };
  }
}

export function getAppCheckInstance(): AppCheck | null {
  return appCheckInstance;
}
