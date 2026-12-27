import type { PointerEvent as ReactPointerEvent } from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import type { BlockSkinId } from '../../core/CosmeticRegistry';
import type { EndlessTrayPiece } from '../../core/EndlessEngine';
import { renderEndlessPieceSvg } from './EndlessPieceSvg';

interface EndlessVaultDockProps {
  theme: ThemeDefinition;
  skinId: BlockSkinId;
  tray: (EndlessTrayPiece | null)[];
  activeTrayIndex: number | null;
  disabled?: boolean;
  onSlotPointerDown: (e: ReactPointerEvent<HTMLDivElement>, slotIndex: number, piece: EndlessTrayPiece) => void;
}

const SLOT_CELL_SIZE = 20;

export function EndlessVaultDock({
  theme,
  skinId,
  tray,
  activeTrayIndex,
  disabled = false,
  onSlotPointerDown,
}: EndlessVaultDockProps) {
  return (
    <div
      data-testid="endless-vault-dock"
      style={{
        width: '100%',
        maxWidth: 420,
        height: 92,
        paddingInline: 8,
        paddingBlock: 6,
        borderRadius: 16,
        background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
        border: `1.5px solid ${theme.surface.panelBorder}`,
        boxShadow: `0 4px 0 ${theme.shell.cardLip}, inset 0 1px 0 rgba(255,255,255,0.22)`,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 8,
        flexShrink: 0,
      }}
    >
      {tray.map((piece, idx) => {
        const isDraggingThis = activeTrayIndex === idx;
        const maxDim = piece ? Math.max(piece.width, piece.height) : 1;
        const scale = piece ? Math.min(1, 3.15 / Math.max(2.2, maxDim)) : 1;

        return (
          <div
            key={piece ? piece.id : `empty-${idx}`}
            data-testid={`vault-slot-${idx}`}
            data-slot-filled={piece ? 'true' : 'false'}
            onPointerDown={(e) => {
              if (!piece || disabled) return;
              onSlotPointerDown(e, idx, piece);
            }}
            style={{
              height: '100%',
              borderRadius: 12,
              backgroundColor: theme.isDark ? 'rgba(0,0,0,0.24)' : 'rgba(35,38,43,0.055)',
              border: `1.5px dashed ${
                piece && !isDraggingThis ? theme.surface.panelBorder : 'rgba(128,128,128,0.22)'
              }`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: piece && !disabled ? 'grab' : 'default',
              touchAction: 'none',
              opacity: isDraggingThis ? 0.24 : 1,
              transition: 'opacity 110ms ease',
              overflow: 'hidden',
            }}
          >
            {piece && (
              <div
                style={{
                  transform: `scale(${scale})`,
                  transformOrigin: 'center center',
                  pointerEvents: 'none',
                }}
              >
                {renderEndlessPieceSvg(piece, SLOT_CELL_SIZE, theme, skinId, false)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
