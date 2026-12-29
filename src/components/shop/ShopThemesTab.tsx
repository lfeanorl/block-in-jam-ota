import type { EconomyState } from '../../core/EconomyStore';
import {
  THEME_CATALOG,
  THEME_REGISTRY,
  type ThemeCatalogEntry,
  type ThemeDefinition,
  type ThemeId,
} from '../../core/ThemeConfig';
import { useI18n } from '../../i18n';
import { ThemeMiniBackdrop } from '../art/ThemeBackdrops';
import { CoinIcon, GemIcon } from '../art/UiIllustrationKit';

interface ShopThemesTabProps {
  economy: EconomyState;
  theme: ThemeDefinition;
  canAfford: (price: number, currency: 'coins' | 'gems') => boolean;
  shakingId: string | null;
  runLockedPurchase: (action: () => void | Promise<void>) => void;
  onBuyOrSelectTheme: (themeId: ThemeId) => boolean;
  notifySuccess: (msg: string, playBuySound?: boolean) => void;
  triggerShake: (id: string, warnMsg: string) => void;
}

function ThemeMiniPreview({ themeId, isLive }: { themeId: ThemeId; isLive?: boolean }) {
  const def = THEME_REGISTRY[themeId];
  return (
    <div
      aria-hidden="true"
      style={{
        width: 56,
        height: 56,
        borderRadius: 13,
        padding: 6,
        background: `linear-gradient(155deg, ${def.background.app}, ${def.background.appGradientEnd})`,
        border: `1.5px solid ${def.board.frameBorder}`,
        boxShadow: `0 2.5px 0 ${def.board.frameLip}`,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <ThemeMiniBackdrop themeId={themeId} />
      <div
        style={{
          flex: 1,
          borderRadius: 7,
          backgroundColor: def.board.cavityBg,
          border: `1.5px solid ${def.board.frameBorder}`,
          padding: 3,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gridTemplateRows: '1fr 1fr',
          gap: 2.5,
          position: 'relative',
          boxShadow: `inset 0 1px 2px ${def.board.cavityShadow}`,
        }}
      >
        <span style={{ borderRadius: 3, backgroundColor: def.blocks.coral.face, boxShadow: `0 1.5px 0 ${def.blocks.coral.sideDepth}` }} />
        <span style={{ borderRadius: 3, backgroundColor: def.blocks.cobalt.face, boxShadow: `0 1.5px 0 ${def.blocks.cobalt.sideDepth}` }} />
        <span style={{ borderRadius: 3, backgroundColor: def.blocks.emerald.face, gridColumn: 'span 2', boxShadow: `0 1.5px 0 ${def.blocks.emerald.sideDepth}` }} />
      </div>
      {isLive && (
        <span
          style={{
            position: 'absolute',
            top: 3,
            right: 3,
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: '#E11D48',
            border: '1.2px solid #FFFFFF',
          }}
        />
      )}
    </div>
  );
}

export function ShopThemesTab({
  economy,
  theme,
  canAfford,
  shakingId,
  runLockedPurchase,
  onBuyOrSelectTheme,
  notifySuccess,
  triggerShake,
}: ShopThemesTabProps) {
  const { t } = useI18n();
  const liveThemes = THEME_CATALOG.filter((tm) => tm.isLive);
  const standardThemes = THEME_CATALOG.filter((tm) => !tm.isLive);

  const renderCard = (tm: ThemeCatalogEntry) => {
    const owned = economy.ownedThemes.includes(tm.id);
    const active = economy.activeThemeId === tm.id;
    const afford = canAfford(tm.priceCoins, tm.currency);
    const isShaking = shakingId === tm.id;
    const isGems = tm.currency === 'gems';

    return (
      <div
        key={tm.id}
        data-theme-card={tm.id}
        style={{
          padding: 10,
          borderRadius: 15,
          backgroundColor: theme.shell.cardTop,
          border: `1.5px solid ${active ? theme.mechanics.ledActive : tm.isLive ? '#0EA5B7' : theme.surface.panelBorder}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <ThemeMiniPreview themeId={tm.id} isLive={tm.isLive} />

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: 13.5,
                  fontWeight: 900,
                  color: theme.text.primary,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {t(`theme.${tm.id}.name`)}
              </span>
              {tm.isLive && (
                <span
                  style={{
                    fontSize: 8,
                    fontWeight: 900,
                    padding: '1.5px 5px',
                    borderRadius: 5,
                    backgroundColor: '#E11D48',
                    color: '#FFFFFF',
                    flexShrink: 0,
                  }}
                >
                  {t('shop.liveBadge')}
                </span>
              )}
              {owned && !active && (
                <span
                  style={{
                    fontSize: 8,
                    fontWeight: 900,
                    padding: '1.5px 5px',
                    borderRadius: 5,
                    backgroundColor: theme.isDark ? 'rgba(16,185,129,0.2)' : '#ECFDF5',
                    color: theme.isDark ? '#6EE7B7' : '#047857',
                    flexShrink: 0,
                  }}
                >
                  {t('common.owned')}
                </span>
              )}
            </div>
            <div
              style={{
                fontSize: 10.2,
                color: theme.text.secondary,
                marginTop: 2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {t(`theme.${tm.id}.desc`)}
            </div>
            <div style={{ display: 'flex', gap: 3, marginTop: 5 }}>
              {tm.swatches.map((hex, i) => (
                <span
                  key={i}
                  style={{
                    width: 16,
                    height: 6,
                    borderRadius: 99,
                    backgroundColor: hex,
                    border: '1px solid rgba(128,128,128,0.28)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          className={isShaking ? 'tactile-btn shop-btn-shake' : 'tactile-btn'}
          data-theme-action={tm.id}
          onClick={() => {
            if (active) return;
            runLockedPurchase(() => {
              if (!owned && !afford) {
                triggerShake(tm.id, isGems ? t('common.lowGems') : t('common.lowCoins'));
                return;
              }
              const ok = onBuyOrSelectTheme(tm.id);
              if (!ok) {
                triggerShake(tm.id, isGems ? t('common.lowGems') : t('common.lowCoins'));
                return;
              }
              notifySuccess(t('shop.equipped', { name: t(`theme.${tm.id}.name`) }), !owned);
            });
          }}
          style={{
            width: '100%',
            height: 34,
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
            fontSize: 11.5,
            fontWeight: 900,
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
          }}
        >
          {active ? (
            t('common.active')
          ) : owned ? (
            t('common.use')
          ) : (
            <>
              <span>{tm.priceCoins}</span>
              {isGems ? <GemIcon size={13} /> : <CoinIcon size={13} />}
            </>
          )}
        </button>
      </div>
    );
  };

  return (
    <>
      <h3
        style={{
          fontSize: 10.2,
          fontWeight: 900,
          letterSpacing: '0.07em',
          color: '#0EA5B7',
          textTransform: 'uppercase',
        }}
      >
        {t('shop.liveThemes')} ({liveThemes.length})
      </h3>
      {liveThemes.map(renderCard)}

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
        {t('shop.stdThemes')} ({standardThemes.length})
      </h3>
      {standardThemes.map(renderCard)}
    </>
  );
}
