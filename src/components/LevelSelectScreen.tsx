import { useRef, useState } from 'react';
import type { LevelMeta, MechanicTag, SavedProgress } from '../core/types';
import { STAR_CHEST_TARGET } from '../core/EconomyStore';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { soundEngine } from '../audio/SoundEngine';
import { useI18n } from '../i18n';

interface LevelSelectScreenProps {
  levels: LevelMeta[];
  progress: SavedProgress;
  unlockedLevel: number;
  nextTargetLevelId: number;
  starChestProgress: number;
  totalStars: number;
  maxStars: number;
  theme: ThemeDefinition;
  onSelectLevel: (levelId: number) => void;
  onClaimStarChest: () => void;
  onBack: () => void;
}

const LEVEL_GROUPS = [
  { id: 1, title: 'Çekmece Temelleri', min: 1, max: 12, icon: '▦' },
  { id: 2, title: 'Hedef Zeminler', min: 13, max: 18, icon: '◎' },
  { id: 3, title: 'Raylı Bloklar', min: 19, max: 24, icon: '↔' },
  { id: 4, title: 'Basınç Düğmeleri', min: 25, max: 30, icon: '⏣' },
  { id: 5, title: 'Sabit Sütunlar', min: 31, max: 36, icon: '■' },
  { id: 6, title: 'Sayaçlı Kapılar', min: 37, max: 48, icon: '🔒' },
  { id: 7, title: 'Buzlu Bloklar', min: 49, max: 64, icon: '❄' },
  { id: 8, title: 'Ustalık & Hibritler', min: 65, max: 100, icon: '★', page: 1 },
  { id: 9, title: 'Raylı Sütunlar', min: 101, max: 130, icon: '↔', page: 2 },
  { id: 10, title: 'Buzul & Sayaçlar', min: 131, max: 170, icon: '❄', page: 2 },
  { id: 11, title: 'Usta Kasa Serisi', min: 171, max: 200, icon: '👑', page: 2 },
] as const;

const MECHANIC_ICON: Record<MechanicTag, string> = {
  queue: 'x2',
  target: '◎',
  rail: '↔',
  plate: '⏣',
  pillar: '■',
  counter: '🔒',
  ice: '❄',
};

export function LevelSelectScreen({
  levels,
  progress,
  unlockedLevel,
  nextTargetLevelId,
  starChestProgress,
  totalStars,
  maxStars,
  theme,
  onSelectLevel,
  onClaimStarChest,
  onBack,
}: LevelSelectScreenProps) {
  const { t } = useI18n();
  const [page, setPage] = useState<1 | 2>(() => (nextTargetLevelId > 100 ? 2 : 1));
  const [shakingLevelId, setShakingLevelId] = useState<number | null>(null);
  const [lockWarnMsg, setLockWarnMsg] = useState<string | null>(null);
  const warnTimerRef = useRef<number | null>(null);
  const chestReady = starChestProgress >= STAR_CHEST_TARGET;
  const page1Done = levels.filter((l) => l.id <= 100 && progress.levels[l.id]?.completed).length;
  const page2Done = levels.filter((l) => l.id > 100 && progress.levels[l.id]?.completed).length;
  const visibleGroups = LEVEL_GROUPS.filter((g) => (g.id <= 8 ? 1 : 2) === page);

  const handleLockedTap = (levelId: number) => {
    soundEngine.playBumpThud();
    setShakingLevelId(levelId);
    setLockWarnMsg(t('levels.lockedWarn', { n: unlockedLevel }));
    window.setTimeout(() => {
      setShakingLevelId((cur) => (cur === levelId ? null : cur));
    }, 360);
    if (warnTimerRef.current !== null) window.clearTimeout(warnTimerRef.current);
    warnTimerRef.current = window.setTimeout(() => {
      setLockWarnMsg(null);
      warnTimerRef.current = null;
    }, 1850);
  };

  return (
    <div
      data-testid="level-select-screen"
      className="ambient-host-layer"
      style={{
        width: '100%',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <header
        style={{
          width: '100%',
          paddingTop: `max(12px, env(safe-area-inset-top))`,
          paddingBottom: 10,
          paddingInline: 14,
          backgroundColor: theme.surface.topBar,
          borderBottom: `1.5px solid ${theme.surface.panelBorder}`,
          backdropFilter: 'blur(10px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="levels-back-btn"
            onClick={onBack}
            style={{
              height: 34,
              paddingInline: 11,
              borderRadius: 10,
              backgroundColor: theme.shell.cardBg,
              border: `1px solid ${theme.shell.cardBorder}`,
              boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
              color: theme.text.primary,
              fontSize: 12,
              fontWeight: 800,
              whiteSpace: 'nowrap',
            }}
          >
            {t('common.backHome')}
          </button>

          <h1 style={{ fontSize: 15.5, fontWeight: 900, color: theme.text.primary }}>
            {t('levels.title')}
          </h1>

          <div
            style={{
              height: 32,
              paddingInline: 10,
              borderRadius: 999,
              backgroundColor: theme.shell.cardBg,
              border: `1px solid ${theme.shell.cardBorder}`,
              fontSize: 11.5,
              fontWeight: 800,
              color: theme.text.primary,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ color: theme.mechanics.starFilled }}>★</span>
            <span>
              {totalStars}/{maxStars}
            </span>
          </div>
        </div>

        {/* Compact Star Chest Strip */}
        <button
          type="button"
          className={chestReady ? 'chest-ready-pulse tactile-btn' : undefined}
          onClick={() => chestReady && onClaimStarChest()}
          style={{
            width: '100%',
            padding: '5px 10px',
            borderRadius: 10,
            backgroundColor: chestReady ? '#FFF6E6' : theme.background.app,
            border: `1px solid ${chestReady ? theme.mechanics.starFilled : theme.surface.panelBorder}`,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: chestReady ? 'pointer' : 'default',
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 800, color: chestReady ? '#9A6305' : theme.text.secondary, whiteSpace: 'nowrap' }}>
            {chestReady ? t('levels.openChest') : `🎁 ★${Math.min(starChestProgress, STAR_CHEST_TARGET)}/${STAR_CHEST_TARGET}`}
          </span>
          <div style={{ flex: 1, height: 6, borderRadius: 99, backgroundColor: '#CFCAC0', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.min(100, Math.round((starChestProgress / STAR_CHEST_TARGET) * 100))}%`,
                height: '100%',
                backgroundColor: theme.mechanics.starFilled,
                borderRadius: 99,
              }}
            />
          </div>
        </button>

        {/* Smooth 2-Page Switcher (1–100 / 101–200) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {([
            { num: 1 as const, label: t('levels.page1'), done: page1Done },
            { num: 2 as const, label: t('levels.page2'), done: page2Done },
          ]).map((tab) => {
            const active = page === tab.num;
            return (
              <button
                key={tab.num}
                type="button"
                data-testid={`levels-page-${tab.num}`}
                className="tactile-btn"
                onClick={() => setPage(tab.num)}
                style={{
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: active ? theme.text.accent : theme.shell.cardBg,
                  border: `1.5px solid ${active ? theme.text.accent : theme.surface.panelBorder}`,
                  color: active ? theme.shell.primaryCtaText : theme.text.primary,
                  fontSize: 11.5,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <span>{tab.label}</span>
                <span style={{ fontSize: 10, opacity: active ? 0.92 : 0.72 }}>({tab.done}/100)</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Scrollable 2-Page 200-Level Map */}
      <div
        className="level-grid-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          paddingInline: 14,
          paddingTop: 14,
          paddingBottom: `max(28px, env(safe-area-inset-bottom))`,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          alignItems: 'center',
        }}
      >
        {visibleGroups.map((group) => {
          const groupLevels = levels.filter((l) => l.id >= group.min && l.id <= group.max);
          return (
            <section
              key={group.id}
              data-level-group={group.id}
              style={{
                width: '100%',
                maxWidth: 420,
                display: 'flex',
                flexDirection: 'column',
                gap: 9,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  borderRadius: 10,
                  backgroundColor: theme.shell.sectionHeaderBg,
                  border: `1px solid ${theme.surface.panelBorder}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ fontSize: 12, color: theme.text.accent, fontWeight: 900 }}>
                    {group.icon}
                  </span>
                  <h2 style={{ fontSize: 13, fontWeight: 800, color: theme.shell.sectionHeaderText }}>
                    {t(`group.${group.id}`)}
                  </h2>
                </div>
                <span style={{ fontSize: 10.5, fontWeight: 800, color: theme.text.secondary }}>
                  {group.min}–{group.max}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                {groupLevels.map((lvl) => {
                  const rec = progress.levels[lvl.id];
                  const done = Boolean(rec?.completed);
                  const stars = rec?.stars ?? (done ? 1 : 0);
                  const isLocked = lvl.id > unlockedLevel;
                  const isTarget = !isLocked && lvl.id === nextTargetLevelId;
                  const isBoss = lvl.difficulty === 'boss';
                  const isHard = lvl.difficulty === 'hard';

                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      className={shakingLevelId === lvl.id ? 'lock-shake tactile-btn' : 'tactile-btn'}
                      data-level-card={lvl.id}
                      data-level-difficulty={lvl.difficulty}
                      data-level-locked={isLocked ? 'true' : 'false'}
                      onClick={() => (isLocked ? handleLockedTap(lvl.id) : onSelectLevel(lvl.id))}
                      style={{
                        padding: '9px 3px 8px',
                        borderRadius: 12,
                        opacity: isLocked ? 0.54 : 1,
                        cursor: isLocked ? 'not-allowed' : 'pointer',
                        background: isLocked
                          ? theme.isDark
                            ? 'rgba(30,41,59,0.5)'
                            : 'rgba(148,163,184,0.18)'
                          : isBoss
                            ? theme.isDark
                              ? 'rgba(225,29,72,0.22)'
                              : 'linear-gradient(180deg, #FFF1F2, #FFE4E6)'
                            : isHard
                              ? theme.isDark
                                ? 'rgba(124,58,237,0.22)'
                                : 'linear-gradient(180deg, #F5F3FF, #EDE9FE)'
                              : done
                                ? theme.shell.cardTop
                                : `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
                        border: isTarget
                          ? `2px solid ${theme.shell.activeLevelBorder}`
                          : isLocked
                            ? `1px solid ${theme.surface.panelBorder}`
                            : isBoss
                              ? `1.5px solid ${theme.mechanics.bossBadgeBg}`
                              : isHard
                                ? `1.5px solid ${theme.mechanics.hardBadgeBg}`
                                : `1px solid ${theme.shell.cardBorder}`,
                        boxShadow: `0 2.5px 0 ${
                          isLocked ? theme.surface.panelBorder : isBoss ? '#991B1B' : isHard ? '#4C1D95' : theme.shell.cardLip
                        }`,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 2,
                        position: 'relative',
                      }}
                    >
                      {(isBoss || isHard) && (
                        <span
                          style={{
                            position: 'absolute',
                            top: -6,
                            fontSize: 8,
                            fontWeight: 900,
                            padding: '1px 4px',
                            borderRadius: 4,
                            backgroundColor: isLocked
                              ? '#64748B'
                              : isBoss
                                ? theme.mechanics.bossBadgeBg
                                : theme.mechanics.hardBadgeBg,
                            color: '#FFFFFF',
                            letterSpacing: '0.03em',
                          }}
                        >
                          {isBoss ? t('levels.boss') : t('levels.hard')}
                        </span>
                      )}

                      <span
                        style={{
                          fontSize: 15.5,
                          fontWeight: 900,
                          color: isLocked ? theme.text.secondary : theme.text.primary,
                          lineHeight: 1.05,
                        }}
                      >
                        {lvl.id}
                      </span>

                      {isLocked ? (
                        <span style={{ fontSize: 11, lineHeight: 1 }} aria-label="locked">
                          🔒
                        </span>
                      ) : (
                        <span style={{ fontSize: 9, letterSpacing: 0.5, lineHeight: 1 }}>
                          {[1, 2, 3].map((n) => (
                            <span
                              key={n}
                              style={{
                                color:
                                  n <= stars
                                    ? theme.mechanics.starFilled
                                    : theme.mechanics.starEmpty,
                              }}
                            >
                              ★
                            </span>
                          ))}
                        </span>
                      )}

                      <span style={{ fontSize: 8.5, fontWeight: 700, color: theme.text.secondary }}>
                        {lvl.gridSize}×{lvl.gridSize} · {t('common.movesShort')}
                      </span>

                      {lvl.mechanics.length > 0 && (
                        <span style={{ fontSize: 8, color: theme.text.secondary, lineHeight: 1 }}>
                          {lvl.mechanics.slice(0, 2).map((m) => MECHANIC_ICON[m]).join('')}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {lockWarnMsg && (
        <div
          data-testid="level-lock-toast"
          className="toast-pop"
          style={{
            position: 'fixed',
            bottom: `max(24px, env(safe-area-inset-bottom))`,
            left: '50%',
            padding: '9px 16px',
            borderRadius: 999,
            backgroundColor: 'rgba(15, 23, 42, 0.94)',
            border: '1.5px solid #F59E0B',
            color: '#FFFFFF',
            fontSize: 12.5,
            fontWeight: 800,
            whiteSpace: 'nowrap',
            zIndex: 130,
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
          }}
        >
          🔒 {lockWarnMsg}
        </div>
      )}
    </div>
  );
}
