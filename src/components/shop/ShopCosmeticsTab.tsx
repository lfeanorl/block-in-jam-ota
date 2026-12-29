import type { EconomyState } from '../../core/EconomyStore';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  BLOCK_SKIN_CATALOG,
  CLEAR_EFFECT_CATALOG,
  PROFILE_FRAME_CATALOG,
  type BlockSkinId,
  type ClearEffectId,
  type ProfileFrameId,
} from '../../core/CosmeticRegistry';
import { PolyominoSvg } from '../PolyominoSvg';
import { useI18n } from '../../i18n';
import { CoinIcon, GemIcon } from '../art/UiIllustrationKit';

interface ShopCosmeticsTabProps {
  economy: EconomyState;
  theme: ThemeDefinition;
  canAfford: (price: number, currency: 'coins' | 'gems') => boolean;
  shakingId: string | null;
  runLockedPurchase: (action: () => void | Promise<void>) => void;
  onBuyOrSelectSkin: (skinId: BlockSkinId) => boolean;
  onBuyOrSelectEffect: (effectId: ClearEffectId) => boolean;
  onBuyOrSelectFrame: (frameId: ProfileFrameId) => boolean;
  notifySuccess: (msg: string, playBuySound?: boolean) => void;
  triggerShake: (id: string, warnMsg: string) => void;
}

function actionBtnStyle(
  theme: ThemeDefinition,
  active: boolean,
  owned: boolean,
  afford: boolean,
  currency: 'coins' | 'gems'
) {
  const isGems = currency === 'gems';
  return {
    minWidth: 74,
    height: 34,
    paddingInline: 9,
    borderRadius: 10,
    background: active
      ? theme.mechanics.ledActive
      : owned
        ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
        : afford
          ? isGems
            ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
            : `linear-gradient(180deg, #FBC04E, ${theme.mechanics.coinGold})`
          : theme.surface.buttonDisabled,
    color: active
      ? '#FFFFFF'
      : owned
        ? theme.shell.primaryCtaText
        : afford
          ? isGems
            ? '#FFFFFF'
            : '#23262B'
          : theme.text.muted,
    fontSize: 10.8,
    fontWeight: 900,
    whiteSpace: 'nowrap' as const,
    flexShrink: 0,
    display: 'inline-flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 4,
  };
}

export function ShopCosmeticsTab({
  economy,
  theme,
  canAfford,
  shakingId,
  runLockedPurchase,
  onBuyOrSelectSkin,
  onBuyOrSelectEffect,
  onBuyOrSelectFrame,
  notifySuccess,
  triggerShake,
}: ShopCosmeticsTabProps) {
  const { t } = useI18n();

  const headingStyle = {
    fontSize: 10.2,
    fontWeight: 900,
    letterSpacing: '0.07em',
    color: theme.text.secondary,
    textTransform: 'uppercase' as const,
    marginTop: 4,
  };

  return (
    <>
      {/* Block Skins */}
      <h3 style={headingStyle}>{t('shop.secSkins')}</h3>
      {BLOCK_SKIN_CATALOG.map((sk) => {
        const owned = economy.ownedSkins.includes(sk.id);
        const active = economy.activeSkinId === sk.id;
        const afford = canAfford(sk.price, sk.currency);
        const shakeKey = `skin-${sk.id}`;
        return (
          <div
            key={sk.id}
            data-skin-card={sk.id}
            style={{
              padding: 10,
              borderRadius: 14,
              backgroundColor: theme.shell.cardTop,
              border: `1.5px solid ${active ? theme.mechanics.ledActive : theme.surface.panelBorder}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <PolyominoSvg shapeId="2x2" colorKey="cobalt" cellSize={18} theme={theme} skinId={sk.id} uniqueId={`pv-${sk.id}`} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t(`skin.${sk.id}.name`)}
                </div>
                <div style={{ fontSize: 10, color: theme.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t(`skin.${sk.id}.desc`)}
                </div>
              </div>
            </div>
            <button
              type="button"
              className={shakingId === shakeKey ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
              data-skin-action={sk.id}
              onClick={() => {
                if (active) return;
                runLockedPurchase(() => {
                  if (!owned && !afford) {
                    triggerShake(shakeKey, sk.currency === 'gems' ? t('common.lowGems') : t('common.lowCoins'));
                    return;
                  }
                  const ok = onBuyOrSelectSkin(sk.id);
                  if (!ok) {
                    triggerShake(shakeKey, sk.currency === 'gems' ? t('common.lowGems') : t('common.lowCoins'));
                    return;
                  }
                  notifySuccess(t('shop.equipped', { name: t(`skin.${sk.id}.name`) }), !owned);
                });
              }}
              style={actionBtnStyle(theme, active, owned, afford, sk.currency)}
            >
              {active ? t('common.active') : owned ? t('common.use') : <>{sk.price} {sk.currency === 'gems' ? <GemIcon size={12} /> : <CoinIcon size={12} />}</>}
            </button>
          </div>
        );
      })}

      {/* Clear Effects */}
      <h3 style={headingStyle}>{t('shop.secEffects')}</h3>
      {CLEAR_EFFECT_CATALOG.map((ef) => {
        const owned = economy.ownedEffects.includes(ef.id);
        const active = economy.activeEffectId === ef.id;
        const afford = canAfford(ef.price, ef.currency);
        const shakeKey = `effect-${ef.id}`;
        return (
          <div
            key={ef.id}
            data-effect-card={ef.id}
            style={{
              padding: 10,
              borderRadius: 14,
              backgroundColor: theme.shell.cardTop,
              border: `1.5px solid ${active ? theme.mechanics.ledActive : theme.surface.panelBorder}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  background: ef.bandGradient,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 17,
                  flexShrink: 0,
                  border: '1px solid rgba(255,255,255,0.4)',
                }}
              >
                {ef.icon}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t(`effect.${ef.id}.name`)}
                </div>
                <div style={{ fontSize: 10, color: theme.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t(`effect.${ef.id}.desc`)}
                </div>
              </div>
            </div>
            <button
              type="button"
              className={shakingId === shakeKey ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
              data-effect-action={ef.id}
              onClick={() => {
                if (active) return;
                runLockedPurchase(() => {
                  if (!owned && !afford) {
                    triggerShake(shakeKey, ef.currency === 'gems' ? t('common.lowGems') : t('common.lowCoins'));
                    return;
                  }
                  const ok = onBuyOrSelectEffect(ef.id);
                  if (!ok) {
                    triggerShake(shakeKey, ef.currency === 'gems' ? t('common.lowGems') : t('common.lowCoins'));
                    return;
                  }
                  notifySuccess(t('shop.equipped', { name: t(`effect.${ef.id}.name`) }), !owned);
                });
              }}
              style={actionBtnStyle(theme, active, owned, afford, ef.currency)}
            >
              {active ? t('common.active') : owned ? t('common.use') : <>{ef.price} {ef.currency === 'gems' ? <GemIcon size={12} /> : <CoinIcon size={12} />}</>}
            </button>
          </div>
        );
      })}

      {/* Profile Frames */}
      <h3 style={headingStyle}>{t('shop.secFrames')}</h3>
      {PROFILE_FRAME_CATALOG.map((fr) => {
        const owned = economy.ownedFrames.includes(fr.id);
        const active = economy.activeFrameId === fr.id;
        const afford = canAfford(fr.price, fr.currency);
        const shakeKey = `frame-${fr.id}`;
        return (
          <div
            key={fr.id}
            data-frame-card={fr.id}
            style={{
              padding: 10,
              borderRadius: 14,
              backgroundColor: theme.shell.cardTop,
              border: `1.5px solid ${active ? theme.mechanics.ledActive : theme.surface.panelBorder}`,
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
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  border: fr.border,
                  boxShadow: fr.shadow,
                  backgroundColor: '#1E293B',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  fontWeight: 900,
                  position: 'relative',
                  flexShrink: 0,
                }}
              >
                P
                {fr.badge && (
                  <span style={{ position: 'absolute', top: -8, fontSize: 10 }}>{fr.badge}</span>
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t(`frame.${fr.id}.name`)}
                </div>
                <div style={{ fontSize: 10, color: theme.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t(`frame.${fr.id}.desc`)}
                </div>
              </div>
            </div>
            <button
              type="button"
              className={shakingId === shakeKey ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
              data-frame-action={fr.id}
              onClick={() => {
                if (active) return;
                runLockedPurchase(() => {
                  if (!owned && !afford) {
                    triggerShake(shakeKey, fr.currency === 'gems' ? t('common.lowGems') : t('common.lowCoins'));
                    return;
                  }
                  const ok = onBuyOrSelectFrame(fr.id);
                  if (!ok) {
                    triggerShake(shakeKey, fr.currency === 'gems' ? t('common.lowGems') : t('common.lowCoins'));
                    return;
                  }
                  notifySuccess(t('shop.equipped', { name: t(`frame.${fr.id}.name`) }), !owned);
                });
              }}
              style={actionBtnStyle(theme, active, owned, afford, fr.currency)}
            >
              {active ? t('common.active') : owned ? t('common.use') : <>{fr.price} {fr.currency === 'gems' ? <GemIcon size={12} /> : <CoinIcon size={12} />}</>}
            </button>
          </div>
        );
      })}
    </>
  );
}
