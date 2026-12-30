import { useState } from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  COLOR_TILES_EXTRA_MOVES_COST,
  COLOR_TILES_STAGES_COUNT,
  COLOR_TILES_TOTAL_LEVELS,
  PRISM_MAX_LIVES,
  PRISM_REVIVE_GEM_COST,
  getStageRange,
} from '../../core/colorTiles/colorTilesTypes';
import { useI18n } from '../../i18n';
import { GemIcon, HeartIcon, MetallicStar3D } from '../art/UiIllustrationKit';

export interface WinSummaryInfo {
  levelId: number;
  stage: number;
  stars: 1 | 2 | 3;
  coins: number;
  gems: number;
  isStageFinale: boolean;
  unlockedNewStage: boolean;
}

export function ColorTilesWinModal({
  theme,
  summary,
  onNext,
  onOpenMap,
  onHome,
}: {
  theme: ThemeDefinition;
  summary: WinSummaryInfo;
  onNext: () => void;
  onOpenMap: () => void;
  onHome: () => void;
}) {
  const { t } = useI18n();
  const isFinalAll = summary.levelId >= COLOR_TILES_TOTAL_LEVELS;
  const nextStage = Math.min(COLOR_TILES_STAGES_COUNT, summary.stage + 1);

  return (
    <div
      data-testid="ct-win-modal"
      className="modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="modal-card"
        style={{
          width: '100%',
          maxWidth: 332,
          borderRadius: 22,
          padding: 20,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${summary.isStageFinale ? '#F59E0B' : theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}`,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 11,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ transform: i === 2 ? 'translateY(-4px) scale(1.15)' : undefined }}>
              <MetallicStar3D filled={i <= summary.stars} size={34} />
            </div>
          ))}
        </div>

        <h2 style={{ fontSize: 20, fontWeight: 900 }}>
          {summary.isStageFinale
            ? t('colorTiles.stageClearedTitle', { stage: summary.stage })
            : t('colorTiles.winTitle', { id: summary.levelId })}
        </h2>

        {summary.isStageFinale && (
          <div
            data-testid="ct-stage-cleared-banner"
            style={{
              padding: '8px 10px',
              borderRadius: 12,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.2)' : '#ECFDF5',
              border: '1.5px solid #10B981',
              color: theme.isDark ? '#6EE7B7' : '#047857',
              fontSize: 11.5,
              fontWeight: 900,
              lineHeight: 1.35,
            }}
          >
            {summary.unlockedNewStage && !isFinalAll
              ? t('colorTiles.stageUnlockedNext', { stage: nextStage })
              : t('colorTiles.stageClearedSub')}
          </div>
        )}

        <p style={{ fontSize: 13, fontWeight: 800, color: theme.text.secondary, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <span>{t('colorTiles.winSub', { coins: summary.coins })}</span>
          {summary.gems > 0 && (
            <span style={{ color: '#0EA5B7', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              +{summary.gems} <GemIcon size={13} />
            </span>
          )}
        </p>

        <button
          type="button"
          className="tactile-btn"
          data-testid="ct-next-btn"
          data-ui-sound="confirm"
          onClick={onNext}
          style={{
            height: 46,
            borderRadius: 14,
            background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
            color: theme.shell.primaryCtaText,
            fontSize: 14,
            fontWeight: 900,
            boxShadow: `0 3.5px 0 ${theme.shell.primaryCtaLip}`,
          }}
        >
          {isFinalAll ? t('colorTiles.allDone') : t('colorTiles.nextLevel')}
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            type="button"
            className="tactile-btn"
            onClick={onOpenMap}
            style={{
              height: 38,
              borderRadius: 11,
              backgroundColor: theme.shell.cardBg,
              border: `1px solid ${theme.shell.cardBorder}`,
              color: theme.text.primary,
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            {t('colorTiles.levelsBtn')}
          </button>
          <button
            type="button"
            className="tactile-btn"
            data-testid="ct-win-home-btn"
            data-ui-sound="back"
            onClick={onHome}
            style={{
              height: 38,
              borderRadius: 11,
              backgroundColor: theme.background.app,
              border: `1px solid ${theme.surface.panelBorder}`,
              color: theme.text.primary,
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            {t('win.home')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ColorTilesLostModal({
  theme,
  prismLives,
  extraMovesOwned,
  onUseExtraMoves,
  onBuyExtraMoves,
  onRetryLoseLife,
}: {
  theme: ThemeDefinition;
  prismLives: number;
  extraMovesOwned: number;
  onUseExtraMoves: () => void;
  onBuyExtraMoves: () => void;
  onRetryLoseLife: () => void;
}) {
  const { t } = useI18n();
  return (
    <div
      data-testid="ct-lost-modal"
      className="modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="modal-card"
        style={{
          width: '100%',
          maxWidth: 326,
          borderRadius: 22,
          padding: 20,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}`,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <h2 style={{ fontSize: 20, fontWeight: 900 }}>{t('colorTiles.outOfMoves')}</h2>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            margin: '0 auto',
            padding: '4px 12px',
            borderRadius: 999,
            backgroundColor: theme.isDark ? 'rgba(239,68,68,0.16)' : '#FFF1F2',
            border: '1px solid #F43F5E',
            fontSize: 12,
            fontWeight: 900,
          }}
        >
          <HeartIcon size={14} /> {prismLives}/{PRISM_MAX_LIVES}
        </div>

        {extraMovesOwned > 0 && (
          <button
            type="button"
            className="tactile-btn"
            data-testid="ct-lost-use-extra-btn"
            onClick={onUseExtraMoves}
            style={{
              height: 44,
              borderRadius: 13,
              background: 'linear-gradient(180deg, #10B981, #059669)',
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 900,
              boxShadow: '0 3px 0 #047857',
            }}
          >
            {t('colorTiles.useExtraMoves', { count: extraMovesOwned })}
          </button>
        )}

        <button
          type="button"
          className="tactile-btn"
          data-testid="ct-buy-moves-btn"
          onClick={onBuyExtraMoves}
          style={{
            height: 44,
            borderRadius: 13,
            backgroundColor: '#F59E0B',
            color: '#23262B',
            fontSize: 13,
            fontWeight: 900,
            boxShadow: '0 3px 0 #B45309',
          }}
        >
          {t('colorTiles.buyMoves', { cost: COLOR_TILES_EXTRA_MOVES_COST })}
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="ct-retry-btn"
          onClick={onRetryLoseLife}
          style={{
            height: 42,
            borderRadius: 13,
            backgroundColor: theme.shell.cardBg,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            color: theme.text.primary,
            fontSize: 12.5,
            fontWeight: 800,
          }}
        >
          {t('colorTiles.retryLife')}
        </button>
      </div>
    </div>
  );
}

export function ColorTilesOutOfLivesModal({
  theme,
  levelId,
  stage,
  gems,
  onReviveAd,
  onReviveGems,
  onResetStage,
}: {
  theme: ThemeDefinition;
  levelId: number;
  stage: number;
  gems: number;
  onReviveAd: () => Promise<boolean>;
  onReviveGems: () => boolean;
  onResetStage: () => void;
}) {
  const { t } = useI18n();
  const [busyAd, setBusyAd] = useState(false);
  const [warn, setWarn] = useState<string | null>(null);
  const { start: stageStart } = getStageRange(stage);

  return (
    <div
      data-testid="ct-out-of-lives-modal"
      className="modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(6px)',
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
        style={{
          width: '100%',
          maxWidth: 334,
          borderRadius: 22,
          padding: 20,
          backgroundColor: theme.surface.modalCard,
          border: '2px solid #F43F5E',
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 22px 46px rgba(0,0,0,0.34)`,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
          <HeartIcon size={28} />
          <span style={{ fontSize: 18, fontWeight: 900, color: '#F43F5E' }}>0/{PRISM_MAX_LIVES}</span>
        </div>
        <h2 style={{ fontSize: 19, fontWeight: 900 }}>{t('colorTiles.outOfLivesTitle')}</h2>
        <p style={{ fontSize: 12, fontWeight: 700, color: theme.text.secondary, lineHeight: 1.4 }}>
          {t('colorTiles.outOfLivesSub', { id: levelId })}
        </p>

        {warn && (
          <div style={{ padding: '6px 10px', borderRadius: 10, backgroundColor: '#FEECEC', color: '#B91C1C', fontSize: 11.5, fontWeight: 800 }}>
            {warn}
          </div>
        )}

        <button
          type="button"
          className="tactile-btn"
          data-testid="ct-revive-ad-btn"
          disabled={busyAd}
          onClick={async () => {
            setBusyAd(true);
            const ok = await onReviveAd();
            setBusyAd(false);
            if (!ok) setWarn(t('ad.dismissedEarly'));
          }}
          style={{
            height: 46,
            borderRadius: 13,
            background: 'linear-gradient(180deg, #10B981, #059669)',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 900,
            boxShadow: '0 3px 0 #047857',
          }}
        >
          {busyAd ? '…' : t('colorTiles.reviveAd')}
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="ct-revive-gems-btn"
          onClick={() => {
            if (!onReviveGems()) setWarn(t('common.lowGems'));
          }}
          style={{
            height: 44,
            borderRadius: 13,
            background: gems >= PRISM_REVIVE_GEM_COST
              ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
              : theme.surface.buttonDisabled,
            color: gems >= PRISM_REVIVE_GEM_COST ? '#FFFFFF' : theme.text.muted,
            fontSize: 13,
            fontWeight: 900,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
          }}
        >
          {t('colorTiles.reviveGems', { cost: PRISM_REVIVE_GEM_COST })} <GemIcon size={13} />
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="ct-reset-stage-btn"
          onClick={onResetStage}
          style={{
            height: 40,
            borderRadius: 12,
            backgroundColor: theme.shell.cardBg,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            color: theme.text.secondary,
            fontSize: 11.5,
            fontWeight: 800,
          }}
        >
          {t('colorTiles.resetStageBtn', { stage, start: stageStart })}
        </button>
      </div>
    </div>
  );
}

export function ColorTilesResetConfirmModal({
  theme,
  stage,
  prismLives,
  onConfirm,
  onCancel,
}: {
  theme: ThemeDefinition;
  stage: number;
  prismLives: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const { start: stageStart } = getStageRange(stage);
  const isLastLife = prismLives <= 1;

  return (
    <div
      data-testid="ct-reset-confirm-modal"
      className="modal-backdrop"
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 105,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 320,
          borderRadius: 20,
          padding: 18,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${isLastLife ? '#F43F5E' : theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}`,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <h3 style={{ fontSize: 17, fontWeight: 900 }}>{t('colorTiles.resetConfirmTitle')}</h3>
        <p style={{ fontSize: 12, fontWeight: 700, color: theme.text.secondary, lineHeight: 1.4 }}>
          {t('colorTiles.resetConfirmBody', { lives: prismLives, max: PRISM_MAX_LIVES })}
        </p>
        {isLastLife && (
          <div
            style={{
              padding: '7px 10px',
              borderRadius: 10,
              backgroundColor: theme.isDark ? 'rgba(244,63,94,0.2)' : '#FFF1F2',
              border: '1px solid #F43F5E',
              color: theme.isDark ? '#FDA4AF' : '#BE123C',
              fontSize: 11.2,
              fontWeight: 800,
            }}
          >
            {t('colorTiles.resetConfirmLastLife', { stage, start: stageStart })}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            type="button"
            className="tactile-btn"
            onClick={onCancel}
            style={{
              height: 40,
              borderRadius: 11,
              backgroundColor: theme.shell.cardBg,
              border: `1px solid ${theme.shell.cardBorder}`,
              color: theme.text.primary,
              fontSize: 12.5,
              fontWeight: 800,
            }}
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            className="tactile-btn"
            data-testid="ct-reset-confirm-btn"
            onClick={onConfirm}
            style={{
              height: 40,
              borderRadius: 11,
              backgroundColor: '#E11D48',
              color: '#FFFFFF',
              fontSize: 12.5,
              fontWeight: 900,
            }}
          >
            {t('colorTiles.resetConfirmBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
