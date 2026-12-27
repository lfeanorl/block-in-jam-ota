import type { CSSProperties, MutableRefObject, PointerEvent as ReactPointerEvent, RefObject } from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import type { BlockSkinId, ClearEffectSpec } from '../../core/CosmeticRegistry';
import {
  ENDLESS_GRID_SIZE,
  type CrumbBurst,
  type EndlessPiece,
  type EndlessTrayPiece,
} from '../../core/EndlessEngine';
import type { GridCoord } from '../../core/types';
import { renderEndlessPieceSvg } from './EndlessPieceSvg';
import { BoardSurfaceTexture } from '../visuals/BoardSurfaceTexture';

interface EndlessBoardProps {
  theme: ThemeDefinition;
  skinId: BlockSkinId;
  clearEffect: ClearEffectSpec;
  gridRef: RefObject<HTMLDivElement | null>;
  pieceElsRef: MutableRefObject<Map<string, HTMLDivElement>>;
  cellSize: number;
  gridPx: number;
  framePx: number;
  framePad: number;
  pieces: EndlessPiece[];
  draggingBoardId: string | null;
  trayGhost: { piece: EndlessTrayPiece; pos: GridCoord } | null;
  previewRows: number[];
  previewCols: number[];
  lastClearedRows: number[];
  lastClearedCols: number[];
  lastCrumbBursts: CrumbBurst[];
  scoreKey: number;
  lastPointsPopup: { text: string; combo: number; nonce: number } | null;
  boosterMode: 'none' | 'hold_pick' | 'vaporize_pick';
  landAnim: { pieceId: string; nonce: number } | null;
  onPiecePointerDown: (e: ReactPointerEvent<HTMLDivElement>, piece: EndlessPiece) => void;
  onBoardPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onBoardPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => void;
}

export function EndlessBoard({
  theme,
  skinId,
  clearEffect,
  gridRef,
  pieceElsRef,
  cellSize,
  gridPx,
  framePx,
  framePad,
  pieces,
  draggingBoardId,
  trayGhost,
  previewRows,
  previewCols,
  lastClearedRows,
  lastClearedCols,
  lastCrumbBursts,
  scoreKey,
  lastPointsPopup,
  boosterMode,
  landAnim,
  onPiecePointerDown,
  onBoardPointerMove,
  onBoardPointerUp,
}: EndlessBoardProps) {
  return (
    <div
      data-testid="endless-board-frame"
      data-endless-grid-size={ENDLESS_GRID_SIZE}
      style={{
        position: 'relative',
        width: framePx,
        height: framePx,
        borderRadius: Math.max(14, theme.metrics.frameBorderRadius - 6),
        background: `linear-gradient(175deg, ${theme.board.frameOuter}, ${theme.board.frameInner})`,
        border: `1.5px solid ${theme.board.frameBorder}`,
        boxShadow: `0 6px 0 ${theme.board.frameLip}, 0 18px 34px ${theme.board.frameShadow}, inset 0 1.5px 0 ${theme.board.frameBevelLight}`,
        padding: framePad,
        flexShrink: 0,
        touchAction: 'none',
      }}
    >
      <BoardSurfaceTexture
        surfaceStyle={theme.surfaceStyle}
        width={framePx}
        height={framePx}
        radius={Math.max(14, theme.metrics.frameBorderRadius - 6)}
        isDark={theme.isDark}
      />

      <div
        ref={gridRef}
        onPointerMove={onBoardPointerMove}
        onPointerUp={onBoardPointerUp}
        onPointerCancel={onBoardPointerUp}
        style={{
          position: 'relative',
          width: gridPx,
          height: gridPx,
          borderRadius: 8,
          backgroundColor: theme.board.cavityBg,
          boxShadow: `inset 0 3px 8px ${theme.board.cavityShadow}`,
          overflow: 'hidden',
          touchAction: 'none',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${ENDLESS_GRID_SIZE}, ${cellSize}px)`,
            gridTemplateRows: `repeat(${ENDLESS_GRID_SIZE}, ${cellSize}px)`,
          }}
        >
          {Array.from({ length: ENDLESS_GRID_SIZE * ENDLESS_GRID_SIZE }).map((_, i) => (
            <div key={i} style={{ width: cellSize, height: cellSize, padding: 1 }}>
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 4,
                  backgroundColor: theme.board.cellSocketBg,
                  border: `1px solid ${theme.board.cellSocketBorder}`,
                  boxShadow: theme.isDark
                    ? 'inset 0 1.5px 3px rgba(0,0,0,0.42)'
                    : 'inset 0 1.5px 3px rgba(35,38,43,0.1)',
                }}
              />
            </div>
          ))}
        </div>

        {/* Live Vault Tray Drop Ghost Shadow */}
        {trayGhost &&
          trayGhost.piece.cells.map((c) => {
            const gx = trayGhost.pos.x + c.dx;
            const gy = trayGhost.pos.y + c.dy;
            const face = theme.blocks[trayGhost.piece.colorKey].face;
            return (
              <div
                key={`tg-${c.dx}-${c.dy}`}
                data-testid="endless-drop-ghost"
                style={{
                  position: 'absolute',
                  left: gx * cellSize + 2,
                  top: gy * cellSize + 2,
                  width: cellSize - 4,
                  height: cellSize - 4,
                  borderRadius: 6,
                  backgroundColor: face,
                  opacity: 0.36,
                  border: `2px dashed rgba(255,255,255,0.86)`,
                  pointerEvents: 'none',
                  zIndex: 10,
                }}
              />
            );
          })}

        {/* Golden Line-Clear Previews */}
        {previewRows.map((r) => (
          <div
            key={`pr-${r}`}
            data-preview-line={`r-${r}`}
            style={{
              position: 'absolute',
              left: 0,
              top: r * cellSize,
              width: gridPx,
              height: cellSize,
              background:
                'linear-gradient(90deg, rgba(251,191,36,0.36), rgba(255,255,255,0.52), rgba(251,191,36,0.36))',
              boxShadow: 'inset 0 0 0 2px rgba(251,191,36,0.9)',
              pointerEvents: 'none',
              zIndex: 18,
            }}
          />
        ))}
        {previewCols.map((c) => (
          <div
            key={`pc-${c}`}
            data-preview-line={`c-${c}`}
            style={{
              position: 'absolute',
              left: c * cellSize,
              top: 0,
              width: cellSize,
              height: gridPx,
              background:
                'linear-gradient(180deg, rgba(251,191,36,0.36), rgba(255,255,255,0.52), rgba(251,191,36,0.36))',
              boxShadow: 'inset 0 0 0 2px rgba(251,191,36,0.9)',
              pointerEvents: 'none',
              zIndex: 18,
            }}
          />
        ))}

        {/* Blast Flash Effects */}
        {lastClearedRows.map((r) => (
          <div
            key={`cr-${r}-${scoreKey}`}
            className="line-blast-flash"
            style={{
              position: 'absolute',
              left: 0,
              top: r * cellSize,
              width: gridPx,
              height: cellSize,
              background: clearEffect.bandGradient,
              pointerEvents: 'none',
              zIndex: 25,
            }}
          />
        ))}
        {lastClearedCols.map((c) => (
          <div
            key={`cc-${c}-${scoreKey}`}
            className="line-blast-flash"
            style={{
              position: 'absolute',
              left: c * cellSize,
              top: 0,
              width: cellSize,
              height: gridPx,
              background: clearEffect.bandGradient,
              pointerEvents: 'none',
              zIndex: 25,
            }}
          />
        ))}

        {/* Isolated 1x1 Crumb Mini Sparkle Pop */}
        {lastCrumbBursts.map((b, idx) => (
          <div
            key={`cb-${b.nonce}-${idx}`}
            className="crumb-pop-burst"
            style={
              {
                position: 'absolute',
                left: b.x * cellSize + cellSize / 2,
                top: b.y * cellSize + cellSize / 2,
                width: cellSize * 0.9,
                height: cellSize * 0.9,
                borderRadius: '50%',
                border: `3px solid ${theme.blocks[b.colorKey].face}`,
                boxShadow: `0 0 14px ${theme.blocks[b.colorKey].face}, inset 0 0 8px #FFFFFF`,
                pointerEvents: 'none',
                zIndex: 28,
              } as CSSProperties
            }
          />
        ))}

        {/* Placed Pieces */}
        {pieces.map((p) => (
          <div
            key={p.id}
            data-endless-piece={p.id}
            ref={(el) => {
              if (el) pieceElsRef.current.set(p.id, el);
              else pieceElsRef.current.delete(p.id);
            }}
            onPointerDown={(e) => onPiecePointerDown(e, p)}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: p.width * cellSize,
              height: p.height * cellSize,
              transform: `translate3d(${p.x * cellSize}px, ${p.y * cellSize}px, 0)`,
              cursor:
                boosterMode !== 'none'
                  ? 'pointer'
                  : (p.iceCount ?? 0) > 0
                    ? 'not-allowed'
                    : 'grab',
              zIndex: draggingBoardId === p.id ? 30 : 12,
              touchAction: 'none',
              outline:
                boosterMode === 'vaporize_pick'
                  ? `2.5px solid ${theme.text.danger}`
                  : boosterMode === 'hold_pick' && !(p.iceCount ?? 0)
                    ? `2px dashed ${theme.text.accent}`
                    : undefined,
              borderRadius: 6,
            }}
          >
            <div className={landAnim?.pieceId === p.id ? 'piece-land-spring' : undefined}>
              {renderEndlessPieceSvg(p, cellSize, theme, skinId, draggingBoardId === p.id)}
            </div>
          </div>
        ))}

        {lastPointsPopup && (
          <div
            key={lastPointsPopup.nonce}
            className="combo-float-up"
            style={{
              position: 'absolute',
              left: '50%',
              top: '44%',
              padding: '5px 12px',
              borderRadius: 999,
              backgroundColor: theme.text.accent,
              color: '#FFFFFF',
              fontSize: 13.5,
              fontWeight: 900,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              zIndex: 45,
              boxShadow: '0 8px 18px rgba(0,0,0,0.32)',
            }}
          >
            {lastPointsPopup.text}
          </div>
        )}
      </div>
    </div>
  );
}
