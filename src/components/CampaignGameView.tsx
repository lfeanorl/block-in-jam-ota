import { useEffect, useRef } from 'react';
import type { GameController } from '../core/GameController';
import type { GameState } from '../core/types';
import type { ThemeDefinition } from '../core/ThemeConfig';
import type { EconomyState } from '../core/EconomyStore';
import type { GameSettings } from '../core/SettingsStore';
import { settingsStore } from '../core/SettingsStore';
import { soundEngine } from '../audio/SoundEngine';
import { useI18n } from '../i18n';
import { TopBar } from './TopBar';
import { GameBoard } from './GameBoard';
import { BottomBar } from './BottomBar';

interface CampaignGameViewProps {
  controller: GameController;
  state: GameState;
  economy: EconomyState;
  settings: GameSettings;
  theme: ThemeDefinition;
  activeDailyDateKey: string | null;
  onPause: () => void;
  onDeadlockRestart?: () => void;
  onOpenShop: () => void;
}

export function CampaignGameView({
  controller,
  state,
  economy,
  settings,
  theme,
  activeDailyDateKey,
  onPause,
  onDeadlockRestart,
  onOpenShop,
}: CampaignGameViewProps) {
  const { t } = useI18n();
  const effectiveDeadlocked =
    state.status === 'playing' && !state.winWaveActive && state.isDeadlocked;
  const prevDeadlockedRef = useRef(false);

  useEffect(() => {
    if (effectiveDeadlocked && !prevDeadlockedRef.current) {
      soundEngine.playDeadlock();
    }
    prevDeadlockedRef.current = effectiveDeadlocked;
  }, [effectiveDeadlocked]);

  return (
    <div
      className="ambient-host-layer"
      style={{
        width: '100%',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        color: theme.text.primary,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <TopBar
        level={state.level}
        movesUsed={state.movesUsed}
        effectiveMoveLimit={state.effectiveMoveLimit}
        coins={economy.coins}
        gems={economy.gems}
        theme={theme}
        onPause={() => {
          soundEngine.unlock();
          onPause();
        }}
        onOpenShop={onOpenShop}
      />

      <main
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
        }}
      >
        {state.streakBonusKey && state.streakBonusExtraMoves > 0 && !activeDailyDateKey && state.movesUsed === 0 && (
          <div
            style={{
              padding: '3px 10px',
              marginTop: 2,
              borderRadius: 999,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.2)' : '#E5F7EF',
              border: `1px solid ${theme.mechanics.ledActive}`,
              color: theme.text.success,
              fontSize: 10.5,
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            🔥 {t(state.streakBonusKey, { n: economy.streak, m: state.streakBonusExtraMoves })}
          </div>
        )}

        {state.level.mechanicBanner && state.movesUsed === 0 && (
          <div
            data-mechanic-banner="true"
            className="banner-enter"
            style={{
              width: 'calc(100% - 20px)',
              maxWidth: 420,
              marginTop: 2,
              padding: '5px 10px',
              borderRadius: 10,
              backgroundColor: theme.shell.cardBg,
              border: `1.5px solid ${theme.surface.panelBorder}`,
              boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
              color: theme.text.primary,
              fontSize: 11,
              fontWeight: 700,
              textAlign: 'center',
              flexShrink: 0,
            }}
          >
            {state.level.id === 13 ||
            state.level.id === 19 ||
            state.level.id === 25 ||
            state.level.id === 31 ||
            state.level.id === 37 ||
            state.level.id === 49
              ? t(`banner.${state.level.id}`)
              : state.level.mechanicBanner}
          </div>
        )}

        <div
          style={{
            flex: 1,
            minHeight: 0,
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: state.status === 'won' ? 'none' : 'auto',
          }}
        >
          <GameBoard
            gridSize={state.level.gridSize}
            placedPieces={state.placedPieces}
            gates={state.gates}
            heldPiece={state.heldPiece}
            boosterMode={state.boosterMode}
            targetCells={state.level.targetCells}
            pressurePlates={state.level.pressurePlates}
            pillars={state.level.pillars}
            activeHint={state.activeHint}
            targetMismatchCells={state.targetMismatchCells}
            targetMismatchNonce={state.targetMismatchNonce}
            theme={theme}
            skinId={economy.activeSkinId}
            effectId={economy.activeEffectId}
            status={state.status}
            winWaveActive={state.winWaveActive}
            showGhostFootprint={settings.ghostFootprint}
            tapToEnter={settings.tapToEnter}
            onHaptic={(pattern) => settingsStore.triggerHaptic(pattern)}
            onPullGate={(gateId) => controller.pullFromGate(gateId)}
            onCommitSlide={(pieceId, newX, newY) => controller.commitSlide(pieceId, newX, newY)}
            onHoldPickup={(pieceId) => controller.holdPickupPiece(pieceId)}
            onHoldDrop={(x, y) => controller.holdDropPiece(x, y)}
            onOverrideGate={(gateId) => controller.applyOverrideToGate(gateId)}
            onOverridePiece={(pieceId) => controller.applyOverrideToPiece(pieceId)}
          />
        </div>
      </main>

      <BottomBar
        boosters={economy.boosters}
        boosterMode={state.boosterMode}
        canUndoHistory={state.undoStack.length > 0 && state.status !== 'won'}
        isDeadlocked={effectiveDeadlocked}
        hint={
          state.level.id === 1
            ? t('hint.1')
            : state.level.id === 3
              ? t('hint.3')
              : state.level.hint
        }
        hintMessage={state.hintMessage ? t(state.hintMessage) : null}
        movesUsed={state.movesUsed}
        theme={theme}
        onUndo={() => {
          if (state.status !== 'playing') return;
          soundEngine.unlock();
          const res = controller.undo();
          if (res.performed) {
            soundEngine.playBoosterUndo();
            settingsStore.triggerHaptic(10);
          }
          if (res.needsShop) onOpenShop();
        }}
        onHoldToggle={() => {
          if (state.status !== 'playing') return;
          soundEngine.unlock();
          if (state.heldPiece) {
            controller.setBoosterMode(state.boosterMode === 'hold_place' ? 'none' : 'hold_place');
          } else {
            controller.setBoosterMode(state.boosterMode === 'hold_pick' ? 'none' : 'hold_pick');
          }
        }}
        onOverrideToggle={() => {
          if (state.status !== 'playing') return;
          soundEngine.unlock();
          controller.setBoosterMode(state.boosterMode === 'override_pick' ? 'none' : 'override_pick');
        }}
        onHint={() => {
          if (state.status !== 'playing') return;
          soundEngine.unlock();
          const res = controller.requestHint();
          if (res.shown) {
            soundEngine.playBoosterHint();
          }
          if (res.needsShop) onOpenShop();
        }}
        onCancelMode={() => controller.cancelBoosterMode()}
        onDeadlockRestart={onDeadlockRestart}
        onOpenShop={onOpenShop}
      />
    </div>
  );
}
