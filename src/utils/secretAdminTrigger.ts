import { useCallback, useEffect, useRef } from 'react';

/**
 * Comfortable hidden admin trigger:
 * - Either a 2-second long-press (no rapid clicking required)
 * - OR 3 calm consecutive taps (with a generous 15-second idle reset).
 */
export function useEasySecretAdminTrigger(onTrigger: () => void, enabled = true) {
  const timerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const tapsRef = useRef<number[]>([]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      clearTimer();
      tapsRef.current = [];
      longPressFiredRef.current = false;
    }
    return clearTimer;
  }, [clearTimer, enabled]);

  const onPointerDown = useCallback(() => {
    if (!enabled) return;
    longPressFiredRef.current = false;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      longPressFiredRef.current = true;
      tapsRef.current = [];
      onTrigger();
    }, 2000);
  }, [clearTimer, enabled, onTrigger]);

  const onPointerUp = useCallback(() => {
    clearTimer();
  }, [clearTimer]);

  const onPointerLeave = useCallback(() => {
    clearTimer();
  }, [clearTimer]);

  const onPointerCancel = useCallback(() => {
    clearTimer();
  }, [clearTimer]);

  const onClick = useCallback(() => {
    if (!enabled) return;
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    const now = Date.now();
    const recent = tapsRef.current.filter((ts) => now - ts <= 15000);
    recent.push(now);
    if (recent.length >= 3) {
      tapsRef.current = [];
      onTrigger();
    } else {
      tapsRef.current = recent;
    }
  }, [enabled, onTrigger]);

  return { onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, onClick };
}
