import { ENABLE_EXPERIMENTAL_MODES } from '../../config/featureFlags';
import { MAX_LIVES, type EconomyState } from '../../core/EconomyStore';
import {
  COLOR_TILES_TOTAL_LEVELS,
  PRISM_MAX_LIVES,
} from '../../core/colorTiles/colorTilesTypes';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { useI18n } from '../../i18n';
import {
  CampaignVaultIcon,
  ColorTilesClusterIcon,
  EndlessPrismIcon,
  HeartIcon,
  MapCompassIcon,
  MetallicStar3D,
  ModeCardBackdrop,
  TrophyCupIcon,
} from '../art/UiIllustrationKit';

interface HomeModeCardsProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  lifeCountdownText: string;
  completedCount: number;
  continueLevelId: number;
  colorTilesStage: number;
  colorTilesLevel: number;
  colorTilesCompletedCount: number;
  colorTilesTotalStars: number;
  colorTilesLives: number;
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
  colorTilesStage,
  colorTilesLevel,
  colorTilesCompletedCount,
  colorTilesTotalStars,
  colorTilesLives,
  onPlay,
  onOpenLevels,
  onOpenEndless,
  onOpenColorTiles,
  onOpenColorTilesMap,
  onOpenShopForLives,
}: HomeModeCardsProps) {
  const { t } = useI18n();
  const campaignPct = Math.min(100, Math.round((completedCount / 200) * 100));
  const colorTilesPct = Math.min(100, Math.round((colorTilesCompletedCount / COLOR_TILES_TOTAL_LEVELS) * 100));
  const primaryLabel =
    completedCount > 0 ? t('home.continue', { id: continueLevelId }) : t('common.play');
  const prismPrimaryLabel =
    colorTilesCompletedCount > 0 ? t('home.continue', { id: colorTilesLevel }) : t('common.play');

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 372,
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
      }}
    >
      {/* 1. Featured Campaign Hero Card */}
      <section
        data-testid="home-campaign-card"
        style={{
          width: '100%',
          padding: '11px 12px',
          borderRadius: 20,
          background: theme.isDark
            ? `linear-gradient(155deg, ${theme.shell.cardTop}, rgba(15,23,42,0.92))`
            : `linear-gradient(155deg, #FFFFFF, ${theme.shell.cardBg})`,
          border: `1.5px solid ${theme.text.accent}`,
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 5px 0 ${theme.shell.cardLip}, 0 12px 24px ${theme.shell.heroGlow}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <ModeCardBackdrop mode="campaign" />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <CampaignVaultIcon size={36} />
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 14.5,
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
                  fontSize: 10.2,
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
              height: 28,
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
            <HeartIcon size={12} />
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

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="home-play-btn"
            data-ui-sound="confirm"
            onClick={() => onPlay(continueLevelId)}
            style={{
              flex: 1,
              minWidth: 0,
              height: 44,
              paddingInline: 12,
              borderRadius: 14,
              background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
              color: theme.shell.primaryCtaText,
              fontSize: 13.5,
              fontWeight: 900,
              letterSpacing: '0.02em',
              border: '1px solid rgba(255,255,255,0.28)',
              boxShadow: `0 3.5px 0 ${theme.shell.primaryCtaLip}, 0 8px 14px ${theme.shell.heroGlow}`,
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
              minWidth: 72,
              height: 44,
              paddingInline: 9,
              borderRadius: 14,
              background: `linear-gradient(180deg, ${theme.shell.secondaryCtaTop}, ${theme.shell.secondaryCtaBg})`,
              border: `1.5px solid ${theme.shell.cardBorder}`,
              boxShadow: `0 3.5px 0 ${theme.shell.secondaryCtaLip}`,
              color: theme.text.primary,
              fontSize: 11,
              fontWeight: 900,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              flexShrink: 0,
            }}
          >
            <MapCompassIcon size={16} />
            <span style={{ fontSize: 9.2, whiteSpace: 'nowrap' }}>{t('home.campaignMap')}</span>
          </button>
        </div>
      </section>

      {/* 2. Featured Prism Shift Hero Card — exact same width & height as Campaign */}
      <section
        data-testid="home-prism-card"
        style={{
          width: '100%',
          padding: '11px 12px',
          borderRadius: 20,
          background: theme.isDark
            ? `linear-gradient(155deg, ${theme.shell.cardTop}, rgba(6,78,59,0.52))`
            : `linear-gradient(155deg, #FFFFFF, #ECFDF5)`,
          border: '1.5px solid #10B981',
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 5px 0 ${theme.shell.cardLip}, 0 12px 24px rgba(16,185,129,0.16)`,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <ModeCardBackdrop mode="colorTiles" />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <ColorTilesClusterIcon size={36} />
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 14.5,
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
                  fontSize: 10.2,
                  fontWeight: 800,
                  color: theme.text.secondary,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                <span>{t('home.prismProgress', { stage: colorTilesStage, id: colorTilesLevel })}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: theme.mechanics.starFilled }}>
                  <MetallicStar3D filled size={11} /> {colorTilesTotalStars}
                </span>
              </div>
            </div>
          </div>

          {/* Independent Prism Lives Pill */}
          <span
            data-testid="home-prism-lives"
            style={{
              height: 28,
              paddingInline: 9,
              borderRadius: 999,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.2)' : '#ECFDF5',
              border: `1.5px solid ${colorTilesLives === 0 ? '#F43F5E' : '#10B981'}`,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 10.5,
              fontWeight: 900,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <HeartIcon size={12} /> {colorTilesLives}/{PRISM_MAX_LIVES}
          </span>
        </div>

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
              width: `${Math.max(colorTilesPct, colorTilesCompletedCount > 0 ? 3 : 0)}%`,
              height: '100%',
              borderRadius: 99,
              background: 'linear-gradient(90deg, #10B981, #34D399)',
              transition: 'width 240ms ease',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="home-color-tiles-btn"
            data-ui-sound="confirm"
            onClick={onOpenColorTiles}
            style={{
              flex: 1,
              minWidth: 0,
              height: 44,
              paddingInline: 12,
              borderRadius: 14,
              background: 'linear-gradient(180deg, #34D399, #059669)',
              color: '#FFFFFF',
              fontSize: 13.5,
              fontWeight: 900,
              letterSpacing: '0.02em',
              border: '1px solid rgba(255,255,255,0.28)',
              boxShadow: '0 3.5px 0 #047857, 0 8px 14px rgba(16,185,129,0.26)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {prismPrimaryLabel}
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="home-color-tiles-map-btn"
            aria-label={t('home.campaignMap')}
            onClick={onOpenColorTilesMap}
            style={{
              minWidth: 72,
              height: 44,
              paddingInline: 9,
              borderRadius: 14,
              background: theme.isDark
                ? 'linear-gradient(180deg, rgba(16,185,129,0.26), rgba(16,185,129,0.16))'
                : 'linear-gradient(180deg, #ECFDF5, #D1FAE5)',
              border: '1.5px solid #10B981',
              boxShadow: `0 3.5px 0 ${theme.shell.secondaryCtaLip}`,
              color: theme.isDark ? '#6EE7B7' : '#047857',
              fontSize: 11,
              fontWeight: 900,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              flexShrink: 0,
            }}
          >
            <MapCompassIcon size={16} />
            <span style={{ fontSize: 9.2, whiteSpace: 'nowrap' }}>{t('home.campaignMap')}</span>
          </button>
        </div>
      </section>

      {/* 3. Endless Mode (4-Mode Hub) Card */}
      <button
        type="button"
        className="tactile-btn"
        data-testid="home-endless-btn"
        data-ui-sound="confirm"
        onClick={onOpenEndless}
        style={{
          width: '100%',
          minHeight: 56,
          padding: '8px 12px',
          borderRadius: 18,
          background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
          border: `1.5px solid ${theme.blocks.cobalt.face}`,
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 4px 0 ${theme.shell.cardLip}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <ModeCardBackdrop mode="endless" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, position: 'relative' }}>
          <EndlessPrismIcon size={34} />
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
              {t('home.endless')}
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
              {ENABLE_EXPERIMENTAL_MODES ? t('home.endlessHubSub') : t('home.endlessSub')}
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
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            whiteSpace: 'nowrap',
            flexShrink: 0,
            position: 'relative',
          }}
        >
          <TrophyCupIcon size={13} /> {economy.endlessHighScore}
        </span>
      </button>
    </div>
  );
}
