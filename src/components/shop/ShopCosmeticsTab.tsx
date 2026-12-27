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

interface BaseCosmeticProps {
  economy: EconomyState;
  theme: ThemeDefinition;
  canAfford: (price: number, currency: 'coins' | 'gems') => boolean;
  showToast: (msg: string) => void;
}

export function ShopSkinsTab({
  economy,
  theme,
  canAfford,
  onBuyOrSelectSkin,
  showToast,
}: BaseCosmeticProps & {
  onBuyOrSelectSkin: (skinId: BlockSkinId, price: number, currency: 'coins' | 'gems') => boolean;
}) {
  const { t } = useI18n();
  return (
    <>
      {BLOCK_SKIN_CATALOG.map((sk) => {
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
    </>
  );
}

export function ShopEffectsTab({
  economy,
  theme,
  canAfford,
  onBuyOrSelectEffect,
  showToast,
}: BaseCosmeticProps & {
  onBuyOrSelectEffect: (effectId: ClearEffectId, price: number, currency: 'coins' | 'gems') => boolean;
}) {
  const { t } = useI18n();
  return (
    <>
      {CLEAR_EFFECT_CATALOG.map((ef) => {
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
    </>
  );
}

export function ShopFramesTab({
  economy,
  theme,
  canAfford,
  onBuyOrSelectFrame,
  showToast,
}: BaseCosmeticProps & {
  onBuyOrSelectFrame: (frameId: ProfileFrameId, price: number, currency: 'coins' | 'gems') => boolean;
}) {
  const { t } = useI18n();
  return (
    <>
      {PROFILE_FRAME_CATALOG.map((fr) => {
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
    </>
  );
}
