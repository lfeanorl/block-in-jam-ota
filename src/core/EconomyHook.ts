import type { BoosterType } from './types';

export type ShopSku =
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
  | 'ad_daily_unlock';

export type AdPlacementSku =
  | 'ad_coins'
  | 'ad_life'
  | 'ad_continue'
  | 'ad_spin'
  | 'ad_track'
  | 'ad_daily_unlock';

/**
 * Policy cap for daily rewarded-ad coin claims (`ad_coins`).
 * Enforced by real Ad SDK adapter once wired to native AdMob/AppLovin.
 */
export const AD_COINS_DAILY_LIMIT = 5;

export interface PurchaseResult {
  ok: boolean;
  sku: ShopSku;
  source: 'iap_sim' | 'rewarded_ad_sim';
  coinsAdded: number;
  gemsAdded: number;
  livesAdded: number;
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
export class EconomyService implements EconomyProvider {
  async purchase(sku: ShopSku): Promise<PurchaseResult> {
    switch (sku) {
      case 'gems_handful':
        return {
          ok: true,
          sku,
          source: 'iap_sim',
          coinsAdded: 0,
          gemsAdded: 80,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: 'shop.sku.gems_handful',
        };
      case 'gems_pouch':
        return {
          ok: true,
          sku,
          source: 'iap_sim',
          coinsAdded: 0,
          gemsAdded: 250,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: 'shop.sku.gems_pouch',
        };
      case 'gems_vault':
        return {
          ok: true,
          sku,
          source: 'iap_sim',
          coinsAdded: 0,
          gemsAdded: 700,
          livesAdded: 0,
          boostersAdded: { undo: 3, hold: 3, override: 3, hint: 3 },
          messageKey: 'shop.sku.gems_vault',
        };
      case 'starter_pack':
        return {
          ok: true,
          sku,
          source: 'iap_sim',
          coinsAdded: 500,
          gemsAdded: 100,
          livesAdded: 0,
          boostersAdded: { undo: 2, hold: 2, override: 2, hint: 2 },
          messageKey: 'shop.sku.starter_pack',
        };
      case 'gold_vault':
        return {
          ok: true,
          sku,
          source: 'iap_sim',
          coinsAdded: 1500,
          gemsAdded: 0,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: 'shop.sku.gold_vault',
        };
      case 'ad_coins':
        return {
          ok: true,
          sku,
          source: 'rewarded_ad_sim',
          coinsAdded: 75,
          gemsAdded: 0,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: 'shop.sku.ad_coins',
        };
      case 'ad_life':
        return {
          ok: true,
          sku,
          source: 'rewarded_ad_sim',
          coinsAdded: 0,
          gemsAdded: 0,
          livesAdded: 1,
          boostersAdded: {},
          messageKey: 'lives.watchAd',
        };
      case 'ad_continue':
        return {
          ok: true,
          sku,
          source: 'rewarded_ad_sim',
          coinsAdded: 0,
          gemsAdded: 0,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: 'fail.watchAd',
        };
      case 'ad_spin':
        return {
          ok: true,
          sku,
          source: 'rewarded_ad_sim',
          coinsAdded: 0,
          gemsAdded: 0,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: 'spin.title',
        };
      case 'ad_track':
        return {
          ok: true,
          sku,
          source: 'rewarded_ad_sim',
          coinsAdded: 0,
          gemsAdded: 0,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: 'shop.adTrack',
        };
      case 'ad_daily_unlock':
        return {
          ok: true,
          sku,
          source: 'rewarded_ad_sim',
          coinsAdded: 0,
          gemsAdded: 0,
          livesAdded: 0,
          boostersAdded: {},
          messageKey: 'daily.unlockedMsg',
        };
    }
  }

  async watchAd(placement: AdPlacementSku): Promise<PurchaseResult> {
    return this.purchase(placement);
  }

  /**
   * Safe stub for future native StoreKit / Google Play Billing restorePurchases flow.
   */
  async restorePurchases(): Promise<boolean> {
    return false;
  }

  getRemainingDailyAdCoins(_todayKey: string): number {
    // Simulation stub: real daily counter persists alongside native ad SDK callback.
    return AD_COINS_DAILY_LIMIT;
  }
}

export const defaultEconomyService = new EconomyService();
