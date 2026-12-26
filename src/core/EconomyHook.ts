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
  | 'ad_track';

export interface PurchaseResult {
  ok: boolean;
  sku: ShopSku;
  source: 'iap_sim' | 'rewarded_ad_sim';
  coinsAdded: number;
  gemsAdded: number;
  livesAdded: number;
  boostersAdded: Partial<Record<BoosterType, number>>;
  message: string;
}

export interface ShopSkuCatalogItem {
  sku: ShopSku;
  title: string;
  subtitle: string;
  priceLabel: string;
  badge?: string;
  isGemPack?: boolean;
  isAd: boolean;
}

export const GEM_PACK_CATALOG: ReadonlyArray<ShopSkuCatalogItem> = [
  {
    sku: 'gems_handful',
    title: 'Avuç Elmas',
    subtitle: '80 💎 anında kasada',
    priceLabel: '₺39,99',
    isGemPack: true,
    isAd: false,
  },
  {
    sku: 'gems_pouch',
    title: 'Elmas Kesesi',
    subtitle: '250 💎 (+%20 Bonus)',
    priceLabel: '₺99,99',
    badge: 'En Popüler',
    isGemPack: true,
    isAd: false,
  },
  {
    sku: 'gems_vault',
    title: 'Elmas Kasası',
    subtitle: '700 💎 + Her Booster ×3',
    priceLabel: '₺249,99',
    badge: 'En İyi Değer',
    isGemPack: true,
    isAd: false,
  },
];

export const IAP_SHOP_CATALOG: ReadonlyArray<ShopSkuCatalogItem> = [
  {
    sku: 'starter_pack',
    title: 'Başlangıç Paketi',
    subtitle: '500 ● + 100 💎 + Her Booster ×2',
    priceLabel: '₺49,99 (Test)',
    isAd: false,
  },
  {
    sku: 'gold_vault',
    title: 'Altın Kasası',
    subtitle: '1500 ● anında kasada',
    priceLabel: '₺89,99 (Test)',
    isAd: false,
  },
  {
    sku: 'ad_coins',
    title: 'Ücretsiz Altın',
    subtitle: 'Kısa reklam izle: +75 Altın',
    priceLabel: 'İzle +75',
    isAd: true,
  },
];

export interface EconomyProvider {
  purchase(sku: ShopSku): Promise<PurchaseResult>;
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
          message: 'Avuç Elmas eklendi! (+80 💎)',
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
          message: 'Elmas Kesesi eklendi! (+250 💎)',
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
          message: 'Elmas Kasası açıldı! (+700 💎 & Booster ×3)',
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
          message: 'Başlangıç Paketi eklendi! (+500 ● +100 💎)',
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
          message: 'Altın Kasası açıldı! (+1500 ●)',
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
          message: 'Reklam ödülü eklendi! (+75 ●)',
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
          message: '+1 Can eklendi!',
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
          message: 'Reklamla devam hakkı onaylandı!',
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
          message: 'Reklamla çark çevirme hakkı onaylandı!',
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
          message: 'Reklam izlendi, kademe ödülü açıldı!',
        };
    }
  }

  async watchAd(placement: 'ad_coins' | 'ad_life' | 'ad_continue' | 'ad_spin' | 'ad_track'): Promise<PurchaseResult> {
    return this.purchase(placement);
  }
}

export const defaultEconomyService = new EconomyService();
