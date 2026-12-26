const BUILD_STORAGE_KEY = 'block_in_jam_build_id_v1';
const UPDATED_FLAG_KEY = 'block_in_jam_just_updated_v1';

interface VersionPayload {
  version: string;
  buildId: string;
}

/**
 * Registers the offline/OTA Service Worker and checks `./version.json` with `cache: 'no-store'`.
 * NEVER clears `localStorage` game saves — only clears Cache Storage when a new buildId arrives.
 */
export function initOtaUpdater(onUpdatedToast: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  // Show one-time translated toast if app just reloaded into a newer build
  try {
    if (window.sessionStorage.getItem(UPDATED_FLAG_KEY) === '1') {
      window.sessionStorage.removeItem(UPDATED_FLAG_KEY);
      onUpdatedToast();
    }
  } catch {
    // Ignore storage issues
  }

  // Skip SW registration during local Vite dev server to avoid interfering with HMR
  const isProd = import.meta.env.PROD;
  if (isProd && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Non-fatal in unsupported webviews
    });
  }

  let checking = false;
  const checkVersion = async () => {
    if (!isProd || checking) return;
    checking = true;
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as Partial<VersionPayload>;
      if (!data.buildId) return;

      const prevBuild = window.localStorage.getItem(BUILD_STORAGE_KEY);
      if (!prevBuild) {
        window.localStorage.setItem(BUILD_STORAGE_KEY, data.buildId);
        return;
      }

      if (prevBuild !== data.buildId) {
        window.localStorage.setItem(BUILD_STORAGE_KEY, data.buildId);
        if ('caches' in window) {
          const keys = await window.caches.keys();
          await Promise.all(keys.map((k) => window.caches.delete(k)));
        }
        window.sessionStorage.setItem(UPDATED_FLAG_KEY, '1');
        window.location.reload();
      }
    } catch {
      // Offline or unreachable — keep playing seamlessly from cache
    } finally {
      checking = false;
    }
  };

  checkVersion();
  const onVis = () => {
    if (document.visibilityState === 'visible') checkVersion();
  };
  document.addEventListener('visibilitychange', onVis);

  return () => {
    document.removeEventListener('visibilitychange', onVis);
  };
}
