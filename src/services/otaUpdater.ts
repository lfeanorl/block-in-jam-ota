import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { ENABLE_OTA_UPDATES } from '../config/featureFlags';

declare const __APP_VERSION__: string;

const BUILD_STORAGE_KEY = 'block_in_jam_build_id_v1';
const UPDATED_FLAG_KEY = 'block_in_jam_just_updated_v1';
const ALLOWED_OTA_ORIGIN = 'https://lfeanorl.github.io';
const ALLOWED_OTA_PATH_PREFIX = '/block-in-jam-ota/';
const OTA_VERSION_URL = `${ALLOWED_OTA_ORIGIN}${ALLOWED_OTA_PATH_PREFIX}version.json`;
const APP_VERSION =
  typeof __APP_VERSION__ === 'string' && __APP_VERSION__.trim().length > 0
    ? __APP_VERSION__.trim()
    : '1.0.0';
const FETCH_TIMEOUT_MS = 5000;
const VISIBILITY_CHECK_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes

export interface OtaUpdateInfo {
  version: string;
  url: string;
  checksum: string;
}

export type OtaCheckResult =
  | { status: 'available'; update: OtaUpdateInfo }
  | { status: 'up-to-date'; currentVersion: string }
  | { status: 'offline' };

export type OtaApplyResult =
  | { ok: true }
  | { ok: false; isOffline: boolean; errorMessage: string };

interface OtaUpdaterOptions {
  onUpdatedToast: () => void;
  onUpdateAvailable: (update: OtaUpdateInfo) => void;
}

interface RemoteVersionPayload {
  version?: unknown;
  url?: unknown;
  checksum?: unknown;
}

function parseSemverCore(value: string): [number, number, number] | null {
  const cleaned = value.trim().replace(/^v/i, '').split(/[+-]/, 1)[0];
  const parts = cleaned.split('.');
  if (parts.length < 1 || parts.length > 3) return null;
  if (parts.some((p) => !/^\d+$/.test(p))) return null;
  const nums = [
    Number(parts[0]),
    parts.length > 1 ? Number(parts[1]) : 0,
    parts.length > 2 ? Number(parts[2]) : 0,
  ] as [number, number, number];
  if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null;
  return nums;
}

/**
 * Returns true ONLY when `remote` is strictly greater than `current` numerically
 * (3-part semver core `major.minor.patch`). Equal, older, or invalid versions return false.
 */
export function isNewerVersion(remote: string, current: string): boolean {
  const r = parseSemverCore(remote);
  const c = parseSemverCore(current);
  if (!r || !c) return false;
  for (let i = 0; i < 3; i++) {
    if (r[i] > c[i]) return true;
    if (r[i] < c[i]) return false;
  }
  return false;
}

/**
 * Enforces strict HTTPS + exact origin + path-prefix allowlist for OTA bundle URLs.
 * Rejects HTTP, third-party origins, embedded credentials, and path traversal.
 */
export function isAllowedOtaUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.origin !== ALLOWED_OTA_ORIGIN) return false;
    if (parsed.username || parsed.password) return false;
    if (!parsed.pathname.startsWith(ALLOWED_OTA_PATH_PREFIX)) return false;
    return true;
  } catch {
    return false;
  }
}

function isSha256Hex(value: string): boolean {
  return /^[0-9a-fA-F]{64}$/.test(value);
}

function formatShortError(err: unknown): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : String(err);
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Unknown update error';
  return clean.length > 140 ? `${clean.slice(0, 137)}...` : clean;
}

function restoreBuildId(prevBuildId: string | null): void {
  try {
    if (prevBuildId === null) {
      window.localStorage.removeItem(BUILD_STORAGE_KEY);
    } else {
      window.localStorage.setItem(BUILD_STORAGE_KEY, prevBuildId);
    }
  } catch {
    // Ignore storage issues
  }
}

/**
 * iOS Guideline 2.5.2 safeguard:
 * Dynamic JS/ZIP OTA updates are strictly disabled on iOS and whenever
 * `VITE_ENABLE_OTA=false` (e.g. `npm run build:ios`).
 */
export function isOtaEnabledRuntime(
  enableFlag: boolean = ENABLE_OTA_UPDATES,
  platform: string = Capacitor.getPlatform()
): boolean {
  if (!enableFlag) return false;
  if (platform === 'ios') return false;
  return true;
}

/**
 * Returns the active app version without touching player save keys.
 * On native Android/iOS: uses active OTA bundle version, or `package.json` version when `builtin`.
 */
export async function getCurrentAppVersion(): Promise<string> {
  if (typeof window === 'undefined') return APP_VERSION;

  if (isOtaEnabledRuntime()) {
    try {
      if (Capacitor.isNativePlatform()) {
        const res = await CapacitorUpdater.current();
        const bundle = res?.bundle;
        if (bundle?.id && bundle.id !== 'builtin' && bundle.version) {
          return bundle.version.trim();
        }
        return APP_VERSION;
      }
    } catch {
      return APP_VERSION;
    }
  }

  try {
    const stored = window.localStorage.getItem(BUILD_STORAGE_KEY);
    if (stored && parseSemverCore(stored)) {
      return stored.trim();
    }
  } catch {
    // Ignore storage issues
  }

  return APP_VERSION;
}

/**
 * Checks the remote GitHub Pages ZIP OTA manifest safely.
 * NEVER downloads or reloads automatically; returns `'offline'` silently on any error.
 */
export async function checkForOtaUpdate(): Promise<OtaCheckResult> {
  if (!isOtaEnabledRuntime()) {
    return { status: 'up-to-date', currentVersion: APP_VERSION };
  }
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
    const remoteChecksum = typeof data.checksum === 'string' ? data.checksum.trim() : '';
    if (!remoteVersion || !remoteUrl || !isAllowedOtaUrl(remoteUrl)) {
      return { status: 'offline' };
    }

    const currentVersion = await getCurrentAppVersion();
    if (isNewerVersion(remoteVersion, currentVersion)) {
      return {
        status: 'available',
        update: {
          version: remoteVersion,
          url: remoteUrl,
          checksum: remoteChecksum,
        },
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
 * Returns exact error details instead of assuming every failure is an offline issue.
 */
export async function applyOtaUpdate(update: OtaUpdateInfo): Promise<OtaApplyResult> {
  if (!isOtaEnabledRuntime()) {
    return { ok: false, isOffline: false, errorMessage: 'OTA updates are disabled in this build' };
  }
  if (typeof window === 'undefined') {
    return { ok: false, isOffline: false, errorMessage: 'Unavailable outside browser' };
  }
  if (!isAllowedOtaUrl(update.url)) {
    return { ok: false, isOffline: false, errorMessage: 'Rejected untrusted OTA bundle URL' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, isOffline: true, errorMessage: '' };
  }

  let prevBuildId: string | null = null;
  try {
    prevBuildId = window.localStorage.getItem(BUILD_STORAGE_KEY);
  } catch {
    prevBuildId = null;
  }

  if (Capacitor.isNativePlatform()) {
    if (!isSha256Hex(update.checksum)) {
      return {
        ok: false,
        isOffline: false,
        errorMessage: 'Missing or invalid SHA-256 checksum in version.json',
      };
    }

    try {
      // Remove any stale/partial bundle left behind for the same version before retrying
      try {
        const cur = await CapacitorUpdater.current();
        const currentId = cur?.bundle?.id;
        const listed = await CapacitorUpdater.list({ raw: true });
        for (const b of listed?.bundles ?? []) {
          if (
            b.version === update.version &&
            b.id &&
            b.id !== 'builtin' &&
            b.id !== currentId
          ) {
            await CapacitorUpdater.delete({ id: b.id });
          }
        }
      } catch {
        // Non-fatal pre-download cleanup
      }

      const bundle = await CapacitorUpdater.download({
        url: update.url,
        version: update.version,
        checksum: update.checksum,
      });

      try {
        window.localStorage.setItem(BUILD_STORAGE_KEY, update.version);
        window.sessionStorage.setItem(UPDATED_FLAG_KEY, '1');
      } catch {
        // Ignore storage issues
      }

      await CapacitorUpdater.set({ id: bundle.id });
      return { ok: true };
    } catch (err) {
      restoreBuildId(prevBuildId);
      try {
        window.sessionStorage.removeItem(UPDATED_FLAG_KEY);
      } catch {
        // Ignore
      }
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      return {
        ok: false,
        isOffline,
        errorMessage: formatShortError(err),
      };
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
    return { ok: true };
  } catch (err) {
    restoreBuildId(prevBuildId);
    try {
      window.sessionStorage.removeItem(UPDATED_FLAG_KEY);
    } catch {
      // Ignore
    }
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    return {
      ok: false,
      isOffline,
      errorMessage: formatShortError(err),
    };
  }
}

/**
 * Initializes offline-first startup:
 * - Calls `CapacitorUpdater.notifyAppReady()` on native platforms so rollback never triggers.
 * - Checks remote `version.json` silently without blocking launch or auto-downloading.
 * - Throttles `visibilitychange` checks with a 30-minute cooldown.
 * - Prompts user via `onUpdateAvailable` ONLY when remote semver is strictly newer.
 */
export function initOtaUpdater({
  onUpdatedToast,
  onUpdateAvailable,
}: OtaUpdaterOptions): () => void {
  if (typeof window === 'undefined') return () => {};

  if (!isOtaEnabledRuntime()) {
    return () => {};
  }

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
  let lastCheckAtMs = 0;

  const runSilentCheck = async (force = false) => {
    if ((!isProd && !isNative) || checking || cancelled) return;
    if (!force && lastCheckAtMs > 0 && Date.now() - lastCheckAtMs < VISIBILITY_CHECK_COOLDOWN_MS) {
      return;
    }
    checking = true;
    lastCheckAtMs = Date.now();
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

  void runSilentCheck(true);

  const onVis = () => {
    if (document.visibilityState === 'visible') {
      void runSilentCheck(false);
    }
  };
  document.addEventListener('visibilitychange', onVis);

  return () => {
    cancelled = true;
    document.removeEventListener('visibilitychange', onVis);
  };
}
