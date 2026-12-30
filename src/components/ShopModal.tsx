import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine';
import type {
  CoinShopItemId,
  EconomyState,
  ShopAdTrackStep,
  SpecialBundleId,
} from '../core/EconomyStore';
import type { PurchaseResult, ShopSku } from '../core/EconomyHook';
import type { ThemeDefinition, ThemeId } from '../core/ThemeConfig';
import type {
  BlockSkinId,
  ClearEffectId,
  ProfileFrameId,
} from '../core/CosmeticRegistry';
import { useI18n } from '../i18n';
import { ShopThemesTab } from './shop/ShopThemesTab';
import { ShopCosmeticsTab } from './shop/ShopCosmeticsTab';
import { ShopBoostersTab } from './shop/ShopBoostersTab';
import { ShopPacksTab } from './shop/ShopPacksTab';
import { CoinIcon, GemIcon } from './art/UiIllustrationKit';

export type ShopTab = 'themes' | 'cosmetics' | 'boosters' | 'packs';

export interface ShopFeedback {
  text: string;
  tone: 'success' | 'warn';
}

interface ShopModalProps {
  economy: EconomyState;
  theme: ThemeDefinition;
  todayKey: string;
  initialTab?: ShopTab;
  adTrackClaimedStep: number;
  onAdvanceAdTrack: () => Promise<ShopAdTrackStep | null>;
  onBuyCoinItem: (itemId: CoinShopItemId, payWith?: 'coins' | 'gems') => boolean;
  onBuySpecialBundle: (bundleId: SpecialBundleId) => boolean;
  onPurchaseSku: (sku: ShopSku) => Promise<PurchaseResult>;
  onRestorePurchases: () => Promise<boolean>;
  onBuyOrSelectTheme: (themeId: ThemeId) => boolean;
  onBuyOrSelectSkin: (skinId: BlockSkinId) => boolean;
  onBuyOrSelectEffect: (effectId: ClearEffectId) => boolean;
  onBuyOrSelectFrame: (frameId: ProfileFrameId) => boolean;
  onOpenRedeemKey: () => void;
  onClose: () => void;
}

const TABS: ReadonlyArray<{ id: ShopTab; key: string }> = [
  { id: 'themes', key: 'shop.tabThemes' },
  { id: 'cosmetics', key: 'shop.tabCosmetics' },
  { id: 'boosters', key: 'shop.tabBoosters' },
  { id: 'packs', key: 'shop.tabPacks' },
];

export function ShopModal({
  economy,
  theme,
  todayKey,
  initialTab = 'themes',
  adTrackClaimedStep,
  onAdvanceAdTrack,
  onBuyCoinItem,
  onBuySpecialBundle,
  onPurchaseSku,
  onRestorePurchases,
  onBuyOrSelectTheme,
  onBuyOrSelectSkin,
  onBuyOrSelectEffect,
  onBuyOrSelectFrame,
  onOpenRedeemKey,
  onClose,
}: ShopModalProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [feedback, setFeedback] = useState<ShopFeedback | null>(null);
  const [shakingId, setShakingId] = useState<string | null>(null);
  const purchaseLockRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const showToast = useCallback((text: string, tone: 'success' | 'warn' = 'success') => {
    setFeedback({ text, tone });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  const notifySuccess = useCallback(
    (msg: string, playBuySound = true) => {
      if (playBuySound) soundEngine.playShopBuy();
      else soundEngine.playUiClick();
      showToast(msg, 'success');
    },
    [showToast]
  );

  const triggerShake = useCallback(
    (id: string, warnMsg: string) => {
      soundEngine.playLockedShake();
      setShakingId(id);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => {
        setShakingId(null);
        shakeTimerRef.current = null;
      }, 340);
      showToast(warnMsg, 'warn');
    },
    [showToast]
  );

  const runLockedPurchase = useCallback((action: () => void | Promise<void>) => {
    if (purchaseLockRef.current) return;
    purchaseLockRef.current = true;
    try {
      const res = action();
      if (res && typeof (res as Promise<void>).finally === 'function') {
        void (res as Promise<void>).finally(() => {
          window.setTimeout(() => {
            purchaseLockRef.current = false;
          }, 260);
        });
      } else {
        window.setTimeout(() => {
          purchaseLockRef.current = false;
        }, 260);
      }
    } catch {
      purchaseLockRef.current = false;
    }
  }, []);

  const canAfford = useCallback(
    (price: number, currency: 'coins' | 'gems') =>
      currency === 'gems' ? economy.gems >= price : economy.coins >= price,
    [economy.coins, economy.gems]
  );

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
        zIndex: 120,
      }}
    >
      <div
        className="modal-card"
        data-testid="shop-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 386,
          height: '88dvh',
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          padding: 13,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.34)`,
          display: 'flex',
          flexDirection: 'column',
          gap: 9,
          overflow: 'hidden',
        }}
      >
        {/* Sticky Top Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
            gap: 8,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h2 style={{ fontSize: 18, fontWeight: 900, color: theme.text.primary, lineHeight: 1.1 }}>
              {t('shop.title')}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 3 }}>
              <span
                data-testid="shop-coin-balance"
                style={{ fontSize: 12, fontWeight: 900, color: theme.mechanics.coinGold, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <CoinIcon size={14} /> {economy.coins}
              </span>
              <span
                data-testid="shop-gem-balance"
                style={{ fontSize: 12, fontWeight: 900, color: '#0EA5B7', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <GemIcon size={14} /> {economy.gems}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="tactile-btn"
            data-testid="shop-close-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              fontSize: 18,
              fontWeight: 800,
              color: theme.text.primary,
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        {/* Sticky 4 Clean Tabs */}
        <div
          data-testid="shop-tabs"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 4,
            backgroundColor: theme.surface.button,
            padding: 3,
            borderRadius: 12,
            flexShrink: 0,
          }}
        >
          {TABS.map((tb) => {
            const active = tab === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                data-testid={`shop-tab-${tb.id}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setTab(tb.id);
                }}
                style={{
                  height: 34,
                  borderRadius: 9,
                  backgroundColor: active ? theme.shell.cardBg : 'transparent',
                  border: active ? `1px solid ${theme.shell.cardBorder}` : '1px solid transparent',
                  color: active ? theme.text.primary : theme.text.secondary,
                  fontSize: 10,
                  fontWeight: active ? 900 : 700,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  paddingInline: 3,
                }}
              >
                {t(tb.key)}
              </button>
            );
          })}
        </div>

        {/* Feedback Toast */}
        {feedback && (
          <div
            data-testid="shop-feedback-toast"
            style={{
              padding: '7px 10px',
              borderRadius: 10,
              backgroundColor:
                feedback.tone === 'warn'
                  ? theme.isDark
                    ? 'rgba(239,68,68,0.22)'
                    : '#FEECEC'
                  : theme.isDark
                    ? 'rgba(16,185,129,0.22)'
                    : '#E5F7EF',
              border: `1.5px solid ${feedback.tone === 'warn' ? theme.text.danger : theme.mechanics.ledActive}`,
              color: feedback.tone === 'warn' ? theme.text.danger : theme.text.success,
              fontSize: 11.5,
              fontWeight: 800,
              textAlign: 'center',
              flexShrink: 0,
            }}
          >
            {feedback.text}
          </div>
        )}

        {/* Scrollable Tab Body */}
        <div
          className="level-grid-scroll"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            paddingRight: 2,
            paddingBottom: 14,
          }}
        >
          {tab === 'themes' && (
            <ShopThemesTab
              economy={economy}
              theme={theme}
              canAfford={canAfford}
              shakingId={shakingId}
              runLockedPurchase={runLockedPurchase}
              onBuyOrSelectTheme={onBuyOrSelectTheme}
              notifySuccess={notifySuccess}
              triggerShake={triggerShake}
            />
          )}
          {tab === 'cosmetics' && (
            <ShopCosmeticsTab
              economy={economy}
              theme={theme}
              canAfford={canAfford}
              shakingId={shakingId}
              runLockedPurchase={runLockedPurchase}
              onBuyOrSelectSkin={onBuyOrSelectSkin}
              onBuyOrSelectEffect={onBuyOrSelectEffect}
              onBuyOrSelectFrame={onBuyOrSelectFrame}
              notifySuccess={notifySuccess}
              triggerShake={triggerShake}
            />
          )}
          {tab === 'boosters' && (
            <ShopBoostersTab
              economy={economy}
              theme={theme}
              shakingId={shakingId}
              runLockedPurchase={runLockedPurchase}
              onBuyCoinItem={onBuyCoinItem}
              notifySuccess={notifySuccess}
              triggerShake={triggerShake}
            />
          )}
          {tab === 'packs' && (
            <ShopPacksTab
              economy={economy}
              theme={theme}
              todayKey={todayKey}
              adTrackClaimedStep={adTrackClaimedStep}
              shakingId={shakingId}
              runLockedPurchase={runLockedPurchase}
              onAdvanceAdTrack={onAdvanceAdTrack}
              onBuySpecialBundle={onBuySpecialBundle}
              onPurchaseSku={onPurchaseSku}
              onRestorePurchases={onRestorePurchases}
              onOpenRedeemKey={onOpenRedeemKey}
              notifySuccess={notifySuccess}
              triggerShake={triggerShake}
            />
          )}
        </div>
      </div>
    </div>
  );
}
