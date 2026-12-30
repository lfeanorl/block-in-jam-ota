import assert from 'node:assert/strict';

// Install minimal in-memory localStorage shim before importing core stores.
const memStorage = new Map<string, string>();
const localStorageShim = {
  getItem: (k: string) => memStorage.get(k) ?? null,
  setItem: (k: string, v: string) => { memStorage.set(k, String(v)); },
  removeItem: (k: string) => { memStorage.delete(k); },
  clear: () => { memStorage.clear(); },
  key: (i: number) => Array.from(memStorage.keys())[i] ?? null,
  get length() { return memStorage.size; },
};

Object.defineProperty(globalThis, 'window', {
  value: {
    localStorage: localStorageShim,
    setTimeout,
    clearTimeout,
  },
  configurable: true,
});

import { ECONOMY_STORAGE_KEY, EconomyStore } from '../src/core/EconomyStore';
import {
  AD_COINS_DAILY_LIMIT,
  EconomyService,
  GEM_PACK_CATALOG,
  IAP_SHOP_CATALOG,
  formatSkuPrice,
} from '../src/core/EconomyHook';
import {
  GameController,
  MAX_UNDO_STACK_SIZE,
  loadProgress,
  saveProgress,
} from '../src/core/GameController';
import {
  COUNTRY_LIST,
  GLOBAL_COUNTRY_INFO,
  PROFILE_STORAGE_KEY,
  getCountryInfo,
  isNicknameAllowed,
  loadPlayerProfile,
  needsNicknameSetup,
  patchCachedTop100,
  resolveSyncedLeaderboardScore,
  sanitizeNickname,
  savePlayerProfile,
  type LeaderboardEntry,
} from '../src/core/LeaderboardService';
import { getModeBestScore } from '../src/core/endlessModes/modeCommon';
import { getLevelById } from '../src/core/LevelGenerator';
import { detectDeadlock } from '../src/core/GridEngine';
import { hitTestGridPiece } from '../src/core/boardHitTest';
import type { GateState, LevelConfig, PlacedPiece } from '../src/core/types';
import {
  DEFAULT_CAMPAIGN_LEVEL_CAP,
  hasValidCoreLocalSave,
  mergeBundles,
  mergeEconomyJson,
  mergeProgressJson,
} from '../src/services/persistenceService';
import {
  dequeueMatchingPendingGiftReward,
  drainPendingGiftRewards,
  enqueuePendingGiftReward,
  generateGiftCode,
} from '../src/services/adminService';
import { canShowInterstitial } from '../src/services/adService';
import {
  evaluateLeagueZone,
  getIsoWeekKey,
  getSecondsUntilNextMondayUtc,
} from '../src/core/leagues/leagueService';
import { isOtaEnabledRuntime } from '../src/services/otaUpdater';
import { SettingsStore } from '../src/core/SettingsStore';
import {
  COLOR_TILES_STORAGE_KEY,
  PRISM_MAX_LIVES,
  claimStageStarChest,
  consumePrismLife,
  getStageStars,
  grantPrismLife,
  loadColorTilesProgress,
  markColorTilesLevelCompleted,
  resetActiveStageRun,
} from '../src/core/colorTiles/colorTilesTypes';

console.log('=== BLOCK IN JAM Phase A1 Core Verification ===\n');

// ---------------------------------------------------------------------------
// 1. EconomyStore: NaN / Infinity / negative guards & corrupted save recovery
// ---------------------------------------------------------------------------
{
  localStorageShim.clear();
  localStorageShim.setItem(
    ECONOMY_STORAGE_KEY,
    JSON.stringify({
      coins: null,
      gems: -50,
      lives: 99,
      streak: 'bad',
      activeThemeId: 'obsidian-vault', // NOT owned!
      ownedThemes: ['tactile-acrylic'],
      endlessHighScore: -120,
      boosters: { undo: 4, hold: -3, override: 'x', hint: 1 },
    })
  );

  const eco = new EconomyStore();
  assert.equal(eco.getState().activeThemeId, 'tactile-acrylic', 'Unowned activeThemeId must fall back');
  assert.equal(eco.getState().coins, 100, 'Invalid coins must fall back safely');
  assert.equal(eco.getState().gems, 0, 'Negative gems must clamp to 0');
  assert.equal(eco.getState().lives, 5, 'Lives > MAX must clamp to 5');
  assert.equal(eco.getState().streak, 0, 'Invalid streak must fall back to 0');
  assert.equal(eco.getState().boosters.undo, 4);
  assert.equal(eco.getState().boosters.hold, 0);
  assert.equal(eco.getState().endlessHighScore, 0);

  // NaN / Infinity / negative mutator guards
  const coinsBefore = eco.getState().coins;
  eco.addCoins(Number.NaN);
  eco.addCoins(Number.POSITIVE_INFINITY);
  eco.addCoins(-100);
  assert.equal(eco.getState().coins, coinsBefore, 'Invalid addCoins must be ignored');
  assert.equal(eco.spendCoins(Number.NaN), false, 'spendCoins(NaN) must fail');
  assert.equal(eco.spendCoins(-10), false, 'spendCoins(-10) must fail');
  assert.equal(eco.getState().coins, coinsBefore);

  eco.addGems(Number.NaN);
  assert.equal(eco.spendGems(Number.NaN), false, 'spendGems(NaN) must fail');
  assert.equal(eco.getState().gems, 0);

  const undoBefore = eco.getState().boosters.undo;
  eco.addBooster('undo', Number.NaN);
  eco.addBooster('undo', -5);
  assert.equal(eco.getState().boosters.undo, undoBefore, 'Invalid addBooster must be ignored');

  // Catalog-authoritative purchases (no external price arg)
  eco.addCoins(1200);
  assert.equal(eco.buyTheme('night-prism'), true, 'Should buy night-prism at catalog price 400');
  assert.equal(eco.getState().coins, coinsBefore + 1200 - 400);
  assert.equal(eco.buyOrSelectSkin('retro-pixel'), true, 'Should buy retro-pixel at catalog price 500');
  assert.equal(eco.getState().coins, coinsBefore + 1200 - 400 - 500);
  assert.equal(eco.buyOrSelectEffect('snow-burst'), false, 'Should fail when gems < 55');
  assert.equal(eco.buyOrSelectFrame('bronze-steel'), true, 'Should buy bronze-steel at catalog price 350');
  assert.equal(eco.getState().coins, coinsBefore + 1200 - 400 - 500 - 350);

  // Mode score separation: sub-modes must NOT overwrite classic endlessHighScore
  eco.recordEndlessProgress(1200, 3, 2, 'classic');
  assert.equal(eco.getState().endlessHighScore, 1200);
  eco.recordEndlessProgress(5000, 2, 3, 'color_exit');
  eco.recordEndlessProgress(6000, 2, 4, 'color_clash');
  eco.recordEndlessProgress(7000, 2, 5, 'vault_marathon');
  assert.equal(eco.getState().endlessHighScore, 1200, 'Classic best must stay isolated from sub-modes');
  assert.equal(getModeBestScore('color_exit'), 5000);
  assert.equal(getModeBestScore('color_clash'), 6000);
  assert.equal(getModeBestScore('vault_marathon'), 7000);

  // Spin Wheel token guard: no reward without valid single-use token
  assert.equal(eco.grantSpinSliceReward(0, 'forged_token'), null, 'Forged token must be rejected');
  const coinsPreSpin = eco.getState().coins;
  const gemsPreSpin = eco.getState().gems;
  const tok = eco.consumeSpinCost('free', '2026-12-29');
  assert.equal(typeof tok, 'string');
  assert.equal(eco.consumeSpinCost('free', '2026-12-29'), null, 'Concurrent spin must be rejected');
  const granted = eco.grantSpinSliceReward(2, tok!); // g5 (+5 gems)
  assert(granted && granted.id === 'g5');
  assert.equal(eco.getState().gems, gemsPreSpin + 5);
  assert.equal(eco.getState().coins, coinsPreSpin);
  assert.equal(eco.grantSpinSliceReward(7, tok!), null, 'Replayed spin token must be rejected');

  // JSON round-trip check
  const rehydrated = new EconomyStore();
  assert.equal(rehydrated.getState().coins, eco.getState().coins);
  assert.equal(rehydrated.getState().gems, eco.getState().gems);
  assert.equal(rehydrated.getState().activeThemeId, 'night-prism');
  assert.equal(rehydrated.getState().endlessHighScore, 1200);

  // Existing player save preservation: must NOT overwrite legacy balances/boosters
  const existingSave = {
    coins: 999,
    gems: 42,
    boosters: { undo: 7, hold: 3, override: 4, hint: 6, ctExtraMoves: 5, ctSwap: 2, ctColorMagnet: 8 },
  };
  localStorageShim.setItem(ECONOMY_STORAGE_KEY, JSON.stringify(existingSave));
  const returningEco = new EconomyStore();
  assert.equal(returningEco.getState().coins, 999);
  assert.equal(returningEco.getState().gems, 42);
  assert.deepEqual(returningEco.getState().boosters, existingSave.boosters);
  console.log('[1] EconomyStore NaN guards, theme fallback, catalog pricing, mode isolation, spin token & returning save passed');
}

// ---------------------------------------------------------------------------
// 2. GameController: heldPiece+Hint, axisLock+Hold, undo on lost_moves, cap=50
// ---------------------------------------------------------------------------
{
  localStorageShim.clear();
  const eco = new EconomyStore();
  eco.resetEconomy();
  eco.addBooster('hint', 5);
  eco.addBooster('hold', 5);
  eco.addBooster('undo', 60);

  // Rail piece cannot be picked up with Hold
  const railLevel: LevelConfig = {
    id: 1,
    name: 'Rail Test',
    gridSize: 4,
    mode: 'moves',
    difficulty: 'normal',
    coinReward: 25,
    moveLimit: 10,
    minRequiredSlides: 1,
    optimalMoves: 2,
    gates: [
      { id: 'g1', wall: 'top', spanStart: 0, spanLength: 2, queue: [{ id: 'p_rail', shapeId: '2x1', colorKey: 'coral', axisLock: 'horizontal' }] },
      { id: 'g2', wall: 'bottom', spanStart: 0, spanLength: 2, queue: [{ id: 'p_free', shapeId: '2x1', colorKey: 'cyan' }] },
    ],
  };
  const ctrl = new GameController(railLevel, eco);
  assert.equal(ctrl.pullFromGate('g1').ok, true);
  assert.equal(ctrl.holdPickupPiece('p_rail'), false, 'axisLock piece must not enter Hold');

  // Normal piece can enter Hold; requestHint must warn WITHOUT consuming hint booster
  assert.equal(ctrl.pullFromGate('g2').ok, true);
  const hintsBefore = eco.getState().boosters.hint;
  assert.equal(ctrl.holdPickupPiece('p_free'), true);
  const hintRes = ctrl.requestHint();
  assert.equal(hintRes.shown, false);
  assert.equal(ctrl.getState().hintMessage, 'hint.placeHeldFirst');
  assert.equal(eco.getState().boosters.hint, hintsBefore, 'Hint must not be charged when heldPiece is occupied');
  assert.equal(ctrl.holdDropPiece(), true);

  // undo() blocked when status === 'lost_moves'
  const loseLevel: LevelConfig = {
    ...railLevel,
    moveLimit: 2,
  };
  const loseCtrl = new GameController(loseLevel, eco);
  assert.equal(loseCtrl.pullFromGate('g1').ok, true);
  assert.equal(loseCtrl.pullFromGate('g2').ok, true);
  assert.equal(loseCtrl.getState().status, 'lost_moves');
  const undoRes = loseCtrl.undo();
  assert.equal(undoRes.performed, false, 'undo() must be blocked after lost_moves');
  assert.equal(loseCtrl.getState().status, 'lost_moves');

  // undoStack capped at MAX_UNDO_STACK_SIZE (50)
  const capLevel: LevelConfig = {
    ...getLevelById(1),
    moveLimit: 200,
    gates: [
      { id: 'g1', wall: 'top', spanStart: 0, spanLength: 2, queue: [{ id: 'slider', shapeId: '2x1', colorKey: 'coral' }] },
      { id: 'g2', wall: 'bottom', spanStart: 0, spanLength: 2, queue: [{ id: 'extra', shapeId: '2x1', colorKey: 'amber' }] },
    ],
  };
  const capCtrl = new GameController(capLevel, eco);
  assert.equal(capCtrl.pullFromGate('g1').ok, true);
  let x = 0;
  for (let i = 0; i < 65; i++) {
    const nextX = x === 0 ? 1 : 0;
    assert.equal(capCtrl.commitSlide('slider', nextX, 0).ok, true);
    x = nextX;
  }
  assert.equal(
    capCtrl.getState().undoStack.length,
    MAX_UNDO_STACK_SIZE,
    `undoStack must cap at ${MAX_UNDO_STACK_SIZE}`
  );

  // Progress save JSON round-trip
  saveProgress({ lastLevelId: 12, unlockedCampaignLevel: 12, muted: true, levels: { 1: { completed: true, stars: 3, bestMoves: 4 } } });
  const loaded = loadProgress();
  assert.equal(loaded.lastLevelId, 12);
  assert.equal(loaded.levels[1]?.stars, 3);
  assert.equal(loaded.muted, true);
  console.log('[2] GameController heldPiece+Hint, axisLock+Hold, undo block on lost_moves & stack cap=50 passed');
}

// ---------------------------------------------------------------------------
// 3. LeaderboardService: score protection, Top 100 promotion, country & nick
// ---------------------------------------------------------------------------
{
  const prof = { name: 'Tester', country: 'US', frameId: 'default-frame' };
  const stale = resolveSyncedLeaderboardScore(500, 2000, prof, prof, false);
  assert.equal(stale.shouldWrite, false, 'Stale lower score with same profile must skip write');
  assert.equal(stale.finalScore, 2000, 'Higher server score must never be downgraded');

  const profileEditOnly = resolveSyncedLeaderboardScore(
    500,
    2000,
    { ...prof, name: 'Renamed' },
    prof,
    false
  );
  assert.equal(profileEditOnly.shouldWrite, true);
  assert.equal(profileEditOnly.finalScore, 2000, 'Profile rename must preserve higher server score');

  const newRecord = resolveSyncedLeaderboardScore(2500, 2000, prof, prof, false);
  assert.equal(newRecord.shouldWrite, true);
  assert.equal(newRecord.finalScore, 2500);

  // Top 100 cache promotion
  const fakeTop100: LeaderboardEntry[] = Array.from({ length: 100 }, (_, i) => ({
    uid: `u_${i}`,
    rank: i + 1,
    nickname: `User${i}`,
    countryCode: 'US',
    countryFlag: '🇺🇸',
    frameId: 'default-frame',
    score: 10000 - i * 50,
  }));
  const promoted = patchCachedTop100(
    fakeTop100,
    {
      uid: 'me',
      rank: 0,
      nickname: 'Hero',
      countryCode: 'DE',
      countryFlag: '🇩🇪',
      frameId: 'golden-crown',
      score: 9999,
      isCurrentPlayer: true,
    },
    100
  );
  assert.equal(promoted.promoted, true);
  assert.equal(promoted.entries.length, 100);
  assert.equal(promoted.entries[1].uid, 'me', 'New 9999 score must promote to rank #2');
  assert.equal(promoted.entries[1].rank, 2);

  // Country list & neutral GL fallback
  assert(COUNTRY_LIST.length >= 30, 'COUNTRY_LIST should be expanded globally');
  assert.equal(getCountryInfo('ZZ').code, GLOBAL_COUNTRY_INFO.code, 'Unknown country code must return GL');

  // Nickname sanitization, profanity filter & Player allowed
  assert.equal(sanitizeNickname('  Pro   Gamer\u200B  '), 'Pro Gamer');
  assert.equal(isNicknameAllowed('Player'), true, 'English "Player" must be allowed');
  assert.equal(isNicknameAllowed('fuck123'), false, 'Profanity must be blocked');
  assert.equal(isNicknameAllowed('ab'), false, 'Short nicknames must be blocked');

  localStorageShim.clear();
  const saved = savePlayerProfile({ nickname: 'Player', countryCode: 'GB' });
  assert.equal(saved.hasCustomNickname, true);
  assert.equal(needsNicknameSetup(saved), false, 'Saved custom "Player" must not re-prompt setup');
  const reloaded = loadPlayerProfile();
  assert.equal(reloaded.nickname, 'Player');
  assert.equal(reloaded.countryCode, 'GB');
  assert(localStorageShim.getItem(PROFILE_STORAGE_KEY)?.includes('hasCustomNickname'));
  console.log('[3] LeaderboardService server protection, Top 100 promotion, GL fallback & nickname rules passed');
}

// ---------------------------------------------------------------------------
// 4. EconomyHook: ad_daily_unlock zero lives, restorePurchases, no hardcoded ₺
// ---------------------------------------------------------------------------
(async () => {
  const svc = new EconomyService();
  const unlockRes = await svc.purchase('ad_daily_unlock');
  assert.equal(unlockRes.ok, true);
  assert.equal(unlockRes.livesAdded, 0, 'ad_daily_unlock must NOT grant free lives');
  assert.equal(unlockRes.coinsAdded, 0);
  assert.equal(await svc.restorePurchases(), false, 'restorePurchases stub must resolve safely');
  assert.equal(svc.getRemainingDailyAdCoins('2026-12-29'), AD_COINS_DAILY_LIMIT);

  for (const item of [...GEM_PACK_CATALOG, ...IAP_SHOP_CATALOG]) {
    const label = formatSkuPrice(item, 'Test');
    assert(!label.includes('₺'), `SKU ${item.sku} must not hardcode TRY symbol: ${label}`);
  }
  console.log('[4] EconomyHook ad_daily_unlock, restorePurchases stub & SDK-ready pricing passed');

  // ---------------------------------------------------------------------------
  // 5. Phase A2: persistenceService merge/recovery & adminService gift safety
  // ---------------------------------------------------------------------------
  assert.equal(
    hasValidCoreLocalSave({ pack_in_economy_v1: '{corrupted json' }),
    false,
    'Corrupted JSON in core save key must NOT block cloud recovery'
  );
  assert.equal(
    hasValidCoreLocalSave({ pack_in_economy_v1: '[]' }),
    false,
    'Array JSON in core save key must NOT count as valid save object'
  );
  assert.equal(
    hasValidCoreLocalSave({ pack_in_economy_v1: JSON.stringify({ coins: 100 }) }),
    true
  );

  // mergeProgressJson recovers from corrupted JSON and preserves >200 unlockedCampaignLevel
  const validProg = JSON.stringify({
    lastLevelId: 120,
    unlockedCampaignLevel: 245,
    muted: false,
    levels: { 1: { completed: true, stars: 2, bestMoves: 8 } },
  });
  const recovered = mergeProgressJson('not-json', validProg);
  assert.equal(JSON.parse(recovered).unlockedCampaignLevel, 245, 'Must not clip level caps above 200');
  const mergedProg = JSON.parse(
    mergeProgressJson(
      JSON.stringify({
        lastLevelId: 50,
        unlockedCampaignLevel: DEFAULT_CAMPAIGN_LEVEL_CAP + 30,
        muted: true,
        levels: { 1: { completed: true, stars: 3, bestMoves: 6 } },
      }),
      validProg
    )
  );
  assert.equal(mergedProg.levels[1].stars, 3);
  assert.equal(mergedProg.levels[1].bestMoves, 6);
  assert.equal(mergedProg.unlockedCampaignLevel, 245);

  // mergeEconomyJson additive unions + passive legacy achievements preserved
  const econLocal = JSON.stringify({
    coins: 999,
    ownedThemes: ['tactile-acrylic', 'night-prism'],
    boosters: { undo: 4 },
    endlessHighScore: 500,
    achievements: { stats: { levelsCompleted: 10, endlessBest: 500, totalLinesCleared: 3, maxCombo: 2, themesBought: 1 }, claimedIds: ['a1'] },
  });
  const econBackup = JSON.stringify({
    coins: 123,
    ownedThemes: ['tactile-acrylic', 'artisan-wood'],
    boosters: { undo: 1, hint: 7 },
    endlessHighScore: 1500,
    achievements: { stats: { levelsCompleted: 4, endlessBest: 1500, totalLinesCleared: 8, maxCombo: 4, themesBought: 1 }, claimedIds: ['a2'] },
  });
  const mergedEcoPreferLocal = JSON.parse(mergeEconomyJson(econLocal, econBackup, false));
  assert.equal(mergedEcoPreferLocal.coins, 999, 'Newer local coins must win when preferBackup=false');
  assert.equal(mergedEcoPreferLocal.boosters.hint, 7);
  assert.equal(mergedEcoPreferLocal.boosters.undo, 4);
  assert.equal(mergedEcoPreferLocal.endlessHighScore, 1500);
  assert.deepEqual(new Set(mergedEcoPreferLocal.ownedThemes), new Set(['tactile-acrylic', 'night-prism', 'artisan-wood']));
  assert.deepEqual(new Set(mergedEcoPreferLocal.achievements.claimedIds), new Set(['a1', 'a2']));

  // mergeBundles updatedAtMs precedence (newer offline local save must beat older backup)
  const localNewer = mergeBundles(
    { schemaVersion: 1, updatedAtMs: 5000, entries: { pack_in_economy_v1: econLocal, block_in_jam_lang_v1: 'de' } },
    { schemaVersion: 1, updatedAtMs: 2000, entries: { pack_in_economy_v1: econBackup, block_in_jam_lang_v1: 'en' } }
  );
  assert.equal(JSON.parse(localNewer.pack_in_economy_v1!).coins, 999);
  assert.equal(localNewer.block_in_jam_lang_v1, 'de');

  const backupNewer = mergeBundles(
    { schemaVersion: 1, updatedAtMs: 2000, entries: { pack_in_economy_v1: econLocal, block_in_jam_lang_v1: 'de' } },
    { schemaVersion: 1, updatedAtMs: 5000, entries: { pack_in_economy_v1: econBackup, block_in_jam_lang_v1: 'en' } }
  );
  assert.equal(JSON.parse(backupNewer.pack_in_economy_v1!).coins, 123);
  assert.equal(backupNewer.block_in_jam_lang_v1, 'en');

  // adminService CSPRNG gift code format + pending reward crash-recovery queue
  const sampleCode = generateGiftCode();
  assert.match(sampleCode, /^BIJ-[A-Z2-9]{4}-[A-Z2-9]{4}$/, `Unexpected gift code format: ${sampleCode}`);
  localStorageShim.clear();
  const r1 = { coins: 100, gems: 5, boosters: { undo: 1 }, themeId: null };
  const r2 = { coins: 200, gems: 10, boosters: {}, themeId: 'night-prism' as const };
  enqueuePendingGiftReward('BIJ-AAAA-2222', r1);
  enqueuePendingGiftReward('BIJ-BBBB-3333', r2);
  dequeueMatchingPendingGiftReward(r1);
  const drained = drainPendingGiftRewards();
  assert.equal(drained.length, 1);
  assert.equal(drained[0].code, 'BIJ-BBBB-3333');
  assert.equal(drainPendingGiftRewards().length, 0);
  console.log('[5] Phase A2 persistence merge/recovery, updatedAtMs precedence & gift code/queue passed');

  // ---------------------------------------------------------------------------
  // 6. Phase B3: AdMob policy, ad_coins daily cap, noAds & Weekly Leagues
  // ---------------------------------------------------------------------------
  assert.equal(canShowInterstitial(0, false), false, 'Must block interstitial on level 1');
  assert.equal(canShowInterstitial(9, false), false, 'Must block interstitial during first 10 levels');
  assert.equal(canShowInterstitial(10, false), true, 'Eligible after 10 completed levels');
  assert.equal(canShowInterstitial(50, true), false, 'noAds must permanently block interstitials');

  localStorageShim.clear();
  const ecoB3 = new EconomyStore();
  ecoB3.resetEconomy();
  const day = '2026-12-29';
  assert.equal(ecoB3.getRemainingAdCoins(day, 5), 5);
  for (let i = 0; i < 5; i++) {
    assert.equal(ecoB3.recordAdCoinsClaim(day, 5), true);
  }
  assert.equal(ecoB3.getRemainingAdCoins(day, 5), 0);
  assert.equal(ecoB3.recordAdCoinsClaim(day, 5), false, '6th ad_coins claim must be rejected');

  ecoB3.grantNoAds();
  const ecoB3Reloaded = new EconomyStore();
  assert.equal(ecoB3Reloaded.hasNoAds(), true, 'noAds must persist across reload');

  assert.match(getIsoWeekKey(new Date('2026-12-29T12:00:00Z')), /^\d{4}-W\d{2}$/);
  assert.ok(getSecondsUntilNextMondayUtc(new Date('2026-12-29T12:00:00Z')) > 0);
  assert.equal(evaluateLeagueZone(1, 30, 'bronze'), 'promote');
  assert.equal(evaluateLeagueZone(10, 30, 'silver'), 'promote');
  assert.equal(evaluateLeagueZone(10, 30, 'diamond'), 'stay');
  assert.equal(evaluateLeagueZone(30, 30, 'bronze'), 'stay', 'Bronze never demotes');
  assert.equal(evaluateLeagueZone(26, 30, 'gold'), 'demote');
  console.log('[6] Phase B3 AdMob policy, ad_coins 5/day cap, noAds persistence & Weekly Leagues passed');

  // ---------------------------------------------------------------------------
  // 7. Phase C: iOS Guideline 2.5.2 OTA gate & Settings analytics preference
  // ---------------------------------------------------------------------------
  assert.equal(isOtaEnabledRuntime(false, 'android'), false, 'VITE_ENABLE_OTA=false must disable OTA');
  assert.equal(isOtaEnabledRuntime(true, 'ios'), false, 'iOS must strictly disable OTA (Guideline 2.5.2)');
  assert.equal(isOtaEnabledRuntime(true, 'android'), true, 'Android allows OTA when flag enabled');

  localStorageShim.clear();
  const sStore = new SettingsStore();
  assert.equal(sStore.getSettings().analyticsEnabled, true);
  sStore.updateSettings({ analyticsEnabled: false });
  const sReloaded = new SettingsStore();
  assert.equal(sReloaded.getSettings().analyticsEnabled, false);
  assert.equal(sReloaded.getSettings().sfxEnabled, true, 'Existing settings defaults preserved');
  console.log('[7] Phase C iOS OTA lockdown & Settings analyticsEnabled persistence passed');

  // ---------------------------------------------------------------------------
  // 8. v1.0.9 Regressions: Deadlock False Positives & Pixel-Accurate Hit-Test
  // ---------------------------------------------------------------------------
  {
    // Test A: Campaign winning move -> status === 'won' and isDeadlocked === false
    localStorageShim.clear();
    const ecoWin = new EconomyStore();
    ecoWin.resetEconomy();
    const winLevel: LevelConfig = {
      id: 1,
      name: 'Win Deadlock Test',
      gridSize: 4,
      mode: 'moves',
      difficulty: 'normal',
      coinReward: 25,
      moveLimit: 10,
      minRequiredSlides: 0,
      optimalMoves: 4,
      gates: [
        { id: 't1', wall: 'top', spanStart: 0, spanLength: 2, queue: [{ id: 'p1', shapeId: '2x2', colorKey: 'coral' }] },
        { id: 't2', wall: 'top', spanStart: 2, spanLength: 2, queue: [{ id: 'p2', shapeId: '2x2', colorKey: 'cyan' }] },
        { id: 'b1', wall: 'bottom', spanStart: 0, spanLength: 2, queue: [{ id: 'p3', shapeId: '2x2', colorKey: 'amber' }] },
        { id: 'b2', wall: 'bottom', spanStart: 2, spanLength: 2, queue: [{ id: 'p4', shapeId: '2x2', colorKey: 'emerald' }] },
      ],
    };
    const winCtrl = new GameController(winLevel, ecoWin);
    assert.equal(winCtrl.pullFromGate('t1').ok, true);
    assert.equal(winCtrl.pullFromGate('t2').ok, true);
    assert.equal(winCtrl.pullFromGate('b1').ok, true);
    const finalPull = winCtrl.pullFromGate('b2');
    assert.equal(finalPull.ok, true);
    assert.equal(finalPull.won, true);
    assert.equal(winCtrl.getState().status, 'won');
    assert.equal(winCtrl.getState().isDeadlocked, false, 'Winning move must NEVER set isDeadlocked');

    // Test B: Empty board / 0 active gates -> isDeadlocked === false
    assert.equal(detectDeadlock(8, [], []).isDeadlocked, false, 'Empty board must not deadlock');
    assert.equal(
      detectDeadlock(4, [{ id: 'solo', shapeId: '2x2', colorKey: 'coral', x: 0, y: 0 }], []).isDeadlocked,
      false,
      'Non-full board with 0 active gates must not deadlock'
    );

    // Test C: Valid intermediate slide (L-shape shifting into own cells, ice thaw) -> false
    const lShiftPieces: PlacedPiece[] = [
      { id: 'l_piece', shapeId: 'L3_0', colorKey: 'coral', x: 0, y: 0 },
    ];
    const lGate: GateState[] = [
      { id: 'g_left', wall: 'left', spanStart: 0, spanLength: 2, queue: [{ id: 'nxt', shapeId: '1x2', colorKey: 'cyan' }] },
    ];
    assert.equal(
      detectDeadlock(4, lShiftPieces, lGate, 400).isDeadlocked,
      false,
      'L-piece with valid intermediate slide must NOT deadlock'
    );
    // Ice block blocking gate, freed after 1 slide of a separate movable piece
    const icePieces: PlacedPiece[] = [
      { id: 'ice_blocker', shapeId: '2x1', colorKey: 'cyan', x: 0, y: 0, iceCount: 1 },
      { id: 'thaw_helper', shapeId: '1x2', colorKey: 'amber', x: 2, y: 1 },
    ];
    const iceGates: GateState[] = [
      { id: 'g_ice', wall: 'top', spanStart: 0, spanLength: 2, queue: [{ id: 'q_in', shapeId: '2x1', colorKey: 'coral' }] },
    ];
    assert.equal(
      detectDeadlock(4, icePieces, iceGates, 400).isDeadlocked,
      false,
      'Slide that thaws ice blocker and opens gate must NOT deadlock'
    );

    // Test D: Crowded 8x8 board with many movable pieces & tiny maxStates -> NO budget-cutoff false positive
    const crowd8: PlacedPiece[] = [
      { id: 'c1', shapeId: '2x1', colorKey: 'coral', x: 0, y: 0 },
      { id: 'c2', shapeId: '2x1', colorKey: 'cyan', x: 3, y: 1 },
      { id: 'c3', shapeId: '1x2', colorKey: 'amber', x: 5, y: 2 },
      { id: 'c4', shapeId: '2x2', colorKey: 'emerald', x: 1, y: 4 },
      { id: 'c5', shapeId: '3x1', colorKey: 'violet', x: 4, y: 6 },
    ];
    const crowdGate: GateState[] = [
      { id: 'cg', wall: 'top', spanStart: 0, spanLength: 2, queue: [{ id: 'q1', shapeId: '2x1', colorKey: 'rose' }] },
    ];
    assert.equal(
      detectDeadlock(8, crowd8, crowdGate, 15).isDeadlocked,
      false,
      'Budget-capped BFS must NOT emit false-positive deadlock'
    );

    // Test E: True deadlock (blocked by vertical-only rail piece) -> true; Override clears it -> false
    const ecoOv = new EconomyStore();
    ecoOv.resetEconomy();
    ecoOv.addBooster('override', 2);
    const deadLevel: LevelConfig = {
      id: 2,
      name: 'True Deadlock Override',
      gridSize: 4,
      mode: 'moves',
      difficulty: 'normal',
      coinReward: 25,
      moveLimit: 10,
      minRequiredSlides: 0,
      optimalMoves: 2,
      pillars: [
        { row: 1, col: 0 }, { row: 1, col: 1 }, { row: 1, col: 2 }, { row: 1, col: 3 },
        { row: 2, col: 0 }, { row: 2, col: 1 }, { row: 2, col: 2 }, { row: 2, col: 3 },
        { row: 3, col: 0 }, { row: 3, col: 1 }, { row: 3, col: 2 }, { row: 3, col: 3 },
      ],
      gates: [
        { id: 'g1', wall: 'top', spanStart: 0, spanLength: 2, queue: [{ id: 'r1', shapeId: '2x1', colorKey: 'coral', axisLock: 'vertical' }] },
        { id: 'g2', wall: 'top', spanStart: 0, spanLength: 2, queue: [{ id: 'r2', shapeId: '2x1', colorKey: 'cyan' }] },
      ],
    };
    const deadCtrl = new GameController(deadLevel, ecoOv);
    assert.equal(deadCtrl.pullFromGate('g1').ok, true);
    assert.equal(deadCtrl.getState().isDeadlocked, true, 'Truly immobile rail blocker must detect deadlock');
    assert.equal(deadCtrl.getState().status, 'playing');
    assert.equal(deadCtrl.applyOverrideToPiece('r1'), true);
    assert.equal(deadCtrl.getState().isDeadlocked, false, 'Override must clear deadlock immediately');

    // Test F: Pixel-accurate hitTestGridPiece inside concave L4_0 notch on 8x8 board
    // Note: pieceB is tucked inside pieceA's concave notch at (3, 1..2). pieceA is listed AFTER pieceB too!
    const pieceB: PlacedPiece = { id: 'nested_B', shapeId: '1x2', colorKey: 'cyan', x: 3, y: 1 };
    const pieceA: PlacedPiece = { id: 'outer_L', shapeId: 'L4_0', colorKey: 'coral', x: 2, y: 0 };
    const ordered: PlacedPiece[] = [pieceA, pieceB];
    const reversed: PlacedPiece[] = [pieceB, pieceA];
    // Touching nested_B cell (3, 1) and (3, 2) must ALWAYS pick nested_B
    assert.equal(hitTestGridPiece(8, ordered, 3.5, 1.5, 0.18)?.id, 'nested_B');
    assert.equal(hitTestGridPiece(8, reversed, 3.5, 2.1, 0.18)?.id, 'nested_B');
    // Touching outer_L cells must ALWAYS pick outer_L
    assert.equal(hitTestGridPiece(8, ordered, 2.5, 0.5, 0.18)?.id, 'outer_L');
    assert.equal(hitTestGridPiece(8, reversed, 2.5, 1.5, 0.18)?.id, 'outer_L');
    assert.equal(hitTestGridPiece(8, ordered, 3.5, 0.5, 0.18), null); // (3,0) is empty -> 0.5 from any cell
    // Empty cell (4, 1) at fx=4.12 (distance 0.12 from nested_B cell (3,1)) snaps to nested_B
    assert.equal(hitTestGridPiece(8, ordered, 4.12, 1.5, 0.18)?.id, 'nested_B');
    // Empty cell (4, 1) at fx=4.4 (distance 0.40 > 0.18) returns null
    assert.equal(hitTestGridPiece(8, ordered, 4.4, 1.5, 0.18), null);
  }
  console.log('[8] v1.0.9 deadlock false-positive & pixel hit-test regressions passed!');

  // ---------------------------------------------------------------------------
  // 9. Prizma Kaydır 2.0 (v1.0.11): Migration, Separate 3 Lives, Stars & Chests
  // ---------------------------------------------------------------------------
  {
    localStorageShim.clear();
    // Legacy save: player reached Level 6 (completed 1..5), no starsByLevel / prismLives
    localStorageShim.setItem(
      COLOR_TILES_STORAGE_KEY,
      JSON.stringify({ currentLevel: 6, unlockedColorTilesLevel: 6, completedLevels: [1, 2, 3, 4, 5] })
    );
    const ecoPrism = new EconomyStore();
    ecoPrism.resetEconomy();
    const campaignLivesBefore = ecoPrism.getState().lives;

    const migrated = loadColorTilesProgress();
    assert.equal(migrated.currentLevel, 6, 'Legacy player at L6 must stay at L6');
    assert.equal(migrated.activeStage, 1);
    assert.equal(migrated.unlockedStage, 1);
    assert.equal(migrated.prismLives, PRISM_MAX_LIVES, 'Legacy player gets 3/3 Prism lives');
    assert.equal(migrated.starsByLevel[1], 2, 'Legacy cleared level migrates with 2★');

    // Separate lives: consuming Prism lives does NOT affect Campaign lives
    assert.equal(consumePrismLife().livesLeft, 2);
    assert.equal(consumePrismLife().livesLeft, 1);
    assert.equal(consumePrismLife().livesLeft, 0);
    assert.equal(ecoPrism.getState().lives, campaignLivesBefore, 'Campaign lives must stay untouched');

    // Grant +1 life rescue works without touching Campaign lives
    const rescued = grantPrismLife(1);
    assert.equal(rescued.prismLives, 1);

    // Stage 1 finale (L10) unlocks Stage 2 and refreshes Prism lives to 3/3
    for (let id = 6; id <= 9; id++) {
      markColorTilesLevelCompleted(id, 3);
    }
    const bossWin = markColorTilesLevelCompleted(10, 3);
    assert.equal(bossWin.isStageFinale, true);
    assert.equal(bossWin.unlockedNewStage, true);
    assert.equal(bossWin.gemReward, 3);
    assert.equal(bossWin.next.unlockedStage, 2);
    assert.equal(bossWin.next.prismLives, 3);

    // Higher star score must NEVER be downgraded by a lower replay clear
    const replayLower = markColorTilesLevelCompleted(10, 1);
    assert.equal(replayLower.bestStars, 3);
    assert.equal(replayLower.next.starsByLevel[10], 3);

    // Stage 1 has 5*2 + 5*3 = 25 stars -> 20★ chest claimable once, 30★ locked
    assert.equal(getStageStars(replayLower.next, 1), 25);
    const midChest = claimStageStarChest(1, 20);
    assert(midChest && midChest.reward.coins === 100);
    assert.equal(claimStageStarChest(1, 20), null, '20★ chest must be single-claim');
    assert.equal(claimStageStarChest(1, 30), null, '30★ chest locked at 25★');

    // Losing all lives on Stage 2 & resetting restarts at Stage 2 start (L11), preserves Stage 1 stars
    markColorTilesLevelCompleted(11, 2);
    markColorTilesLevelCompleted(12, 2);
    consumePrismLife();
    consumePrismLife();
    consumePrismLife();
    const resetRes = resetActiveStageRun(2);
    assert.equal(resetRes.resetToLevel, 11);
    assert.equal(resetRes.next.prismLives, 3);
    assert.equal(resetRes.next.unlockedStage, 2);
    assert.equal(resetRes.next.starsByLevel[10], 3, 'Stage reset must preserve recorded stars');

    // Dual Coin/Gem booster purchasing in EconomyStore
    ecoPrism.addCoins(500);
    ecoPrism.addGems(50);
    assert.equal(ecoPrism.buyShopItem('undo_1', 'coins'), true);
    assert.equal(ecoPrism.buyShopItem('hint_1', 'gems'), true);
    assert.equal(ecoPrism.buyShopItem('ct_magnet_3', 'gems'), true);
    assert.equal(ecoPrism.buyShopItem('lives_full', 'gems'), false, 'lives_full has no gem price');
  }
  console.log('[9] Prizma Kaydır 2.0 migration, 3 lives, stars, chests & dual currency shop passed!');

  console.log('\nALL CORE PHASE A1/A2/B3/C + v1.0.9 + v1.0.11 CHECKS PASSED SUCCESSFULLY!');
  process.exit(0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
