import { useMemo, useState } from 'react';
import { soundEngine } from '../../audio/SoundEngine';
import {
  CAREER_ACHIEVEMENTS,
  TIER_COLORS,
  type AchievementCategory,
  type CareerAchievementDef,
  type CareerAchievementsState,
} from '../../core/progression/achievements';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { useI18n } from '../../i18n';
import { AchievementMedallion, CoinIcon, GemIcon } from '../art/UiIllustrationKit';

interface AchievementsModalProps {
  theme: ThemeDefinition;
  state: CareerAchievementsState;
  onClaim: (id: string) => { def: CareerAchievementDef; coins: number; gems: number } | null;
  onClose: () => void;
}

const CATEGORIES: ReadonlyArray<AchievementCategory> = [
  'all',
  'campaign',
  'endless',
  'colorTiles',
  'mastery',
];

export function AchievementsModal({
  theme,
  state,
  onClaim,
  onClose,
}: AchievementsModalProps) {
  const { t } = useI18n();
  const [category, setCategory] = useState<AchievementCategory>('all');
  const [toast, setToast] = useState<string | null>(null);

  const claimedSet = useMemo(() => new Set(state.claimedIds), [state.claimedIds]);

  const unclaimedByCat = useMemo(() => {
    const map: Record<AchievementCategory, number> = {
      all: 0,
      campaign: 0,
      endless: 0,
      colorTiles: 0,
      mastery: 0,
    };
    for (const def of CAREER_ACHIEVEMENTS) {
      if (!claimedSet.has(def.id) && state.stats[def.stat] >= def.target) {
        map.all += 1;
        map[def.category] += 1;
      }
    }
    return map;
  }, [claimedSet, state.stats]);

  const visibleItems = useMemo(() => {
    const filtered =
      category === 'all'
        ? [...CAREER_ACHIEVEMENTS]
        : CAREER_ACHIEVEMENTS.filter((a) => a.category === category);
    return filtered.sort((a, b) => {
      const aClaimed = claimedSet.has(a.id);
      const bClaimed = claimedSet.has(b.id);
      const aReady = !aClaimed && state.stats[a.stat] >= a.target;
      const bReady = !bClaimed && state.stats[b.stat] >= b.target;
      if (aReady !== bReady) return aReady ? -1 : 1;
      if (aClaimed !== bClaimed) return aClaimed ? 1 : -1;
      return 0;
    });
  }, [category, claimedSet, state.stats]);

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
        padding: 12,
        zIndex: 130,
      }}
    >
      <div
        className="modal-card"
        data-testid="achievements-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 386,
          height: '88dvh',
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.42)`,
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 9,
          overflow: 'hidden',
        }}
      >
        {/* Sticky Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <h2 style={{ fontSize: 18.5, fontWeight: 900, color: theme.text.primary, lineHeight: 1.1 }}>
              {t('ach.title')}
            </h2>
            <span data-testid="ach-summary" style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>
              {t('ach.sub', { done: state.claimedIds.length, total: CAREER_ACHIEVEMENTS.length })}
            </span>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid="achievements-close-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              fontSize: 18,
              fontWeight: 800,
              color: theme.text.primary,
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        {/* Sticky 5-Category Filter Tabs */}
        <div
          data-testid="ach-category-tabs"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 3,
            backgroundColor: theme.surface.button,
            padding: 3,
            borderRadius: 12,
            flexShrink: 0,
          }}
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            const readyCount = unclaimedByCat[cat];
            return (
              <button
                key={cat}
                type="button"
                data-testid={`ach-cat-${cat}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setCategory(cat);
                }}
                style={{
                  height: 33,
                  borderRadius: 9,
                  backgroundColor: active ? theme.shell.cardBg : 'transparent',
                  border: active ? `1px solid ${theme.shell.cardBorder}` : '1px solid transparent',
                  color: active ? theme.text.primary : theme.text.secondary,
                  fontSize: 9.2,
                  fontWeight: active ? 900 : 700,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  paddingInline: 2,
                  position: 'relative',
                }}
              >
                {t(`ach.cat.${cat}`)}
                {readyCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 2,
                      right: 2,
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      backgroundColor: '#E5484D',
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {toast && (
          <div
            data-testid="ach-feedback-toast"
            style={{
              padding: '7px 10px',
              borderRadius: 10,
              backgroundColor: theme.isDark ? 'rgba(14,165,183,0.22)' : '#E6FAFD',
              border: '1.5px solid #0EA5B7',
              color: theme.isDark ? '#38BDF8' : '#0B7285',
              fontSize: 11.5,
              fontWeight: 900,
              textAlign: 'center',
              flexShrink: 0,
            }}
          >
            {toast}
          </div>
        )}

        {/* Scrollable Achievements List */}
        <div
          className="level-grid-scroll"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            paddingRight: 2,
            paddingBottom: 10,
          }}
        >
          {visibleItems.map((def) => {
            const cur = state.stats[def.stat];
            const claimed = claimedSet.has(def.id);
            const ready = !claimed && cur >= def.target;
            const pct = Math.min(100, Math.round((cur / def.target) * 100));
            const tierStyle = TIER_COLORS[def.tier];

            return (
              <div
                key={def.id}
                data-achievement-card={def.id}
                style={{
                  padding: '9px 10px',
                  borderRadius: 14,
                  backgroundColor: ready
                    ? theme.isDark
                      ? 'rgba(14,165,183,0.18)'
                      : '#E6FAFD'
                    : theme.shell.cardTop,
                  border: `1.5px solid ${
                    ready ? '#0EA5B7' : claimed ? theme.mechanics.ledActive : tierStyle.border
                  }`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                }}
              >
                <AchievementMedallion
                  tier={def.tier}
                  category={def.category}
                  unlocked={ready || claimed}
                  size={40}
                />

                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                    <span
                      style={{
                        fontSize: 12.6,
                        fontWeight: 900,
                        color: theme.text.primary,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {t(`ach.${def.id}.t`)}
                    </span>
                    <span
                      style={{
                        fontSize: 7.8,
                        fontWeight: 900,
                        padding: '1px 5px',
                        borderRadius: 99,
                        backgroundColor: tierStyle.bg,
                        color: theme.isDark ? tierStyle.border : tierStyle.text,
                        border: `1px solid ${tierStyle.border}`,
                        flexShrink: 0,
                        textTransform: 'uppercase',
                      }}
                    >
                      {t(`ach.tier.${def.tier}`)}
                    </span>
                  </div>
                  <div style={{ fontSize: 10, fontWeight: 600, color: theme.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t(`ach.${def.id}.d`)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                    <div
                      style={{
                        flex: 1,
                        height: 6,
                        borderRadius: 99,
                        backgroundColor: theme.surface.button,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          borderRadius: 99,
                          backgroundColor: claimed ? theme.mechanics.ledActive : ready ? '#0EA5B7' : tierStyle.border,
                          transition: 'width 200ms ease',
                        }}
                      />
                    </div>
                    <span
                      data-achievement-progress={def.id}
                      style={{ fontSize: 9.2, fontWeight: 900, color: theme.text.secondary, whiteSpace: 'nowrap' }}
                    >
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
                      soundEngine.playDiamondEarn();
                      setToast(t('ach.earnedBoth', { coins: res.coins, gems: res.gems }));
                      window.setTimeout(() => setToast(null), 2200);
                    }
                  }}
                  style={{
                    minWidth: 58,
                    height: 38,
                    paddingInline: 6,
                    borderRadius: 10,
                    background: ready
                      ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                      : claimed
                        ? theme.mechanics.ledActive
                        : theme.surface.button,
                    border: ready || claimed ? 'none' : `1px solid ${theme.surface.panelBorder}`,
                    color: ready || claimed ? '#FFFFFF' : theme.text.primary,
                    fontSize: 9.2,
                    fontWeight: 900,
                    cursor: ready ? 'pointer' : 'default',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: 1.15,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {claimed ? (
                    <span>{t('ach.claimedReward')} ✓</span>
                  ) : (
                    <>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                        {ready ? t('ach.claimBtn') : <>{def.coins}<CoinIcon size={10} /></>}
                      </span>
                      <span style={{ fontSize: 8.6, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                        +{def.gems}<GemIcon size={9} />
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
