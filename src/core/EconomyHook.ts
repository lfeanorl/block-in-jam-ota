import type { BoosterType } from './types';
import { economyStore } from './EconomyStore';
import { showRewardedAd } from '../services/adService';
import { purchaseStoreSku, restoreStorePurchases } from '../services/iapService';
import {
  callVerifyPurchaseReceipt,
  type VerifyReceiptRequest,
  type VerifyReceiptResult,
} from '../services/serverAuthorityService';

export type ShopSku =
  | 'no_ads'
  | 'gems_handful'
  | 'gems_pouch'
  | 'gems_vault'
  | 'starter_pack'
  | 'gold_vault'
  | 'ad_coins'
  | 'ad_life'
  | 'ad_continue'
  | 'ad_spin'
  | 'ad_track'
  | 'ad_daily_unlock'
  | 'ad_ct_booster'
  | 'ad_ct_life';

export type AdPlacementSku =
  | 'ad_coins'
  | 'ad_life'
  | 'ad_continue'
  | 'ad_spin'
  | 'ad_track'
  | 'ad_daily_unlock'
  | 'ad_ct_booster'
  | 'ad_ct_life';

/**
 * Policy cap for daily rewarded-ad coin claims (`ad_coins`).
 * Enforced by real Ad SDK adapter once wired to native AdMob/AppLovin.
 */
export const AD_COINS_DAILY_LIMIT = 5;

export interface PurchaseResult {
  ok: boolean;
  sku: ShopSku;
  source: 'iap_sim' | 'iap_unavailable' | 'rewarded_ad_sim' | 'admob_sim' | 'revenuecat_native' | 'admob_native';
  coinsAdded: number;
  gemsAdded: number;
  livesAdded: number;
  noAdsGranted?: boolean;
  boostersAdded: Partial<Record<BoosterType, number>>;
  messageKey: string;
}

export interface ShopSkuCatalogItem {
  sku: ShopSku;
  titleKey: string;
  subtitleKey: string;
  badgeKey?: string;
  /** Fallback USD reference price used before native store SDK provides localized pricing. */
  fallbackUsdPrice?: number;
  /** Optional localized price string injected from StoreKit / Google Play Billing SDK. */
  dynamicPriceLabel?: string;
  isOneTime?: boolean;
  isTestSku?: boolean;
  actionLabelKey?: string;
  dailyAdLimit?: number;
  isGemPack?: boolean;
  isAd: boolean;
}

export const GEM_PACK_CATALOG: ReadonlyArray<ShopSkuCatalogItem> = [
  {
    sku: 'gems_handful',
    titleKey: 'shop.sku.gems_handful',
    subtitleKey: 'shop.sku.gems_handful.sub',
    fallbackUsdPrice: 0.99,
    isGemPack: true,
    isAd: false,
  },
  {
    sku: 'gems_pouch',
    titleKey: 'shop.sku.gems_pouch',
    subtitleKey: 'shop.sku.gems_pouch.sub',
    badgeKey: 'shop.popular',
    fallbackUsdPrice: 2.99,
    isGemPack: true,
    isAd: false,
  },
  {
    sku: 'gems_vault',
    titleKey: 'shop.sku.gems_vault',
    subtitleKey: 'shop.sku.gems_vault.sub',
    badgeKey: 'shop.bestValue',
    fallbackUsdPrice: 6.99,
    isGemPack: true,
    isAd: false,
  },
];

export const IAP_SHOP_CATALOG: ReadonlyArray<ShopSkuCatalogItem> = [
  {
    sku: 'no_ads',
    titleKey: 'shop.sku.no_ads',
    subtitleKey: 'shop.sku.no_ads.sub',
    badgeKey: 'shop.popular',
    fallbackUsdPrice: 3.99,
    isOneTime: true,
    isAd: false,
  },
  {
    sku: 'starter_pack',
    titleKey: 'shop.sku.starter_pack',
    subtitleKey: 'shop.sku.starter_pack.sub',
    fallbackUsdPrice: 1.49,
    isTestSku: true,
    isAd: false,
  },
  {
    sku: 'gold_vault',
    titleKey: 'shop.sku.gold_vault',
    subtitleKey: 'shop.sku.gold_vault.sub',
    fallbackUsdPrice: 2.49,
    isTestSku: true,
    isAd: false,
  },
  {
    sku: 'ad_coins',
    titleKey: 'shop.sku.ad_coins',
    subtitleKey: 'shop.sku.ad_coins.sub',
    actionLabelKey: 'shop.sku.ad_coins.btn',
    dailyAdLimit: AD_COINS_DAILY_LIMIT,
    isAd: true,
  },
];

export function formatSkuPrice(item: ShopSkuCatalogItem, testLabel: string): string {
  if (item.dynamicPriceLabel && item.dynamicPriceLabel.trim().length > 0) {
    return item.dynamicPriceLabel.trim();
  }
  if (typeof item.fallbackUsdPrice === 'number' && Number.isFinite(item.fallbackUsdPrice)) {
    const base = `$${item.fallbackUsdPrice.toFixed(2)}`;
    return item.isTestSku ? `${base} (${testLabel})` : base;
  }
  return '';
}

export interface EconomyProvider {
  purchase(sku: ShopSku): Promise<PurchaseResult>;
  restorePurchases(): Promise<boolean>;
  getRemainingDailyAdCoins?(todayKey: string): number;
}

/**
 * Modular IAP / Rewarded Ad integration hook.
 * Currently executes instant test-simulation grants for end-to-end verification.
 */
function getDefaultTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export class EconomyService implements EconomyProvider {
  async purchase(sku: ShopSku, todayKey = getDefaultTodayKey()): Promise<PurchaseResult> {
    if (sku === 'no_ads') {
      if (economyStore.hasNoAds()) {
        return {
          ok: false,
          sku,
          source: 'iap_sim',
          coinsAdded: 0,
          gemsAdded: 0,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: 'shop.noAdsActive',
        };
      }
      const res = await purchaseStoreSku(sku);
      if (!res.ok) {
        return {
          ok: false,
          sku,
          source: res.source,
          coinsAdded: 0,
          gemsAdded: 0,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: res.error === 'store_coming_soon' ? 'shop.storeComingSoon' : 'shop.sdkOffline',
        };
      }
      return {
        ok: true,
        sku,
        source: res.source,
        coinsAdded: 0,
        gemsAdded: 0,
        livesAdded: 0,
        noAdsGranted: true,
        boostersAdded: {},
        messageKey: 'shop.sku.no_ads',
      };
    }

    if (
      sku === 'gems_handful' ||
      sku === 'gems_pouch' ||
      sku === 'gems_vault' ||
      sku === 'starter_pack' ||
      sku === 'gold_vault'
    ) {
      const storeRes = await purchaseStoreSku(sku);
      if (!storeRes.ok) {
        return {
          ok: false,
          sku,
          source: storeRes.source,
          coinsAdded: 0,
          gemsAdded: 0,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: storeRes.error === 'store_coming_soon' ? 'shop.storeComingSoon' : 'shop.sdkOffline',
        };
      }
      const grants: Record<typeof sku, Omit<PurchaseResult, 'ok' | 'sku' | 'source'>> = {
        gems_handful: { coinsAdded: 0, gemsAdded: 80, livesAdded: 0, boostersAdded: {}, messageKey: 'shop.sku.gems_handful' },
        gems_pouch: { coinsAdded: 0, gemsAdded: 250, livesAdded: 0, boostersAdded: {}, messageKey: 'shop.sku.gems_pouch' },
        gems_vault: { coinsAdded: 0, gemsAdded: 700, livesAdded: 0, boostersAdded: { undo: 3, hold: 3, override: 3, hint: 3 }, messageKey: 'shop.sku.gems_vault' },
        starter_pack: { coinsAdded: 500, gemsAdded: 100, livesAdded: 0, boostersAdded: { undo: 2, hold: 2, override: 2, hint: 2 }, messageKey: 'shop.sku.starter_pack' },
        gold_vault: { coinsAdded: 1500, gemsAdded: 0, livesAdded: 0, boostersAdded: {}, messageKey: 'shop.sku.gold_vault' },
      };
      return { ok: true, sku, source: storeRes.source, ...grants[sku] };
    }

    if (sku === 'ad_coins' && economyStore.getRemainingAdCoins(todayKey, AD_COINS_DAILY_LIMIT) <= 0) {
      return {
        ok: false,
        sku,
        source: 'admob_sim',
        coinsAdded: 0,
        gemsAdded: 0,
        livesAdded: 0,
        boostersAdded: {},
        messageKey: 'shop.adCoinsExhausted',
      };
    }

    const adRes = await showRewardedAd(sku);
    if (!adRes.ok || !adRes.rewarded) {
      return {
        ok: false,
        sku,
        source: adRes.source,
        coinsAdded: 0,
        gemsAdded: 0,
        livesAdded: 0,
        boostersAdded: {},
        messageKey: adRes.error === 'ad_dismissed_early' ? 'ad.dismissedEarly' : 'shop.sdkOffline',
      };
    }

    if (sku === 'ad_coins') {
      const recorded = economyStore.recordAdCoinsClaim(todayKey, AD_COINS_DAILY_LIMIT);
      if (!recorded) {
        return {
          ok: false,
          sku,
          source: adRes.source,
          coinsAdded: 0,
          gemsAdded: 0,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: 'shop.adCoinsExhausted',
        };
      }
      return {
        ok: true,
        sku,
        source: adRes.source,
        coinsAdded: 75,
        gemsAdded: 0,
        livesAdded: 0,
        boostersAdded: {},
        messageKey: 'shop.sku.ad_coins',
      };
    }

    const adGrants: Record<Exclude<AdPlacementSku, 'ad_coins'>, Omit<PurchaseResult, 'ok' | 'sku' | 'source'>> = {
      ad_life: { coinsAdded: 0, gemsAdded: 0, livesAdded: 1, boostersAdded: {}, messageKey: 'lives.watchAd' },
      ad_continue: { coinsAdded: 0, gemsAdded: 0, livesAdded: 0, boostersAdded: {}, messageKey: 'fail.watchAd' },
      ad_spin: { coinsAdded: 0, gemsAdded: 0, livesAdded: 0, boostersAdded: {}, messageKey: 'spin.title' },
      ad_track: { coinsAdded: 0, gemsAdded: 0, livesAdded: 0, boostersAdded: {}, messageKey: 'shop.adTrack' },
      ad_daily_unlock: { coinsAdded: 0, gemsAdded: 0, livesAdded: 0, boostersAdded: {}, messageKey: 'daily.unlockedMsg' },
      ad_ct_booster: { coinsAdded: 0, gemsAdded: 0, livesAdded: 0, boostersAdded: {}, messageKey: 'colorTiles.quickBuyAdded' },
      ad_ct_life: { coinsAdded: 0, gemsAdded: 0, livesAdded: 0, boostersAdded: {}, messageKey: 'colorTiles.reviveAd' },
    };
    return { ok: true, sku, source: adRes.source, ...adGrants[sku] };
  }

  async watchAd(placement: AdPlacementSku, todayKey?: string): Promise<PurchaseResult> {
    return this.purchase(placement, todayKey);
  }

  /**
   * Restores non-consumable entitlements (RevenueCat + Firestore entitlements fallback).
   */
  async restorePurchases(): Promise<boolean> {
    const res = await restoreStorePurchases();
    if (res.ok && res.restoredNoAds) {
      economyStore.grantNoAds();
      return true;
    }
    return false;
  }

  /**
   * Delegates store receipt verification to the server-authoritative
   * `verifyPurchaseReceipt` Cloud Function (`entitlements/{uid}`).
   */
  async verifyStoreReceiptOnServer(payload: VerifyReceiptRequest): Promise<VerifyReceiptResult> {
    return callVerifyPurchaseReceipt(payload);
  }

  getRemainingDailyAdCoins(todayKey: string): number {
    return economyStore.getRemainingAdCoins(todayKey, AD_COINS_DAILY_LIMIT);
  }
}

export const defaultEconomyService = new EconomyService();
