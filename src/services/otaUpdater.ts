import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

const BUILD_STORAGE_KEY = 'block_in_jam_build_id_v1';
const UPDATED_FLAG_KEY = 'block_in_jam_just_updated_v1';
const OTA_VERSION_URL = 'https://lfeanorl.github.io/block-in-jam-ota/version.json';
const BUILTIN_FALLBACK_VERSION = '1.0.0';
const FETCH_TIMEOUT_MS = 5000;

export interface OtaUpdateInfo {
  version: string;
  url: string;
}

export type OtaCheckResult =
  | { status: 'available'; update: OtaUpdateInfo }
  | { status: 'up-to-date'; currentVersion: string }
  | { status: 'offline' };

interface OtaUpdaterOptions {
  onUpdatedToast: () => void;
  onUpdateAvailable: (update: OtaUpdateInfo) => void;
}

interface RemoteVersionPayload {
  version?: unknown;
  url?: unknown;
}

function isStoredSemverLike(value: string | null): value is string {
  return Boolean(value && value.trim().length > 0 && !/^\d{12,}$/.test(value.trim()));
}

/**
 * Returns the active app version without touching player save keys.
 * Uses native CapacitorUpdater bundle metadata when running on Android/iOS.
 */
export async function getCurrentAppVersion(): Promise<string> {
  if (typeof window === 'undefined') return BUILTIN_FALLBACK_VERSION;

  try {
    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorUpdater.current();
      const bundle = res?.bundle;
      if (bundle?.id && bundle.id !== 'builtin' && bundle.version) {
        return bundle.version;
      }
    }
  } catch {
    // Fall back gracefully if plugin is unavailable
  }

  try {
    const stored = window.localStorage.getItem(BUILD_STORAGE_KEY);
    if (isStoredSemverLike(stored)) {
      return stored.trim();
    }
  } catch {
    // Ignore storage issues
  }

  try {
    const res = await fetch('./version.json', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as RemoteVersionPayload;
      if (typeof data.version === 'string' && data.version.trim().length > 0) {
        return data.version.trim();
      }
    }
  } catch {
    // Ignore local read failure
  }

  return BUILTIN_FALLBACK_VERSION;
}

/**
 * Checks the remote GitHub Pages ZIP OTA manifest safely.
 * NEVER downloads or reloads automatically; returns `'offline'` silently on any error.
 */
export async function checkForOtaUpdate(): Promise<OtaCheckResult> {
  if (typeof window === 'undefined') return { status: 'offline' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline' };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(`${OTA_VERSION_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return { status: 'offline' };

    const data = (await res.json()) as RemoteVersionPayload;
    const remoteVersion = typeof data.version === 'string' ? data.version.trim() : '';
    const remoteUrl = typeof data.url === 'string' ? data.url.trim() : '';
    if (!remoteVersion || !remoteUrl) {
      return { status: 'offline' };
    }

    const currentVersion = await getCurrentAppVersion();
    if (remoteVersion !== currentVersion) {
      return {
        status: 'available',
        update: { version: remoteVersion, url: remoteUrl },
      };
    }

    return { status: 'up-to-date', currentVersion };
  } catch {
    return { status: 'offline' };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Downloads and activates the ZIP OTA bundle ONLY after explicit user confirmation.
 * NEVER clears `localStorage` game saves.
 */
export async function applyOtaUpdate(update: OtaUpdateInfo): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  if (Capacitor.isNativePlatform()) {
    try {
      const bundle = await CapacitorUpdater.download({
        url: update.url,
        version: update.version,
      });
      try {
        window.localStorage.setItem(BUILD_STORAGE_KEY, update.version);
        window.sessionStorage.setItem(UPDATED_FLAG_KEY, '1');
      } catch {
        // Ignore storage issues
      }
      await CapacitorUpdater.set(bundle);
      return true;
    } catch {
      try {
        window.sessionStorage.removeItem(UPDATED_FLAG_KEY);
      } catch {
        // Ignore
      }
      return false;
    }
  }

  try {
    window.localStorage.setItem(BUILD_STORAGE_KEY, update.version);
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
    window.sessionStorage.setItem(UPDATED_FLAG_KEY, '1');
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

/**
 * Initializes offline-first startup:
 * - Calls `CapacitorUpdater.notifyAppReady()` on native platforms so rollback never triggers.
 * - Checks remote `version.json` silently without blocking launch or auto-downloading.
 * - Prompts user via `onUpdateAvailable` ONLY when a different version is detected.
 */
export function initOtaUpdater({
  onUpdatedToast,
  onUpdateAvailable,
}: OtaUpdaterOptions): () => void {
  if (typeof window === 'undefined') return () => {};

  const isNative = Capacitor.isNativePlatform();
  if (isNative) {
    try {
      void CapacitorUpdater.notifyAppReady().catch(() => {
        // Non-fatal
      });
    } catch {
      // Non-fatal
    }
  }

  try {
    if (window.sessionStorage.getItem(UPDATED_FLAG_KEY) === '1') {
      window.sessionStorage.removeItem(UPDATED_FLAG_KEY);
      onUpdatedToast();
    }
  } catch {
    // Ignore storage issues
  }

  // Register Service Worker only for web production builds (native app serves local dist directly)
  const isProd = import.meta.env.PROD;
  if (!isNative && isProd && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Non-fatal in unsupported webviews
    });
  }

  let cancelled = false;
  let checking = false;

  const runSilentCheck = async () => {
    if ((!isProd && !isNative) || checking || cancelled) return;
    checking = true;
    try {
      const result = await checkForOtaUpdate();
      if (!cancelled && result.status === 'available') {
        onUpdateAvailable(result.update);
      }
    } catch {
      // Offline or unreachable — never throw or block gameplay
    } finally {
      checking = false;
    }
  };

  void runSilentCheck();

  const onVis = () => {
    if (document.visibilityState === 'visible') {
      void runSilentCheck();
    }
  };
  document.addEventListener('visibilitychange', onVis);

  return () => {
    cancelled = true;
    document.removeEventListener('visibilitychange', onVis);
  };
}
