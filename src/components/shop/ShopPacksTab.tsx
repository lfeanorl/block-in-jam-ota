import { useState } from 'react';
import {
  SHOP_AD_TRACK_STEPS,
  SPECIAL_SHOP_BUNDLES,
  type EconomyState,
  type ShopAdTrackStep,
  type SpecialBundleId,
} from '../../core/EconomyStore';
import {
  GEM_PACK_CATALOG,
  IAP_SHOP_CATALOG,
  formatSkuPrice,
  type PurchaseResult,
  type ShopSku,
} from '../../core/EconomyHook';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { useI18n } from '../../i18n';
import {
  CoinIcon,
  GemIcon,
  GemPackArt,
  GiftKeyIcon,
  TreasurePackArt,
} from '../art/UiIllustrationKit';

interface ShopPacksTabProps {
  economy: EconomyState;
  theme: ThemeDefinition;
  adTrackClaimedStep: number;
  shakingId: string | null;
  runLockedPurchase: (action: () => void | Promise<void>) => void;
  onAdvanceAdTrack: () => Promise<ShopAdTrackStep | null>;
  onBuySpecialBundle: (bundleId: SpecialBundleId) => boolean;
  onPurchaseSku: (sku: ShopSku) => Promise<PurchaseResult>;
  onOpenRedeemKey: () => void;
  notifySuccess: (msg: string, playBuySound?: boolean) => void;
  triggerShake: (id: string, warnMsg: string) => void;
}

export function ShopPacksTab({
  economy,
  theme,
  adTrackClaimedStep,
  shakingId,
  runLockedPurchase,
  onAdvanceAdTrack,
  onBuySpecialBundle,
  onPurchaseSku,
  onOpenRedeemKey,
  notifySuccess,
  triggerShake,
}: ShopPacksTabProps) {
  const { t } = useI18n();
  const [busySku, setBusySku] = useState<string | null>(null);
  const [busyTrack, setBusyTrack] = useState(false);

  return (
    <>
      {/* Special Discounted Bundles */}
      <h3
        style={{
          fontSize: 10.2,
          fontWeight: 900,
          letterSpacing: '0.07em',
          color: theme.text.accent,
          textTransform: 'uppercase',
        }}
      >
        {t('shop.featuredBundles')}
      </h3>

      {SPECIAL_SHOP_BUNDLES.map((bundle) => {
        const isGems = bundle.currency === 'gems';
        const afford = isGems ? economy.gems >= bundle.price : economy.coins >= bundle.price;
        const themeAlreadyOwned = Boolean(bundle.themeId && economy.ownedThemes.includes(bundle.themeId));
        const shakeKey = `bundle-${bundle.id}`;

        return (
          <div
            key={bundle.id}
            data-testid={`shop-bundle-${bundle.id}`}
            style={{
              padding: 11,
              borderRadius: 16,
              background: theme.isDark
                ? `linear-gradient(135deg, ${bundle.accentHex}24, ${theme.shell.cardTop})`
                : `linear-gradient(135deg, ${bundle.accentHex}16, #FFFFFF)`,
              border: `1.5px solid ${bundle.accentHex}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                <TreasurePackArt bundleId={bundle.id} accent={bundle.accentHex} size={46} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13.2, fontWeight: 900, color: theme.text.primary }}>
                      {t(`shop.bundle.${bundle.id}`)}
                    </span>
                    <span
                      style={{
                        fontSize: 8.5,
                        fontWeight: 900,
                        padding: '1.5px 5px',
                        borderRadius: 5,
                        backgroundColor: bundle.accentHex,
                        color: '#FFFFFF',
                      }}
                    >
                      {bundle.discountBadge}
                    </span>
                  </div>
                  <div style={{ fontSize: 10.2, color: theme.text.secondary, marginTop: 1 }}>
                    {t(`shop.bundle.${bundle.id}.sub`)}
                    {themeAlreadyOwned && bundle.themeOwnedFallbackCoins
                      ? ` (+${bundle.themeOwnedFallbackCoins} ●)`
                      : ''}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: theme.text.muted,
                  textDecoration: 'line-through',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                {bundle.originalPrice} {isGems ? <GemIcon size={12} /> : <CoinIcon size={12} />}
              </span>
              <button
                type="button"
                className={shakingId === shakeKey ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
                data-testid={`shop-buy-bundle-${bundle.id}`}
                onClick={() => {
                  runLockedPurchase(() => {
                    if (!afford) {
                      triggerShake(shakeKey, isGems ? t('common.lowGems') : t('common.lowCoins'));
                      return;
                    }
                    const ok = onBuySpecialBundle(bundle.id);
                    if (!ok) {
                      triggerShake(shakeKey, isGems ? t('common.lowGems') : t('common.lowCoins'));
                      return;
                    }
                    notifySuccess(t('shop.bundleBought', { name: t(`shop.bundle.${bundle.id}`) }), true);
                  });
                }}
                style={{
                  height: 34,
                  paddingInline: 14,
                  borderRadius: 10,
                  background: afford
                    ? isGems
                      ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                      : `linear-gradient(180deg, ${bundle.accentHex}, ${bundle.accentHex}CC)`
                    : theme.surface.buttonDisabled,
                  color: afford ? '#FFFFFF' : theme.text.muted,
                  fontSize: 11.5,
                  fontWeight: 900,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  whiteSpace: 'nowrap',
                }}
              >
                {bundle.price} {isGems ? <GemIcon size={13} /> : <CoinIcon size={13} />}
              </button>
            </div>
          </div>
        );
      })}

      {/* Redeem Gift Key */}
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
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          flexShrink: 0,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        <GiftKeyIcon size={16} />
        {t('redeem.openBtn')}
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
          onClick={() => {
            runLockedPurchase(async () => {
              setBusyTrack(true);
              const res = await onAdvanceAdTrack();
              setBusyTrack(false);
              if (res) notifySuccess(t('shop.stepToast', { step: res.step, label: t(res.labelKey) }), true);
            });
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
      <h3 style={{ fontSize: 10.2, fontWeight: 900, letterSpacing: '0.07em', color: theme.text.secondary, textTransform: 'uppercase' }}>
        {t('shop.gemPacks')}
      </h3>
      {GEM_PACK_CATALOG.map((pkg, idx) => (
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
            border: `1.5px solid ${pkg.badgeKey ? '#0EA5B7' : theme.surface.panelBorder}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <GemPackArt tier={(idx === 0 ? 1 : idx === 1 ? 2 : 3)} size={34} />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary }}>{t(pkg.titleKey)}</span>
                {pkg.badgeKey && (
                  <span style={{ fontSize: 8.2, fontWeight: 900, padding: '2px 5px', borderRadius: 5, backgroundColor: '#0EA5B7', color: '#FFFFFF', whiteSpace: 'nowrap' }}>
                    {t(pkg.badgeKey)}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 10.2, color: theme.text.secondary }}>{t(pkg.subtitleKey)}</div>
            </div>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid={`shop-sku-${pkg.sku}`}
            disabled={busySku === pkg.sku}
            onClick={() => {
              runLockedPurchase(async () => {
                setBusySku(pkg.sku);
                const res = await onPurchaseSku(pkg.sku);
                setBusySku(null);
                if (res.ok) notifySuccess(t('shop.added', { name: t(pkg.titleKey) }), true);
              });
            }}
            style={{
              height: 34,
              paddingInline: 11,
              borderRadius: 10,
              background: 'linear-gradient(180deg, #22D3EE, #0891B2)',
              color: '#FFFFFF',
              fontSize: 11.2,
              fontWeight: 900,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {formatSkuPrice(pkg, t('common.test'))}
          </button>
        </div>
      ))}

      {/* Mega Packs */}
      <h3 style={{ fontSize: 10.2, fontWeight: 900, letterSpacing: '0.07em', color: theme.text.secondary, textTransform: 'uppercase' }}>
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
            <div style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary }}>{t(pkg.titleKey)}</div>
            <div style={{ fontSize: 10.2, color: theme.text.secondary }}>{t(pkg.subtitleKey)}</div>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid={`shop-sku-${pkg.sku}`}
            disabled={busySku === pkg.sku}
            onClick={() => {
              runLockedPurchase(async () => {
                setBusySku(pkg.sku);
                const res = await onPurchaseSku(pkg.sku);
                setBusySku(null);
                if (res.ok) notifySuccess(t('shop.added', { name: t(pkg.titleKey) }), true);
              });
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
              flexShrink: 0,
            }}
          >
            {pkg.actionLabelKey ? t(pkg.actionLabelKey) : formatSkuPrice(pkg, t('common.test'))}
          </button>
        </div>
      ))}
    </>
  );
}
