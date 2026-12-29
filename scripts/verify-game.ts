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
import { soundEngine } from '../src/audio/SoundEngine';
import {
  CAREER_ACHIEVEMENTS,
  CareerAchievementStore,
} from '../src/core/progression/achievements';
import {
  DailyMissionStore,
  getDailyMissionsForDate,
} from '../src/core/progression/dailyMissions';
import { getAllColorTilesLevels } from '../src/core/colorTiles/colorTilesLevels';
import {
  applyColorTilesSwipe,
  clearMergedColorsInGrid,
  countColorComponents,
  countValidDirections,
  createColorTilesPlayState,
  slideGrid1Step,
} from '../src/core/colorTiles/colorTilesEngine';
import { solveColorTilesBFS } from '../src/core/colorTiles/colorTilesSolver';
import {
  BLOCK_SKIN_CATALOG,
  CLEAR_EFFECT_CATALOG,
  PROFILE_FRAME_CATALOG,
} from '../src/core/CosmeticRegistry';
import type { GateState, PlacedPiece } from '../src/core/types';

console.log('=== BLOCK IN JAM v1.0.5 Verification Suite ===\n');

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
assert.equal(eco.getState().coins, 100);
assert.equal(eco.getState().gems, 5);
assert.deepEqual(eco.getState().boosters, {
  undo: 1,
  hold: 1,
  override: 1,
  hint: 1,
  ctExtraMoves: 1,
  ctSwap: 1,
  ctColorMagnet: 1,
});
assert.equal(getStreakBonus(1).labelKey, null);
assert.equal(getStreakBonus(2).extraMoves, 1);
assert.equal(getStreakBonus(2).labelKey, 'topbar.streakBonus');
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
console.log('[4] Mechanics, Dual Currency, StarChest, Boss Gems, Login, Spin & AdTrack passed');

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

// 5. Catalog integrity (18 themes: 5 classic + 13 live, 8 skins, 8 effects, 9 frames) + WCAG AA contrast & SoundEngine check
assert(THEME_CATALOG.length >= 18, `Expected >=18 themes, got ${THEME_CATALOG.length}`);
assert(THEME_CATALOG.filter((t) => t.isLive).length >= 13, 'Expected >=13 live themes');
for (const entry of THEME_CATALOG) assert(Boolean(THEME_REGISTRY[entry.id]));

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const channels = [(num >> 16) & 255, (num >> 8) & 255, num & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
function contrastRatio(hexA: string, hexB: string): number {
  const l1 = hexLuminance(hexA);
  const l2 = hexLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}
const NEW_THEME_IDS = new Set<string>([
  'obsidian-gold',
  'aurora-borealis',
  'glacier-crystal',
  'sahara-sunset',
  'abyssal-coral',
  'minimal-studio',
]);
const legacyContrastWarnings: string[] = [];
for (const entry of THEME_CATALOG) {
  const tm = THEME_REGISTRY[entry.id];
  const primaryBg = contrastRatio(tm.text.primary, tm.background.app);
  const primaryCard = contrastRatio(tm.text.primary, tm.surface.modalCard);
  const secondaryBg = contrastRatio(tm.text.secondary, tm.background.app);
  const secondaryCard = contrastRatio(tm.text.secondary, tm.surface.modalCard);
  assert(primaryBg >= 4.5, `${entry.id} text.primary on bg failed AA (${primaryBg.toFixed(2)})`);
  assert(primaryCard >= 4.5, `${entry.id} text.primary on modal failed AA (${primaryCard.toFixed(2)})`);
  if (NEW_THEME_IDS.has(entry.id)) {
    assert(secondaryBg >= 4.5, `${entry.id} text.secondary on bg failed AA (${secondaryBg.toFixed(2)})`);
    assert(secondaryCard >= 4.5, `${entry.id} text.secondary on modal failed AA (${secondaryCard.toFixed(2)})`);
  } else {
    if (secondaryBg < 4.5) {
      legacyContrastWarnings.push(
        `  - ${entry.id}: text.secondary (${tm.text.secondary}) on background.app (${tm.background.app}) = ${secondaryBg.toFixed(2)}:1 (< 4.5)`
      );
    }
    if (secondaryCard < 4.5) {
      legacyContrastWarnings.push(
        `  - ${entry.id}: text.secondary (${tm.text.secondary}) on surface.modalCard (${tm.surface.modalCard}) = ${secondaryCard.toFixed(2)}:1 (< 4.5)`
      );
    }
  }
}
if (legacyContrastWarnings.length > 0) {
  console.log(`[6a] Legacy theme WCAG AA warnings (${legacyContrastWarnings.length}, unchanged colors):`);
  for (const line of legacyContrastWarnings) {
    console.log(line);
  }
}
// Verify all procedural sound signatures are callable safely in headless Node
soundEngine.playSlideStep();
soundEngine.playSnapLock();
soundEngine.playWallBump();
soundEngine.playDoorExit();
soundEngine.playColorMerge(3);
soundEngine.playComboClear(5);
soundEngine.playColorTilesSlide();
soundEngine.playColorTilesClear(2);
soundEngine.playSpecialTrigger();
soundEngine.playLevelWin();
soundEngine.playLevelFail();
soundEngine.playUiClick();
soundEngine.playModalOpen();
soundEngine.playCoinEarn();
soundEngine.playDiamondEarn();
soundEngine.playShopBuy();
soundEngine.playAchievementUnlock();
soundEngine.playLockedShake();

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
console.log('[6] 18 Themes (WCAG AA checked), 18 SFX profiles, Skins/Effects/Frames & Daily Vault passed');

// 7. Color Tiles v1.0.4: engine unit tests + 100/100 breathing BFS-verified levels
{
  // (a) Chained 1-step slide right: [1, 2, 0] -> [0, 1, 2]
  const chain = new Int8Array([1, 2, 0, 0, 0, 0, 0, 0, 0]);
  const rightRes = slideGrid1Step(chain, 3, 'right');
  assert.equal(rightRes.moved, true);
  assert.deepEqual(Array.from(rightRes.next.slice(0, 3)), [0, 1, 2], 'Chained right slide failed');

  // (b) Chained left slide: [0, 1, 2] -> [1, 2, 0]
  const leftRes = slideGrid1Step(rightRes.next, 3, 'left');
  assert.equal(leftRes.moved, true);
  assert.deepEqual(Array.from(leftRes.next.slice(0, 3)), [1, 2, 0], 'Chained left slide failed');

  // (c) Wall-blocked slide must NOT move
  const blocked = new Int8Array([0, 0, 1, 0, 0, 2, 0, 0, 3]);
  assert.equal(slideGrid1Step(blocked, 3, 'right').moved, false, 'Wall-blocked right must not move');

  // (d) Partial connectivity (2+2) must NOT clear; full 4-connected group MUST clear
  const partialGrid = new Int8Array([1, 1, 0, 0, 0, 0, 0, 1, 1]);
  assert.equal(clearMergedColorsInGrid(partialGrid, 3).clearedColors.length, 0);
  const mergedGrid = new Int8Array([1, 1, 0, 0, 1, 0, 0, 1, 0]);
  const mergedRes = clearMergedColorsInGrid(mergedGrid, 3);
  assert.deepEqual(mergedRes.clearedColors, [1]);
  assert.equal(mergedRes.next.every((v) => v === 0), true);

  // (e) Win-on-0-moves & no-move-spent-on-bump check via applyColorTilesSwipe
  const oneMoveLvl = {
    id: 999,
    size: 3 as const,
    grid: new Int8Array([1, 1, 0, 0, 1, 0, 0, 0, 0]),
    moveBudget: 1,
    optimalSteps: 1,
    tier: 'warmup' as const,
  };
  const play0 = createColorTilesPlayState(oneMoveLvl);
  const bump = applyColorTilesSwipe(play0, 'up');
  assert.equal(bump.moved, false);
  assert.equal(bump.next.movesLeft, 1, 'Blocked swipe must not spend a move');
  // Trigger a clearing swipe starting with 1 move remaining (even if we simulate 0 before refund)
  const almostLvl = {
    ...oneMoveLvl,
    grid: new Int8Array([1, 1, 0, 0, 0, 0, 1, 0, 0]),
    moveBudget: 1,
  };
  const play1 = createColorTilesPlayState(almostLvl);
  const win1 = applyColorTilesSwipe(play1, 'up');
  assert.equal(win1.moved, true);
  assert.equal(win1.won, true, 'Clearing last color with 1 move left must WIN immediately');
  assert.equal(win1.lost, false);
  assert.equal(win1.next.status, 'won');
}

const ctLevels = getAllColorTilesLevels();
assert.equal(ctLevels.length, 100, 'Must expose 100 Color Tiles levels');
for (const ctl of ctLevels) {
  const colorCounts = new Map<number, number>();
  let emptyCount = 0;
  let obstacleCount = 0;
  let tileCount = 0;
  for (let i = 0; i < ctl.grid.length; i++) {
    const v = ctl.grid[i];
    if (v > 0) {
      colorCounts.set(v, (colorCounts.get(v) ?? 0) + 1);
      tileCount++;
    } else if (v === 0) emptyCount++;
    else obstacleCount++;
  }

  for (const [col, cnt] of colorCounts.entries()) {
    assert(cnt >= 3, `CT #${ctl.id} color ${col} has only ${cnt} tiles (must be >= 3)`);
    assert(cnt <= (ctl.id <= 45 ? 4 : 5), `CT #${ctl.id} color ${col} exceeds max tile count (${cnt})`);
  }

  const comps = countColorComponents(ctl.grid, ctl.size);
  const validDirs = countValidDirections(ctl.grid, ctl.size);
  assert.equal(
    clearMergedColorsInGrid(ctl.grid, ctl.size).clearedColors.length,
    0,
    `CT #${ctl.id} must not start pre-merged`
  );

  if (ctl.id <= 5) {
    assert.equal(ctl.size, 3, `CT #${ctl.id} must be 3x3`);
    assert.equal(colorCounts.size, 2, `CT #${ctl.id} must have 2 colors`);
    assert(emptyCount >= 1 && emptyCount <= 2, `CT #${ctl.id} empty=${emptyCount}`);
    assert.equal(obstacleCount, 0, `CT #${ctl.id} obs must be 0`);
    assert(ctl.optimalSteps >= 2 && ctl.optimalSteps <= 3, `CT #${ctl.id} opt=${ctl.optimalSteps}`);
    assert.equal(ctl.moveBudget, Math.max(4, ctl.optimalSteps + 2));
    assert(validDirs >= 2, `CT #${ctl.id} validDirs=${validDirs}`);
    for (const k of comps.values()) assert.equal(k, 2, `CT #${ctl.id} must have 2 components/color`);
  } else if (ctl.id <= 20) {
    assert.equal(ctl.size, 4, `CT #${ctl.id} must be 4x4`);
    assert.equal(colorCounts.size, 3, `CT #${ctl.id} must have 3 colors`);
    assert(tileCount <= 12, `CT #${ctl.id} tiles=${tileCount} > 12`);
    assert(emptyCount >= 3 && emptyCount <= 5, `CT #${ctl.id} empty=${emptyCount}`);
    assert(obstacleCount <= 1, `CT #${ctl.id} obs=${obstacleCount}`);
    assert(ctl.optimalSteps >= 2 && ctl.optimalSteps <= 4, `CT #${ctl.id} opt=${ctl.optimalSteps}`);
    assert.equal(ctl.moveBudget, Math.max(5, ctl.optimalSteps + 2));
    assert(validDirs >= 3, `CT #${ctl.id} validDirs=${validDirs}`);
    for (const k of comps.values()) assert.equal(k, 2, `CT #${ctl.id} must have 2 components/color`);
  } else if (ctl.id <= 45) {
    assert.equal(ctl.size, 4, `CT #${ctl.id} must be 4x4`);
    assert(colorCounts.size === 3 || colorCounts.size === 4, `CT #${ctl.id} colors=${colorCounts.size}`);
    assert(emptyCount >= 3 && emptyCount <= 4, `CT #${ctl.id} empty=${emptyCount}`);
    assert(obstacleCount >= 1 && obstacleCount <= 2, `CT #${ctl.id} obs=${obstacleCount}`);
    assert(ctl.optimalSteps >= 4 && ctl.optimalSteps <= 6, `CT #${ctl.id} opt=${ctl.optimalSteps}`);
    assert.equal(ctl.moveBudget, ctl.optimalSteps + 2);
    assert(validDirs >= 3, `CT #${ctl.id} validDirs=${validDirs}`);
    for (const k of comps.values()) assert.equal(k, 2, `CT #${ctl.id} must have 2 components/color`);
  } else if (ctl.id <= 75) {
    assert.equal(ctl.size, 5, `CT #${ctl.id} must be 5x5`);
    assert.equal(colorCounts.size, 4, `CT #${ctl.id} colors=${colorCounts.size}`);
    assert(emptyCount >= 6 && emptyCount <= 9, `CT #${ctl.id} empty=${emptyCount}`);
    assert(obstacleCount >= 2 && obstacleCount <= 3, `CT #${ctl.id} obs=${obstacleCount}`);
    assert(ctl.optimalSteps >= 5 && ctl.optimalSteps <= 7, `CT #${ctl.id} opt=${ctl.optimalSteps}`);
    assert.equal(ctl.moveBudget, ctl.optimalSteps + 2);
    assert(validDirs >= 3, `CT #${ctl.id} validDirs=${validDirs}`);
    for (const k of comps.values()) assert(k >= 2 && k <= 3, `CT #${ctl.id} comp=${k}`);
  } else {
    assert(ctl.size === 5 || ctl.size === 6, `CT #${ctl.id} must be 5x5 or 6x6`);
    assert(colorCounts.size === 4 || colorCounts.size === 5, `CT #${ctl.id} colors=${colorCounts.size}`);
    assert(emptyCount >= 8 && emptyCount <= 13, `CT #${ctl.id} empty=${emptyCount}`);
    assert(obstacleCount >= 3 && obstacleCount <= 4, `CT #${ctl.id} obs=${obstacleCount}`);
    assert(ctl.optimalSteps >= 6 && ctl.optimalSteps <= 9, `CT #${ctl.id} opt=${ctl.optimalSteps}`);
    assert.equal(ctl.moveBudget, ctl.optimalSteps + 2);
    assert(validDirs >= 3, `CT #${ctl.id} validDirs=${validDirs}`);
    for (const k of comps.values()) assert(k >= 2 && k <= 3, `CT #${ctl.id} comp=${k}`);
  }

  const sol = solveColorTilesBFS(ctl.grid, ctl.size, 14000, 0);
  assert(sol.solvable, `CT #${ctl.id} must be solvable by BFS`);
  assert.equal(sol.path.length, ctl.optimalSteps, `CT #${ctl.id} optimal mismatch`);
  assert(
    sol.minMovesNeeded <= ctl.moveBudget,
    `CT #${ctl.id} budget ${ctl.moveBudget} < minMoves (${sol.minMovesNeeded})`
  );
}
console.log('[7] 100/100 breathing Color Tiles v1.0.4 levels BFS-verified & engine unit tests passed!');

// 8. Daily Missions (4 deterministic quests + 2/4 & 4/4 chests) & 32 Career Achievements
{
  assert.equal(CAREER_ACHIEVEMENTS.length, 32, `Expected 32 career achievements, got ${CAREER_ACHIEVEMENTS.length}`);
  assert.equal(new Set(CAREER_ACHIEVEMENTS.map((a) => a.id)).size, 32, 'Achievement IDs must be unique');
  const dmA = getDailyMissionsForDate('2026-12-27');
  const dmB = getDailyMissionsForDate('2026-12-27');
  assert.equal(dmA.length, 4, 'Must return exactly 4 daily missions');
  assert.deepEqual(dmA.map((m) => m.id), dmB.map((m) => m.id), 'Daily missions must be deterministic per date');

  const dms = new DailyMissionStore();
  dms.reset();
  const dk = '2026-12-27';
  const todays = getDailyMissionsForDate(dk);
  dms.recordEvent({ type: 'campaign_win', noUndo: true }, dk);
  dms.recordEvent({ type: 'campaign_win', noUndo: true }, dk);
  dms.recordEvent({ type: 'ct_colors', amount: 4 }, dk);
  dms.recordEvent({ type: 'ct_win' }, dk);
  dms.recordEvent({ type: 'ct_win' }, dk);
  assert(dms.getCompletedCount(dk) >= 2, 'Should reach at least 2/4 missions');
  const c2 = dms.claimChest(2, dk);
  assert(c2 && c2.coins === 120, '2/4 chest must grant 120 coins');
  dms.recordEvent({ type: 'endless_score', score: 650 }, dk);
  dms.recordEvent({ type: 'combo', combo: 3 }, dk);
  dms.recordEvent({ type: 'move', amount: 25 }, dk);
  dms.recordEvent({ type: 'booster' }, dk);
  assert.equal(dms.getCompletedCount(dk), 4, 'All 4 daily missions should complete');
  const c4 = dms.claimChest(4, dk);
  assert(c4 && c4.gems === 15 && Boolean(c4.booster), '4/4 chest must grant 15 gems + 1 booster');
  for (const m of todays) {
    assert(dms.claimMission(m.id, dk) !== null, `Mission ${m.id} should be claimable`);
  }

  const acs = new CareerAchievementStore();
  acs.reset();
  let unlockedCount = 0;
  acs.subscribeUnlocks(() => { unlockedCount++; });
  acs.incrementStat('totalMoves', 100);
  assert(unlockedCount >= 1, 'Reaching 100 moves must trigger unlock event');
  const claimed = acs.claim('mas_moves_100');
  assert(claimed && claimed.coins === 80 && claimed.gems === 5, 'Achievement claim reward mismatch');
  console.log('[8] Daily Missions (4 quests + 2/4 & 4/4 chests) & 32 Career Achievements passed!');
}

console.log('\nALL BLOCK IN JAM v1.0.5 CHECKS PASSED SUCCESSFULLY!');
