import { MAX_LIVES, type EconomyState } from '../../core/EconomyStore';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { useI18n } from '../../i18n';

interface HomeModeCardsProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  lifeCountdownText: string;
  completedCount: number;
  continueLevelId: number;
  colorTilesLevel: number;
  colorTilesCompletedCount: number;
  onPlay: (levelId: number) => void;
  onOpenLevels: () => void;
  onOpenEndless: () => void;
  onOpenColorTiles: () => void;
  onOpenColorTilesMap: () => void;
  onOpenShopForLives: () => void;
}

export function HomeModeCards({
  theme,
  economy,
  lifeCountdownText,
  completedCount,
  continueLevelId,
  colorTilesLevel,
  colorTilesCompletedCount,
  onPlay,
  onOpenLevels,
  onOpenEndless,
  onOpenColorTiles,
  onOpenColorTilesMap,
  onOpenShopForLives,
}: HomeModeCardsProps) {
  const { t } = useI18n();
  const campaignPct = Math.min(100, Math.round((completedCount / 200) * 100));
  const colorTilesPct = Math.min(100, Math.round((colorTilesCompletedCount / 100) * 100));
  const primaryLabel =
    completedCount > 0 ? t('home.continue', { id: continueLevelId }) : t('common.play');

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 372,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {/* 1. Featured Campaign Hero Card */}
      <section
        data-testid="home-campaign-card"
        style={{
          width: '100%',
          padding: 13,
          borderRadius: 20,
          background: theme.isDark
            ? `linear-gradient(155deg, ${theme.shell.cardTop}, rgba(15,23,42,0.92))`
            : `linear-gradient(155deg, #FFFFFF, ${theme.shell.cardBg})`,
          border: `1.5px solid ${theme.text.accent}`,
          boxShadow: `0 5px 0 ${theme.shell.cardLip}, 0 14px 28px ${theme.shell.heroGlow}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 11,
                background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
                color: theme.shell.primaryCtaText,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
                fontWeight: 900,
                flexShrink: 0,
                boxShadow: `0 2.5px 0 ${theme.shell.primaryCtaLip}`,
              }}
            >
              ▦
            </span>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 900,
                  color: theme.text.primary,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {t('home.campaign')}
              </div>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  color: theme.text.secondary,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {t('home.campaignProgress', { done: Math.min(200, completedCount) })}
              </div>
            </div>
          </div>

          {/* Live Lives Pill */}
          <button
            type="button"
            className="tactile-btn"
            data-testid="home-lives-btn"
            onClick={onOpenShopForLives}
            style={{
              height: 29,
              paddingInline: 9,
              borderRadius: 999,
              backgroundColor: theme.isDark ? 'rgba(239,68,68,0.16)' : '#FFF1F2',
              border: `1.5px solid ${theme.mechanics.lifeHeart}`,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 10.5,
              fontWeight: 900,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <span style={{ color: theme.mechanics.lifeHeart }}>♥</span>
            <span data-testid="home-lives-val">
              {economy.lives}/{MAX_LIVES}
            </span>
            {economy.lives < MAX_LIVES && (
              <span style={{ fontSize: 9, color: theme.text.secondary }}>
                {lifeCountdownText}
              </span>
            )}
          </button>
        </div>

        {/* Sleek Campaign Progress Bar */}
        <div
          style={{
            width: '100%',
            height: 7,
            borderRadius: 99,
            backgroundColor: theme.surface.button,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${Math.max(campaignPct, completedCount > 0 ? 3 : 0)}%`,
              height: '100%',
              borderRadius: 99,
              background: `linear-gradient(90deg, ${theme.shell.primaryCtaStart}, ${theme.mechanics.starFilled})`,
              transition: 'width 240ms ease',
            }}
          />
        </div>

        {/* Play + Map Action Row */}
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="home-play-btn"
            onClick={() => onPlay(continueLevelId)}
            style={{
              flex: 1,
              minWidth: 0,
              height: 48,
              paddingInline: 12,
              borderRadius: 14,
              background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
              color: theme.shell.primaryCtaText,
              fontSize: 14,
              fontWeight: 900,
              letterSpacing: '0.02em',
              border: '1px solid rgba(255,255,255,0.28)',
              boxShadow: `0 4px 0 ${theme.shell.primaryCtaLip}, 0 8px 16px ${theme.shell.heroGlow}`,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {primaryLabel}
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="home-levels-btn"
            aria-label={t('home.campaignMap')}
            onClick={onOpenLevels}
            style={{
              minWidth: 74,
              height: 48,
              paddingInline: 10,
              borderRadius: 14,
              background: `linear-gradient(180deg, ${theme.shell.secondaryCtaTop}, ${theme.shell.secondaryCtaBg})`,
              border: `1.5px solid ${theme.shell.cardBorder}`,
              boxShadow: `0 4px 0 ${theme.shell.secondaryCtaLip}`,
              color: theme.text.primary,
              fontSize: 11.5,
              fontWeight: 900,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: 14, lineHeight: 1 }}>🗺</span>
            <span style={{ fontSize: 9.5, whiteSpace: 'nowrap' }}>{t('home.campaignMap')}</span>
          </button>
        </div>
      </section>

      {/* 2. Endless Mode (4-Mode Hub) Card */}
      <button
        type="button"
        className="tactile-btn"
        data-testid="home-endless-btn"
        onClick={onOpenEndless}
        style={{
          width: '100%',
          minHeight: 62,
          padding: '10px 13px',
          borderRadius: 18,
          background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
          border: `1.5px solid ${theme.blocks.cobalt.face}`,
          boxShadow: `0 4px 0 ${theme.shell.cardLip}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              backgroundColor: theme.isDark ? 'rgba(59,130,246,0.22)' : '#EFF6FF',
              border: `1.5px solid ${theme.blocks.cobalt.face}`,
              color: theme.blocks.cobalt.face,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 19,
              fontWeight: 900,
              flexShrink: 0,
            }}
          >
            ♾
          </span>
          <div style={{ textAlign: 'left', minWidth: 0 }}>
            <div
              style={{
                fontSize: 14,
                fontWeight: 900,
                color: theme.text.primary,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {t('home.endless')}
            </div>
            <div
              style={{
                fontSize: 10.2,
                fontWeight: 700,
                color: theme.text.secondary,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {t('home.endlessHubSub')}
            </div>
          </div>
        </div>
        <span
          style={{
            padding: '4px 9px',
            borderRadius: 999,
            backgroundColor: theme.isDark ? 'rgba(59,130,246,0.22)' : '#EFF6FF',
            border: `1px solid ${theme.blocks.cobalt.face}`,
            color: theme.isDark ? '#93C5FD' : '#1D4ED8',
            fontSize: 10,
            fontWeight: 900,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          🏆 {economy.endlessHighScore}
        </span>
      </button>

      {/* 3. Color Tiles Mode Card + Direct Map Button */}
      <div style={{ display: 'flex', gap: 8, width: '100%' }}>
        <button
          type="button"
          className="tactile-btn"
          data-testid="home-color-tiles-btn"
          onClick={onOpenColorTiles}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 62,
            padding: '9px 12px',
            borderRadius: 18,
            background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
            border: '1.5px solid #10B981',
            boxShadow: `0 4px 0 ${theme.shell.cardLip}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <span
                style={{
                  width: 30,
                  height: 30,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 2.5,
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <span style={{ borderRadius: 4, backgroundColor: '#F59E0B' }} />
                <span style={{ borderRadius: 4, backgroundColor: '#2563EB' }} />
                <span style={{ borderRadius: 4, backgroundColor: '#E11D48' }} />
                <span style={{ borderRadius: 4, backgroundColor: '#10B981' }} />
              </span>
              <div style={{ textAlign: 'left', minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 900,
                    color: theme.text.primary,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {t('home.colorTiles')}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: theme.text.secondary,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {t('home.colorTilesSub')}
                </div>
              </div>
            </div>
            <span
              data-testid="home-color-tiles-badge"
              style={{
                padding: '3px 7px',
                borderRadius: 999,
                backgroundColor: theme.isDark ? 'rgba(16,185,129,0.22)' : '#ECFDF5',
                border: '1px solid #10B981',
                color: theme.isDark ? '#6EE7B7' : '#047857',
                fontSize: 9.2,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {t('home.colorTilesBadge', { id: colorTilesLevel })}
            </span>
          </div>
          <div style={{ width: '100%', height: 5, borderRadius: 99, backgroundColor: theme.surface.button, overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.max(colorTilesPct, colorTilesCompletedCount > 0 ? 4 : 0)}%`,
                height: '100%',
                borderRadius: 99,
                background: 'linear-gradient(90deg, #10B981, #34D399)',
                transition: 'width 240ms ease',
              }}
            />
          </div>
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="home-color-tiles-map-btn"
          aria-label={t('colorTiles.levelsBtn')}
          onClick={onOpenColorTilesMap}
          style={{
            width: 54,
            minHeight: 62,
            flexShrink: 0,
            borderRadius: 18,
            background: theme.isDark
              ? 'linear-gradient(180deg, rgba(16,185,129,0.26), rgba(16,185,129,0.16))'
              : 'linear-gradient(180deg, #ECFDF5, #D1FAE5)',
            border: '1.5px solid #10B981',
            boxShadow: `0 4px 0 ${theme.shell.cardLip}`,
            color: theme.isDark ? '#6EE7B7' : '#047857',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="20" height="20" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
            <rect x="1.5" y="1.5" width="4" height="4" rx="1" />
            <rect x="7" y="1.5" width="4" height="4" rx="1" />
            <rect x="12.5" y="1.5" width="4" height="4" rx="1" />
            <rect x="1.5" y="7" width="4" height="4" rx="1" />
            <rect x="7" y="7" width="4" height="4" rx="1" />
            <rect x="12.5" y="7" width="4" height="4" rx="1" />
            <rect x="1.5" y="12.5" width="4" height="4" rx="1" />
            <rect x="7" y="12.5" width="4" height="4" rx="1" />
            <rect x="12.5" y="12.5" width="4" height="4" rx="1" />
          </svg>
        </button>
      </div>
    </div>
  );
}
