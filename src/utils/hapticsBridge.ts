import { Capacitor } from '@capacitor/core';

export type HapticImpactStyle = 'light' | 'medium' | 'heavy';

interface NativeHapticsPlugin {
  impact?: (options: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void>;
}

function getNativeHaptics(): NativeHapticsPlugin | null {
  if (Capacitor.getPlatform() === 'web') return null;
  const plugins = (Capacitor as unknown as { Plugins?: Record<string, unknown> }).Plugins;
  const raw = plugins?.Haptics;
  if (!raw || typeof raw !== 'object') return null;
  return raw as NativeHapticsPlugin;
}

/**
 * Fires native micro-haptic impact (`@capacitor/haptics`) on Android/iOS when available,
 * gracefully falling back to `navigator.vibrate(...)` on Web.
 */
export function triggerImpactHaptic(style: HapticImpactStyle = 'light'): void {
  const native = getNativeHaptics();
  if (native && typeof native.impact === 'function') {
    const mapped = style === 'heavy' ? 'HEAVY' : style === 'medium' ? 'MEDIUM' : 'LIGHT';
    void native.impact({ style: mapped }).catch(() => {});
    return;
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const ms = style === 'heavy' ? 24 : style === 'medium' ? 14 : 8;
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported devices
  }
}

export function triggerPatternHaptic(pattern: number | number[] = 12): void {
  const native = getNativeHaptics();
  if (native && typeof native.impact === 'function') {
    const maxMs = Array.isArray(pattern) ? Math.max(...pattern, 8) : pattern;
    const style = maxMs >= 24 ? 'HEAVY' : maxMs >= 14 ? 'MEDIUM' : 'LIGHT';
    void native.impact({ style }).catch(() => {});
    return;
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported devices
  }
}
