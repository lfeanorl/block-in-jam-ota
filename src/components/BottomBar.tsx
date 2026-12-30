import type { BoosterMode, BoosterType } from '../core/types';
import type { BoosterInventory } from '../core/EconomyStore';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';
import {
  BoosterHammerIcon,
  BoosterHintIcon,
  BoosterHoldIcon,
  BoosterUndoIcon,
} from './art/UiIllustrationKit';

interface BottomBarProps {
  boosters: BoosterInventory;
  boosterMode: BoosterMode;
  canUndoHistory: boolean;
  isDeadlocked: boolean;
  hint?: string;
  hintMessage?: string | null;
  movesUsed: number;
  theme: ThemeDefinition;
  onUndo: () => void;
  onHoldToggle: () => void;
  onOverrideToggle: () => void;
  onHint: () => void;
  onCancelMode: () => void;
  onDeadlockRestart?: () => void;
  onOpenShop: (forBooster?: BoosterType) => void;
}

export function BottomBar({
  boosters,
  boosterMode,
  canUndoHistory,
  isDeadlocked,
  hint,
  hintMessage,
  movesUsed,
  theme,
  onUndo,
  onHoldToggle,
  onOverrideToggle,
  onHint,
  onCancelMode,
  onDeadlockRestart,
  onOpenShop,
}: BottomBarProps) {
  const { t } = useI18n();
  const activeModeLabel =
    boosterMode === 'hold_pick'
      ? t('booster.holdPick')
      : boosterMode === 'hold_place'
        ? t('booster.holdPlace')
        : boosterMode === 'override_pick'
          ? t('booster.overridePick')
          : null;

  const btnStyle = (
    active: boolean,
    isAccent: boolean,
    disabled: boolean
  ): React.CSSProperties => ({
    flex: 1,
    height: 46,
    paddingInline: 4,
    borderRadius: 12,
    background: active
      ? `linear-gradient(180deg, ${theme.blocks.cobalt.face}, ${theme.blocks.cobalt.sideDepth})`
      : isAccent
        ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
        : disabled
          ? theme.surface.buttonDisabled
          : `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.surface.button})`,
    border: `1.5px solid ${
      active
        ? theme.shell.cardBorder
        : isAccent
          ? 'rgba(255,255,255,0.35)'
          : theme.shell.cardBorder
    }`,
    boxShadow: disabled
      ? 'none'
      : `0 3px 0 ${
          active ? '#1B57B5' : isAccent ? theme.shell.primaryCtaLip : theme.surface.buttonLip
        }, 0 4px 10px rgba(35,38,43,0.08)`,
    color: active ? '#FFFFFF' : isAccent ? theme.shell.primaryCtaText : disabled ? theme.text.muted : theme.text.primary,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    position: 'relative',
    cursor: disabled ? 'not-allowed' : 'pointer',
  });

  const renderBadge = (count: number, onSolidBg: boolean) => (
    <span
      style={{
        position: 'absolute',
        top: -6,
        right: -4,
        minWidth: 19,
        height: 18,
        paddingInline: 4,
        borderRadius: 999,
        backgroundColor:
          count > 0
            ? onSolidBg
              ? '#FFFFFF'
              : theme.text.primary
            : theme.mechanics.coinGold,
        color:
          count > 0
            ? onSolidBg
              ? '#0F172A'
              : theme.isDark
                ? '#0B101D'
                : '#FFFFFF'
            : '#23262B',
        fontSize: 10,
        fontWeight: 900,
        lineHeight: '16px',
        textAlign: 'center',
        border: `1.5px solid ${theme.surface.panel}`,
      }}
    >
      {count > 0 ? count : '+'}
    </span>
  );

  return (
    <footer
      style={{
        width: '100%',
        paddingTop: 2,
        paddingBottom: `max(10px, env(safe-area-inset-bottom))`,
        paddingInline: 10,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 5,
        flexShrink: 0,
        zIndex: 35,
      }}
    >
      {activeModeLabel && (
        <div
          className="banner-enter"
          style={{
            width: '100%',
            maxWidth: 420,
            padding: '7px 10px',
            borderRadius: 11,
            backgroundColor: '#23262B',
            color: '#FFFFFF',
            fontSize: 11.5,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <span>{activeModeLabel}</span>
          <button
            type="button"
            onClick={onCancelMode}
            style={{
              padding: '3px 9px',
              borderRadius: 7,
              backgroundColor: 'rgba(255,255,255,0.18)',
              color: '#FFFFFF',
              fontSize: 11,
              fontWeight: 800,
            }}
          >
            {t('common.cancel')}
          </button>
        </div>
      )}

      {!activeModeLabel && isDeadlocked && (
        <div
          className="banner-enter"
          data-testid="deadlock-banner"
          role="alert"
          style={{
            width: '100%',
            maxWidth: 420,
            padding: '6px 8px 6px 11px',
            borderRadius: 12,
            backgroundColor: theme.feedback.deadlockBg,
            border: `1.5px solid ${theme.feedback.deadlockBorder}`,
            color: theme.feedback.deadlockText,
            fontSize: 11.5,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            boxSizing: 'border-box',
          }}
        >
          <span
            style={{
              minWidth: 0,
              flex: 1,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            ⚠️ {t('booster.deadlockShort')}
          </span>
          {onDeadlockRestart && (
            <button
              type="button"
              className="tactile-btn"
              data-testid="deadlock-restart-btn"
              data-ui-sound="confirm"
              onClick={onDeadlockRestart}
              style={{
                height: 30,
                paddingInline: 10,
                borderRadius: 9,
                backgroundColor: theme.feedback.deadlockBorder,
                color: '#FFFFFF',
                fontSize: 11,
                fontWeight: 900,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              ↻ {t('booster.deadlockRestart')}
            </button>
          )}
        </div>
      )}

      {!activeModeLabel && !isDeadlocked && hintMessage && (
        <div
          className="banner-enter"
          role="status"
          style={{
            width: '100%',
            maxWidth: 420,
            padding: '7px 12px',
            borderRadius: 10,
            backgroundColor: '#FFF6E6',
            border: `1.5px solid ${theme.mechanics.starFilled}`,
            color: '#9A6305',
            fontSize: 12,
            fontWeight: 800,
            textAlign: 'center',
          }}
        >
          {hintMessage}
        </div>
      )}

      {!activeModeLabel && !isDeadlocked && !hintMessage && hint && movesUsed === 0 && (
        <div
          style={{
            width: '100%',
            maxWidth: 420,
            padding: '6px 11px',
            borderRadius: 10,
            backgroundColor: theme.shell.cardBg,
            border: `1px solid ${theme.surface.panelBorder}`,
            color: theme.text.secondary,
            fontSize: 11.5,
            fontWeight: 600,
            textAlign: 'center',
            lineHeight: 1.32,
          }}
        >
          {hint}
        </div>
      )}

      {/* 4 Signature Tactile Booster Buttons */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          width: '100%',
          maxWidth: 420,
        }}
      >
        {/* 1. Undo */}
        <button
          type="button"
          className={
            isDeadlocked && boosters.undo > 0 && canUndoHistory
              ? 'tactile-btn deadlock-booster-pulse'
              : 'tactile-btn'
          }
          data-testid="booster-undo-btn"
          disabled={boosters.undo > 0 && !canUndoHistory}
          onClick={() => (boosters.undo > 0 ? onUndo() : onOpenShop('undo'))}
          style={btnStyle(false, false, boosters.undo > 0 && !canUndoHistory)}
        >
          {renderBadge(boosters.undo, false)}
          <BoosterUndoIcon size={18} />
          <span style={{ fontSize: 10, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{t('booster.undo')}</span>
        </button>

        {/* 2. Hold (Magnetic Spare Slot) */}
        <button
          type="button"
          className={
            isDeadlocked && boosters.hold > 0
              ? 'tactile-btn deadlock-booster-pulse'
              : 'tactile-btn'
          }
          data-testid="booster-hold-btn"
          onClick={() =>
            boosters.hold > 0 || boosterMode === 'hold_place'
              ? onHoldToggle()
              : onOpenShop('hold')
          }
          style={btnStyle(boosterMode === 'hold_pick' || boosterMode === 'hold_place', false, false)}
        >
          {renderBadge(boosters.hold, boosterMode === 'hold_pick' || boosterMode === 'hold_place')}
          <BoosterHoldIcon size={18} />
          <span style={{ fontSize: 10, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{t('booster.hold')}</span>
        </button>

        {/* 3. Override (Lock / Rail / Ice Breaker) */}
        <button
          type="button"
          className="tactile-btn"
          data-testid="booster-override-btn"
          onClick={() =>
            boosters.override > 0 ? onOverrideToggle() : onOpenShop('override')
          }
          style={btnStyle(boosterMode === 'override_pick', false, false)}
        >
          {renderBadge(boosters.override, boosterMode === 'override_pick')}
          <BoosterHammerIcon size={18} />
          <span style={{ fontSize: 10, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{t('booster.override')}</span>
        </button>

        {/* 4. Smart Hint */}
        <button
          type="button"
          className="tactile-btn"
          data-testid="hint-btn"
          onClick={() => (boosters.hint > 0 ? onHint() : onOpenShop('hint'))}
          style={btnStyle(false, true, false)}
        >
          {renderBadge(boosters.hint, true)}
          <BoosterHintIcon size={18} />
          <span style={{ fontSize: 10, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{t('booster.hint')}</span>
        </button>
      </div>
    </footer>
  );
}
