import {
  COIN_SHOP_ITEMS,
  MAX_LIVES,
  type CoinShopItemId,
  type ColorTilesBoosterType,
  type EconomyState,
} from '../../core/EconomyStore';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { useI18n } from '../../i18n';
import type { ReactNode } from 'react';
import {
  BoosterExtraMovesIcon,
  BoosterHammerIcon,
  BoosterHintIcon,
  BoosterHoldIcon,
  BoosterMagnetIcon,
  BoosterSwapIcon,
  BoosterUndoIcon,
  CoinIcon,
  GemIcon,
  HeartIcon,
} from '../art/UiIllustrationKit';

interface ShopBoostersTabProps {
  economy: EconomyState;
  theme: ThemeDefinition;
  shakingId: string | null;
  runLockedPurchase: (action: () => void | Promise<void>) => void;
  onBuyCoinItem: (itemId: CoinShopItemId, payWith?: 'coins' | 'gems') => boolean;
  notifySuccess: (msg: string, playBuySound?: boolean) => void;
  triggerShake: (id: string, warnMsg: string) => void;
}

const CT_GROUPS: ReadonlyArray<{
  type: ColorTilesBoosterType;
  icon: ReactNode;
  accent: string;
  singleId: CoinShopItemId;
  tripleId: CoinShopItemId;
  titleKey: string;
  subKey: string;
}> = [
  {
    type: 'ctExtraMoves',
    icon: <BoosterExtraMovesIcon size={22} />,
    accent: '#F59E0B',
    singleId: 'ct_extra_1',
    tripleId: 'ct_extra_3',
    titleKey: 'colorTiles.booster.extra',
    subKey: 'shop.item.ct_extra_1.sub',
  },
  {
    type: 'ctSwap',
    icon: <BoosterSwapIcon size={22} />,
    accent: '#2563EB',
    singleId: 'ct_swap_1',
    tripleId: 'ct_swap_3',
    titleKey: 'colorTiles.booster.swap',
    subKey: 'shop.item.ct_swap_1.sub',
  },
  {
    type: 'ctColorMagnet',
    icon: <BoosterMagnetIcon size={22} />,
    accent: '#E11D48',
    singleId: 'ct_magnet_1',
    tripleId: 'ct_magnet_3',
    titleKey: 'colorTiles.booster.magnet',
    subKey: 'shop.item.ct_magnet_1.sub',
  },
];

const CAMPAIGN_ICONS: Record<string, ReactNode> = {
  undo_1: <BoosterUndoIcon size={20} />,
  undo_3: <BoosterUndoIcon size={20} />,
  hold_2: <BoosterHoldIcon size={20} />,
  override_2: <BoosterHammerIcon size={20} />,
  hint_1: <BoosterHintIcon size={20} />,
  hint_2: <BoosterHintIcon size={20} />,
  lives_full: <HeartIcon size={20} />,
};

export function ShopBoostersTab({
  economy,
  theme,
  shakingId,
  runLockedPurchase,
  onBuyCoinItem,
  notifySuccess,
  triggerShake,
}: ShopBoostersTabProps) {
  const { t } = useI18n();
  const campaignItems = COIN_SHOP_ITEMS.filter((i) => i.group === 'campaign');

  const buyWithCurrency = (
    itemId: CoinShopItemId,
    currency: 'coins' | 'gems' = 'coins',
    isFullLives = false
  ) => {
    const shakeKey = currency === 'gems' ? `${itemId}-gems` : itemId;
    runLockedPurchase(() => {
      if (isFullLives) {
        triggerShake(shakeKey, t('shop.livesFullMsg'));
        return;
      }
      const ok = onBuyCoinItem(itemId, currency);
      if (!ok) {
        triggerShake(shakeKey, currency === 'gems' ? t('common.lowGems') : t('common.lowCoins'));
        return;
      }
      notifySuccess(t('shop.added', { name: t(`shop.item.${itemId}`) }), true);
    });
  };

  return (
    <>
      {/* Prism Shift Boosters Group */}
      <h3
        style={{
          fontSize: 10.2,
          fontWeight: 900,
          letterSpacing: '0.07em',
          color: '#10B981',
          textTransform: 'uppercase',
        }}
      >
        {t('shop.groupColorTiles')}
      </h3>

      {CT_GROUPS.map((grp) => {
        const single = COIN_SHOP_ITEMS.find((i) => i.id === grp.singleId)!;
        const triple = COIN_SHOP_ITEMS.find((i) => i.id === grp.tripleId)!;
        const ownedCount = economy.boosters[grp.type];
        const afford1 = economy.coins >= single.priceCoins;
        const afford3 = economy.coins >= triple.priceCoins;
        const afford3Gems = typeof triple.priceGems === 'number' && economy.gems >= triple.priceGems;

        return (
          <div
            key={grp.type}
            style={{
              padding: 10,
              borderRadius: 15,
              backgroundColor: theme.shell.cardTop,
              border: `1.5px solid ${grp.accent}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    backgroundColor: `${grp.accent}22`,
                    border: `1.5px solid ${grp.accent}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {grp.icon}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary }}>
                    {t(grp.titleKey)}
                  </div>
                  <div style={{ fontSize: 10, color: theme.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t(grp.subKey)}
                  </div>
                </div>
              </div>
              <span
                data-testid={`shop-owned-${grp.type}`}
                style={{
                  padding: '3px 8px',
                  borderRadius: 999,
                  backgroundColor: theme.surface.button,
                  fontSize: 10.5,
                  fontWeight: 900,
                  color: theme.text.primary,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                ×{ownedCount}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 0.9fr', gap: 5 }}>
              <button
                type="button"
                className={shakingId === single.id ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
                data-testid={`shop-buy-${single.id}`}
                onClick={() => buyWithCurrency(single.id, 'coins')}
                style={{
                  height: 34,
                  paddingInline: 4,
                  borderRadius: 10,
                  background: afford1
                    ? `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`
                    : theme.surface.buttonDisabled,
                  color: afford1 ? '#23262B' : theme.text.muted,
                  fontSize: 10.5,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{t('shop.singlePack')}·{single.priceCoins}</span>
                <CoinIcon size={11} />
              </button>

              <button
                type="button"
                className={shakingId === triple.id ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
                data-testid={`shop-buy-${triple.id}`}
                onClick={() => buyWithCurrency(triple.id, 'coins')}
                style={{
                  height: 34,
                  paddingInline: 4,
                  borderRadius: 10,
                  background: afford3
                    ? `linear-gradient(180deg, ${grp.accent}, ${grp.accent}DD)`
                    : theme.surface.buttonDisabled,
                  color: afford3 ? '#FFFFFF' : theme.text.muted,
                  fontSize: 10.5,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{t('shop.triplePack')}·{triple.priceCoins}</span>
                <CoinIcon size={11} />
                {triple.badge && (
                  <span style={{ fontSize: 8, padding: '1px 3px', borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.28)' }}>
                    {triple.badge}
                  </span>
                )}
              </button>

              <button
                type="button"
                className={shakingId === `${triple.id}-gems` ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
                data-testid={`shop-buy-gems-${triple.id}`}
                onClick={() => buyWithCurrency(triple.id, 'gems')}
                style={{
                  height: 34,
                  paddingInline: 4,
                  borderRadius: 10,
                  background: afford3Gems
                    ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                    : theme.surface.buttonDisabled,
                  color: afford3Gems ? '#FFFFFF' : theme.text.muted,
                  fontSize: 10.5,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{t('shop.triplePack')}·{triple.priceGems}</span>
                <GemIcon size={11} />
              </button>
            </div>
          </div>
        );
      })}

      {/* Campaign & Endless Boosters Group */}
      <h3
        style={{
          fontSize: 10.2,
          fontWeight: 900,
          letterSpacing: '0.07em',
          color: theme.text.secondary,
          textTransform: 'uppercase',
          marginTop: 6,
        }}
      >
        {t('shop.groupCampaign')}
      </h3>

      {campaignItems.map((item) => {
        const isFullLives = Boolean(item.isLivesRefill && economy.lives >= MAX_LIVES);
        const afford = economy.coins >= item.priceCoins && !isFullLives;
        const ownedBadge = item.isLivesRefill
          ? `${economy.lives}/${MAX_LIVES}`
          : item.boosterType
            ? `×${economy.boosters[item.boosterType]}`
            : null;
        return (
          <div
            key={item.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '9px 10px',
              borderRadius: 13,
              backgroundColor: theme.shell.cardTop,
              border: `1px solid ${theme.surface.panelBorder}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <span style={{ width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {CAMPAIGN_ICONS[item.id] ?? <BoosterHintIcon size={18} />}
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t(item.titleKey)}
                  </span>
                  {ownedBadge && (
                    <span style={{ fontSize: 9.5, fontWeight: 800, color: theme.text.secondary }}>
                      {ownedBadge}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 10, color: theme.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t(item.subtitleKey)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
              <button
                type="button"
                className={shakingId === item.id ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
                data-testid={`shop-buy-${item.id}`}
                onClick={() => buyWithCurrency(item.id, 'coins', isFullLives)}
                style={{
                  height: 32,
                  paddingInline: 8,
                  borderRadius: 10,
                  background: afford
                    ? `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`
                    : theme.surface.buttonDisabled,
                  color: afford ? '#23262B' : theme.text.muted,
                  fontSize: 10.5,
                  fontWeight: 900,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  whiteSpace: 'nowrap',
                }}
              >
                {isFullLives ? t('common.full') : <>{item.priceCoins} <CoinIcon size={11} /></>}
              </button>
              {typeof item.priceGems === 'number' && !isFullLives && (
                <button
                  type="button"
                  className={shakingId === `${item.id}-gems` ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
                  data-testid={`shop-buy-gems-${item.id}`}
                  onClick={() => buyWithCurrency(item.id, 'gems', false)}
                  style={{
                    height: 32,
                    paddingInline: 8,
                    borderRadius: 10,
                    background:
                      economy.gems >= item.priceGems
                        ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                        : theme.surface.buttonDisabled,
                    color: economy.gems >= item.priceGems ? '#FFFFFF' : theme.text.muted,
                    fontSize: 10.5,
                    fontWeight: 900,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.priceGems} <GemIcon size={11} />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}
