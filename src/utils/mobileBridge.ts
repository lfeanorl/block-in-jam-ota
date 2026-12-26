import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';

/**
 * Syncs Android/iOS native StatusBar color & icon contrast to the active theme.
 * Safely no-ops in regular desktop/mobile web browsers.
 */
export async function syncNativeStatusBar(bgHex: string, isDarkTheme: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setBackgroundColor({ color: bgHex });
    await StatusBar.setStyle({ style: isDarkTheme ? Style.Dark : Style.Light });
  } catch {
    // Ignore on unsupported runtimes
  }
}

/**
 * Listens for Android hardware back button inside Capacitor:
 * delegates to `onBack()` and exits the app cleanly when `onBack()` returns `'exit'`.
 */
export function registerHardwareBackHandler(
  onBack: () => 'handled' | 'exit'
): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  let removed = false;
  let handleRef: { remove: () => Promise<void> } | null = null;

  CapApp.addListener('backButton', () => {
    const decision = onBack();
    if (decision === 'exit') {
      CapApp.exitApp().catch(() => {});
    }
  })
    .then((h) => {
      if (removed) h.remove().catch(() => {});
      else handleRef = h;
    })
    .catch(() => {});

  return () => {
    removed = true;
    handleRef?.remove().catch(() => {});
  };
}
