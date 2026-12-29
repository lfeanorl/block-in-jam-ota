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
  hintDeadEnd: boolean;
  boosters: {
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

  return (
    <footer
      style={{
        width: '100%',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        paddingTop: 4,
        paddingInline: 14,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        flexShrink: 0,
      }}
    >
      {/* Row 1: Classic Actions */}
      <div style={{ width: '100%', maxWidth: 362, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 7 }}>
        <button
          type="button"
          className={hintDeadEnd && canUndo ? 'tactile-btn ct-undo-guide-pulse' : 'tactile-btn'}
          data-testid="ct-undo-btn"
          disabled={!canUndo}
          onClick={onUndo}
          style={{
            height: 38,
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
            fontSize: 11.5,
            fontWeight: 900,
            color: hintDeadEnd && canUndo ? (theme.isDark ? '#FDE68A' : '#92400E') : theme.text.primary,
            opacity: !canUndo ? 0.45 : 1,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          ↩ {t('colorTiles.undo')}
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="ct-restart-btn"
          onClick={onRestart}
          style={{
            height: 38,
            paddingInline: 6,
            borderRadius: 12,
            backgroundColor: theme.shell.cardBg,
            border: `1.5px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
            fontSize: 11.5,
            fontWeight: 900,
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
          onClick={onHint}
          style={{
            height: 38,
            paddingInline: 6,
            borderRadius: 12,
            background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
            color: theme.shell.primaryCtaText,
            border: '1px solid rgba(255,255,255,0.28)',
            boxShadow: `0 2.5px 0 ${theme.shell.primaryCtaLip}`,
            fontSize: 11.5,
            fontWeight: 900,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          ? {t('colorTiles.hint')}
        </button>
      </div>

      {/* Row 2: 3 Color Tiles Power-Up Boosters */}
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
              <span
                data-testid={`${btn.id}-badge`}
                style={{
                  position: 'absolute',
                  top: -6,
                  right: -4,
                  minWidth: 19,
                  height: 19,
                  paddingInline: 4,
                  borderRadius: 999,
                  backgroundColor: isEmpty ? '#E11D48' : btn.accent,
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
                {isEmpty ? '+' : btn.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 10-Dot Group Progress */}
      <div data-testid="ct-progress-dots" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1 }}>
        {Array.from({ length: 10 }).map((_, i) => {
          const id = groupStart + i;
          if (id > COLOR_TILES_TOTAL_LEVELS) return null;
          const done = completedSet.has(id);
          const cur = id === activeLevelId;
          const locked = id > unlockedLevel;
          return (
            <span
              key={id}
              style={{
                width: cur ? 16 : 8,
                height: 8,
                borderRadius: 99,
                backgroundColor: cur
                  ? theme.text.accent
                  : done
                    ? '#10B981'
                    : locked
                      ? theme.isDark
                        ? 'rgba(71,85,105,0.22)'
                        : 'rgba(15,23,42,0.1)'
                      : theme.isDark
                        ? 'rgba(148,163,184,0.38)'
                        : 'rgba(15,23,42,0.22)',
                opacity: locked ? 0.5 : 1,
                transition: 'width 180ms ease, background-color 180ms ease',
              }}
            />
          );
        })}
      </div>
    </footer>
  );
}
