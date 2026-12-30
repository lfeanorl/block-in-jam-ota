import type { ThemeDefinition } from '../../core/ThemeConfig';
import { COLOR_TILES_TOTAL_LEVELS } from '../../core/colorTiles/colorTilesTypes';
import { useI18n } from '../../i18n';
import type { ReactNode } from 'react';
import {
  BoosterExtraMovesIcon,
  BoosterMagnetIcon,
  BoosterSwapIcon,
} from '../art/UiIllustrationKit';

export type ActiveCtBooster = null | 'swap' | 'magnet';

interface ColorTilesControlsProps {
  theme: ThemeDefinition;
  canUndo: boolean;
  movesUsed: number;
  status: 'playing' | 'won' | 'lost';
  hintDeadEnd: boolean;
  boosters: {
    undo: number;
    hint: number;
    ctExtraMoves: number;
    ctSwap: number;
    ctColorMagnet: number;
  };
  activeBooster: ActiveCtBooster;
  groupStart: number;
  activeLevelId: number;
  unlockedLevel: number;
  completedSet: Set<number>;
  onUndo: () => void;
  onRestart: () => void;
  onHint: () => void;
  onPressExtraMoves: () => void;
  onPressSwap: () => void;
  onPressMagnet: () => void;
}

export function ColorTilesControls({
  theme,
  canUndo,
  movesUsed,
  status,
  hintDeadEnd,
  boosters,
  activeBooster,
  groupStart,
  activeLevelId,
  unlockedLevel,
  completedSet,
  onUndo,
  onRestart,
  onHint,
  onPressExtraMoves,
  onPressSwap,
  onPressMagnet,
}: ColorTilesControlsProps) {
  const { t } = useI18n();

  const undoEmpty = boosters.undo <= 0;
  const undoDisabled = status !== 'playing' || (!undoEmpty && !canUndo);
  const restartDisabled = status !== 'playing' || movesUsed === 0;
  const hintDisabled = status !== 'playing';

  const powerButtons: ReadonlyArray<{
    id: string;
    icon: ReactNode;
    label: string;
    count: number;
    active: boolean;
    accent: string;
    onClick: () => void;
  }> = [
    {
      id: 'ct-booster-extra',
      icon: <BoosterExtraMovesIcon size={18} />,
      label: t('colorTiles.booster.extra'),
      count: boosters.ctExtraMoves,
      active: false,
      accent: '#F59E0B',
      onClick: onPressExtraMoves,
    },
    {
      id: 'ct-booster-swap',
      icon: <BoosterSwapIcon size={18} />,
      label: t('colorTiles.booster.swap'),
      count: boosters.ctSwap,
      active: activeBooster === 'swap',
      accent: '#2563EB',
      onClick: onPressSwap,
    },
    {
      id: 'ct-booster-magnet',
      icon: <BoosterMagnetIcon size={18} />,
      label: t('colorTiles.booster.magnet'),
      count: boosters.ctColorMagnet,
      active: activeBooster === 'magnet',
      accent: '#E11D48',
      onClick: onPressMagnet,
    },
  ];

  const renderBadge = (testId: string, count: number, accent: string) => (
    <span
      data-testid={testId}
      style={{
        position: 'absolute',
        top: -6,
        right: -4,
        minWidth: 19,
        height: 19,
        paddingInline: 4,
        borderRadius: 999,
        backgroundColor: count <= 0 ? '#E11D48' : accent,
        border: `1.5px solid ${theme.surface.modalCard}`,
        color: '#FFFFFF',
        fontSize: 9.5,
        fontWeight: 900,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 2px 4px rgba(0,0,0,0.22)',
      }}
    >
      {count <= 0 ? '+' : count}
    </span>
  );

  return (
    <footer
      style={{
        width: '100%',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        paddingTop: 6,
        paddingInline: 14,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 9,
        flexShrink: 0,
      }}
    >
      {/* Row 1: Inventory-bound Undo, Guarded Restart, Inventory-bound Hint */}
      <div style={{ width: '100%', maxWidth: 362, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 7 }}>
        <button
          type="button"
          className={hintDeadEnd && canUndo ? 'tactile-btn ct-undo-guide-pulse' : 'tactile-btn'}
          data-testid="ct-undo-btn"
          disabled={undoDisabled}
          onClick={onUndo}
          style={{
            height: 40,
            paddingInline: 6,
            borderRadius: 12,
            backgroundColor:
              hintDeadEnd && canUndo
                ? theme.isDark
                  ? 'rgba(245,158,11,0.28)'
                  : '#FEF3C7'
                : theme.shell.cardBg,
            border: `1.5px solid ${hintDeadEnd && canUndo ? '#F59E0B' : theme.shell.cardBorder}`,
            boxShadow: `0 2.5px 0 ${hintDeadEnd && canUndo ? '#B45309' : theme.shell.cardLip}`,
            fontSize: 11.2,
            fontWeight: 900,
            color: hintDeadEnd && canUndo ? (theme.isDark ? '#FDE68A' : '#92400E') : theme.text.primary,
            opacity: undoDisabled ? 0.45 : 1,
            whiteSpace: 'nowrap',
            position: 'relative',
          }}
        >
          ↩ {t('colorTiles.undo')}
          {renderBadge('ct-undo-badge', boosters.undo, '#2563EB')}
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="ct-restart-btn"
          disabled={restartDisabled}
          onClick={onRestart}
          style={{
            height: 40,
            paddingInline: 6,
            borderRadius: 12,
            backgroundColor: theme.shell.cardBg,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
            fontSize: 11.2,
            fontWeight: 900,
            opacity: restartDisabled ? 0.4 : 1,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          ↻ {t('colorTiles.restart')}
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="ct-hint-btn"
          disabled={hintDisabled}
          onClick={onHint}
          style={{
            height: 40,
            paddingInline: 6,
            borderRadius: 12,
            background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
            color: theme.shell.primaryCtaText,
            border: '1px solid rgba(255,255,255,0.28)',
            boxShadow: `0 2.5px 0 ${theme.shell.primaryCtaLip}`,
            fontSize: 11.2,
            fontWeight: 900,
            opacity: hintDisabled ? 0.45 : 1,
            whiteSpace: 'nowrap',
            position: 'relative',
          }}
        >
          ? {t('colorTiles.hint')}
          {renderBadge('ct-hint-badge', boosters.hint, '#F59E0B')}
        </button>
      </div>

      {/* Row 2: 3 Prism Shift Power-Up Boosters */}
      <div style={{ width: '100%', maxWidth: 362, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 7 }}>
        {powerButtons.map((btn) => {
          const isEmpty = btn.count <= 0;
          return (
            <button
              key={btn.id}
              type="button"
              className="tactile-btn"
              data-testid={btn.id}
              onClick={btn.onClick}
              style={{
                height: 44,
                paddingInline: 6,
                borderRadius: 13,
                backgroundColor: btn.active
                  ? btn.accent
                  : theme.isDark
                    ? 'rgba(30,41,59,0.85)'
                    : theme.shell.cardTop,
                border: `1.5px solid ${btn.active ? '#FDE047' : isEmpty ? theme.surface.panelBorder : btn.accent}`,
                boxShadow: `0 2.5px 0 ${btn.active ? 'rgba(15,23,42,0.55)' : theme.shell.cardLip}`,
                color: btn.active ? '#FFFFFF' : theme.text.primary,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                position: 'relative',
                minWidth: 0,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {btn.icon}
              </span>
              <span
                style={{
                  fontSize: 10.2,
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%',
                }}
              >
                {btn.label}
              </span>
              {renderBadge(`${btn.id}-badge`, btn.count, btn.accent)}
            </button>
          );
        })}
      </div>

      {/* 10-Dot Stage Progress (10th dot = Mini-Boss gold crown) */}
      <div data-testid="ct-progress-dots" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1 }}>
        {Array.from({ length: 10 }).map((_, i) => {
          const id = groupStart + i;
          if (id > COLOR_TILES_TOTAL_LEVELS) return null;
          const done = completedSet.has(id);
          const cur = id === activeLevelId;
          const locked = id > unlockedLevel;
          const isBoss = id % 10 === 0;
          return (
            <span
              key={id}
              style={{
                width: cur ? 16 : isBoss ? 11 : 8,
                height: isBoss ? 11 : 8,
                borderRadius: 99,
                backgroundColor: cur
                  ? theme.text.accent
                  : done
                    ? isBoss ? '#F59E0B' : '#10B981'
                    : isBoss
                      ? 'rgba(245,158,11,0.45)'
                      : locked
                        ? theme.isDark
                          ? 'rgba(71,85,105,0.22)'
                          : 'rgba(15,23,42,0.1)'
                        : theme.isDark
                          ? 'rgba(148,163,184,0.38)'
                          : 'rgba(15,23,42,0.22)',
                border: isBoss ? '1.5px solid #F59E0B' : undefined,
                opacity: locked && !isBoss ? 0.5 : 1,
                transition: 'width 180ms ease, background-color 180ms ease',
              }}
            />
          );
        })}
      </div>
    </footer>
  );
}
