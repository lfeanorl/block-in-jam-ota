import { Capacitor } from '@capacitor/core';
import { doc, getDoc } from 'firebase/firestore';
import type { ShopSku } from '../core/EconomyHook';
import { ensureAnonymousAuth, getFirebaseDb } from './firebaseService';

export interface StoreOfferingsResult {
  status: 'ready' | 'offline';
  priceBySku: Partial<Record<ShopSku, string>>;
}

export interface StorePurchaseOutcome {
  ok: boolean;
  source: 'revenuecat_native' | 'iap_sim' | 'iap_unavailable';
  cancelled?: boolean;
  error?: string;
}

function isMockIapAllowed(): boolean {
  const env = (import.meta as { env?: Record<string, unknown> }).env;
  if (!env) return false;
  return (
    Boolean(env.DEV) &&
    String(env.VITE_ALLOW_MOCK_IAP ?? '').trim().toLowerCase() === 'true'
  );
}

export interface RestorePurchasesOutcome {
  ok: boolean;
  restoredNoAds: boolean;
  restoredSkus: string[];
  error?: string;
}

interface RcPackage {
  identifier?: string;
  product?: {
    identifier?: string;
    priceString?: string;
  };
}

interface RcCustomerInfo {
  entitlements?: {
    active?: Record<string, { productIdentifier?: string } | undefined>;
  };
  activeSubscriptions?: string[];
  allPurchasedProductIdentifiers?: string[];
}

interface NativePurchasesPlugin {
  configure?: (options: { apiKey: string }) => Promise<void>;
  getOfferings?: () => Promise<{ current?: { availablePackages?: RcPackage[] } | null }>;
  purchasePackage?: (options: { aPackage: RcPackage }) => Promise<{ customerInfo?: RcCustomerInfo }>;
  restorePurchases?: () => Promise<{ customerInfo?: RcCustomerInfo }>;
}

let rcConfigured = false;
let cachedPackages = new Map<string, RcPackage>();

function getNativePurchases(): NativePurchasesPlugin | null {
  const plugins = (Capacitor as unknown as { Plugins?: Record<string, unknown> }).Plugins;
  const raw = plugins?.Purchases;
  if (!raw || typeof raw !== 'object') return null;
  return raw as NativePurchasesPlugin;
}

function getRevenueCatApiKey(): string {
  const platform = Capacitor.getPlatform();
  if (platform === 'ios') {
    return String(import.meta.env.VITE_REVENUECAT_IOS_API_KEY ?? '').trim();
  }
  return String(import.meta.env.VITE_REVENUECAT_ANDROID_API_KEY ?? '').trim();
}

async function ensureRevenueCatConfigured(): Promise<NativePurchasesPlugin | null> {
  if (Capacitor.getPlatform() === 'web') return null;
  const plugin = getNativePurchases();
  const apiKey = getRevenueCatApiKey();
  if (!plugin || !apiKey || typeof plugin.configure !== 'function') return null;
  if (!rcConfigured) {
    try {
      await plugin.configure({ apiKey });
      rcConfigured = true;
    } catch {
      return null;
    }
  }
  return plugin;
}

/**
 * Loads localized dynamic store prices (`priceString`) via RevenueCat.
 * Falls back cleanly to `{ status: 'offline', priceBySku: {} }` on Web or offline native.
 */
export async function loadStoreOfferings(): Promise<StoreOfferingsResult> {
  const plugin = await ensureRevenueCatConfigured();
  if (!plugin || typeof plugin.getOfferings !== 'function') {
    return { status: 'offline', priceBySku: {} };
  }
  try {
    const res = await plugin.getOfferings();
    const pkgs = res?.current?.availablePackages ?? [];
    const priceBySku: Partial<Record<ShopSku, string>> = {};
    const nextCache = new Map<string, RcPackage>();

    for (const pkg of pkgs) {
      const prodId = pkg.product?.identifier?.trim();
      const price = pkg.product?.priceString?.trim();
      if (prodId) {
        nextCache.set(prodId, pkg);
        if (price) {
          priceBySku[prodId as ShopSku] = price;
        }
      }
    }
    cachedPackages = nextCache;
    return {
      status: Object.keys(priceBySku).length > 0 ? 'ready' : 'offline',
      priceBySku,
    };
  } catch {
    return { status: 'offline', priceBySku: {} };
  }
}

export async function purchaseStoreSku(sku: ShopSku): Promise<StorePurchaseOutcome> {
  const plugin = await ensureRevenueCatConfigured();
  if (plugin && typeof plugin.purchasePackage === 'function') {
    try {
      let pkg = cachedPackages.get(sku);
      if (!pkg) {
        await loadStoreOfferings();
        pkg = cachedPackages.get(sku);
      }
      if (!pkg) {
        return { ok: false, source: 'revenuecat_native', error: 'sku_not_available' };
      }
      await plugin.purchasePackage({ aPackage: pkg });
      return { ok: true, source: 'revenuecat_native' };
    } catch (err) {
      const cancelled =
        err && typeof err === 'object' && 'userCancelled' in err && Boolean((err as { userCancelled?: unknown }).userCancelled);
      if (cancelled) {
        return { ok: false, source: 'revenuecat_native', cancelled: true };
      }
      return { ok: false, source: 'revenuecat_native', error: 'purchase_failed' };
    }
  }

  // Explicitly block free-grant IAP simulation unless dev opt-in is enabled.
  if (isMockIapAllowed()) {
    return { ok: true, source: 'iap_sim' };
  }
  return { ok: false, source: 'iap_unavailable', error: 'store_coming_soon' };
}

/**
 * Restores non-consumable purchases (Google Play Billing + Apple StoreKit via RevenueCat),
 * with a secondary read from server-verified Firestore `entitlements/{uid}`.
 */
export async function restoreStorePurchases(): Promise<RestorePurchasesOutcome> {
  const restored = new Set<string>();
  let hadError = false;

  const plugin = await ensureRevenueCatConfigured();
  if (plugin && typeof plugin.restorePurchases === 'function') {
    try {
      const res = await plugin.restorePurchases();
      const info = res?.customerInfo;
      const activeEnts = info?.entitlements?.active ?? {};
      for (const [key, val] of Object.entries(activeEnts)) {
        if (val) restored.add(key);
        if (val?.productIdentifier) restored.add(val.productIdentifier);
      }
      for (const id of info?.allPurchasedProductIdentifiers ?? []) {
        if (id) restored.add(id);
      }
    } catch {
      hadError = true;
    }
  }

  const db = getFirebaseDb();
  if (db) {
    try {
      const user = await ensureAnonymousAuth();
      if (user) {
        const snap = await getDoc(doc(db, 'entitlements', user.uid));
        if (snap.exists()) {
          const skus = snap.data()?.grantedSkus;
          if (Array.isArray(skus)) {
            for (const s of skus) {
              if (typeof s === 'string' && s.trim()) restored.add(s.trim());
            }
          }
        }
      }
    } catch {
      if (!plugin) hadError = true;
    }
  }

  const list = Array.from(restored);
  const restoredNoAds = list.includes('no_ads') || list.includes('remove_ads');
  if (hadError && list.length === 0) {
    return { ok: false, restoredNoAds: false, restoredSkus: [], error: 'restore_failed' };
  }
  return { ok: true, restoredNoAds, restoredSkus: list };
}
