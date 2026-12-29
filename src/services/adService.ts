import { Capacitor } from '@capacitor/core';
import { trackAdImpression, trackAdRewardedComplete } from './telemetryService';

/**
 * Player-friendly AdMob policy constants:
 * - Never show Interstitial ads during the first 10 campaign levels.
 * - Optional Rewarded Ads remain available even when `noAds` is active.
 */
export const INTERSTITIAL_MIN_CAMPAIGN_LEVEL = 11;
export const INTERSTITIAL_COOLDOWN_MS = 180_000;

// Official Google AdMob public test unit IDs (used only when test mode is active).
const TEST_REWARDED_ANDROID = 'ca-app-pub-3940256099942544/5224354917';
const TEST_REWARDED_IOS = 'ca-app-pub-3940256099942544/1712485313';
const TEST_INTERSTITIAL_ANDROID = 'ca-app-pub-3940256099942544/1033173712';
const TEST_INTERSTITIAL_IOS = 'ca-app-pub-3940256099942544/4411468910';

export type RewardedAdPlacement =
  | 'ad_coins'
  | 'ad_life'
  | 'ad_continue'
  | 'ad_spin'
  | 'ad_track'
  | 'ad_daily_unlock';

export interface RewardedAdOutcome {
  ok: boolean;
  rewarded: boolean;
  source: 'admob_native' | 'admob_sim';
  error?: string;
}

interface NativeAdMobPlugin {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  prepareRewardVideoAd?: (options: { adId: string; isTesting?: boolean }) => Promise<void>;
  showRewardVideoAd?: () => Promise<{ type?: string; amount?: number } | void>;
  prepareInterstitial?: (options: { adId: string; isTesting?: boolean }) => Promise<void>;
  showInterstitial?: () => Promise<void>;
}

let initialized = false;
let lastInterstitialShownMs = 0;

function getNativeAdMob(): NativeAdMobPlugin | null {
  const plugins = (Capacitor as unknown as { Plugins?: Record<string, unknown> }).Plugins;
  const raw = plugins?.AdMob;
  if (!raw || typeof raw !== 'object') return null;
  return raw as NativeAdMobPlugin;
}

function useTestIds(): boolean {
  const envVal = String(import.meta.env.VITE_ADMOB_USE_TEST_IDS ?? '').trim().toLowerCase();
  if (envVal === 'false') return false;
  if (envVal === 'true') return true;
  return Boolean(import.meta.env.DEV);
}

function getAdUnitId(kind: 'rewarded' | 'interstitial'): string {
  const platform = Capacitor.getPlatform();
  const isTest = useTestIds();
  if (platform === 'ios') {
    if (kind === 'rewarded') {
      const prod = String(import.meta.env.VITE_ADMOB_IOS_REWARDED_ID ?? '').trim();
      return isTest || !prod ? TEST_REWARDED_IOS : prod;
    }
    const prod = String(import.meta.env.VITE_ADMOB_IOS_INTERSTITIAL_ID ?? '').trim();
    return isTest || !prod ? TEST_INTERSTITIAL_IOS : prod;
  }
  if (kind === 'rewarded') {
    const prod = String(import.meta.env.VITE_ADMOB_ANDROID_REWARDED_ID ?? '').trim();
    return isTest || !prod ? TEST_REWARDED_ANDROID : prod;
  }
  const prod = String(import.meta.env.VITE_ADMOB_ANDROID_INTERSTITIAL_ID ?? '').trim();
  return isTest || !prod ? TEST_INTERSTITIAL_ANDROID : prod;
}

export async function ensureAdMobInitialized(): Promise<boolean> {
  if (initialized) return true;
  if (Capacitor.getPlatform() === 'web') {
    initialized = true;
    return true;
  }
  const plugin = getNativeAdMob();
  if (!plugin || typeof plugin.initialize !== 'function') {
    return false;
  }
  try {
    await plugin.initialize({ initializeForTesting: useTestIds() });
    initialized = true;
    return true;
  } catch {
    return false;
  }
}

/**
 * Pure policy check for Interstitial eligibility:
 * - Strictly blocked for the first 10 campaign levels (`completedCampaignLevels < 10`).
 * - Permanently blocked when `noAdsActive === true`.
 */
export function canShowInterstitial(
  completedCampaignLevels: number,
  noAdsActive: boolean
): boolean {
  if (noAdsActive) return false;
  const completed = Number.isFinite(completedCampaignLevels) ? Math.floor(completedCampaignLevels) : 0;
  return completed >= INTERSTITIAL_MIN_CAMPAIGN_LEVEL - 1;
}

export async function showInterstitialIfAllowed(
  completedCampaignLevels: number,
  noAdsActive: boolean,
  nowMs = Date.now()
): Promise<boolean> {
  if (!canShowInterstitial(completedCampaignLevels, noAdsActive)) return false;
  if (lastInterstitialShownMs > 0 && nowMs - lastInterstitialShownMs < INTERSTITIAL_COOLDOWN_MS) {
    return false;
  }

  const platform = Capacitor.getPlatform();
  const plugin = platform !== 'web' ? getNativeAdMob() : null;
  if (!plugin || typeof plugin.prepareInterstitial !== 'function' || typeof plugin.showInterstitial !== 'function') {
    return false;
  }

  try {
    await ensureAdMobInitialized();
    await plugin.prepareInterstitial({
      adId: getAdUnitId('interstitial'),
      isTesting: useTestIds(),
    });
    await plugin.showInterstitial();
    lastInterstitialShownMs = nowMs;
    trackAdImpression('interstitial', 'campaign_post_10');
    return true;
  } catch {
    return false;
  }
}

export async function showRewardedAd(
  placement: RewardedAdPlacement
): Promise<RewardedAdOutcome> {
  const platform = Capacitor.getPlatform();
  const plugin = platform !== 'web' ? getNativeAdMob() : null;

  if (
    plugin &&
    typeof plugin.prepareRewardVideoAd === 'function' &&
    typeof plugin.showRewardVideoAd === 'function'
  ) {
    try {
      await ensureAdMobInitialized();
      await plugin.prepareRewardVideoAd({
        adId: getAdUnitId('rewarded'),
        isTesting: useTestIds(),
      });
      trackAdImpression('rewarded', placement);
      await plugin.showRewardVideoAd();
      trackAdRewardedComplete(placement);
      return { ok: true, rewarded: true, source: 'admob_native' };
    } catch {
      return { ok: false, rewarded: false, source: 'admob_native', error: 'ad_failed' };
    }
  }

  // Safe dev/web fallback when running outside native AdMob runtime.
  trackAdImpression('rewarded', placement);
  trackAdRewardedComplete(placement);
  return { ok: true, rewarded: true, source: 'admob_sim' };
}
