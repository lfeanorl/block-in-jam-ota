import type { PlacedPiece } from '../../core/types';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { soundEngine } from '../../audio/SoundEngine';
import { MiniPolyominoIcon } from '../PolyominoSvg';
import { useI18n } from '../../i18n';

interface BoardHoldSlotProps {
  heldPiece: PlacedPiece | null;
  theme: ThemeDefinition;
  onHoldDrop?: () => void;
}

export function BoardHoldSlot({ heldPiece, theme, onHoldDrop }: BoardHoldSlotProps) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="hold-slot-in tactile-btn"
      data-testid="hold-slot"
      data-hold-occupied={heldPiece ? 'true' : 'false'}
      onClick={() => {
        if (heldPiece) {
          soundEngine.playLatchClick();
          onHoldDrop?.();
        }
      }}
      style={{
        height: 44,
        minWidth: 168,
        paddingInline: 14,
        borderRadius: 14,
        backgroundColor: theme.mechanics.holdSlotBg,
        border: `2px dashed ${
          heldPiece ? theme.mechanics.holdSlotBorder : theme.surface.panelBorder
        }`,
        boxShadow: 'inset 0 2px 5px rgba(35,38,43,0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 9,
        flexShrink: 0,
        cursor: heldPiece ? 'pointer' : 'default',
      }}
    >
      <span style={{ fontSize: 13 }}>🧲</span>
      {heldPiece ? (
        <>
          <MiniPolyominoIcon
            shapeId={heldPiece.shapeId}
            size={24}
            fill={theme.blocks[heldPiece.colorKey].iconFill}
            axisLock={heldPiece.axisLock}
          />
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 900,
              color: theme.blocks.cobalt.face,
            }}
          >
            {t('hold.drop')}
          </span>
        </>
      ) : (
        <span style={{ fontSize: 11.5, fontWeight: 700, color: theme.text.secondary }}>
          {t('hold.empty')}
        </span>
      )}
    </button>
  );
}
