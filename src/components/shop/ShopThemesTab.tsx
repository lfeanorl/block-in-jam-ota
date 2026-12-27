import type { EconomyState } from '../../core/EconomyStore';
import {
  THEME_CATALOG,
  type ThemeDefinition,
  type ThemeId,
} from '../../core/ThemeConfig';
import { useI18n } from '../../i18n';

interface ShopThemesTabProps {
  economy: EconomyState;
  theme: ThemeDefinition;
  canAfford: (price: number, currency: 'coins' | 'gems') => boolean;
  onBuyOrSelectTheme: (themeId: ThemeId, price: number, currency: 'coins' | 'gems') => boolean;
  showToast: (msg: string) => void;
}

export function ShopThemesTab({
  economy,
  theme,
  canAfford,
  onBuyOrSelectTheme,
  showToast,
}: ShopThemesTabProps) {
  const { t } = useI18n();
  const standardThemes = THEME_CATALOG.filter((tm) => !tm.isLive);
  const liveThemes = THEME_CATALOG.filter((tm) => tm.isLive);

  return (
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
  );
}
