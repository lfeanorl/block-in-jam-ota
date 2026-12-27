import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  COLOR_TILES_TOTAL_LEVELS,
  type ColorTilesProgress,
} from '../../core/colorTiles/colorTilesTypes';
import { soundEngine } from '../../audio/SoundEngine';
import { useI18n } from '../../i18n';

interface ColorTilesMapModalProps {
  theme: ThemeDefinition;
  progress: ColorTilesProgress;
  unlockedLevel: number;
  activeLevelId: number;
  onSelectLevel: (levelId: number) => void;
  onClose: () => void;
}

const TIERS = [
  { key: 'warmup', min: 1, max: 20, color: '#10B981' },
  { key: 'classic', min: 21, max: 45, color: '#3B82F6' },
  { key: 'tactical', min: 46, max: 75, color: '#F59E0B' },
  { key: 'master', min: 76, max: COLOR_TILES_TOTAL_LEVELS, color: '#8B5CF6' },
] as const;

export function ColorTilesMapModal({
  theme,
  progress,
  unlockedLevel,
  activeLevelId,
  onSelectLevel,
  onClose,
}: ColorTilesMapModalProps) {
  const { t } = useI18n();
  const completedSet = new Set(progress.completedLevels);
  const [shakingId, setShakingId] = useState<number | null>(null);
  const [lockWarn, setLockWarn] = useState<string | null>(null);
  const warnTimerRef = useRef<number | null>(null);

  const handleLockedTap = (id: number) => {
    soundEngine.playLockedShake();
    setShakingId(id);
    setLockWarn(t('levels.lockedWarn', { n: unlockedLevel }));
    window.setTimeout(() => setShakingId((cur) => (cur === id ? null : cur)), 360);
    if (warnTimerRef.current !== null) window.clearTimeout(warnTimerRef.current);
    warnTimerRef.current = window.setTimeout(() => {
      setLockWarn(null);
      warnTimerRef.current = null;
    }, 1800);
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
        pointerEvents: 'auto',
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 376,
          maxHeight: '84dvh',
          borderRadius: 22,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 22px 46px rgba(0,0,0,0.3)`,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '14px 16px 10px',
            borderBottom: `1px solid ${theme.surface.panelBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 900, color: theme.text.primary }}>
              {t('colorTiles.mapTitle')}
            </h2>
            <p style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>
              {completedSet.size}/{COLOR_TILES_TOTAL_LEVELS}
            </p>
          </div>
          <button
            type="button"
            className="tactile-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              color: theme.text.primary,
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            ×
          </button>
        </div>

        <div
          className="level-grid-scroll"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: '12px 14px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {TIERS.map((tier) => {
            const ids = Array.from(
              { length: tier.max - tier.min + 1 },
              (_, i) => tier.min + i
            );
            return (
              <section key={tier.key} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 900, color: tier.color }}>
                    {t(`colorTiles.tier.${tier.key}`)}
                  </span>
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: theme.text.secondary }}>
                    {tier.min}–{tier.max}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                  {ids.map((id) => {
                    const done = completedSet.has(id);
                    const isLocked = id > unlockedLevel;
                    const isActive = !isLocked && id === activeLevelId;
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
                          height: 40,
                          borderRadius: 11,
                          opacity: isLocked ? 0.5 : 1,
                          cursor: isLocked ? 'not-allowed' : 'pointer',
                          backgroundColor: isLocked
                            ? theme.isDark ? 'rgba(30,41,59,0.5)' : 'rgba(148,163,184,0.18)'
                            : done
                              ? `${tier.color}28`
                              : theme.shell.cardBg,
                          border: isActive
                            ? `2.5px solid ${theme.text.accent}`
                            : done
                              ? `1.5px solid ${tier.color}`
                              : `1px solid ${theme.surface.panelBorder}`,
                          color: isLocked ? theme.text.secondary : theme.text.primary,
                          fontSize: 12.5,
                          fontWeight: 900,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          lineHeight: 1.05,
                        }}
                      >
                        <span>{id}</span>
                        {isLocked ? (
                          <span style={{ fontSize: 8.5, lineHeight: 1 }}>🔒</span>
                        ) : done ? (
                          <span style={{ fontSize: 8.5, color: tier.color, fontWeight: 900 }}>
                            ✓
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
        {lockWarn && (
          <div
            data-testid="ct-lock-toast"
            style={{
              padding: '8px 14px',
              backgroundColor: 'rgba(15,23,42,0.94)',
              borderTop: '1.5px solid #F59E0B',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 800,
              textAlign: 'center',
            }}
          >
            🔒 {lockWarn}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}
