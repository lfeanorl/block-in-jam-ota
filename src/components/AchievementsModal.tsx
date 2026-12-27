import { useState } from 'react';
import {
  ACHIEVEMENT_CATALOG,
  type AchievementDef,
  type AchievementsState,
} from '../core/EconomyStore';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';

interface AchievementsModalProps {
  theme: ThemeDefinition;
  achievements: AchievementsState;
  onClaim: (id: string) => AchievementDef | null;
  onClose: () => void;
}

export function AchievementsModal({
  theme,
  achievements,
  onClaim,
  onClose,
}: AchievementsModalProps) {
  const { t } = useI18n();
  const [toast, setToast] = useState<string | null>(null);

  const claimedCount = achievements.claimedIds.length;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.isDark ? 'rgba(4, 8, 18, 0.78)' : 'rgba(22, 26, 34, 0.6)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 130,
      }}
    >
      <div
        className="modal-card level-grid-scroll"
        data-testid="achievements-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 380,
          maxHeight: '86dvh',
          overflowY: 'auto',
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.42)`,
          isolation: 'isolate',
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 11,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 19, fontWeight: 900, color: theme.text.primary }}>
              {t('ach.title')}
            </h2>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: theme.text.secondary }}>
              {t('ach.sub', { done: claimedCount, total: ACHIEVEMENT_CATALOG.length })}
            </span>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid="achievements-close-btn"
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
              fontSize: 18,
              fontWeight: 800,
              color: theme.text.primary,
            }}
          >
            ×
          </button>
        </div>

        {toast && (
          <div
            style={{
              padding: '8px 12px',
              borderRadius: 10,
              backgroundColor: theme.isDark ? 'rgba(14,165,183,0.22)' : '#E6FAFD',
              border: '1.5px solid #0EA5B7',
              color: theme.isDark ? '#38BDF8' : '#0B7285',
              fontSize: 12,
              fontWeight: 800,
              textAlign: 'center',
            }}
          >
            {toast}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {ACHIEVEMENT_CATALOG.map((def) => {
            const cur = achievements.stats[def.stat];
            const claimed = achievements.claimedIds.includes(def.id);
            const ready = !claimed && cur >= def.target;
            const pct = Math.min(100, Math.round((cur / def.target) * 100));

            return (
              <div
                key={def.id}
                data-achievement-card={def.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 14,
                  backgroundColor: ready
                    ? theme.isDark
                      ? 'rgba(14,165,183,0.18)'
                      : '#E6FAFD'
                    : theme.shell.cardTop,
                  border: `1.5px solid ${
                    ready ? '#0EA5B7' : claimed ? theme.mechanics.ledActive : theme.surface.panelBorder
                  }`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: theme.board.cavityBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 16,
                    flexShrink: 0,
                  }}
                >
                  {def.icon}
                </div>

                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary }}>
                    {t(`ach.${def.id}.t`)}
                  </div>
                  <div style={{ fontSize: 10.5, fontWeight: 600, color: theme.text.secondary }}>
                    {t(`ach.${def.id}.d`)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1 }}>
                    <div
                      style={{
                        flex: 1,
                        height: 6,
                        borderRadius: 99,
                        backgroundColor: theme.board.cavityBg,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          backgroundColor: claimed ? theme.mechanics.ledActive : '#0EA5B7',
                          borderRadius: 99,
                        }}
                      />
                    </div>
                    <span style={{ fontSize: 9.5, fontWeight: 800, color: theme.text.secondary }}>
                      {Math.min(cur, def.target)}/{def.target}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className={ready ? 'chest-ready-pulse tactile-btn' : undefined}
                  data-achievement-claim={def.id}
                  disabled={!ready}
                  onClick={() => {
                    const res = onClaim(def.id);
                    if (res) {
                      setToast(t('ach.earned', { gems: res.gems }));
                      window.setTimeout(() => setToast(null), 2200);
                    }
                  }}
                  style={{
                    minWidth: 56,
                    height: 36,
                    paddingInline: 9,
                    borderRadius: 10,
                    background: ready
                      ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                      : claimed
                        ? theme.mechanics.ledActive
                        : theme.board.cavityBg,
                    color: ready || claimed ? '#FFFFFF' : theme.text.secondary,
                    fontSize: 11,
                    fontWeight: 900,
                    cursor: ready ? 'pointer' : 'default',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {claimed ? t('common.claimedUpper') : ready ? `${t('common.buy')} +${def.gems}💎` : `+${def.gems}💎`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
