import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  COLOR_TILES_EXTRA_MOVES_COST,
  COLOR_TILES_TOTAL_LEVELS,
  computeUnlockedColorTilesLevel,
  markColorTilesLevelCompleted,
  type ColorTilesProgress,
  type TileDirection,
} from '../../core/colorTiles/colorTilesTypes';
import {
  applyColorTilesSwipe,
  createColorTilesPlayState,
  tilesToGrid,
  undoColorTilesMove,
  type ColorTilesPlayState,
} from '../../core/colorTiles/colorTilesEngine';
import { getHintDirection } from '../../core/colorTiles/colorTilesSolver';
import { getColorTilesLevel } from '../../core/colorTiles/colorTilesLevels';
import { soundEngine } from '../../audio/SoundEngine';
import {
  markBoardInteractionEnd,
  markBoardInteractionStart,
} from '../../utils/backButtonGuard';
import { useI18n } from '../../i18n';
import { ColorTileGlyph, ObstacleTileCell, TILE_VISUALS } from './ColorTileCell';
import { ColorTilesMapModal } from './ColorTilesMapModal';

interface ColorTilesScreenProps {
  theme: ThemeDefinition;
  coins: number;
  progress: ColorTilesProgress;
  unlockAllLevels?: boolean;
  initialShowMap?: boolean;
  onProgressChange: (next: ColorTilesProgress) => void;
  onAddCoins: (amount: number) => void;
  onSpendCoins: (amount: number) => boolean;
  onOpenShop: () => void;
  onHaptic: (pattern?: number | number[]) => void;
  onExit: () => void;
}

const ARROW_CHAR: Record<TileDirection, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

export function ColorTilesScreen({
  theme,
  coins,
  progress,
  unlockAllLevels = false,
  initialShowMap = false,
  onProgressChange,
  onAddCoins,
  onSpendCoins,
  onOpenShop,
  onHaptic,
  onExit,
}: ColorTilesScreenProps) {
  const { t } = useI18n();
  const [state, setState] = useState<ColorTilesPlayState>(() =>
    createColorTilesPlayState(getColorTilesLevel(progress.currentLevel))
  );
  const [hintDir, setHintDir] = useState<TileDirection | null>(null);
  const [hintDeadEnd, setHintDeadEnd] = useState(false);
  const [showMap, setShowMap] = useState(initialShowMap);
  const [lastRewardCoins, setLastRewardCoins] = useState(0);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const swipeRef = useRef<{ id: number; x: number; y: number; done: boolean } | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const [container, setContainer] = useState({ w: 390, h: 640 });
  useLayoutEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const upd = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setContainer({ w: r.width, h: r.height });
    };
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(() => {
    const pad = 10;
    const maxSq = Math.min(Math.max(240, container.w - 56), Math.max(240, container.h - 40), 380);
    const cellSize = Math.floor((maxSq - pad * 2) / state.level.size);
    const gridPx = cellSize * state.level.size;
    const framePx = gridPx + pad * 2;
    return { cellSize, gridPx, framePx, pad };
  }, [container.w, container.h, state.level.size]);

  const unlockedLevel = unlockAllLevels
    ? COLOR_TILES_TOTAL_LEVELS
    : computeUnlockedColorTilesLevel(progress);

  const loadLevel = useCallback(
    (id: number, allowNextAfterWin = false) => {
      const safeId = Math.max(1, Math.min(COLOR_TILES_TOTAL_LEVELS, Math.floor(id)));
      const maxAllowed = allowNextAfterWin
        ? Math.max(unlockedLevel, Math.min(COLOR_TILES_TOTAL_LEVELS, stateRef.current.level.id + 1))
        : unlockedLevel;
      if (safeId > maxAllowed) {
        soundEngine.playBumpThud();
        return;
      }
      setState(createColorTilesPlayState(getColorTilesLevel(safeId)));
      setHintDir(null);
      setHintDeadEnd(false);
      setLastRewardCoins(0);
    },
    [unlockedLevel]
  );

  const performSwipe = useCallback(
    (dir: TileDirection) => {
      const cur = stateRef.current;
      if (cur.status !== 'playing') return;
      soundEngine.unlock();
      const res = applyColorTilesSwipe(cur, dir);
      if (!res.moved) {
        soundEngine.playBumpThud();
        return;
      }
      setHintDir(null);
      setHintDeadEnd(false);
      if (res.clearedColors.length >= 2) {
        soundEngine.playSpecialBlast();
        onHaptic([16, 22, 16, 22]);
      } else if (res.clearedColors.length === 1) {
        soundEngine.playComboClear(Math.max(1, res.next.comboCount));
        onHaptic([12, 18, 12]);
      } else {
        soundEngine.playBlockClack();
        onHaptic(8);
      }
      setState(res.next);
      if (res.won) {
        soundEngine.playWinChord();
        const done = markColorTilesLevelCompleted(res.next.level.id);
        onProgressChange(done.next);
        onAddCoins(done.coinReward);
        setLastRewardCoins(done.coinReward);
      }
    },
    [onAddCoins, onHaptic, onProgressChange]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showMap) return;
      const map: Record<string, TileDirection> = {
        ArrowUp: 'up', w: 'up', W: 'up',
        ArrowDown: 'down', s: 'down', S: 'down',
        ArrowLeft: 'left', a: 'left', A: 'left',
        ArrowRight: 'right', d: 'right', D: 'right',
      };
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      performSwipe(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [performSwipe, showMap]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stateRef.current.status !== 'playing') return;
    markBoardInteractionStart(e.pointerId);
    swipeRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, done: false };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const sw = swipeRef.current;
    if (!sw || sw.id !== e.pointerId || sw.done) return;
    const dx = e.clientX - sw.x;
    const dy = e.clientY - sw.y;
    if (Math.hypot(dx, dy) >= 34) {
      sw.done = true;
      performSwipe(
        Math.abs(dx) >= Math.abs(dy)
          ? dx > 0 ? 'right' : 'left'
          : dy > 0 ? 'down' : 'up'
      );
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    markBoardInteractionEnd(e.pointerId);
    const sw = swipeRef.current;
    swipeRef.current = null;
    if (!sw || sw.id !== e.pointerId || sw.done) return;
    const dx = e.clientX - sw.x;
    const dy = e.clientY - sw.y;
    if (Math.hypot(dx, dy) >= 22) {
      performSwipe(
        Math.abs(dx) >= Math.abs(dy)
          ? dx > 0 ? 'right' : 'left'
          : dy > 0 ? 'down' : 'up'
      );
    }
  };

  const handleHint = () => {
    if (state.status !== 'playing') return;
    soundEngine.unlock();
    const grid = tilesToGrid(state.tiles, state.obstacles, state.level.size);
    const dir = getHintDirection(grid, state.level.size, 14000);
    if (!dir) {
      setHintDir(null);
      setHintDeadEnd(true);
      soundEngine.playBumpThud();
      return;
    }
    soundEngine.playLatchClick();
    setHintDeadEnd(false);
    setHintDir(dir);
  };

  const groupStart = Math.floor((state.level.id - 1) / 10) * 10 + 1;
  const completedSet = useMemo(() => new Set(progress.completedLevels), [progress.completedLevels]);
  const isLowMoves = state.movesLeft <= 1 && state.status === 'playing';

  return (
    <div
      data-testid="color-tiles-screen"
      className="ambient-host-layer"
      style={{ width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden', color: theme.text.primary }}
    >
      {/* Top Bar */}
      <header style={{ width: '100%', paddingTop: 'max(10px, env(safe-area-inset-top))', paddingBottom: 8, paddingInline: 8, backgroundColor: theme.surface.topBar, borderBottom: `1.5px solid ${theme.surface.panelBorder}`, backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
          <button type="button" className="tactile-btn" data-testid="ct-back-btn" onClick={onExit} style={{ height: 32, paddingInline: 8, borderRadius: 10, backgroundColor: theme.shell.cardBg, border: `1px solid ${theme.shell.cardBorder}`, fontSize: 11.5, fontWeight: 800, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {t('common.finish')}
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="ct-levels-btn"
            onClick={() => { soundEngine.playLatchClick(); setShowMap(true); }}
            style={{
              height: 32,
              paddingInline: 8,
              borderRadius: 10,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.22)' : '#ECFDF5',
              border: '1.5px solid #10B981',
              color: theme.isDark ? '#6EE7B7' : '#047857',
              fontSize: 11,
              fontWeight: 900,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              <rect x="0.5" y="0.5" width="4.5" height="4.5" rx="1" />
              <rect x="7" y="0.5" width="4.5" height="4.5" rx="1" />
              <rect x="0.5" y="7" width="4.5" height="4.5" rx="1" />
              <rect x="7" y="7" width="4.5" height="4.5" rx="1" />
            </svg>
            {t('colorTiles.levelsBtn')}
          </button>
        </div>

        <button type="button" className="tactile-btn" data-testid="ct-level-pill" onClick={() => { soundEngine.playLatchClick(); setShowMap(true); }} style={{ height: 32, paddingInline: 8, borderRadius: 999, backgroundColor: theme.shell.cardBg, border: `1.5px solid ${theme.shell.cardBorder}`, fontSize: 11, fontWeight: 900, whiteSpace: 'nowrap', flexShrink: 0 }}>
          {t('colorTiles.levelBadge', { id: state.level.id })} ▾
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, position: 'relative', flexShrink: 0 }}>
          <button type="button" className="tactile-btn" onClick={onOpenShop} style={{ height: 28, paddingInline: 7, borderRadius: 999, backgroundColor: theme.isDark ? 'rgba(245,166,35,0.16)' : '#FFF6E6', border: `1px solid ${theme.mechanics.coinGold}`, fontSize: 10.5, fontWeight: 900, color: theme.isDark ? theme.mechanics.coinGold : '#9A6305', whiteSpace: 'nowrap' }}>
            ● {coins}
          </button>
          <span
            data-testid="ct-moves-pill"
            className={isLowMoves ? 'urgent-pulse' : undefined}
            style={{ height: 28, paddingInline: 8, borderRadius: 999, backgroundColor: isLowMoves ? '#FEECEC' : theme.isDark ? 'rgba(14,165,183,0.22)' : '#E6FAFD', border: `1.5px solid ${isLowMoves ? theme.text.danger : '#0EA5B7'}`, fontSize: 11, fontWeight: 900, display: 'inline-flex', alignItems: 'center', color: isLowMoves ? theme.text.danger : theme.isDark ? '#7DD3FC' : '#0B7285', whiteSpace: 'nowrap' }}
          >
            {t('colorTiles.moves', { n: state.movesLeft })}
          </span>
          {state.lastRefundNonce > 0 && (
            <span key={`ref-${state.lastRefundNonce}`} data-testid="ct-refund-badge" className="combo-float-up" style={{ position: 'absolute', right: 4, top: -6, padding: '2px 7px', borderRadius: 999, backgroundColor: '#10B981', color: '#FFFFFF', fontSize: 10.5, fontWeight: 900, pointerEvents: 'none', zIndex: 30 }}>
              {t('colorTiles.refund')}
            </span>
          )}
        </div>
      </header>

      {/* Main Board Area */}
      <main ref={wrapperRef} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, paddingInline: 28 }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: hintDeadEnd ? theme.text.danger : theme.text.secondary, textAlign: 'center', minHeight: 16 }}>
          {hintDeadEnd ? t('colorTiles.useUndo') : state.movesUsed === 0 ? t('colorTiles.swipeHint') : `${state.level.size}×${state.level.size} · ${t(`colorTiles.tier.${state.level.tier}`)}`}
        </div>

        <div
          data-testid="ct-board-frame"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            width: layout.framePx,
            height: layout.framePx,
            padding: layout.pad,
            borderRadius: 20,
            background: `linear-gradient(175deg, ${theme.board.frameOuter}, ${theme.board.frameInner})`,
            border: `1.5px solid ${theme.board.frameBorder}`,
            boxShadow: `0 6px 0 ${theme.board.frameLip}, 0 18px 34px ${theme.board.frameShadow}`,
            touchAction: 'none',
            position: 'relative',
            flexShrink: 0,
          }}
        >
          <div style={{ position: 'relative', width: layout.gridPx, height: layout.gridPx, borderRadius: 12, backgroundColor: theme.board.cavityBg, boxShadow: `inset 0 3px 8px ${theme.board.cavityShadow}`, overflow: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${state.level.size}, ${layout.cellSize}px)`, gridTemplateRows: `repeat(${state.level.size}, ${layout.cellSize}px)` }}>
              {Array.from({ length: state.level.size * state.level.size }).map((_, i) => (
                <div key={i} style={{ width: layout.cellSize, height: layout.cellSize, padding: 2 }}>
                  <div style={{ width: '100%', height: '100%', borderRadius: 8, backgroundColor: theme.board.cellSocketBg, border: `1px solid ${theme.board.cellSocketBorder}` }} />
                </div>
              ))}
            </div>

            {state.obstacles.map((obs) => (
              <div key={`obs-${obs.row}-${obs.col}`} style={{ position: 'absolute', left: obs.col * layout.cellSize + 3, top: obs.row * layout.cellSize + 3, width: layout.cellSize - 6, height: layout.cellSize - 6, zIndex: 8, pointerEvents: 'none' }}>
                <ObstacleTileCell size={layout.cellSize - 6} theme={theme} />
              </div>
            ))}

            {state.tiles.map((tile) => (
              <div
                key={tile.id}
                data-ct-tile={tile.id}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: layout.cellSize,
                  height: layout.cellSize,
                  padding: 4,
                  transform: `translate3d(${tile.col * layout.cellSize}px, ${tile.row * layout.cellSize}px, 0)`,
                  transition: 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1)',
                  zIndex: 12,
                  pointerEvents: 'none',
                  willChange: 'transform',
                }}
              >
                <ColorTileGlyph color={tile.color} size={layout.cellSize - 8} />
              </div>
            ))}

            {state.lastCleared.map((b, idx) => (
              <div
                key={`cl-${b.nonce}-${idx}`}
                className="crumb-pop-burst"
                style={{ position: 'absolute', left: (b.col + 0.5) * layout.cellSize, top: (b.row + 0.5) * layout.cellSize, width: layout.cellSize * 0.92, height: layout.cellSize * 0.92, borderRadius: 12, background: `radial-gradient(circle, #FFFFFF, ${TILE_VISUALS[b.color].face})`, boxShadow: `0 0 18px ${TILE_VISUALS[b.color].glow}`, pointerEvents: 'none', zIndex: 24 }}
              />
            ))}

            {state.lastClearCount >= 2 && state.lastRefundNonce > 0 && (
              <div key={`pf-${state.lastRefundNonce}`} className="combo-float-up" style={{ position: 'absolute', left: '50%', top: '44%', padding: '6px 14px', borderRadius: 999, backgroundColor: '#F59E0B', color: '#FFFFFF', fontSize: 15, fontWeight: 900, pointerEvents: 'none', zIndex: 35, whiteSpace: 'nowrap', boxShadow: '0 6px 16px rgba(0,0,0,0.3)' }}>
                {t('colorTiles.perfect')}
              </div>
            )}

            {hintDir && (
              <div
                data-testid="ct-hint-arrow"
                data-hint-dir={hintDir}
                className="near-match-pulse"
                style={{ position: 'absolute', left: '50%', top: '50%', width: 62, height: 62, borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.82)', border: '3px solid #FDE047', color: '#FDE047', fontSize: 32, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 24px rgba(253,224,71,0.7)', pointerEvents: 'none', zIndex: 40 }}
              >
                {ARROW_CHAR[hintDir]}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Controls + 10-Dot Group Progress */}
      <footer style={{ width: '100%', paddingBottom: 'max(14px, env(safe-area-inset-bottom))', paddingTop: 6, paddingInline: 18, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <div style={{ width: '100%', maxWidth: 340, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <button type="button" className="tactile-btn" data-testid="ct-undo-btn" disabled={state.undoStack.length === 0} onClick={() => { soundEngine.playLatchClick(); setHintDir(null); setHintDeadEnd(false); setState((s) => undoColorTilesMove(s)); }} style={{ height: 42, borderRadius: 13, backgroundColor: theme.shell.cardBg, border: `1.5px solid ${theme.shell.cardBorder}`, boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`, fontSize: 12.5, fontWeight: 900, opacity: state.undoStack.length === 0 ? 0.45 : 1 }}>
            ↩ {t('colorTiles.undo')}
          </button>
          <button type="button" className="tactile-btn" data-testid="ct-restart-btn" onClick={() => { soundEngine.playLatchClick(); loadLevel(state.level.id); }} style={{ height: 42, borderRadius: 13, backgroundColor: theme.shell.cardBg, border: `1.5px solid ${theme.shell.cardBorder}`, boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`, fontSize: 12.5, fontWeight: 900 }}>
            ↻ {t('colorTiles.restart')}
          </button>
          <button type="button" className="tactile-btn" data-testid="ct-hint-btn" onClick={handleHint} style={{ height: 42, borderRadius: 13, background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`, color: theme.shell.primaryCtaText, border: '1px solid rgba(255,255,255,0.28)', boxShadow: `0 2.5px 0 ${theme.shell.primaryCtaLip}`, fontSize: 12.5, fontWeight: 900 }}>
            ? {t('colorTiles.hint')}
          </button>
        </div>

        <div data-testid="ct-progress-dots" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {Array.from({ length: 10 }).map((_, i) => {
            const id = groupStart + i;
            if (id > COLOR_TILES_TOTAL_LEVELS) return null;
            const done = completedSet.has(id);
            const cur = id === state.level.id;
            const locked = id > unlockedLevel;
            return (
              <span key={id} style={{ width: cur ? 16 : 8, height: 8, borderRadius: 99, backgroundColor: cur ? theme.text.accent : done ? '#10B981' : locked ? (theme.isDark ? 'rgba(71,85,105,0.22)' : 'rgba(15,23,42,0.1)') : theme.isDark ? 'rgba(148,163,184,0.38)' : 'rgba(15,23,42,0.22)', opacity: locked ? 0.5 : 1, transition: 'width 180ms ease, background-color 180ms ease' }} />
            );
          })}
        </div>
      </footer>

      {state.status === 'won' && (
        <div data-testid="ct-win-modal" className="modal-backdrop" style={{ position: 'fixed', inset: 0, zIndex: 100, backgroundColor: theme.surface.modalBackdrop, backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="modal-card" style={{ width: '100%', maxWidth: 320, borderRadius: 22, padding: 22, backgroundColor: theme.surface.modalCard, border: `1.5px solid ${theme.surface.modalBorder}`, boxShadow: `0 6px 0 ${theme.surface.modalLip}`, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 34 }}>✨</div>
            <h2 style={{ fontSize: 21, fontWeight: 900 }}>{t('colorTiles.winTitle', { id: state.level.id })}</h2>
            <p style={{ fontSize: 13, fontWeight: 700, color: theme.text.secondary }}>
              {t('colorTiles.winSub', { coins: lastRewardCoins })}
            </p>
            <button
              type="button"
              className="tactile-btn"
              data-testid="ct-next-btn"
              onClick={() => loadLevel(state.level.id >= COLOR_TILES_TOTAL_LEVELS ? 1 : state.level.id + 1, true)}
              style={{ height: 48, borderRadius: 14, background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`, color: theme.shell.primaryCtaText, fontSize: 14.5, fontWeight: 900, boxShadow: `0 3.5px 0 ${theme.shell.primaryCtaLip}` }}
            >
              {state.level.id >= COLOR_TILES_TOTAL_LEVELS ? t('colorTiles.allDone') : t('colorTiles.nextLevel')}
            </button>
          </div>
        </div>
      )}

      {state.status === 'lost' && (
        <div data-testid="ct-lost-modal" className="modal-backdrop" style={{ position: 'fixed', inset: 0, zIndex: 100, backgroundColor: theme.surface.modalBackdrop, backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="modal-card" style={{ width: '100%', maxWidth: 320, borderRadius: 22, padding: 22, backgroundColor: theme.surface.modalCard, border: `1.5px solid ${theme.surface.modalBorder}`, boxShadow: `0 6px 0 ${theme.surface.modalLip}`, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: 20, fontWeight: 900 }}>{t('colorTiles.outOfMoves')}</h2>
            <button
              type="button"
              className="tactile-btn"
              data-testid="ct-buy-moves-btn"
              onClick={() => {
                if (!onSpendCoins(COLOR_TILES_EXTRA_MOVES_COST)) { onOpenShop(); return; }
                soundEngine.playComboClear(2);
                setState((s) => ({ ...s, movesLeft: s.movesLeft + 3, status: 'playing' }));
              }}
              style={{ height: 44, borderRadius: 13, backgroundColor: '#F59E0B', color: '#23262B', fontSize: 13.5, fontWeight: 900, boxShadow: '0 3px 0 #B45309' }}
            >
              {t('colorTiles.buyMoves', { cost: COLOR_TILES_EXTRA_MOVES_COST })}
            </button>
            <button
              type="button"
              className="tactile-btn"
              data-testid="ct-retry-btn"
              onClick={() => loadLevel(state.level.id)}
              style={{ height: 42, borderRadius: 13, backgroundColor: theme.shell.cardBg, border: `1.5px solid ${theme.shell.cardBorder}`, color: theme.text.primary, fontSize: 13, fontWeight: 800 }}
            >
              {t('colorTiles.retry')}
            </button>
          </div>
        </div>
      )}

      {showMap && (
        <ColorTilesMapModal
          theme={theme}
          progress={progress}
          unlockedLevel={unlockedLevel}
          activeLevelId={state.level.id}
          onSelectLevel={loadLevel}
          onClose={() => setShowMap(false)}
        />
      )}
    </div>
  );
}
