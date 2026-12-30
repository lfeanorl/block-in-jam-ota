import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { COIN_SHOP_ITEMS, type CoinShopItemId } from '../../core/EconomyStore';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { soundEngine } from '../../audio/SoundEngine';
import { useI18n } from '../../i18n';
import {
  BoosterExtraMovesIcon,
  BoosterHintIcon,
  BoosterMagnetIcon,
  BoosterSwapIcon,
  BoosterUndoIcon,
  CoinIcon,
  GemIcon,
} from '../art/UiIllustrationKit';

export type QuickBuyBoosterKey =
  | 'undo'
  | 'hint'
  | 'ctExtraMoves'
  | 'ctSwap'
  | 'ctColorMagnet';

const BOOSTER_META: Record<
  QuickBuyBoosterKey,
  { itemId: CoinShopItemId; labelKey: string; accent: string; icon: ReactNode }
> = {
  undo: {
    itemId: 'undo_1',
    labelKey: 'colorTiles.undo',
    accent: '#2563EB',
    icon: <BoosterUndoIcon size={26} />,
  },
  hint: {
    itemId: 'hint_1',
    labelKey: 'colorTiles.hint',
    accent: '#F59E0B',
    icon: <BoosterHintIcon size={26} />,
  },
  ctExtraMoves: {
    itemId: 'ct_extra_1',
    labelKey: 'colorTiles.booster.extra',
    accent: '#F59E0B',
    icon: <BoosterExtraMovesIcon size={26} />,
  },
  ctSwap: {
    itemId: 'ct_swap_1',
    labelKey: 'colorTiles.booster.swap',
    accent: '#2563EB',
    icon: <BoosterSwapIcon size={26} />,
  },
  ctColorMagnet: {
    itemId: 'ct_magnet_1',
    labelKey: 'colorTiles.booster.magnet',
    accent: '#E11D48',
    icon: <BoosterMagnetIcon size={26} />,
  },
};

interface ColorTilesQuickBuyModalProps {
  theme: ThemeDefinition;
  boosterKey: QuickBuyBoosterKey;
  coins: number;
  gems: number;
  onBuyWithCoins: (itemId: CoinShopItemId) => boolean;
  onBuyWithGems: (itemId: CoinShopItemId) => boolean;
  onWatchAd: (boosterKey: QuickBuyBoosterKey) => Promise<boolean>;
  onOpenShop: () => void;
  onClose: () => void;
}

export function ColorTilesQuickBuyModal({
  theme,
  boosterKey,
  coins,
  gems,
  onBuyWithCoins,
  onBuyWithGems,
  onWatchAd,
  onOpenShop,
  onClose,
}: ColorTilesQuickBuyModalProps) {
  const { t } = useI18n();
  const [warnMsg, setWarnMsg] = useState<string | null>(null);
  const [shaking, setShaking] = useState<'coins' | 'gems' | 'ad' | null>(null);
  const [busyAd, setBusyAd] = useState(false);

  const meta = BOOSTER_META[boosterKey];
  const item = COIN_SHOP_ITEMS.find((i) => i.id === meta.itemId)!;
  const gemCost = item.priceGems ?? 5;
  const affordCoins = coins >= item.priceCoins;
  const affordGems = gems >= gemCost;

  const triggerWarn = (kind: 'coins' | 'gems' | 'ad', msg: string) => {
    soundEngine.playLockedShake();
    setWarnMsg(msg);
    setShaking(kind);
    window.setTimeout(() => setShaking(null), 320);
  };

  const content = (
    <div
      data-testid="ct-quick-buy-modal"
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10020,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 332,
          borderRadius: 22,
          padding: 18,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 22px 46px rgba(0,0,0,0.34)`,
          display: 'flex',
          flexDirection: 'column',
          gap: 11,
          color: theme.text.primary,
          textAlign: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11.5, fontWeight: 900 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: theme.mechanics.coinGold }}>
              <CoinIcon size={13} /> {coins}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#0EA5B7' }}>
              <GemIcon size={13} /> {gems}
            </span>
          </div>
          <button
            type="button"
            className="tactile-btn"
            aria-label={t('common.close')}
            onClick={onClose}
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              color: theme.text.primary,
              fontSize: 17,
              fontWeight: 800,
            }}
          >
            ×
          </button>
        </div>

        <div
          style={{
            width: 56,
            height: 56,
            margin: '0 auto',
            borderRadius: 16,
            backgroundColor: `${meta.accent}22`,
            border: `2px solid ${meta.accent}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {meta.icon}
        </div>

        <div>
          <h2 style={{ fontSize: 17, fontWeight: 900 }}>
            {t('colorTiles.quickBuyTitle', { name: t(meta.labelKey) })}
          </h2>
          <p style={{ fontSize: 11.5, fontWeight: 700, color: theme.text.secondary, marginTop: 3 }}>
            {t('colorTiles.quickBuySub')}
          </p>
        </div>

        {warnMsg && (
          <div
            style={{
              padding: '6px 10px',
              borderRadius: 10,
              backgroundColor: theme.isDark ? 'rgba(239,68,68,0.2)' : '#FEECEC',
              border: `1px solid ${theme.text.danger}`,
              color: theme.text.danger,
              fontSize: 11.5,
              fontWeight: 800,
            }}
          >
            {warnMsg}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            type="button"
            data-testid="ct-qb-coins-btn"
            className={shaking === 'coins' ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
            onClick={() => {
              if (!onBuyWithCoins(meta.itemId)) {
                triggerWarn('coins', t('common.lowCoins'));
                return;
              }
              soundEngine.playShopBuy();
              onClose();
            }}
            style={{
              height: 44,
              borderRadius: 12,
              background: affordCoins
                ? `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`
                : theme.surface.buttonDisabled,
              color: affordCoins ? '#23262B' : theme.text.muted,
              fontSize: 12,
              fontWeight: 900,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
            }}
          >
            {t('colorTiles.quickBuyCoins', { cost: item.priceCoins })} <CoinIcon size={13} />
          </button>

          <button
            type="button"
            data-testid="ct-qb-gems-btn"
            className={shaking === 'gems' ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
            onClick={() => {
              if (!onBuyWithGems(meta.itemId)) {
                triggerWarn('gems', t('common.lowGems'));
                return;
              }
              soundEngine.playShopBuy();
              onClose();
            }}
            style={{
              height: 44,
              borderRadius: 12,
              background: affordGems
                ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                : theme.surface.buttonDisabled,
              color: affordGems ? '#FFFFFF' : theme.text.muted,
              fontSize: 12,
              fontWeight: 900,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
            }}
          >
            {t('colorTiles.quickBuyGems', { cost: gemCost })} <GemIcon size={13} />
          </button>
        </div>

        <button
          type="button"
          data-testid="ct-qb-ad-btn"
          disabled={busyAd}
          className={shaking === 'ad' ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
          onClick={async () => {
            setBusyAd(true);
            const ok = await onWatchAd(boosterKey);
            setBusyAd(false);
            if (!ok) {
              triggerWarn('ad', t('ad.dismissedEarly'));
              return;
            }
            soundEngine.playWinChord();
            onClose();
          }}
          style={{
            height: 44,
            borderRadius: 12,
            background: 'linear-gradient(180deg, #10B981, #059669)',
            color: '#FFFFFF',
            fontSize: 12.5,
            fontWeight: 900,
            boxShadow: '0 3px 0 #047857',
          }}
        >
          {busyAd ? '…' : t('colorTiles.quickBuyAd')}
        </button>

        <button
          type="button"
          data-testid="ct-qb-shop-btn"
          className="tactile-btn"
          onClick={() => {
            onClose();
            onOpenShop();
          }}
          style={{
            height: 38,
            borderRadius: 11,
            backgroundColor: theme.shell.cardBg,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            color: theme.text.primary,
            fontSize: 12,
            fontWeight: 800,
          }}
        >
          {t('colorTiles.quickBuyShop')}
        </button>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}
