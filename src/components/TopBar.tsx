import type { LevelConfig } from '../core/types';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { TOTAL_LEVELS } from '../core/LevelGenerator';
import { useI18n } from '../i18n';

interface TopBarProps {
  level: LevelConfig;
  movesUsed: number;
  effectiveMoveLimit?: number;
  coins: number;
  gems: number;
  theme: ThemeDefinition;
  onPause: () => void;
  onOpenShop: () => void;
}

export function TopBar({
  level,
  movesUsed,
  effectiveMoveLimit,
  coins,
  gems,
  theme,
  onPause,
  onOpenShop,
}: TopBarProps) {
  const { t } = useI18n();
  const limit = effectiveMoveLimit ?? level.moveLimit ?? 10;
  const remainingMoves = Math.max(0, limit - movesUsed);
  const isLowMoves = remainingMoves <= 2;

  return (
    <header
      style={{
        width: '100%',
        paddingTop: `max(6px, env(safe-area-inset-top))`,
        paddingBottom: 6,
        paddingInline: 10,
        backgroundColor: theme.surface.topBar,
        borderBottom: `1.5px solid ${theme.surface.panelBorder}`,
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 6,
        zIndex: 40,
        flexShrink: 0,
      }}
    >
      {/* Left: Pause + Level */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <button
          type="button"
          className="tactile-btn"
          data-testid="pause-btn"
          onClick={onPause}
          aria-label={t('pause.action')}
          style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
            border: `1px solid ${theme.shell.cardBorder}`,
            boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: theme.text.primary,
            flexShrink: 0,
          }}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="3" y="2.5" width="3.5" height="11" rx="1.2" fill="currentColor" />
            <rect x="9.5" y="2.5" width="3.5" height="11" rx="1.2" fill="currentColor" />
          </svg>
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span
              style={{
                fontSize: 13.5,
                fontWeight: 900,
                color: theme.text.primary,
                whiteSpace: 'nowrap',
              }}
            >
              {level.id > TOTAL_LEVELS ? t('topbar.dailyVault') : t('topbar.level', { id: level.id })}
            </span>
            {level.difficulty === 'hard' && (
              <span
                data-testid="difficulty-badge"
                style={{
                  fontSize: 9,
                  fontWeight: 900,
                  padding: '2px 5px',
                  borderRadius: 5,
                  backgroundColor: theme.mechanics.hardBadgeBg,
                  color: theme.mechanics.hardBadgeText,
                  letterSpacing: '0.04em',
                }}
              >
                {t('levels.hard')}
              </span>
            )}
            {level.difficulty === 'boss' && (
              <span
                data-testid="difficulty-badge"
                style={{
                  fontSize: 9,
                  fontWeight: 900,
                  padding: '2px 5px',
                  borderRadius: 5,
                  backgroundColor: theme.mechanics.bossBadgeBg,
                  color: theme.mechanics.bossBadgeText,
                  letterSpacing: '0.04em',
                }}
              >
                {t('levels.boss')}
              </span>
            )}
          </div>
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: theme.text.secondary,
              whiteSpace: 'nowrap',
            }}
          >
            {level.gridSize}×{level.gridSize}
          </span>
        </div>
      </div>

      {/* Right: Coin Capsule + Gem Capsule + Moves Pill */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
        <button
          type="button"
          className="tactile-btn"
          data-testid="topbar-coins-btn"
          onClick={onOpenShop}
          style={{
            height: 26,
            paddingInline: 7,
            borderRadius: 999,
            backgroundColor: theme.isDark ? 'rgba(245,166,35,0.16)' : '#FFF6E6',
            border: `1px solid ${theme.mechanics.coinGold}`,
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            fontSize: 10.5,
            fontWeight: 900,
            color: theme.isDark ? theme.mechanics.coinGold : '#9A6305',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ color: theme.mechanics.coinGold }}>●</span>
          <span>{coins}</span>
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="topbar-gems-btn"
          onClick={onOpenShop}
          style={{
            height: 26,
            paddingInline: 7,
            borderRadius: 999,
            backgroundColor: theme.isDark ? 'rgba(14,165,183,0.18)' : '#E6FAFD',
            border: '1px solid #0EA5B7',
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            fontSize: 10.5,
            fontWeight: 900,
            color: theme.isDark ? '#38BDF8' : '#0B7285',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ fontSize: 9.5 }}>💎</span>
          <span>{gems}</span>
        </button>

        <div
          data-testid="moves-display"
          className={isLowMoves ? 'urgent-pulse' : undefined}
          style={{
            height: 26,
            paddingInline: 8,
            borderRadius: 999,
            backgroundColor: isLowMoves ? '#FEECEC' : theme.background.app,
            border: `1.5px solid ${
              isLowMoves ? theme.text.danger : theme.surface.panelBorder
            }`,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            whiteSpace: 'nowrap',
            fontSize: 11.5,
            fontWeight: 900,
            color: isLowMoves ? theme.text.danger : theme.blocks.cobalt.face,
          }}
        >
          <span>{remainingMoves} {t('common.movesShort')}</span>
        </div>
      </div>
    </header>
  );
}
