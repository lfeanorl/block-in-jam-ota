import { useState } from 'react';
import {
  COIN_SHOP_ITEMS,
  MAX_LIVES,
  SHOP_AD_TRACK_STEPS,
  type CoinShopItemId,
  type EconomyState,
  type ShopAdTrackStep,
} from '../core/EconomyStore';
import {
  GEM_PACK_CATALOG,
  IAP_SHOP_CATALOG,
  type ShopSku,
} from '../core/EconomyHook';
import {
  THEME_CATALOG,
  type ThemeDefinition,
  type ThemeId,
} from '../core/ThemeConfig';
import {
  BLOCK_SKIN_CATALOG,
  CLEAR_EFFECT_CATALOG,
  PROFILE_FRAME_CATALOG,
  type BlockSkinId,
  type ClearEffectId,
  type ProfileFrameId,
} from '../core/CosmeticRegistry';
import { PolyominoSvg } from './PolyominoSvg';
import { useI18n } from '../i18n';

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
  onClose,
}: ShopModalProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<ShopTab>('items');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busySku, setBusySku] = useState<string | null>(null);
  const [busyTrack, setBusyTrack] = useState(false);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 2200);
  };

  const canAfford = (price: number, currency: 'coins' | 'gems') =>
    currency === 'gems' ? economy.gems >= price : economy.coins >= price;

  const standardThemes = THEME_CATALOG.filter((t) => !t.isLive);
  const liveThemes = THEME_CATALOG.filter((t) => t.isLive);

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
          {/* TAB 1: PAKETLER & ELMASLAR */}
          {tab === 'items' && (
            <>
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
                      {pkg.isAd ? t('shop.sku.ad_coins.btn') : pkg.priceLabel}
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
          )}

          {/* TAB 2: 8 TEMA (4 Standart + 4 Hareketli Canlı Tema) */}
          {tab === 'themes' && (
            <>
              <h3 style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: '0.07em', color: '#0EA5B7', textTransform: 'uppercase' }}>
                {t('shop.liveThemes')}
              </h3>
              {liveThemes.map((tm) => {
                const owned = economy.ownedThemes.includes(tm.id);
                const active = economy.activeThemeId === tm.id;
                const afford = canAfford(tm.priceCoins, tm.currency);
                return (
                  <div
                    key={tm.id}
                    data-theme-card={tm.id}
                    style={{
                      padding: 11,
                      borderRadius: 15,
                      backgroundColor: theme.shell.cardTop,
                      border: `2px solid ${active ? theme.text.accent : '#0EA5B7'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <span style={{ fontSize: 14, fontWeight: 900, color: theme.text.primary }}>{t(`theme.${tm.id}.name`)}</span>
                          <span style={{ fontSize: 8.5, fontWeight: 900, padding: '2px 5px', borderRadius: 5, backgroundColor: '#E11D48', color: '#FFFFFF' }}>
                            {t('shop.liveBadge')}
                          </span>
                        </div>
                        <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t(`theme.${tm.id}.desc`)}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 2.5, flexShrink: 0 }}>
                        {tm.swatches.map((hex, i) => (
                          <span key={i} style={{ width: 14, height: 22, borderRadius: 4, backgroundColor: hex, border: '1px solid rgba(128,128,128,0.3)' }} />
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tactile-btn"
                      data-theme-action={tm.id}
                      disabled={!owned && !afford}
                      onClick={() => {
                        if (active) return;
                        const ok = onBuyOrSelectTheme(tm.id, tm.priceCoins, tm.currency);
                        showToast(ok ? t('shop.equipped', { name: t(`theme.${tm.id}.name`) }) : t('common.lowGems'));
                      }}
                      style={{
                        width: '100%',
                        height: 36,
                        borderRadius: 10,
                        background: active
                          ? theme.mechanics.ledActive
                          : owned
                            ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
                            : afford
                              ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                              : theme.surface.buttonDisabled,
                        color: active || owned || afford ? '#FFFFFF' : theme.text.muted,
                        fontSize: 12,
                        fontWeight: 900,
                      }}
                    >
                      {active ? t('common.active') : owned ? t('common.use') : t('common.buyPrice', { price: `${tm.priceCoins} 💎` })}
                    </button>
                  </div>
                );
              })}

              <h3 style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: '0.07em', color: theme.text.secondary, textTransform: 'uppercase', marginTop: 4 }}>
                {t('shop.stdThemes')}
              </h3>
              {standardThemes.map((tm) => {
                const owned = economy.ownedThemes.includes(tm.id);
                const active = economy.activeThemeId === tm.id;
                const afford = canAfford(tm.priceCoins, tm.currency);
                return (
                  <div
                    key={tm.id}
                    data-theme-card={tm.id}
                    style={{
                      padding: 11,
                      borderRadius: 15,
                      backgroundColor: theme.shell.cardTop,
                      border: `2px solid ${active ? theme.text.accent : theme.surface.panelBorder}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 900, color: theme.text.primary }}>{t(`theme.${tm.id}.name`)}</div>
                        <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t(`theme.${tm.id}.desc`)}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 2.5, flexShrink: 0 }}>
                        {tm.swatches.map((hex, i) => (
                          <span key={i} style={{ width: 14, height: 22, borderRadius: 4, backgroundColor: hex, border: '1px solid rgba(128,128,128,0.3)' }} />
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tactile-btn"
                      data-theme-action={tm.id}
                      disabled={!owned && !afford}
                      onClick={() => {
                        if (active) return;
                        const ok = onBuyOrSelectTheme(tm.id, tm.priceCoins, tm.currency);
                        showToast(ok ? t('shop.equipped', { name: t(`theme.${tm.id}.name`) }) : t('common.lowCoins'));
                      }}
                      style={{
                        width: '100%',
                        height: 36,
                        borderRadius: 10,
                        background: active
                          ? theme.mechanics.ledActive
                          : owned
                            ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
                            : afford
                              ? `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`
                              : theme.surface.buttonDisabled,
                        color: active ? '#FFFFFF' : owned ? theme.shell.primaryCtaText : afford ? '#23262B' : theme.text.muted,
                        fontSize: 12,
                        fontWeight: 900,
                      }}
                    >
                      {active ? t('common.active') : owned ? t('common.use') : t('common.buyPrice', { price: `${tm.priceCoins} ●` })}
                    </button>
                  </div>
                );
              })}
            </>
          )}

          {/* TAB 3: BLOK DOKULARI (5 Skin) */}
          {tab === 'skins' &&
            BLOCK_SKIN_CATALOG.map((sk) => {
              const owned = economy.ownedSkins.includes(sk.id);
              const active = economy.activeSkinId === sk.id;
              const afford = canAfford(sk.price, sk.currency);
              return (
                <div
                  key={sk.id}
                  data-skin-card={sk.id}
                  style={{
                    padding: 11,
                    borderRadius: 15,
                    backgroundColor: theme.shell.cardTop,
                    border: `2px solid ${active ? theme.text.accent : theme.surface.panelBorder}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div style={{ width: 42, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <PolyominoSvg shapeId="2x2" colorKey="cobalt" cellSize={19} theme={theme} skinId={sk.id} uniqueId={`pv-${sk.id}`} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 900, color: theme.text.primary }}>{t(`skin.${sk.id}.name`)}</div>
                      <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t(`skin.${sk.id}.desc`)}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="tactile-btn"
                    data-skin-action={sk.id}
                    disabled={!owned && !afford}
                    onClick={() => {
                      if (active) return;
                      const ok = onBuyOrSelectSkin(sk.id, sk.price, sk.currency);
                      showToast(ok ? t('shop.equipped', { name: t(`skin.${sk.id}.name`) }) : t('common.lowBalance'));
                    }}
                    style={{
                      minWidth: 74,
                      height: 34,
                      paddingInline: 9,
                      borderRadius: 10,
                      background: active
                        ? theme.mechanics.ledActive
                        : owned
                          ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
                          : afford
                            ? sk.currency === 'gems'
                              ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                              : `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`
                            : theme.surface.buttonDisabled,
                      color: active ? '#FFFFFF' : owned ? theme.shell.primaryCtaText : afford ? (sk.currency === 'gems' ? '#FFFFFF' : '#23262B') : theme.text.muted,
                      fontSize: 11,
                      fontWeight: 900,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {active ? t('common.active') : owned ? t('common.use') : `${sk.price} ${sk.currency === 'gems' ? '💎' : '●'}`}
                  </button>
                </div>
              );
            })}

          {/* TAB 4: PATLAMA EFEKTLERİ (5 Clear Effect) */}
          {tab === 'effects' &&
            CLEAR_EFFECT_CATALOG.map((ef) => {
              const owned = economy.ownedEffects.includes(ef.id);
              const active = economy.activeEffectId === ef.id;
              const afford = canAfford(ef.price, ef.currency);
              return (
                <div
                  key={ef.id}
                  data-effect-card={ef.id}
                  style={{
                    padding: 11,
                    borderRadius: 15,
                    backgroundColor: theme.shell.cardTop,
                    border: `2px solid ${active ? theme.text.accent : theme.surface.panelBorder}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        background: ef.bandGradient,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 18,
                        flexShrink: 0,
                        border: '1px solid rgba(255,255,255,0.4)',
                      }}
                    >
                      {ef.icon}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 900, color: theme.text.primary }}>{t(`effect.${ef.id}.name`)}</div>
                      <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t(`effect.${ef.id}.desc`)}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="tactile-btn"
                    data-effect-action={ef.id}
                    disabled={!owned && !afford}
                    onClick={() => {
                      if (active) return;
                      const ok = onBuyOrSelectEffect(ef.id, ef.price, ef.currency);
                      showToast(ok ? t('shop.equipped', { name: t(`effect.${ef.id}.name`) }) : t('common.lowBalance'));
                    }}
                    style={{
                      minWidth: 74,
                      height: 34,
                      paddingInline: 9,
                      borderRadius: 10,
                      background: active
                        ? theme.mechanics.ledActive
                        : owned
                          ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
                          : afford
                            ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                            : theme.surface.buttonDisabled,
                      color: active || owned || afford ? '#FFFFFF' : theme.text.muted,
                      fontSize: 11,
                      fontWeight: 900,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {active ? t('common.active') : owned ? t('common.use') : `${ef.price} ${ef.currency === 'gems' ? '💎' : '●'}`}
                  </button>
                </div>
              );
            })}

          {/* TAB 5: PROFİL ÇERÇEVELERİ (6 Profile Frame) */}
          {tab === 'frames' &&
            PROFILE_FRAME_CATALOG.map((fr) => {
              const owned = economy.ownedFrames.includes(fr.id);
              const active = economy.activeFrameId === fr.id;
              const afford = canAfford(fr.price, fr.currency);
              return (
                <div
                  key={fr.id}
                  data-frame-card={fr.id}
                  style={{
                    padding: 11,
                    borderRadius: 15,
                    backgroundColor: theme.shell.cardTop,
                    border: `2px solid ${active ? theme.text.accent : theme.surface.panelBorder}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div
                      className={fr.animatedClass}
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        border: fr.border,
                        boxShadow: fr.shadow,
                        backgroundColor: '#1E293B',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 15,
                        fontWeight: 900,
                        position: 'relative',
                        flexShrink: 0,
                      }}
                    >
                      P
                      {fr.badge && (
                        <span style={{ position: 'absolute', top: -8, fontSize: 11 }}>{fr.badge}</span>
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 900, color: theme.text.primary }}>{t(`frame.${fr.id}.name`)}</div>
                      <div style={{ fontSize: 10.5, color: theme.text.secondary }}>{t(`frame.${fr.id}.desc`)}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="tactile-btn"
                    data-frame-action={fr.id}
                    disabled={!owned && !afford}
                    onClick={() => {
                      if (active) return;
                      const ok = onBuyOrSelectFrame(fr.id, fr.price, fr.currency);
                      showToast(ok ? t('shop.equipped', { name: t(`frame.${fr.id}.name`) }) : t('common.lowBalance'));
                    }}
                    style={{
                      minWidth: 74,
                      height: 34,
                      paddingInline: 9,
                      borderRadius: 10,
                      background: active
                        ? theme.mechanics.ledActive
                        : owned
                          ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
                          : afford
                            ? fr.currency === 'gems'
                              ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                              : `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`
                            : theme.surface.buttonDisabled,
                      color: active ? '#FFFFFF' : owned ? theme.shell.primaryCtaText : afford ? (fr.currency === 'gems' ? '#FFFFFF' : '#23262B') : theme.text.muted,
                      fontSize: 11,
                      fontWeight: 900,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {active ? t('common.active') : owned ? t('common.use') : `${fr.price} ${fr.currency === 'gems' ? '💎' : '●'}`}
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
