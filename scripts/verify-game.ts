import assert from 'node:assert/strict';
import {
  buildTutorialLevel1,
  getCampaignLevels,
  getCampaignMetaList,
  verifySolutionReplay,
} from '../src/core/LevelGenerator';
import { getShape, getSpanForWall, stepContinuousDrag } from '../src/core/GridEngine';
import { checkGateEntry, commitGateEntry, gatesOverlapOnWall } from '../src/core/GateSystem';
import { GameController } from '../src/core/GameController';
import {
  ACHIEVEMENT_CATALOG,
  DAILY_LOGIN_REWARDS,
  EconomyStore,
  SHOP_AD_TRACK_STEPS,
  SPIN_WHEEL_SLICES,
  getStreakBonus,
} from '../src/core/EconomyStore';
import {
  ENDLESS_GRID_SIZE,
  calculateEndlessCoinReward,
  calculateLineClearPoints,
  clearLinesAndSplit,
  detectEndlessDeadlock,
  generateEndlessWave,
  previewEndlessLineClears,
  type EndlessPiece,
} from '../src/core/EndlessEngine';
import {
  DailyStore,
  MONTHLY_MILESTONES,
  generateDailyLevel,
} from '../src/core/DailyChallenge';
import { THEME_CATALOG, THEME_REGISTRY } from '../src/core/ThemeConfig';
import {
  BLOCK_SKIN_CATALOG,
  CLEAR_EFFECT_CATALOG,
  PROFILE_FRAME_CATALOG,
} from '../src/core/CosmeticRegistry';
import { fetchLeaderboard } from '../src/core/LeaderboardService';
import type { GateState, PlacedPiece } from '../src/core/types';

console.log('=== PACK IN Phase 6A Verification Suite ===\n');

// 1. 100 Levels: strictly `moves` mode (zero timers!)
const metaList = getCampaignMetaList();
assert.equal(metaList.length, 100, 'Must expose 100 level meta entries');
assert.equal(metaList.filter((m) => m.difficulty === 'boss').length, 10, '10 Boss levels');
assert.equal(metaList.filter((m) => m.difficulty === 'hard').length, 10, '10 Hard levels');
assert(metaList.every((m) => m.mode === 'moves'), 'Every meta level must be moves mode');

const t0 = performance.now();
const levels = getCampaignLevels();
const elapsed = performance.now() - t0;
console.log(`[1] Generated & verified ${levels.length} levels in ${elapsed.toFixed(1)} ms`);

for (const lvl of levels) {
  assert.equal(lvl.mode, 'moves', `L${lvl.id} must be moves mode`);
  assert(typeof lvl.moveLimit === 'number' && lvl.moveLimit > 0, `L${lvl.id} needs moveLimit`);

  if (lvl.id % 10 === 0) {
    assert.equal(lvl.difficulty, 'boss');
    assert.equal(lvl.coinReward, 100);
  } else if (lvl.id % 10 === 5) {
    assert.equal(lvl.difficulty, 'hard');
    assert.equal(lvl.coinReward, 50);
  } else {
    assert.equal(lvl.difficulty, 'normal');
    assert.equal(lvl.coinReward, 25);
  }

  let blockCells = 0;
  let counterGates = 0;
  let iceBlocks = 0;
  for (const g of lvl.gates) {
    if ((g.counterLock ?? 0) > 0) counterGates++;
    for (const b of g.queue) {
      blockCells += getShape(b.shapeId).cells.length;
      if ((b.iceCount ?? 0) > 0) iceBlocks++;
      assert.equal(getSpanForWall(b.shapeId, g.wall), g.spanLength, `L${lvl.id} proj mismatch`);
    }
  }
  const pillarCount = lvl.pillars?.length ?? 0;
  assert.equal(blockCells + pillarCount, lvl.gridSize * lvl.gridSize, `L${lvl.id} coverage mismatch`);

  for (let i = 0; i < lvl.gates.length; i++) {
    for (let j = i + 1; j < lvl.gates.length; j++) {
      if (lvl.gates[i].wall === lvl.gates[j].wall) {
        assert(
          !gatesOverlapOnWall(
            lvl.gates[i].spanStart,
            lvl.gates[i].spanLength,
            lvl.gates[j].spanStart,
            lvl.gates[j].spanLength
          ),
          `L${lvl.id} overlapping gates`
        );
      }
    }
  }

  if (lvl.id >= 37 && lvl.id <= 48) assert(counterGates >= 1, `L${lvl.id} counterLock`);
  if (lvl.id >= 49 && lvl.id <= 64) assert(iceBlocks >= 1, `L${lvl.id} ice`);

  assert(lvl.solutionSteps && lvl.solutionSteps.length > 0);
  assert(
    verifySolutionReplay(
      lvl.gridSize,
      lvl.gates,
      lvl.solutionSteps,
      lvl.pillars,
      lvl.pressurePlates,
      lvl.targetCells
    ),
    `L${lvl.id} forward solutionSteps replay FAILED`
  );
}
console.log('[2] All 100/100 levels are moves-only, zero-timer, and pass full forward replay!');

// 2. Counter-lock & Ice sanity
const cGates: GateState[] = [
  { id: 'c1', wall: 'top', spanStart: 0, spanLength: 2, queue: [{ id: 'a', shapeId: '2x1', colorKey: 'coral' }] },
  { id: 'c2', wall: 'bottom', spanStart: 0, spanLength: 2, queue: [{ id: 'b', shapeId: '2x1', colorKey: 'cyan' }], counterLock: 1 },
];
assert(!checkGateEntry(4, cGates[1], []).canEnter);
const afterC1 = commitGateEntry(4, cGates, 'c1', []);
assert(afterC1.ok && afterC1.unlockedGateIds.includes('c2'));
const frozen: PlacedPiece = { id: 'fr', shapeId: '2x1', colorKey: 'cyan', x: 0, y: 0, iceCount: 1 };
assert.equal(stepContinuousDrag(4, frozen, 0, 0, 2, 0, [frozen]).iceBlocked, true);

// 3. Dual Currency, Streak, Star Chest, Boss Gems
const eco = new EconomyStore();
eco.resetEconomy();
assert.equal(eco.getState().coins, 250);
assert.equal(eco.getState().gems, 20);
assert.equal(getStreakBonus(2).extraMoves, 1);
assert.equal(getStreakBonus(5).extraMoves, 4);

eco.addStarChestProgress(12);
const chest = eco.claimStarChest();
assert(chest && chest.coins === 120 && chest.gems === 3 && chest.boosters.length === 2);
assert.equal(eco.getState().gems, 23);

// Boss L10 first-win grants +5 Gems
eco.resetEconomy();
const l10 = levels[9];
const l10Ctrl = new GameController(l10, eco);
for (const st of l10.solutionSteps!) {
  if (st.kind === 'pull') assert(l10Ctrl.pullFromGate(st.gateId).ok);
  else assert(l10Ctrl.commitSlide(st.pieceId, st.toX, st.toY).ok);
}
assert.equal(l10Ctrl.getState().status, 'won');
assert.equal(l10Ctrl.getState().lastWinReward?.gemsEarned, 5);
assert.equal(eco.getState().gems, 25);
console.log('[3] Dual currency (coins+gems), StarChest (+3 gems), Boss first-win (+5 gems) passed');

// 4. Daily Login (7 days), Spin Wheel weights, Shop 5-step Ad Track, 8 Achievements
assert.equal(DAILY_LOGIN_REWARDS.length, 7);
eco.resetEconomy();
assert(eco.canClaimDailyLogin('2026-12-26'));
const d1 = eco.claimDailyLogin('2026-12-26');
assert(d1 && d1.day === 1 && d1.coins === 100);
assert.equal(eco.getState().coins, 350);
assert(!eco.canClaimDailyLogin('2026-12-26'));

const weightSum = SPIN_WHEEL_SLICES.reduce((s, sl) => s + sl.weight, 0);
assert.equal(weightSum, 100, 'Spin wheel probabilities must sum to 100');
assert(eco.getSpinStatus('2026-12-26').freeAvailable);
assert(eco.consumeSpinCost('free', '2026-12-26'));
assert(!eco.getSpinStatus('2026-12-26').freeAvailable);
assert.equal(eco.getSpinStatus('2026-12-26').adSpinsLeft, 3);

assert.equal(SHOP_AD_TRACK_STEPS.length, 5);
assert(eco.claimNextShopAdStep('2026-12-26')?.coins === 75);
assert(eco.claimNextShopAdStep('2026-12-26')?.boosters?.undo === 1);
assert(eco.claimNextShopAdStep('2026-12-26')?.coins === 150);
assert(eco.claimNextShopAdStep('2026-12-26')?.boosters?.hold === 1);
assert(eco.claimNextShopAdStep('2026-12-26')?.gems === 15);
assert(eco.claimNextShopAdStep('2026-12-26') === null);

assert.equal(ACHIEVEMENT_CATALOG.length, 8);
eco.recordEndlessProgress(1200, 12, 3);
assert(eco.hasClaimableAchievement());
assert.equal(eco.claimAchievement('endless_1000')?.gems, 10);
assert.equal(eco.claimAchievement('lines_10')?.gems, 5);
assert.equal(eco.claimAchievement('combo_3')?.gems, 10);
console.log('[4] Daily Login, Spin Wheel (100% weights), 5-Step Ad Track & 8 Achievements passed');

// 5. 9×9 Endless Mode: exact spanLength, preview, split, deadlock no-false-positive, payout
assert.equal(ENDLESS_GRID_SIZE, 9);
const wave = generateEndlessWave([], 0);
assert.equal(wave.length, 4);
for (const g of wave) {
  assert(g.piece);
  const expectedSpan = g.wall === 'top' || g.wall === 'bottom' ? g.piece.width : g.piece.height;
  assert.equal(g.spanLength, expectedSpan, 'Endless gate span must exactly match piece projection');
}

const rowPieces: EndlessPiece[] = [
  {
    id: 'vbar',
    cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: 2 }],
    width: 1,
    height: 3,
    x: 0,
    y: 1,
    colorKey: 'coral',
  },
  {
    id: 'fill7',
    cells: Array.from({ length: 7 }, (_, i) => ({ dx: i, dy: 0 })),
    width: 7,
    height: 1,
    x: 1,
    y: 2,
    colorKey: 'cobalt',
  },
];
const pv = previewEndlessLineClears(
  { cells: [{ dx: 0, dy: 0 }], width: 1, height: 1 },
  8,
  2,
  rowPieces
);
assert.deepEqual(pv.rows, [2], 'Preview must detect completing row 2 on 9×9 board');

const splitRes = clearLinesAndSplit([
  ...rowPieces,
  { id: 'cap', cells: [{ dx: 0, dy: 0 }], width: 1, height: 1, x: 8, y: 2, colorKey: 'amber' },
]);
assert.deepEqual(splitRes.clearedRows, [2]);
assert.equal(splitRes.clearedCellsCount, 9);
assert.equal(splitRes.splitCount, 1);
assert.equal(splitRes.pieces.length, 2);
assert.equal(calculateLineClearPoints(9, 1, 2), 9 * 15 + 100 * 1 * 2);
assert.equal(calculateEndlessCoinReward(300, 1), 5);
assert.equal(calculateEndlessCoinReward(100, 1), 5, 'Consolation +5 coins if >=1 line cleared');
assert.equal(calculateEndlessCoinReward(99999, 50), 100, 'Max Endless coin payout cap 100');

// False-deadlock regression: open gate must NEVER deadlock
assert.equal(detectEndlessDeadlock(rowPieces, wave), false, 'Open gates must never deadlock');
// Even when a gate is blocked by a piece that can slide away on 9×9, must return false
const slideGate = [
  {
    id: 'ew_top',
    wall: 'top' as const,
    spanStart: 0,
    spanLength: 2,
    piece: { id: 'p_new', cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }], width: 2, height: 1, colorKey: 'coral' as const },
  },
];
const blockerPiece: EndlessPiece[] = [
  { id: 'blk', cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }], width: 2, height: 1, x: 0, y: 0, colorKey: 'emerald' },
];
assert.equal(detectEndlessDeadlock(blockerPiece, slideGate), false, 'Slidable blocker must NOT trigger deadlock');
console.log('[5] 9×9 Endless (span match, live preview, split, zero false deadlock, payout) passed');

// 6. 8 Themes (4 standard + 4 live animated), 3 cosmetic catalogs & Daily Monthly Gem Milestones
assert.equal(THEME_CATALOG.length, 8);
assert.equal(THEME_CATALOG.filter((t) => t.isLive).length, 4);
for (const entry of THEME_CATALOG) assert(Boolean(THEME_REGISTRY[entry.id]));
assert.equal(BLOCK_SKIN_CATALOG.length, 5);
assert.equal(CLEAR_EFFECT_CATALOG.length, 5);
assert.equal(PROFILE_FRAME_CATALOG.length, 6);

eco.resetEconomy();
eco.addGems(800);
assert(eco.buyTheme('matrix-code', 220, 'gems'));
assert.equal(eco.getState().activeThemeId, 'matrix-code');
assert(eco.buyOrSelectSkin('cut-crystal', 110, 'gems'));
assert.equal(eco.getState().activeSkinId, 'cut-crystal');
assert(eco.buyOrSelectEffect('digital-glitch', 85, 'gems'));
assert.equal(eco.getState().activeEffectId, 'digital-glitch');
assert(eco.buyOrSelectFrame('golden-crown', 100, 'gems'));
assert.equal(eco.getState().activeFrameId, 'golden-crown');

const lbGlobal = await fetchLeaderboard('global', { nickname: 'Test', countryCode: 'TR' }, 'golden-crown', 420);
assert.equal(lbGlobal.entries.length, 100);
assert.equal(lbGlobal.isInTop100, false);
assert(lbGlobal.playerEntry.rank > 100 && lbGlobal.pointsToTop100 > 0);
const lbTr = await fetchLeaderboard('country', { nickname: 'Test', countryCode: 'TR' }, 'golden-crown', 420);
assert.equal(lbTr.entries.length, 100);
assert.equal(lbTr.isInTop100, false);
const lbTop = await fetchLeaderboard('global', { nickname: 'Champ', countryCode: 'TR' }, 'golden-crown', 30000);
assert.equal(lbTop.isInTop100, true);
assert.equal(lbTop.playerEntry.rank, 1);

assert.deepEqual(MONTHLY_MILESTONES.map((m) => m.gems), [10, 25, 50]);
const dl = generateDailyLevel('2026-12-26');
assert.equal(dl.gridSize, 5);
assert.equal(dl.mode, 'moves');
assert(dl.solutionSteps && verifySolutionReplay(dl.gridSize, dl.gates, dl.solutionSteps, dl.pillars, dl.pressurePlates, dl.targetCells));
const ds = new DailyStore();
ds.reset();
assert(ds.markCompleted('2026-12-24'));
assert(ds.markCompleted('2026-12-25'));
assert(ds.markCompleted('2026-12-26'));
const bronze = ds.claimMilestone('2026-12', 3);
assert(bronze && bronze.coins === 100 && bronze.gems === 10);
console.log('[6] 8 Themes (4 live), 5 Skins, 5 Effects, 6 Frames & Top-100 Leaderboard passed');

// 7. Quick tutorial L1 smoke check
const l1 = buildTutorialLevel1();
assert.equal(l1.mode, 'moves');
assert.equal(l1.moveLimit, 10);

console.log('\nALL PHASE 6B CHECKS PASSED SUCCESSFULLY!');
