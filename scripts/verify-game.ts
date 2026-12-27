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
  CRUMB_CLEAN_BONUS,
  ENDLESS_GRID_SIZE,
  INITIAL_TACTICAL_SLIDES,
  MAX_TACTICAL_SLIDES,
  TRAY_SIZE,
  calculateEndlessCoinReward,
  calculateLineClearPoints,
  clearLinesAndSplit,
  detectEndlessDeadlock,
  generateEndlessTray,
  previewEndlessLineClears,
  stepEndlessDrag,
  type EndlessPiece,
  type EndlessTrayPiece,
} from '../src/core/EndlessEngine';
import {
  DailyStore,
  MONTHLY_MILESTONES,
  generateDailyLevel,
} from '../src/core/DailyChallenge';
import { THEME_CATALOG, THEME_REGISTRY } from '../src/core/ThemeConfig';
import { getAllColorTilesLevels } from '../src/core/colorTiles/colorTilesLevels';
import { clearMergedColorsInGrid } from '../src/core/colorTiles/colorTilesEngine';
import { solveColorTilesBFS } from '../src/core/colorTiles/colorTilesSolver';
import {
  BLOCK_SKIN_CATALOG,
  CLEAR_EFFECT_CATALOG,
  PROFILE_FRAME_CATALOG,
} from '../src/core/CosmeticRegistry';
import type { GateState, PlacedPiece } from '../src/core/types';

console.log('=== BLOCK IN JAM v1.0.1 Verification Suite ===\n');

// 1. 200 Levels: strictly `moves` mode (zero timers!) + sawtooth curve
const metaList = getCampaignMetaList();
assert.equal(metaList.length, 200, 'Must expose 200 level meta entries');
assert.equal(metaList.filter((m) => m.difficulty === 'boss').length, 20, '20 Boss levels');
assert.equal(metaList.filter((m) => m.difficulty === 'hard').length, 20, '20 Hard levels');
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
    assert.equal(lvl.coinReward, lvl.id >= 171 ? 150 : 100);
  } else if (lvl.id % 10 === 5) {
    assert.equal(lvl.difficulty, 'hard');
    assert.equal(lvl.coinReward, lvl.id >= 171 ? 75 : 50);
  } else {
    assert.equal(lvl.difficulty, 'normal');
    assert.equal(lvl.coinReward, lvl.id >= 171 ? 35 : 25);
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
console.log('[2] All 200/200 levels are moves-only, sawtooth-curved, and pass full forward replay!');

// 2. Narrow-corridor drag physics (Campaign + Endless)
// Valid non-overlapping start right outside a 1-row corridor between x=2..4 (y=0 & y=2 blocked)
const corridorWallTop: PlacedPiece = { id: 'wt', shapeId: '3x1', colorKey: 'slate', x: 2, y: 0 };
const corridorWallBot: PlacedPiece = { id: 'wb', shapeId: '3x1', colorKey: 'slate', x: 2, y: 2 };
const mover: PlacedPiece = { id: 'mv', shapeId: '2x1', colorKey: 'coral', x: 0, y: 1 };
const dragCamp = stepContinuousDrag(5, mover, 0, 1.38, 3, 1.55, [corridorWallTop, corridorWallBot, mover]);
assert(dragCamp.fx > 1.8, `Campaign narrow corridor jammed at fx=${dragCamp.fx}, fy=${dragCamp.fy}`);

const eTop: EndlessPiece = { id: 'et', cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }], width: 3, height: 1, x: 2, y: 2, colorKey: 'slate' };
const eBot: EndlessPiece = { id: 'eb', cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 }], width: 3, height: 1, x: 2, y: 4, colorKey: 'slate' };
const eMov: EndlessPiece = { id: 'em', cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }], width: 2, height: 1, x: 0, y: 3, colorKey: 'coral' };
const dragEnd = stepEndlessDrag(eMov, 0, 3.38, 5, 3.6, [eTop, eBot, eMov]);
assert(dragEnd.fx > 2.5, `Endless narrow corridor jammed at fx=${dragEnd.fx}, fy=${dragEnd.fy}`);
console.log('[3] Narrow 1-cell corridor physics (Campaign & Endless diagonal drift) passed!');

// 3. Counter-lock, Ice, Dual Currency, Streak, Star Chest, Boss Gems
const cGates: GateState[] = [
  { id: 'c1', wall: 'top', spanStart: 0, spanLength: 2, queue: [{ id: 'a', shapeId: '2x1', colorKey: 'coral' }] },
  { id: 'c2', wall: 'bottom', spanStart: 0, spanLength: 2, queue: [{ id: 'b', shapeId: '2x1', colorKey: 'cyan' }], counterLock: 1 },
];
assert(!checkGateEntry(4, cGates[1], []).canEnter);
const afterC1 = commitGateEntry(4, cGates, 'c1', []);
assert(afterC1.ok && afterC1.unlockedGateIds.includes('c2'));
const frozen: PlacedPiece = { id: 'fr', shapeId: '2x1', colorKey: 'cyan', x: 0, y: 0, iceCount: 1 };
assert.equal(stepContinuousDrag(4, frozen, 0, 0, 2, 0, [frozen]).iceBlocked, true);

const eco = new EconomyStore();
eco.resetEconomy();
assert.equal(eco.getState().coins, 250);
assert.equal(eco.getState().gems, 20);
assert.equal(getStreakBonus(2).extraMoves, 1);
assert.equal(getStreakBonus(5).extraMoves, 4);
eco.addStarChestProgress(12);
const chest = eco.claimStarChest();
assert(chest && chest.coins === 120 && chest.gems === 3 && chest.boosters.length === 2);
eco.resetEconomy();
const l10 = levels[9];
const l10Ctrl = new GameController(l10, eco);
for (const st of l10.solutionSteps!) {
  if (st.kind === 'pull') assert(l10Ctrl.pullFromGate(st.gateId).ok);
  else assert(l10Ctrl.commitSlide(st.pieceId, st.toX, st.toY).ok);
}
assert.equal(l10Ctrl.getState().status, 'won');
assert.equal(l10Ctrl.getState().lastWinReward?.gemsEarned, 5);
assert.equal(DAILY_LOGIN_REWARDS.length, 7);
assert.equal(SPIN_WHEEL_SLICES.reduce((s, sl) => s + sl.weight, 0), 100);
assert.equal(SHOP_AD_TRACK_STEPS.length, 5);
assert.equal(ACHIEVEMENT_CATALOG.length, 8);
console.log('[4] Mechanics, Dual Currency, StarChest, Boss Gems, Login, Spin, AdTrack & Achievements passed');

// 4. Redesigned 9×9 Endless Mode (3-slot Vault Dock, 1×1 crumb auto-clear, tactical slides, deadlock)
assert.equal(ENDLESS_GRID_SIZE, 9);
assert.equal(TRAY_SIZE, 3);
assert.equal(INITIAL_TACTICAL_SLIDES, 2);
assert.equal(MAX_TACTICAL_SLIDES, 3);
assert.equal(CRUMB_CLEAN_BONUS, 15);

const tray = generateEndlessTray([], 0);
assert.equal(tray.length, 3);
assert(tray.every((p) => p !== null));

const rowPieces: EndlessPiece[] = [
  { id: 'vbar', cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: 2 }], width: 1, height: 3, x: 0, y: 1, colorKey: 'coral' },
  { id: 'fill7', cells: Array.from({ length: 7 }, (_, i) => ({ dx: i, dy: 0 })), width: 7, height: 1, x: 1, y: 2, colorKey: 'cobalt' },
];
const pv = previewEndlessLineClears({ cells: [{ dx: 0, dy: 0 }], width: 1, height: 1 }, 8, 2, rowPieces);
assert.deepEqual(pv.rows, [2], 'Preview must detect completing row 2 on 9×9 board');

// vbar sliced at y=2 leaves TWO isolated 1×1 crumbs (y=1 and y=3) -> both MUST auto-pop!
const splitRes = clearLinesAndSplit([
  ...rowPieces,
  { id: 'cap', cells: [{ dx: 0, dy: 0 }], width: 1, height: 1, x: 8, y: 2, colorKey: 'amber' },
]);
assert.deepEqual(splitRes.clearedRows, [2]);
assert.equal(splitRes.crumbsClearedCount, 2, 'Both isolated 1×1 crumbs must auto-pop');
assert.equal(splitRes.pieces.length, 0, 'No leftover isolated 1×1 crumbs should stay on board');
assert.equal(splitRes.clearedCellsCount, 11);

// Multi-cell leftover stays intact cleanly (4x1 sliced -> 1x3 survives!)
const longSlice = clearLinesAndSplit([
  { id: 'v4', cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: 2 }, { dx: 0, dy: 3 }], width: 1, height: 4, x: 0, y: 1, colorKey: 'coral' },
  { id: 'f8', cells: Array.from({ length: 8 }, (_, i) => ({ dx: i, dy: 0 })), width: 8, height: 1, x: 1, y: 1, colorKey: 'emerald' },
]);
assert.equal(longSlice.crumbsClearedCount, 0);
assert.equal(longSlice.pieces.length, 1);
assert.equal(longSlice.pieces[0].cells.length, 3);

assert.equal(calculateLineClearPoints(9, 1, 2), 9 * 15 + 100 * 1 * 2);
assert.equal(calculateEndlessCoinReward(300, 1), 5);
assert.equal(calculateEndlessCoinReward(100, 1), 5);
assert.equal(calculateEndlessCoinReward(99999, 50), 100);

// Fair deadlock: full board with big tray piece & 0 slides => true; empty board => false
assert.equal(detectEndlessDeadlock([], tray, 2), false);
const fullBoard: EndlessPiece[] = [];
for (let r = 0; r < 9; r++) {
  fullBoard.push({
    id: `fr_${r}`,
    cells: Array.from({ length: 9 }, (_, c) => ({ dx: c, dy: 0 })),
    width: 9,
    height: 1,
    x: 0,
    y: r,
    colorKey: 'slate',
  });
}
const unplaceable: EndlessTrayPiece[] = [
  { id: 'big', cells: [{ dx: 0, dy: 0 }, { dx: 1, dy: 0 }], width: 2, height: 1, colorKey: 'coral' },
];
assert.equal(detectEndlessDeadlock(fullBoard, unplaceable, 0), true, 'Full board + 0 slides must end game');
console.log('[5] 9×9 Endless (3-slot tray, crumb auto-pop, multi-cell keep, fair deadlock) passed');

// 5. Catalog integrity (12 themes, 8 skins, 8 effects, 9 frames)
assert(THEME_CATALOG.length >= 12);
assert(THEME_CATALOG.filter((t) => t.isLive).length >= 8);
for (const entry of THEME_CATALOG) assert(Boolean(THEME_REGISTRY[entry.id]));
assert(BLOCK_SKIN_CATALOG.length >= 8);
assert(CLEAR_EFFECT_CATALOG.length >= 8);
assert(PROFILE_FRAME_CATALOG.length >= 9);
assert.deepEqual(MONTHLY_MILESTONES.map((m) => m.gems), [10, 25, 50]);
const dl = generateDailyLevel('2026-12-26');
assert.equal(dl.gridSize, 5);
assert(dl.solutionSteps && verifySolutionReplay(dl.gridSize, dl.gates, dl.solutionSteps, dl.pillars, dl.pressurePlates, dl.targetCells));
const ds = new DailyStore();
ds.reset();
assert(ds.markCompleted('2026-12-24') && ds.markCompleted('2026-12-25') && ds.markCompleted('2026-12-26'));
const bronze = ds.claimMilestone('2026-12', 3);
assert(bronze && bronze.coins === 100 && bronze.gems === 10);
assert.equal(buildTutorialLevel1().moveLimit, 10);
console.log('[6] Theme/Skin/Effect/Frame catalogs & Daily Vault passed');

// 7. Color Tiles: partial-connectivity unit test + 100/100 dense BFS-verified solvable levels
{
  // Partial connectivity must NOT clear color 1 (two disconnected pairs of 2)
  const partialGrid = new Int8Array([1, 1, 0, 0, 0, 0, 0, 1, 1]);
  assert.equal(
    clearMergedColorsInGrid(partialGrid, 3).clearedColors.length,
    0,
    'Partial 2+2 color groups must NOT clear'
  );
  // Single 4-connected component MUST clear all 4 tiles
  const mergedGrid = new Int8Array([1, 1, 0, 0, 1, 0, 0, 1, 0]);
  const mergedRes = clearMergedColorsInGrid(mergedGrid, 3);
  assert.deepEqual(mergedRes.clearedColors, [1], 'Connected 4-tile group must clear color 1');
  assert.equal(
    mergedRes.next.every((v) => v === 0),
    true,
    'All tiles of merged color must be cleared'
  );
}

const ctLevels = getAllColorTilesLevels();
assert.equal(ctLevels.length, 100, 'Must expose 100 Color Tiles levels');
for (const ctl of ctLevels) {
  const colorCounts = new Map<number, number>();
  let emptyCount = 0;
  let obstacleCount = 0;
  for (let i = 0; i < ctl.grid.length; i++) {
    const v = ctl.grid[i];
    if (v > 0) colorCounts.set(v, (colorCounts.get(v) ?? 0) + 1);
    else if (v === 0) emptyCount++;
    else obstacleCount++;
  }

  // Every color present must have at least 3 tiles (zero 2-tile colors)
  for (const [col, cnt] of colorCounts.entries()) {
    assert(cnt >= 3, `CT #${ctl.id} color ${col} has only ${cnt} tiles (must be >= 3)`);
  }

  if (ctl.id === 1) {
    assert.equal(ctl.size, 3, 'CT #1 must be 3x3');
    assert.equal(colorCounts.size, 2, 'CT #1 must have 2 colors');
    assert.equal(colorCounts.get(1), 4, 'CT #1 must have 4 yellow (1) tiles');
    assert.equal(colorCounts.get(2), 4, 'CT #1 must have 4 red (2) tiles');
    assert.equal(emptyCount, 1, 'CT #1 must have 1 empty cell');
    assert.equal(obstacleCount, 0, 'CT #1 must have 0 obstacles');
  } else if (ctl.id <= 5) {
    assert.equal(ctl.size, 3, `CT #${ctl.id} must be 3x3`);
    assert.equal(colorCounts.size, 2, `CT #${ctl.id} must have 2 colors`);
  } else if (ctl.id <= 25) {
    assert.equal(ctl.size, 4, `CT #${ctl.id} must be 4x4`);
    assert.equal(colorCounts.size, 3, `CT #${ctl.id} must have 3 colors`);
  } else if (ctl.id <= 65) {
    assert(ctl.size === 4 || ctl.size === 5, `CT #${ctl.id} must be 4x4 or 5x5`);
    assert(colorCounts.size === 3 || colorCounts.size === 4, `CT #${ctl.id} must have 3-4 colors`);
  } else {
    assert(ctl.size === 5 || ctl.size === 6, `CT #${ctl.id} must be 5x5 or 6x6`);
    assert(colorCounts.size === 4 || colorCounts.size === 5, `CT #${ctl.id} must have 4-5 colors`);
  }

  assert.equal(
    clearMergedColorsInGrid(ctl.grid, ctl.size).clearedColors.length,
    0,
    `CT #${ctl.id} must not start pre-merged`
  );
  const sol = solveColorTilesBFS(ctl.grid, ctl.size, 14000);
  assert(sol.solvable, `CT #${ctl.id} must be solvable by BFS`);
  assert(
    ctl.moveBudget >= sol.minMovesNeeded + 1,
    `CT #${ctl.id} budget ${ctl.moveBudget} < minMoves+1 (${sol.minMovesNeeded + 1})`
  );
  assert(
    ctl.moveBudget <= sol.minMovesNeeded + 2,
    `CT #${ctl.id} budget ${ctl.moveBudget} > minMoves+2 (${sol.minMovesNeeded + 2})`
  );
}
console.log('[7] 100/100 dense Color Tiles levels BFS-verified solvable with budget +1/+2!');

console.log('\nALL BLOCK IN JAM v1.0.1 CHECKS PASSED SUCCESSFULLY!');
