import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  COLOR_TILES_STAGES_COUNT,
  COLOR_TILES_TOTAL_LEVELS,
  PRISM_MAX_LIVES,
  PRISM_STAGE_CHEST_MAX_STARS,
  PRISM_STAGE_CHEST_MID_STARS,
  getStageRange,
  getStageStars,
  getTotalColorTilesStars,
  type ColorTilesProgress,
  type StageChestReward,
} from '../../core/colorTiles/colorTilesTypes';
import { soundEngine } from '../../audio/SoundEngine';
import { useI18n } from '../../i18n';
import { HeartIcon, MetallicStar3D, RewardChestIcon } from '../art/UiIllustrationKit';

interface ColorTilesMapModalProps {
  theme: ThemeDefinition;
  progress: ColorTilesProgress;
  unlockedLevel: number;
  activeLevelId: number;
  onSelectLevel: (levelId: number) => void;
  onClaimChest: (stage: number, milestone: 20 | 30) => StageChestReward | null;
  onClose: () => void;
}

const STAGE_GROUPS = [
  { key: '1-10', start: 1, end: 10 },
  { key: '11-20', start: 11, end: 20 },
  { key: '21-30', start: 21, end: 30 },
] as const;

function getStageColor(stage: number): string {
  if (stage <= 3) return '#10B981';
  if (stage <= 7) return '#3B82F6';
  if (stage <= 12) return '#F59E0B';
  if (stage <= 18) return '#EA580C';
  if (stage <= 24) return '#8B5CF6';
  return '#E11D48';
}

function getStageTierKey(stage: number): string {
  if (stage <= 3) return 'colorTiles.tier.warmup';
  if (stage <= 7) return 'colorTiles.tier.classic';
  if (stage <= 12) return 'colorTiles.tier.tactical';
  if (stage <= 18) return 'colorTiles.tier.expert';
  if (stage <= 24) return 'colorTiles.tier.master';
  return 'colorTiles.tier.legend';
}

export function ColorTilesMapModal({
  theme,
  progress,
  unlockedLevel,
  activeLevelId,
  onSelectLevel,
  onClaimChest,
  onClose,
}: ColorTilesMapModalProps) {
  const { t } = useI18n();
  const completedSet = new Set(progress.completedLevels);
  const totalStars = getTotalColorTilesStars(progress);
  const [shakingId, setShakingId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [rangeKey, setRangeKey] = useState<'1-10' | '11-20' | '21-30'>(() => {
    if (progress.activeStage <= 10) return '1-10';
    if (progress.activeStage <= 20) return '11-20';
    return '21-30';
  });
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const warnTimerRef = useRef<number | null>(null);

  const showNotice = (msg: string) => {
    setToast(msg);
    if (warnTimerRef.current !== null) window.clearTimeout(warnTimerRef.current);
    warnTimerRef.current = window.setTimeout(() => {
      setToast(null);
      warnTimerRef.current = null;
    }, 2000);
  };

  const handleLockedTap = (id: number) => {
    soundEngine.playLockedShake();
    setShakingId(id);
    showNotice(`🔒 ${t('levels.lockedWarn', { n: unlockedLevel })}`);
    window.setTimeout(() => setShakingId((cur) => (cur === id ? null : cur)), 360);
  };

  const jumpToRange = (key: '1-10' | '11-20' | '21-30', startStage: number) => {
    soundEngine.playUiClick();
    setRangeKey(key);
    const el = scrollRef.current?.querySelector(`[data-testid="ct-stage-card-${startStage}"]`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const modalContent = (
    <div
      data-testid="ct-map-modal"
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        color: theme.text.primary,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 382,
          maxHeight: '88dvh',
          borderRadius: 22,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 22px 46px rgba(0,0,0,0.32)`,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '12px 14px 9px',
            borderBottom: `1px solid ${theme.surface.panelBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h2 style={{ fontSize: 16.5, fontWeight: 900 }}>{t('colorTiles.mapTitle')}</h2>
            <p style={{ fontSize: 10.5, fontWeight: 800, color: theme.text.secondary, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>{completedSet.size}/{COLOR_TILES_TOTAL_LEVELS}</span>
              <span>·</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: theme.mechanics.starFilled }}>
                <MetallicStar3D filled size={12} /> {totalStars}/{COLOR_TILES_TOTAL_LEVELS * 3}
              </span>
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <span
              data-testid="ct-map-lives-pill"
              style={{
                height: 28,
                paddingInline: 8,
                borderRadius: 999,
                backgroundColor: theme.isDark ? 'rgba(16,185,129,0.2)' : '#ECFDF5',
                border: `1.5px solid ${progress.prismLives === 0 ? '#F43F5E' : '#10B981'}`,
                fontSize: 11,
                fontWeight: 900,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <HeartIcon size={12} /> {progress.prismLives}/{PRISM_MAX_LIVES}
            </span>

            <button
              type="button"
              className="tactile-btn"
              onClick={onClose}
              aria-label={t('common.close')}
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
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
        </div>

        {/* Range Quick-Jump Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 5,
            padding: '7px 12px',
            borderBottom: `1px solid ${theme.surface.panelBorder}`,
            flexShrink: 0,
          }}
        >
          {STAGE_GROUPS.map((g) => {
            const active = rangeKey === g.key;
            return (
              <button
                key={g.key}
                type="button"
                data-testid={`ct-range-${g.key}`}
                onClick={() => jumpToRange(g.key, g.start)}
                style={{
                  height: 30,
                  borderRadius: 9,
                  backgroundColor: active ? '#10B981' : theme.surface.button,
                  color: active ? '#FFFFFF' : theme.text.secondary,
                  fontSize: 10.5,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                }}
              >
                {t('colorTiles.stageRange', { start: g.start, end: g.end })}
              </button>
            );
          })}
        </div>

        {/* 30 Stage Cards */}
        <div
          ref={scrollRef}
          className="level-grid-scroll"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: '10px 12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
          }}
        >
          {Array.from({ length: COLOR_TILES_STAGES_COUNT }, (_, idx) => {
            const stage = idx + 1;
            const { start, end } = getStageRange(stage);
            const stageColor = getStageColor(stage);
            const stageStars = getStageStars(progress, stage);
            const stageLocked = stage > progress.unlockedStage;
            const isActiveStage = stage === progress.activeStage;
            const midClaimed = progress.claimedStageChests.includes(`${stage}_20`);
            const maxClaimed = progress.claimedStageChests.includes(`${stage}_30`);
            const midReady = !midClaimed && stageStars >= PRISM_STAGE_CHEST_MID_STARS;
            const maxReady = !maxClaimed && stageStars >= PRISM_STAGE_CHEST_MAX_STARS;

            return (
              <section
                key={stage}
                data-testid={`ct-stage-card-${stage}`}
                style={{
                  padding: 10,
                  borderRadius: 15,
                  backgroundColor: theme.shell.cardBg,
                  border: isActiveStage
                    ? '2px solid #10B981'
                    : `1px solid ${stageLocked ? theme.surface.panelBorder : `${stageColor}66`}`,
                  opacity: stageLocked ? 0.72 : 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span
                      style={{
                        padding: '2px 7px',
                        borderRadius: 7,
                        backgroundColor: `${stageColor}24`,
                        color: stageColor,
                        fontSize: 10.5,
                        fontWeight: 900,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {t('colorTiles.stageLabel', { stage })}
                    </span>
                    <span style={{ fontSize: 10.5, fontWeight: 800, color: theme.text.secondary, whiteSpace: 'nowrap' }}>
                      {stageLocked ? '🔒 ' : ''}{t(getStageTierKey(stage))} · {start}–{end}
                    </span>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 900, color: theme.mechanics.starFilled, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}>
                    <MetallicStar3D filled size={12} /> {stageStars}/30
                  </span>
                </div>

                {/* 10 Level Nodes (5x2) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5 }}>
                  {Array.from({ length: 10 }, (_, j) => {
                    const id = start + j;
                    const done = completedSet.has(id);
                    const isLocked = stageLocked || id > unlockedLevel;
                    const isActive = !isLocked && id === activeLevelId;
                    const isBoss = id % 10 === 0;
                    const stars = progress.starsByLevel[id] ?? 0;

                    return (
                      <button
                        key={id}
                        type="button"
                        data-ct-level-btn={id}
                        data-ct-locked={isLocked ? 'true' : 'false'}
                        className={shakingId === id ? 'lock-shake tactile-btn' : 'tactile-btn'}
                        onClick={() => {
                          if (isLocked) {
                            handleLockedTap(id);
                            return;
                          }
                          onSelectLevel(id);
                          onClose();
                        }}
                        style={{
                          height: 42,
                          borderRadius: 10,
                          opacity: isLocked ? 0.52 : 1,
                          backgroundColor: isLocked
                            ? theme.isDark ? 'rgba(30,41,59,0.5)' : 'rgba(148,163,184,0.16)'
                            : done
                              ? `${stageColor}24`
                              : theme.surface.modalCard,
                          border: isActive
                            ? `2.2px solid ${theme.text.accent}`
                            : isBoss && !isLocked
                              ? '1.5px solid #F59E0B'
                              : done
                                ? `1.5px solid ${stageColor}`
                                : `1px solid ${theme.surface.panelBorder}`,
                          color: isLocked ? theme.text.secondary : theme.text.primary,
                          fontSize: 11.5,
                          fontWeight: 900,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 1,
                          lineHeight: 1,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                          {isBoss && !isLocked ? '👑' : ''}
                          {id}
                        </span>
                        {isLocked ? (
                          <span style={{ fontSize: 8.5 }}>🔒</span>
                        ) : done ? (
                          <span style={{ fontSize: 8, color: '#F59E0B', letterSpacing: -0.5 }}>
                            {'★'.repeat(stars)}{'☆'.repeat(Math.max(0, 3 - stars))}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {/* Stage Star Progress & 20★ / 30★ Chests */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1 }}>
                  <div style={{ flex: 1, height: 6, borderRadius: 99, backgroundColor: theme.surface.button, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, Math.round((stageStars / 30) * 100))}%`,
                        height: '100%',
                        borderRadius: 99,
                        background: `linear-gradient(90deg, ${stageColor}, #F59E0B)`,
                      }}
                    />
                  </div>
                  {([20, 30] as const).map((milestone) => {
                    const claimed = milestone === 20 ? midClaimed : maxClaimed;
                    const ready = milestone === 20 ? midReady : maxReady;
                    return (
                      <button
                        key={milestone}
                        type="button"
                        data-testid={`ct-chest-${stage}-${milestone}`}
                        className={ready ? 'chest-ready-pulse tactile-btn' : 'tactile-btn'}
                        onClick={() => {
                          if (claimed) {
                            showNotice(t('colorTiles.chestClaimed'));
                            return;
                          }
                          if (!ready) {
                            showNotice(t('colorTiles.chestLocked', { n: milestone }));
                            return;
                          }
                          const rew = onClaimChest(stage, milestone);
                          if (rew) {
                            soundEngine.playWinChord();
                            const gemTxt = rew.gems > 0 ? ` +${rew.gems}💎` : '';
                            showNotice(`🎁 +${rew.coins}●${gemTxt} +1`);
                          }
                        }}
                        style={{
                          height: 26,
                          paddingInline: 6,
                          borderRadius: 8,
                          backgroundColor: claimed
                            ? theme.surface.button
                            : ready
                              ? theme.isDark ? 'rgba(245,158,11,0.28)' : '#FEF3C7'
                              : theme.surface.modalCard,
                          border: `1.5px solid ${ready ? '#F59E0B' : theme.surface.panelBorder}`,
                          fontSize: 9.2,
                          fontWeight: 900,
                          color: claimed ? theme.text.muted : ready ? '#B45309' : theme.text.secondary,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        <RewardChestIcon
                          tier={milestone === 30 ? 'grand' : 'mid'}
                          state={claimed ? 'open' : ready ? 'ready' : 'closed'}
                          size={14}
                        />
                        {claimed ? '✓' : `${milestone}★`}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {toast && (
          <div
            data-testid="ct-lock-toast"
            style={{
              padding: '8px 14px',
              backgroundColor: 'rgba(15,23,42,0.94)',
              borderTop: '1.5px solid #F59E0B',
              color: '#FFFFFF',
              fontSize: 11.5,
              fontWeight: 800,
              textAlign: 'center',
              flexShrink: 0,
            }}
          >
            {toast}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}
