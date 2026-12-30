import { useEffect, useState } from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import type { BlockSkinId, ClearEffectId } from '../../core/CosmeticRegistry';
import type { BoosterInventory, EconomyState } from '../../core/EconomyStore';
import type { GameSettings } from '../../core/SettingsStore';
import { achievementStore } from '../../core/progression/achievements';
import { dailyMissionStore } from '../../core/progression/dailyMissions';
import { calculateEndlessCoinReward } from '../../core/EndlessEngine';
import { getModeBestScore, recordModeBestScore } from '../../core/endlessModes/modeCommon';
import {
  MARATHON_MAX_MOVES,
  MARATHON_RESCUE_COST,
  MARATHON_RESCUE_MOVES,
  advanceMarathonVault,
  applyMarathonPerk,
  commitMarathonSlide,
  createInitialMarathonState,
  getMarathonHint,
  marathonHoldDrop,
  marathonHoldPickup,
  marathonOverrideGate,
  marathonOverridePiece,
  pullMarathonGate,
  type MarathonPerkId,
  type VaultMarathonState,
} from '../../core/endlessModes/vaultMarathonEngine';
import { soundEngine } from '../../audio/SoundEngine';
import { useI18n } from '../../i18n';
import { GameBoard } from '../GameBoard';
import { BottomBar } from '../BottomBar';
import { EndlessTopBar } from './EndlessHud';
import { EndlessGameOverModal } from './EndlessGameOverModal';
import { MarathonPerkModal } from './MarathonPerkModal';

interface VaultMarathonScreenProps {
  theme: ThemeDefinition;
  economy: EconomyState;
  settings: GameSettings;
  skinId: BlockSkinId;
  effectId: ClearEffectId;
  onConsumeBooster: (type: keyof BoosterInventory) => boolean;
  onAddBooster: (type: keyof BoosterInventory, amount: number) => void;
  onSpendCoins: (amount: number) => boolean;
  onAddCoins: (amount: number) => void;
  onRecordEndlessProgress: (score: number, cleared: number, combo: number) => void;
  onRescueAd: () => Promise<boolean>;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onHaptic: (pattern?: number | number[]) => void;
  onExit: () => void;
}

export function VaultMarathonScreen({
  theme,
  economy,
  settings,
  skinId,
  effectId,
  onConsumeBooster,
  onAddBooster,
  onSpendCoins,
  onAddCoins,
  onRecordEndlessProgress,
  onRescueAd,
  onOpenShop,
  onOpenLeaderboard,
  onHaptic,
  onExit,
}: VaultMarathonScreenProps) {
  const { t } = useI18n();
  const [state, setState] = useState<VaultMarathonState>(() => createInitialMarathonState());
  const [bestScore, setBestScore] = useState(() => getModeBestScore('vault_marathon'));
  const [rewardClaimed, setRewardClaimed] = useState(false);

  useEffect(() => {
    if (!state.winWaveActive) return;
    soundEngine.playWinChord();
    onHaptic([18, 30, 18]);
    const timer = window.setTimeout(() => {
      setState((cur) => {
        if (!cur.winWaveActive) return cur;
        const adv = advanceMarathonVault(cur);
        if (adv.goldenCoins > 0) {
          onAddCoins(adv.goldenCoins);
          soundEngine.playSpecialBlast();
        }
        const isNew = recordModeBestScore('vault_marathon', adv.next.score);
        if (isNew) setBestScore(adv.next.score);
        achievementStore.setStatMax('marathonBestVaults', Math.max(0, adv.next.vaultIndex - 1));
        achievementStore.setStatMax('maxCombo', Math.floor(adv.next.maxMultiplier));
        dailyMissionStore.recordEvent({ type: 'endless_score', score: adv.next.score });
        dailyMissionStore.recordEvent({ type: 'combo', combo: Math.floor(adv.next.maxMultiplier) });
        onRecordEndlessProgress(adv.next.score, 1, Math.floor(adv.next.maxMultiplier));
        return { ...adv.next, isNewRecord: isNew || adv.next.isNewRecord };
      });
    }, 520);
    return () => window.clearTimeout(timer);
  }, [state.winWaveActive, onHaptic, onRecordEndlessProgress, onAddCoins]);

  const handleSelectPerk = (perk: MarathonPerkId) => {
    soundEngine.playComboClear(3);
    onHaptic([14, 22, 14]);
    setState((cur) => {
      const res = applyMarathonPerk(cur, perk);
      if (res.grantOverrideBooster) {
        onAddBooster('override', 1);
      }
      return res.next;
    });
  };

  const handleUndo = () => {
    if (state.undoStack.length === 0 || state.winWaveActive) return;
    if (!onConsumeBooster('undo')) { onOpenShop(); return; }
    soundEngine.playLatchClick();
    const last = state.undoStack[state.undoStack.length - 1];
    setState((s) => ({
      ...s,
      ...last,
      boosterMode: 'none',
      isGameOver: false,
      isDeadlocked: false,
      activeHint: null,
      hintMessage: false,
      undoStack: s.undoStack.slice(0, -1),
    }));
  };

  const handleHint = () => {
    if (state.winWaveActive || state.isGameOver) return;
    if (economy.boosters.hint <= 0) { onOpenShop(); return; }
    const res = getMarathonHint(state);
    if (res.needsUndo || !res.hint) {
      setState((s) => ({ ...s, hintMessage: true, activeHint: null }));
      return;
    }
    if (!onConsumeBooster('hint')) { onOpenShop(); return; }
    soundEngine.playLatchClick();
    setState((s) => ({ ...s, activeHint: res.hint, hintMessage: false }));
  };

  const handleFinish = () => {
    if (!rewardClaimed) {
      const coins = calculateEndlessCoinReward(state.score, Math.max(0, state.vaultIndex - 1));
      if (coins > 0) onAddCoins(coins);
      recordModeBestScore('vault_marathon', state.score);
      setRewardClaimed(true);
    }
    onExit();
  };

  const isLowPool = state.movesPool <= 4;

  return (
    <div
      data-testid="vault-marathon-screen"
      className="ambient-host-layer"
      style={{ width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', color: theme.text.primary, overflow: 'hidden' }}
    >
      <EndlessTopBar
        theme={theme}
        economy={economy}
        score={state.score}
        wave={state.vaultIndex}
        metaLabelOverride={t('marathon.meta', { best: Math.max(bestScore, state.score), v: state.vaultIndex, g: state.level.gridSize })}
        onFinishClick={() => setState((s) => ({ ...s, isGameOver: true }))}
      />

      {/* Compact Move Pool & Multiplier Bar */}
      <div
        data-testid="marathon-pool-bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
          paddingTop: 5,
          paddingInline: 10,
          flexShrink: 0,
        }}
      >
        <span
          data-testid="marathon-vault-badge"
          style={{
            height: 26,
            paddingInline: 10,
            borderRadius: 999,
            backgroundColor: state.isGoldenVault
              ? theme.isDark ? 'rgba(245,166,35,0.28)' : '#FEF3C7'
              : theme.shell.cardBg,
            border: `1.5px solid ${state.isGoldenVault ? '#F5A623' : theme.surface.panelBorder}`,
            fontSize: 11,
            fontWeight: 900,
            display: 'inline-flex',
            alignItems: 'center',
            color: state.isGoldenVault ? (theme.isDark ? '#FDE047' : '#92400E') : theme.text.primary,
          }}
        >
          {state.isGoldenVault
            ? t('marathon.goldenBadge', { n: state.vaultIndex })
            : `${t('marathon.vaultBadge', { n: state.vaultIndex })} · ${state.level.gridSize}×${state.level.gridSize}`}
        </span>

        <span
          data-testid="marathon-multiplier"
          style={{
            height: 26,
            paddingInline: 9,
            borderRadius: 999,
            backgroundColor: theme.isDark ? 'rgba(245,166,35,0.18)' : '#FFF6E6',
            border: `1.5px solid ${theme.mechanics.coinGold}`,
            fontSize: 11,
            fontWeight: 900,
            display: 'inline-flex',
            alignItems: 'center',
            color: theme.isDark ? theme.mechanics.coinGold : '#9A6305',
          }}
        >
          x{state.multiplier.toFixed(1)}
        </span>

        <span
          data-testid="marathon-moves-pool"
          className={isLowPool ? 'urgent-pulse' : undefined}
          style={{
            height: 26,
            paddingInline: 10,
            borderRadius: 999,
            backgroundColor: isLowPool ? '#FEECEC' : theme.isDark ? 'rgba(14,165,183,0.2)' : '#E6FAFD',
            border: `1.5px solid ${isLowPool ? theme.text.danger : '#0EA5B7'}`,
            fontSize: 11,
            fontWeight: 900,
            display: 'inline-flex',
            alignItems: 'center',
            color: isLowPool ? theme.text.danger : theme.isDark ? '#38BDF8' : '#0B7285',
          }}
        >
          {t('marathon.movesPool', { n: state.movesPool, max: MARATHON_MAX_MOVES })}
        </span>

        {state.bonusMovesPerVault > 0 && (
          <span
            style={{
              height: 24,
              paddingInline: 7,
              borderRadius: 999,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.22)' : '#ECFDF5',
              border: '1.5px solid #10B981',
              fontSize: 10,
              fontWeight: 900,
              display: 'inline-flex',
              alignItems: 'center',
              color: theme.isDark ? '#6EE7B7' : '#047857',
            }}
          >
            +{state.bonusMovesPerVault}/K
          </span>
        )}
      </div>

      {state.lastBanner && (
        <div
          key={state.lastBanner.nonce}
          className="banner-enter"
          style={{
            alignSelf: 'center',
            marginTop: 4,
            padding: '4px 12px',
            borderRadius: 999,
            backgroundColor: state.lastBanner.isPerfect ? theme.mechanics.ledActive : theme.text.accent,
            color: '#FFFFFF',
            fontSize: 10.5,
            fontWeight: 900,
            flexShrink: 0,
          }}
        >
          {state.lastBanner.isGolden
            ? t('marathon.goldenCleared', {
                coins: state.lastBanner.bonusCoins ?? 0,
                moves: state.lastBanner.bonusMoves,
              })
            : state.lastBanner.isPerfect
              ? `${t('marathon.perfect')} · +${state.lastBanner.points} · +${state.lastBanner.bonusMoves}H`
              : t('marathon.cleared', { pts: state.lastBanner.points, moves: state.lastBanner.bonusMoves })}
        </div>
      )}

      <main key={state.vaultIndex} className="marathon-vault-enter" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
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
          skinId={skinId}
          effectId={effectId}
          status={state.isGameOver ? 'lost_moves' : state.winWaveActive ? 'won' : 'playing'}
          winWaveActive={state.winWaveActive}
          showGhostFootprint={settings.ghostFootprint}
          tapToEnter={settings.tapToEnter}
          enableFlick={true}
          goldenFrame={state.isGoldenVault}
          onHaptic={onHaptic}
          onPullGate={(gateId) => {
            const res = pullMarathonGate(state, gateId);
            if (res.ok) {
              achievementStore.incrementStat('totalMoves', 1);
              dailyMissionStore.recordEvent({ type: 'move', amount: 1 });
              setState(res.next);
            }
            return { ok: res.ok, spawnedPieceId: res.spawnedPieceId, blockingPieceIds: res.blockingPieceIds, lockedByPlateId: res.lockedByPlateId, plateActivated: res.plateActivated, won: res.won };
          }}
          onCommitSlide={(pieceId, newX, newY) => {
            const res = commitMarathonSlide(state, pieceId, newX, newY);
            if (res.ok) {
              if (res.moved) {
                achievementStore.incrementStat('totalMoves', 1);
                dailyMissionStore.recordEvent({ type: 'move', amount: 1 });
              }
              setState(res.next);
            }
            return { ok: res.ok, moved: res.moved, plateActivated: res.plateActivated, won: res.won };
          }}
          onHoldPickup={(pieceId) => {
            if (!onConsumeBooster('hold')) { onOpenShop(); return; }
            const next = marathonHoldPickup(state, pieceId);
            if (next) setState(next);
          }}
          onHoldDrop={(x, y) => {
            const next = marathonHoldDrop(state, x, y);
            if (next) setState(next);
          }}
          onOverrideGate={(gateId) => {
            if (!onConsumeBooster('override')) { onOpenShop(); return; }
            const next = marathonOverrideGate(state, gateId);
            if (next) setState(next);
          }}
          onOverridePiece={(pieceId) => {
            if (!onConsumeBooster('override')) { onOpenShop(); return; }
            const next = marathonOverridePiece(state, pieceId);
            if (next) setState(next);
          }}
        />
      </main>

      <BottomBar
        boosters={economy.boosters}
        boosterMode={state.boosterMode}
        canUndoHistory={state.undoStack.length > 0 && !state.winWaveActive}
        isDeadlocked={!state.isGameOver && !state.winWaveActive && state.isDeadlocked}
        hintMessage={state.hintMessage ? t('hint.undoFirst') : null}
        movesUsed={state.vaultMovesUsed}
        theme={theme}
        onUndo={handleUndo}
        onHoldToggle={() => setState((s) => ({ ...s, boosterMode: s.heldPiece ? (s.boosterMode === 'hold_place' ? 'none' : 'hold_place') : (s.boosterMode === 'hold_pick' ? 'none' : 'hold_pick') }))}
        onOverrideToggle={() => setState((s) => ({ ...s, boosterMode: s.boosterMode === 'override_pick' ? 'none' : 'override_pick' }))}
        onHint={handleHint}
        onCancelMode={() => setState((s) => ({ ...s, boosterMode: 'none' }))}
        onOpenShop={onOpenShop}
      />

      {state.pendingPerkChoices && !state.isGameOver && (
        <MarathonPerkModal
          theme={theme}
          choices={state.pendingPerkChoices}
          onSelect={handleSelectPerk}
        />
      )}

      {state.isGameOver && (
        <EndlessGameOverModal
          theme={theme}
          score={state.score}
          coinReward={calculateEndlessCoinReward(state.score, Math.max(0, state.vaultIndex - 1))}
          isNewRecord={state.isNewRecord}
          rescueUsed={state.rescueUsed}
          titleOverride={t('marathon.outOfMoves')}
          rescueLabelOverride={t('marathon.rescue', { n: MARATHON_RESCUE_MOVES, cost: MARATHON_RESCUE_COST })}
          rescueAdLabelOverride={t('marathon.rescueAd', { n: MARATHON_RESCUE_MOVES })}
          onRescueCoins={() => {
            if (!onSpendCoins(MARATHON_RESCUE_COST)) { onOpenShop(); return; }
            soundEngine.playComboClear(2);
            setState((s) => ({ ...s, movesPool: Math.min(MARATHON_MAX_MOVES, s.movesPool + MARATHON_RESCUE_MOVES), rescueUsed: true, isGameOver: false }));
          }}
          onRescueAd={async () => {
            if (!(await onRescueAd())) return;
            setState((s) => ({ ...s, movesPool: Math.min(MARATHON_MAX_MOVES, s.movesPool + MARATHON_RESCUE_MOVES), rescueUsed: true, isGameOver: false }));
          }}
          onOpenLeaderboard={onOpenLeaderboard}
          onFinishSession={handleFinish}
        />
      )}
    </div>
  );
}
