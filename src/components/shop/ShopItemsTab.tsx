import { useState } from 'react';
import {
  COIN_SHOP_ITEMS,
  MAX_LIVES,
  SHOP_AD_TRACK_STEPS,
  type CoinShopItemId,
  type EconomyState,
  type ShopAdTrackStep,
} from '../../core/EconomyStore';
import {
  GEM_PACK_CATALOG,
  IAP_SHOP_CATALOG,
  type ShopSku,
} from '../../core/EconomyHook';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { useI18n } from '../../i18n';

interface ShopItemsTabProps {
  economy: EconomyState;
  theme: ThemeDefinition;
  adTrackClaimedStep: number;
  onAdvanceAdTrack: () => Promise<ShopAdTrackStep | null>;
  onBuyCoinItem: (itemId: CoinShopItemId) => boolean;
  onPurchaseSku: (sku: ShopSku) => Promise<void>;
  onOpenRedeemKey: () => void;
  showToast: (msg: string) => void;
}

export function ShopItemsTab({
  economy,
  theme,
  adTrackClaimedStep,
  onAdvanceAdTrack,
  onBuyCoinItem,
  onPurchaseSku,
  onOpenRedeemKey,
  showToast,
}: ShopItemsTabProps) {
  const { t } = useI18n();
  const [busySku, setBusySku] = useState<string | null>(null);
  const [busyTrack, setBusyTrack] = useState(false);

  return (
    <>
      <button
        type="button"
        className="tactile-btn"
        data-testid="shop-redeem-key-btn"
        onClick={onOpenRedeemKey}
        style={{
          width: '100%',
          height: 38,
          borderRadius: 12,
          background: theme.isDark
            ? 'linear-gradient(135deg, rgba(14,165,183,0.24), rgba(245,166,35,0.2))'
            : 'linear-gradient(135deg, #E6FAFD, #FFF8E1)',
          border: '1.5px solid #0EA5B7',
          color: theme.text.primary,
          fontSize: 12,
          fontWeight: 900,
          flexShrink: 0,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        🎁 {t('redeem.openBtn')}
      </button>

      {/* 5-Step Daily Ad Track */}
      <section
        data-testid="shop-ad-track"
        style={{
          padding: 11,
          borderRadius: 15,
          background: theme.isDark
            ? 'linear-gradient(135deg, rgba(16,185,129,0.16), rgba(14,165,183,0.14))'
            : 'linear-gradient(135deg, #E5F7EF, #E6FAFD)',
          border: `1.5px solid ${theme.mechanics.ledActive}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 11.5, fontWeight: 900, color: theme.text.primary }}>
            {t('shop.adTrack')}
          </span>
          <span data-testid="shop-ad-track-progress" style={{ fontSize: 11, fontWeight: 900, color: theme.text.success }}>
            {adTrackClaimedStep} / {SHOP_AD_TRACK_STEPS.length}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
          {SHOP_AD_TRACK_STEPS.map((st, idx) => {
            const claimed = idx < adTrackClaimedStep;
            const isNext = idx === adTrackClaimedStep;
            return (
              <div
                key={st.step}
                style={{
                  padding: '5px 2px',
                  borderRadius: 8,
                  textAlign: 'center',
                  backgroundColor: claimed ? theme.mechanics.ledActive : isNext ? theme.shell.cardBg : theme.surface.button,
                  border: isNext ? `2px solid ${theme.text.accent}` : `1px solid ${theme.surface.panelBorder}`,
                  color: claimed ? '#FFFFFF' : theme.text.primary,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                }}
              >
                <span style={{ fontSize: 8.5, fontWeight: 800 }}>{claimed ? '✓' : `#${st.step}`}</span>
                <span style={{ fontSize: 9, fontWeight: 900 }}>{st.shortLabel}</span>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          className="tactile-btn"
          data-testid="shop-ad-track-btn"
          disabled={busyTrack || adTrackClaimedStep >= SHOP_AD_TRACK_STEPS.length}
          onClick={async () => {
            setBusyTrack(true);
            const res = await onAdvanceAdTrack();
            setBusyTrack(false);
            if (res) showToast(t('shop.stepToast', { step: res.step, label: res.label }));
          }}
          style={{
            width: '100%',
            height: 36,
            borderRadius: 10,
            background: adTrackClaimedStep >= SHOP_AD_TRACK_STEPS.length ? theme.surface.buttonDisabled : theme.mechanics.ledActive,
            color: adTrackClaimedStep >= SHOP_AD_TRACK_STEPS.length ? theme.text.muted : '#FFFFFF',
            fontSize: 11.5,
            fontWeight: 900,
          }}
        >
          {adTrackClaimedStep >= SHOP_AD_TRACK_STEPS.length
            ? t('shop.adDone')
            : t('shop.adBtn', { label: SHOP_AD_TRACK_STEPS[adTrackClaimedStep].shortLabel })}
        </button>
      </section>

      {/* Gem Packs */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <h3 style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: '0.07em', color: theme.text.secondary, textTransform: 'uppercase' }}>
          {t('shop.gemPacks')}
        </h3>
        {GEM_PACK_CATALOG.map((pkg) => (
          <div
            key={pkg.sku}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '9px 11px',
              borderRadius: 13,
              backgroundColor: theme.shell.cardTop,
              border: `1.5px solid ${pkg.badge ? '#0EA5B7' : theme.surface.panelBorder}`,
              position: 'relative',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary }}>{t(`shop.sku.${pkg.sku}`)}</span>
                {pkg.badge && (
                  <span style={{ fontSize: 8.5, fontWeight: 900, padding: '2px 5px', borderRadius: 5, backgroundColor: '#0EA5B7', color: '#FFFFFF', whiteSpace: 'nowrap' }}>
                    {pkg.sku === 'gems_pouch' ? t('shop.popular') : t('shop.bestValue')}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t(`shop.sku.${pkg.sku}.sub`)}</div>
            </div>
            <button
              type="button"
              className="tactile-btn"
              data-testid={`shop-sku-${pkg.sku}`}
              disabled={busySku === pkg.sku}
              onClick={async () => {
                setBusySku(pkg.sku);
                await onPurchaseSku(pkg.sku);
                setBusySku(null);
                showToast(t('shop.added', { name: t(`shop.sku.${pkg.sku}`) }));
              }}
              style={{
                height: 34,
                paddingInline: 11,
                borderRadius: 10,
                background: 'linear-gradient(180deg, #22D3EE, #0891B2)',
                color: '#FFFFFF',
                fontSize: 11.5,
                fontWeight: 900,
                whiteSpace: 'nowrap',
              }}
            >
              {pkg.priceLabel}
            </button>
          </div>
        ))}
      </section>

      {/* Mega Packs */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <h3 style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: '0.07em', color: theme.text.secondary, textTransform: 'uppercase' }}>
          {t('shop.megaPacks')}
        </h3>
        {IAP_SHOP_CATALOG.map((pkg) => (
          <div
            key={pkg.sku}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '9px 11px',
              borderRadius: 13,
              backgroundColor: pkg.isAd ? (theme.isDark ? 'rgba(16,185,129,0.16)' : '#E5F7EF') : theme.shell.cardTop,
              border: `1.5px solid ${pkg.isAd ? theme.mechanics.ledActive : theme.shell.primaryCtaStart}`,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary }}>{t(`shop.sku.${pkg.sku}`)}</div>
              <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t(`shop.sku.${pkg.sku}.sub`)}</div>
            </div>
            <button
              type="button"
              className="tactile-btn"
              data-testid={`shop-sku-${pkg.sku}`}
              disabled={busySku === pkg.sku}
              onClick={async () => {
                setBusySku(pkg.sku);
                await onPurchaseSku(pkg.sku);
                setBusySku(null);
                showToast(t('shop.added', { name: t(`shop.sku.${pkg.sku}`) }));
              }}
              style={{
                height: 34,
                paddingInline: 10,
                borderRadius: 10,
                background: pkg.isAd ? theme.mechanics.ledActive : `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
                color: pkg.isAd ? '#FFFFFF' : theme.shell.primaryCtaText,
                fontSize: 11,
                fontWeight: 900,
                whiteSpace: 'nowrap',
              }}
            >
              {pkg.isAd
                ? t('shop.sku.ad_coins.btn')
                : pkg.priceLabel.replace('(Test)', `(${t('common.test')})`)}
            </button>
          </div>
        ))}
      </section>

      {/* Coin Booster Refills */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <h3 style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: '0.07em', color: theme.text.secondary, textTransform: 'uppercase' }}>
          {t('shop.coinRefills')}
        </h3>
        {COIN_SHOP_ITEMS.map((item) => {
          const isFullLives = Boolean(item.isLivesRefill && economy.lives >= MAX_LIVES);
          const afford = economy.coins >= item.priceCoins && !isFullLives;
          return (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 11px',
                borderRadius: 12,
                backgroundColor: theme.shell.cardTop,
                border: `1px solid ${theme.surface.panelBorder}`,
              }}
            >
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: theme.text.primary }}>{t(`shop.item.${item.id}`)}</div>
                <div style={{ fontSize: 10, color: theme.text.secondary }}>{t(`shop.item.${item.id}.sub`)}</div>
              </div>
              <button
                type="button"
                className="tactile-btn"
                data-testid={`shop-buy-${item.id}`}
                disabled={!afford}
                onClick={() => {
                  const ok = onBuyCoinItem(item.id);
                  showToast(ok ? t('shop.added', { name: t(`shop.item.${item.id}`) }) : isFullLives ? t('shop.livesFullMsg') : t('common.lowCoins'));
                }}
                style={{
                  height: 32,
                  paddingInline: 10,
                  borderRadius: 10,
                  background: afford ? `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})` : theme.surface.buttonDisabled,
                  color: afford ? '#23262B' : theme.text.muted,
                  fontSize: 11.5,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                }}
              >
                {isFullLives ? t('common.full') : `${item.priceCoins} ●`}
              </button>
            </div>
          );
        })}
      </section>
    </>
  );
}
