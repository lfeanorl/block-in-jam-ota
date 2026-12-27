import { useState } from 'react';
import type {
  CoinShopItemId,
  EconomyState,
  ShopAdTrackStep,
} from '../core/EconomyStore';
import type { ShopSku } from '../core/EconomyHook';
import type { ThemeDefinition, ThemeId } from '../core/ThemeConfig';
import type {
  BlockSkinId,
  ClearEffectId,
  ProfileFrameId,
} from '../core/CosmeticRegistry';
import { useI18n } from '../i18n';
import { ShopItemsTab } from './shop/ShopItemsTab';
import { ShopThemesTab } from './shop/ShopThemesTab';
import {
  ShopEffectsTab,
  ShopFramesTab,
  ShopSkinsTab,
} from './shop/ShopCosmeticsTab';

type ShopTab = 'items' | 'themes' | 'skins' | 'effects' | 'frames';

interface ShopModalProps {
  economy: EconomyState;
  theme: ThemeDefinition;
  adTrackClaimedStep: number;
  onAdvanceAdTrack: () => Promise<ShopAdTrackStep | null>;
  onBuyCoinItem: (itemId: CoinShopItemId) => boolean;
  onPurchaseSku: (sku: ShopSku) => Promise<void>;
  onBuyOrSelectTheme: (themeId: ThemeId, price: number, currency: 'coins' | 'gems') => boolean;
  onBuyOrSelectSkin: (skinId: BlockSkinId, price: number, currency: 'coins' | 'gems') => boolean;
  onBuyOrSelectEffect: (effectId: ClearEffectId, price: number, currency: 'coins' | 'gems') => boolean;
  onBuyOrSelectFrame: (frameId: ProfileFrameId, price: number, currency: 'coins' | 'gems') => boolean;
  onOpenRedeemKey: () => void;
  onClose: () => void;
}

const TABS: ReadonlyArray<{ id: ShopTab; key: string }> = [
  { id: 'items', key: 'shop.tabItems' },
  { id: 'themes', key: 'shop.tabThemes' },
  { id: 'skins', key: 'shop.tabSkins' },
  { id: 'effects', key: 'shop.tabEffects' },
  { id: 'frames', key: 'shop.tabFrames' },
];

export function ShopModal({
  economy,
  theme,
  adTrackClaimedStep,
  onAdvanceAdTrack,
  onBuyCoinItem,
  onPurchaseSku,
  onBuyOrSelectTheme,
  onBuyOrSelectSkin,
  onBuyOrSelectEffect,
  onBuyOrSelectFrame,
  onOpenRedeemKey,
  onClose,
}: ShopModalProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<ShopTab>('items');
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 2200);
  };

  const canAfford = (price: number, currency: 'coins' | 'gems') =>
    currency === 'gems' ? economy.gems >= price : economy.coins >= price;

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
        padding: 12,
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
          maxWidth: 382,
          height: '86dvh',
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          padding: 14,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.34)`,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <h2 style={{ fontSize: 18.5, fontWeight: 900, color: theme.text.primary }}>
              {t('shop.title')}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 2 }}>
              <span
                data-testid="shop-coin-balance"
                style={{ fontSize: 12, fontWeight: 900, color: theme.mechanics.coinGold }}
              >
                ● {economy.coins}
              </span>
              <span
                data-testid="shop-gem-balance"
                style={{ fontSize: 12, fontWeight: 900, color: '#0EA5B7' }}
              >
                💎 {economy.gems}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid="shop-close-btn"
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              fontSize: 18,
              fontWeight: 800,
              color: theme.text.primary,
            }}
          >
            ×
          </button>
        </div>

        {/* 5 Compact Pill Tabs */}
        <div
          data-testid="shop-tabs"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 3,
            backgroundColor: theme.surface.button,
            padding: 3,
            borderRadius: 11,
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
                onClick={() => setTab(tb.id)}
                style={{
                  height: 31,
                  borderRadius: 8,
                  backgroundColor: active ? theme.shell.cardBg : 'transparent',
                  color: active ? theme.text.primary : theme.text.secondary,
                  fontSize: 9.8,
                  fontWeight: active ? 900 : 700,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  paddingInline: 2,
                }}
              >
                {t(tb.key)}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            style={{
              padding: '7px 10px',
              borderRadius: 10,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.22)' : '#E5F7EF',
              border: `1.5px solid ${theme.mechanics.ledActive}`,
              color: theme.text.success,
              fontSize: 11.5,
              fontWeight: 800,
              textAlign: 'center',
              flexShrink: 0,
            }}
          >
            {feedback}
          </div>
        )}

        {/* Scrollable Tab Body */}
        <div
          className="level-grid-scroll"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            paddingRight: 2,
          }}
        >
          {tab === 'items' && (
            <ShopItemsTab
              economy={economy}
              theme={theme}
              adTrackClaimedStep={adTrackClaimedStep}
              onAdvanceAdTrack={onAdvanceAdTrack}
              onBuyCoinItem={onBuyCoinItem}
              onPurchaseSku={onPurchaseSku}
              onOpenRedeemKey={onOpenRedeemKey}
              showToast={showToast}
            />
          )}
          {tab === 'themes' && (
            <ShopThemesTab
              economy={economy}
              theme={theme}
              canAfford={canAfford}
              onBuyOrSelectTheme={onBuyOrSelectTheme}
              showToast={showToast}
            />
          )}
          {tab === 'skins' && (
            <ShopSkinsTab
              economy={economy}
              theme={theme}
              canAfford={canAfford}
              onBuyOrSelectSkin={onBuyOrSelectSkin}
              showToast={showToast}
            />
          )}
          {tab === 'effects' && (
            <ShopEffectsTab
              economy={economy}
              theme={theme}
              canAfford={canAfford}
              onBuyOrSelectEffect={onBuyOrSelectEffect}
              showToast={showToast}
            />
          )}
          {tab === 'frames' && (
            <ShopFramesTab
              economy={economy}
              theme={theme}
              canAfford={canAfford}
              onBuyOrSelectFrame={onBuyOrSelectFrame}
              showToast={showToast}
            />
          )}
        </div>
      </div>
    </div>
  );
}
