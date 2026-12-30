import type { BoosterType } from './types';
import { THEME_CATALOG, type ThemeId } from './ThemeConfig';
import {
  BLOCK_SKIN_CATALOG,
  CLEAR_EFFECT_CATALOG,
  PROFILE_FRAME_CATALOG,
  type BlockSkinId,
  type ClearEffectId,
  type ProfileFrameId,
} from './CosmeticRegistry';
import { recordModeBestScore, type EndlessModeId } from './endlessModes/modeCommon';
import { notifyLocalSaveWrite } from '../services/persistenceService';
import { achievementStore } from './progression/achievements';
import { dailyMissionStore } from './progression/dailyMissions';

export const ECONOMY_STORAGE_KEY = 'pack_in_economy_v1';

export const MAX_LIVES = 5;
export const LIFE_REGEN_MS = 20 * 60 * 1000; // 20 minutes
export const STAR_CHEST_TARGET = 12;
export const STAR_CHEST_COINS = 120;
export const STAR_CHEST_GEMS = 3;
export const CONTINUE_COST_COINS = 150;
export const LIVES_REFILL_COST_COINS = 200;
export const SPIN_MAX_AD_PER_DAY = 3;
export const SPIN_GEM_COST = 25;

export type ColorTilesBoosterType = 'ctExtraMoves' | 'ctSwap' | 'ctColorMagnet';

export interface BoosterInventory {
  undo: number;
  hold: number;
  override: number;
  hint: number;
  ctExtraMoves: number;
  ctSwap: number;
  ctColorMagnet: number;
}

export interface DailyLoginState {
  streakDay: number; // 0..7 (claimed count in current cycle)
  lastClaimDate: string | null; // YYYY-MM-DD
}

export interface SpinWheelState {
  dateKey: string;
  freeUsed: boolean;
  adSpinsUsed: number;
}

export interface ShopAdTrackState {
  dateKey: string;
  claimedStep: number; // 0..5
}

export interface AdCoinsDailyState {
  dateKey: string;
  count: number;
}

export interface AchievementStats {
  levelsCompleted: number;
  endlessBest: number;
  totalLinesCleared: number;
  maxCombo: number;
  themesBought: number;
}

export interface AchievementsState {
  stats: AchievementStats;
  claimedIds: string[];
}

export interface EconomyState {
  coins: number;
  gems: number;
  lives: number;
  lastLifeRegenTimestamp: number;
  streak: number;
  boosters: BoosterInventory;
  starChestProgress: number;
  activeThemeId: ThemeId;
  ownedThemes: ThemeId[];
  activeSkinId: BlockSkinId;
  ownedSkins: BlockSkinId[];
  activeEffectId: ClearEffectId;
  ownedEffects: ClearEffectId[];
  activeFrameId: ProfileFrameId;
  ownedFrames: ProfileFrameId[];
  endlessHighScore: number;
  noAds: boolean;
  adCoinsDaily: AdCoinsDailyState;
  dailyLogin: DailyLoginState;
  spinWheel: SpinWheelState;
  shopAdTrack: ShopAdTrackState;
  achievements: AchievementsState;
}

export interface StreakBonus {
  extraMoves: number;
  labelKey: 'topbar.streakBonus' | null;
}

export interface StarChestReward {
  coins: number;
  gems: number;
  boosters: Array<{ type: BoosterType; count: number }>;
}

export interface DailyLoginRewardSpec {
  day: number;
  coins?: number;
  gems?: number;
  boosters?: Partial<Record<BoosterType, number>>;
  labelKey: string;
  isGrand?: boolean;
}

export const DAILY_LOGIN_REWARDS: ReadonlyArray<DailyLoginRewardSpec> = [
  { day: 1, coins: 100, labelKey: 'login.r1' },
  { day: 2, boosters: { undo: 2 }, labelKey: 'login.r2' },
  { day: 3, gems: 10, labelKey: 'login.r3' },
  { day: 4, boosters: { hold: 1, override: 1 }, labelKey: 'login.r4' },
  { day: 5, coins: 250, labelKey: 'login.r5' },
  { day: 6, boosters: { hint: 2, undo: 2 }, labelKey: 'login.r6' },
  {
    day: 7,
    gems: 25,
    coins: 300,
    boosters: { undo: 1, hold: 1, override: 1, hint: 1 },
    labelKey: 'login.r7',
    isGrand: true,
  },
];

export interface SpinSliceSpec {
  id: string;
  labelKey: string;
  shortLabel: string;
  weight: number;
  color: string;
  textColor: string;
  coins?: number;
  gems?: number;
  boosters?: Partial<Record<BoosterType, number>>;
  isJackpot?: boolean;
}

export const SPIN_WHEEL_SLICES: ReadonlyArray<SpinSliceSpec> = [
  { id: 'c75', labelKey: 'spin.s.c75', shortLabel: '75 ●', weight: 22, color: '#F5A623', textColor: '#23262B', coins: 75 },
  { id: 'c150', labelKey: 'spin.s.c150', shortLabel: '150 ●', weight: 16, color: '#FBBF24', textColor: '#23262B', coins: 150 },
  { id: 'g5', labelKey: 'spin.s.g5', shortLabel: '5 💎', weight: 16, color: '#0EA5B7', textColor: '#FFFFFF', gems: 5 },
  { id: 'u1', labelKey: 'spin.s.u1', shortLabel: '1 ↩', weight: 15, color: '#2D7FF9', textColor: '#FFFFFF', boosters: { undo: 1 } },
  { id: 'h1', labelKey: 'spin.s.h1', shortLabel: '1 🧲', weight: 11, color: '#8B5CF6', textColor: '#FFFFFF', boosters: { hold: 1 } },
  { id: 'o1', labelKey: 'spin.s.o1', shortLabel: '1 ⚡', weight: 10, color: '#F05348', textColor: '#FFFFFF', boosters: { override: 1 } },
  { id: 'g15', labelKey: 'spin.s.g15', shortLabel: '15 💎', weight: 7, color: '#16A366', textColor: '#FFFFFF', gems: 15 },
  {
    id: 'jackpot',
    labelKey: 'spin.s.jackpot',
    shortLabel: '40💎+250●',
    weight: 3,
    color: '#E11D48',
    textColor: '#FFFBEB',
    gems: 40,
    coins: 250,
    isJackpot: true,
  },
];

export interface ShopAdTrackStep {
  step: number;
  labelKey: string;
  shortLabel: string;
  coins?: number;
  gems?: number;
  boosters?: Partial<Record<BoosterType, number>>;
}

export const SHOP_AD_TRACK_STEPS: ReadonlyArray<ShopAdTrackStep> = [
  { step: 1, labelKey: 'shop.adStep.1', shortLabel: '+75●', coins: 75 },
  { step: 2, labelKey: 'shop.adStep.2', shortLabel: '+1↩', boosters: { undo: 1 } },
  { step: 3, labelKey: 'shop.adStep.3', shortLabel: '+150●', coins: 150 },
  { step: 4, labelKey: 'shop.adStep.4', shortLabel: '+1🧲', boosters: { hold: 1 } },
  { step: 5, labelKey: 'shop.adStep.5', shortLabel: '+15💎', gems: 15 },
];

export type CoinShopItemId =
  | 'undo_1'
  | 'undo_3'
  | 'hold_2'
  | 'override_2'
  | 'hint_1'
  | 'hint_2'
  | 'lives_full'
  | 'ct_extra_1'
  | 'ct_extra_3'
  | 'ct_swap_1'
  | 'ct_swap_3'
  | 'ct_magnet_1'
  | 'ct_magnet_3';

export interface CoinShopItem {
  id: CoinShopItemId;
  group: 'campaign' | 'colorTiles';
  titleKey: string;
  subtitleKey: string;
  priceCoins: number;
  priceGems?: number;
  badge?: string;
  boosterType?: BoosterType;
  ctBoosterType?: ColorTilesBoosterType;
  amount?: number;
  isLivesRefill?: boolean;
}

export const COIN_SHOP_ITEMS: ReadonlyArray<CoinShopItem> = [
  {
    id: 'undo_1',
    group: 'campaign',
    titleKey: 'shop.item.undo_1',
    subtitleKey: 'shop.item.undo_1.sub',
    priceCoins: 40,
    priceGems: 4,
    boosterType: 'undo',
    amount: 1,
  },
  {
    id: 'undo_3',
    group: 'campaign',
    titleKey: 'shop.item.undo_3',
    subtitleKey: 'shop.item.undo_3.sub',
    priceCoins: 100,
    priceGems: 9,
    boosterType: 'undo',
    amount: 3,
  },
  {
    id: 'hold_2',
    group: 'campaign',
    titleKey: 'shop.item.hold_2',
    subtitleKey: 'shop.item.hold_2.sub',
    priceCoins: 160,
    boosterType: 'hold',
    amount: 2,
  },
  {
    id: 'override_2',
    group: 'campaign',
    titleKey: 'shop.item.override_2',
    subtitleKey: 'shop.item.override_2.sub',
    priceCoins: 180,
    boosterType: 'override',
    amount: 2,
  },
  {
    id: 'hint_1',
    group: 'campaign',
    titleKey: 'shop.item.hint_1',
    subtitleKey: 'shop.item.hint_1.sub',
    priceCoins: 55,
    priceGems: 5,
    boosterType: 'hint',
    amount: 1,
  },
  {
    id: 'hint_2',
    group: 'campaign',
    titleKey: 'shop.item.hint_2',
    subtitleKey: 'shop.item.hint_2.sub',
    priceCoins: 100,
    priceGems: 9,
    boosterType: 'hint',
    amount: 2,
  },
  {
    id: 'lives_full',
    group: 'campaign',
    titleKey: 'shop.item.lives_full',
    subtitleKey: 'shop.item.lives_full.sub',
    priceCoins: LIVES_REFILL_COST_COINS,
    isLivesRefill: true,
  },
  {
    id: 'ct_extra_1',
    group: 'colorTiles',
    titleKey: 'shop.item.ct_extra_1',
    subtitleKey: 'shop.item.ct_extra_1.sub',
    priceCoins: 75,
    priceGems: 6,
    ctBoosterType: 'ctExtraMoves',
    amount: 1,
  },
  {
    id: 'ct_extra_3',
    group: 'colorTiles',
    titleKey: 'shop.item.ct_extra_3',
    subtitleKey: 'shop.item.ct_extra_3.sub',
    priceCoins: 190,
    priceGems: 15,
    badge: '-16%',
    ctBoosterType: 'ctExtraMoves',
    amount: 3,
  },
  {
    id: 'ct_swap_1',
    group: 'colorTiles',
    titleKey: 'shop.item.ct_swap_1',
    subtitleKey: 'shop.item.ct_swap_1.sub',
    priceCoins: 90,
    priceGems: 8,
    ctBoosterType: 'ctSwap',
    amount: 1,
  },
  {
    id: 'ct_swap_3',
    group: 'colorTiles',
    titleKey: 'shop.item.ct_swap_3',
    subtitleKey: 'shop.item.ct_swap_3.sub',
    priceCoins: 230,
    priceGems: 18,
    badge: '-15%',
    ctBoosterType: 'ctSwap',
    amount: 3,
  },
  {
    id: 'ct_magnet_1',
    group: 'colorTiles',
    titleKey: 'shop.item.ct_magnet_1',
    subtitleKey: 'shop.item.ct_magnet_1.sub',
    priceCoins: 130,
    priceGems: 12,
    ctBoosterType: 'ctColorMagnet',
    amount: 1,
  },
  {
    id: 'ct_magnet_3',
    group: 'colorTiles',
    titleKey: 'shop.item.ct_magnet_3',
    subtitleKey: 'shop.item.ct_magnet_3.sub',
    priceCoins: 330,
    priceGems: 25,
    badge: '-15%',
    ctBoosterType: 'ctColorMagnet',
    amount: 3,
  },
];

export type SpecialBundleId =
  | 'ct_power_bundle'
  | 'vault_master_bundle'
  | 'theme_starter_bundle';

export interface SpecialShopBundle {
  id: SpecialBundleId;
  icon: string;
  price: number;
  originalPrice: number;
  currency: 'coins' | 'gems';
  discountBadge: string;
  accentHex: string;
  boosters?: Partial<Record<BoosterType, number>>;
  ctBoosters?: Partial<Record<ColorTilesBoosterType, number>>;
  themeId?: ThemeId;
  themeOwnedFallbackCoins?: number;
}

export const SPECIAL_SHOP_BUNDLES: ReadonlyArray<SpecialShopBundle> = [
  {
    id: 'ct_power_bundle',
    icon: '🧲',
    price: 550,
    originalPrice: 750,
    currency: 'coins',
    discountBadge: '-27%',
    accentHex: '#10B981',
    ctBoosters: { ctExtraMoves: 3, ctSwap: 3, ctColorMagnet: 3 },
  },
  {
    id: 'vault_master_bundle',
    icon: '🧰',
    price: 420,
    originalPrice: 580,
    currency: 'coins',
    discountBadge: '-28%',
    accentHex: '#2563EB',
    boosters: { undo: 3, hold: 3, override: 3, hint: 3 },
  },
  {
    id: 'theme_starter_bundle',
    icon: '🎨',
    price: 35,
    originalPrice: 55,
    currency: 'gems',
    discountBadge: '-36%',
    accentHex: '#8B5CF6',
    themeId: 'night-prism',
    themeOwnedFallbackCoins: 300,
    boosters: { undo: 2, hint: 2 },
    ctBoosters: { ctColorMagnet: 1 },
  },
];

export const DEFAULT_ECONOMY_STATE: EconomyState = {
  coins: 100,
  gems: 5,
  lives: MAX_LIVES,
  lastLifeRegenTimestamp: Date.now(),
  streak: 0,
  boosters: {
    undo: 1,
    hold: 1,
    override: 1,
    hint: 1,
    ctExtraMoves: 1,
    ctSwap: 1,
    ctColorMagnet: 1,
  },
  starChestProgress: 0,
  activeThemeId: 'tactile-acrylic',
  ownedThemes: ['tactile-acrylic'],
  activeSkinId: 'classic-acrylic',
  ownedSkins: ['classic-acrylic'],
  activeEffectId: 'standard-wave',
  ownedEffects: ['standard-wave'],
  activeFrameId: 'default-frame',
  ownedFrames: ['default-frame'],
  endlessHighScore: 0,
  noAds: false,
  adCoinsDaily: {
    dateKey: '',
    count: 0,
  },
  dailyLogin: {
    streakDay: 0,
    lastClaimDate: null,
  },
  spinWheel: {
    dateKey: '',
    freeUsed: false,
    adSpinsUsed: 0,
  },
  shopAdTrack: {
    dateKey: '',
    claimedStep: 0,
  },
  achievements: {
    stats: {
      levelsCompleted: 0,
      endlessBest: 0,
      totalLinesCleared: 0,
      maxCombo: 0,
      themesBought: 0,
    },
    claimedIds: [],
  },
};

function cloneEconomy(s: EconomyState): EconomyState {
  return {
    ...s,
    boosters: { ...s.boosters },
    ownedThemes: [...s.ownedThemes],
    ownedSkins: [...s.ownedSkins],
    ownedEffects: [...s.ownedEffects],
    ownedFrames: [...s.ownedFrames],
    dailyLogin: { ...s.dailyLogin },
    adCoinsDaily: { ...s.adCoinsDaily },
    spinWheel: { ...s.spinWheel },
    shopAdTrack: { ...s.shopAdTrack },
    achievements: {
      stats: { ...s.achievements.stats },
      claimedIds: [...s.achievements.claimedIds],
    },
  };
}

export function getStreakBonus(streak: number): StreakBonus {
  if (streak >= 5) {
    return { extraMoves: 4, labelKey: 'topbar.streakBonus' };
  }
  if (streak === 4) {
    return { extraMoves: 3, labelKey: 'topbar.streakBonus' };
  }
  if (streak === 3) {
    return { extraMoves: 2, labelKey: 'topbar.streakBonus' };
  }
  if (streak === 2) {
    return { extraMoves: 1, labelKey: 'topbar.streakBonus' };
  }
  return { extraMoves: 0, labelKey: null };
}

function safeNonNegInt(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.floor(value));
}

function loadEconomyState(): EconomyState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return cloneEconomy(DEFAULT_ECONOMY_STATE);
    }
    const raw = window.localStorage.getItem(ECONOMY_STORAGE_KEY);
    if (!raw) return cloneEconomy(DEFAULT_ECONOMY_STATE);
    const parsed = JSON.parse(raw) as Partial<EconomyState>;
    const ownedThemes =
      Array.isArray(parsed.ownedThemes) && parsed.ownedThemes.length > 0
        ? Array.from(new Set(['tactile-acrylic' as ThemeId, ...(parsed.ownedThemes as ThemeId[])]))
        : ['tactile-acrylic' as ThemeId];
    const ownedSkins =
      Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length > 0
        ? Array.from(new Set(['classic-acrylic' as BlockSkinId, ...(parsed.ownedSkins as BlockSkinId[])]))
        : ['classic-acrylic' as BlockSkinId];
    const ownedEffects =
      Array.isArray(parsed.ownedEffects) && parsed.ownedEffects.length > 0
        ? Array.from(new Set(['standard-wave' as ClearEffectId, ...(parsed.ownedEffects as ClearEffectId[])]))
        : ['standard-wave' as ClearEffectId];
    const ownedFrames =
      Array.isArray(parsed.ownedFrames) && parsed.ownedFrames.length > 0
        ? Array.from(new Set(['default-frame' as ProfileFrameId, ...(parsed.ownedFrames as ProfileFrameId[])]))
        : ['default-frame' as ProfileFrameId];
    const extraThemesOwned = Math.max(0, ownedThemes.length - 1);
    const activeThemeId =
      typeof parsed.activeThemeId === 'string' && ownedThemes.includes(parsed.activeThemeId as ThemeId)
        ? (parsed.activeThemeId as ThemeId)
        : 'tactile-acrylic';
    const endlessHighScore = safeNonNegInt(parsed.endlessHighScore, 0);

    return {
      coins: safeNonNegInt(parsed.coins, DEFAULT_ECONOMY_STATE.coins),
      // Safe migration: existing saves without `gems` receive the balanced starting Gems default
      gems: safeNonNegInt(parsed.gems, DEFAULT_ECONOMY_STATE.gems),
      lives: Math.min(MAX_LIVES, safeNonNegInt(parsed.lives, MAX_LIVES)),
      lastLifeRegenTimestamp:
        typeof parsed.lastLifeRegenTimestamp === 'number' && Number.isFinite(parsed.lastLifeRegenTimestamp)
          ? parsed.lastLifeRegenTimestamp
          : Date.now(),
      streak: safeNonNegInt(parsed.streak, 0),
      boosters: {
        undo: safeNonNegInt(parsed.boosters?.undo, DEFAULT_ECONOMY_STATE.boosters.undo),
        hold: safeNonNegInt(parsed.boosters?.hold, DEFAULT_ECONOMY_STATE.boosters.hold),
        override: safeNonNegInt(parsed.boosters?.override, DEFAULT_ECONOMY_STATE.boosters.override),
        hint: safeNonNegInt(parsed.boosters?.hint, DEFAULT_ECONOMY_STATE.boosters.hint),
        // Additive non-destructive migration: missing Prism Shift boosters fall back to 1
        ctExtraMoves: safeNonNegInt(parsed.boosters?.ctExtraMoves, DEFAULT_ECONOMY_STATE.boosters.ctExtraMoves),
        ctSwap: safeNonNegInt(parsed.boosters?.ctSwap, DEFAULT_ECONOMY_STATE.boosters.ctSwap),
        ctColorMagnet: safeNonNegInt(parsed.boosters?.ctColorMagnet, DEFAULT_ECONOMY_STATE.boosters.ctColorMagnet),
      },
      starChestProgress: safeNonNegInt(parsed.starChestProgress, 0),
      activeThemeId,
      ownedThemes,
      activeSkinId:
        typeof parsed.activeSkinId === 'string' && ownedSkins.includes(parsed.activeSkinId as BlockSkinId)
          ? (parsed.activeSkinId as BlockSkinId)
          : 'classic-acrylic',
      ownedSkins,
      activeEffectId:
        typeof parsed.activeEffectId === 'string' && ownedEffects.includes(parsed.activeEffectId as ClearEffectId)
          ? (parsed.activeEffectId as ClearEffectId)
          : 'standard-wave',
      ownedEffects,
      activeFrameId:
        typeof parsed.activeFrameId === 'string' && ownedFrames.includes(parsed.activeFrameId as ProfileFrameId)
          ? (parsed.activeFrameId as ProfileFrameId)
          : 'default-frame',
      ownedFrames,
      endlessHighScore,
      noAds: Boolean(parsed.noAds),
      adCoinsDaily: {
        dateKey: typeof parsed.adCoinsDaily?.dateKey === 'string' ? parsed.adCoinsDaily.dateKey : '',
        count: safeNonNegInt(parsed.adCoinsDaily?.count, 0),
      },
      dailyLogin: {
        streakDay: Math.min(7, safeNonNegInt(parsed.dailyLogin?.streakDay, 0)),
        lastClaimDate:
          typeof parsed.dailyLogin?.lastClaimDate === 'string'
            ? parsed.dailyLogin.lastClaimDate
            : null,
      },
      spinWheel: {
        dateKey: typeof parsed.spinWheel?.dateKey === 'string' ? parsed.spinWheel.dateKey : '',
        freeUsed: Boolean(parsed.spinWheel?.freeUsed),
        adSpinsUsed: Math.min(SPIN_MAX_AD_PER_DAY, safeNonNegInt(parsed.spinWheel?.adSpinsUsed, 0)),
      },
      shopAdTrack: {
        dateKey: typeof parsed.shopAdTrack?.dateKey === 'string' ? parsed.shopAdTrack.dateKey : '',
        claimedStep: Math.min(5, safeNonNegInt(parsed.shopAdTrack?.claimedStep, 0)),
      },
      achievements: {
        stats: {
          levelsCompleted: safeNonNegInt(parsed.achievements?.stats?.levelsCompleted, 0),
          endlessBest: Math.max(
            safeNonNegInt(parsed.achievements?.stats?.endlessBest, 0),
            endlessHighScore
          ),
          totalLinesCleared: safeNonNegInt(parsed.achievements?.stats?.totalLinesCleared, 0),
          maxCombo: safeNonNegInt(parsed.achievements?.stats?.maxCombo, 0),
          themesBought: Math.max(
            safeNonNegInt(parsed.achievements?.stats?.themesBought, 0),
            extraThemesOwned
          ),
        },
        claimedIds: Array.isArray(parsed.achievements?.claimedIds)
          ? parsed.achievements.claimedIds.filter((x): x is string => typeof x === 'string')
          : [],
      },
    };
  } catch {
    return cloneEconomy(DEFAULT_ECONOMY_STATE);
  }
}

function saveEconomyState(state: EconomyState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ECONOMY_STORAGE_KEY, JSON.stringify(state));
    notifyLocalSaveWrite();
  } catch {
    // Ignore storage errors
  }
}

export type EconomyListener = (state: EconomyState) => void;

export class EconomyStore {
  private state: EconomyState;
  private listeners = new Set<EconomyListener>();
  private pendingSpinToken: string | null = null;
  private spinTokenSeq = 0;

  constructor() {
    this.state = loadEconomyState();
    this.syncLifeRegen();
  }

  getState(): EconomyState {
    return this.state;
  }

  subscribe(listener: EconomyListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private commit(next: EconomyState): void {
    this.state = next;
    saveEconomyState(next);
    achievementStore.setStatMax('maxCoinsHeld', next.coins);
    achievementStore.setStatMax('themesOwnedExtra', Math.max(0, next.ownedThemes.length - 1));
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  syncLifeRegen(now = Date.now()): boolean {
    if (this.state.lives >= MAX_LIVES) {
      return false;
    }
    const elapsed = Math.max(0, now - this.state.lastLifeRegenTimestamp);
    const gained = Math.floor(elapsed / LIFE_REGEN_MS);
    if (gained <= 0) return false;

    const nextLives = Math.min(MAX_LIVES, this.state.lives + gained);
    const nextTimestamp =
      nextLives >= MAX_LIVES
        ? now
        : this.state.lastLifeRegenTimestamp + gained * LIFE_REGEN_MS;

    this.commit({
      ...this.state,
      lives: nextLives,
      lastLifeRegenTimestamp: nextTimestamp,
    });
    return true;
  }

  getNextLifeCountdownSec(now = Date.now()): number {
    if (this.state.lives >= MAX_LIVES) return 0;
    const elapsed = Math.max(0, now - this.state.lastLifeRegenTimestamp);
    const remMs = LIFE_REGEN_MS - (elapsed % LIFE_REGEN_MS);
    return Math.max(0, Math.ceil(remMs / 1000));
  }

  addCoins(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.commit({
      ...this.state,
      coins: this.state.coins + Math.floor(amount),
    });
  }

  spendCoins(amount: number): boolean {
    if (!Number.isFinite(amount) || amount < 0) return false;
    const cost = Math.floor(amount);
    if (cost === 0) return true;
    if (this.state.coins < cost) return false;
    this.commit({
      ...this.state,
      coins: this.state.coins - cost,
    });
    return true;
  }

  addGems(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.commit({
      ...this.state,
      gems: this.state.gems + Math.floor(amount),
    });
  }

  spendGems(amount: number): boolean {
    if (!Number.isFinite(amount) || amount < 0) return false;
    const cost = Math.floor(amount);
    if (cost === 0) return true;
    if (this.state.gems < cost) return false;
    this.commit({
      ...this.state,
      gems: this.state.gems - cost,
    });
    return true;
  }

  consumeLife(): boolean {
    this.syncLifeRegen();
    if (this.state.lives <= 0) return false;
    const wasFull = this.state.lives >= MAX_LIVES;
    this.commit({
      ...this.state,
      lives: this.state.lives - 1,
      lastLifeRegenTimestamp: wasFull ? Date.now() : this.state.lastLifeRegenTimestamp,
    });
    return true;
  }

  addLife(amount = 1): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const nextLives = Math.min(MAX_LIVES, this.state.lives + Math.max(1, Math.floor(amount)));
    this.commit({
      ...this.state,
      lives: nextLives,
      lastLifeRegenTimestamp:
        nextLives >= MAX_LIVES ? Date.now() : this.state.lastLifeRegenTimestamp,
    });
  }

  refillLives(): void {
    this.commit({
      ...this.state,
      lives: MAX_LIVES,
      lastLifeRegenTimestamp: Date.now(),
    });
  }

  incrementStreak(): number {
    const next = this.state.streak + 1;
    this.commit({ ...this.state, streak: next });
    return next;
  }

  resetStreak(): void {
    if (this.state.streak === 0) return;
    this.commit({ ...this.state, streak: 0 });
  }

  consumeBooster(type: keyof BoosterInventory): boolean {
    if (this.state.boosters[type] <= 0) return false;
    this.commit({
      ...this.state,
      boosters: {
        ...this.state.boosters,
        [type]: Math.max(0, this.state.boosters[type] - 1),
      },
    });
    achievementStore.incrementStat('boostersUsed', 1);
    dailyMissionStore.recordEvent({ type: 'booster' });
    return true;
  }

  addBooster(type: keyof BoosterInventory, count: number): void {
    if (!Number.isFinite(count) || count <= 0) return;
    this.commit({
      ...this.state,
      boosters: {
        ...this.state.boosters,
        [type]: this.state.boosters[type] + Math.floor(count),
      },
    });
  }

  consumeColorTilesBooster(type: ColorTilesBoosterType): boolean {
    if (this.state.boosters[type] <= 0) return false;
    this.commit({
      ...this.state,
      boosters: {
        ...this.state.boosters,
        [type]: Math.max(0, this.state.boosters[type] - 1),
      },
    });
    achievementStore.incrementStat('boostersUsed', 1);
    dailyMissionStore.recordEvent({ type: 'booster' });
    return true;
  }

  addColorTilesBooster(type: ColorTilesBoosterType, count: number): void {
    if (!Number.isFinite(count) || count <= 0) return;
    this.commit({
      ...this.state,
      boosters: {
        ...this.state.boosters,
        [type]: this.state.boosters[type] + Math.floor(count),
      },
    });
  }

  grantGiftRewards(reward: {
    coins?: number;
    gems?: number;
    boosters?: Partial<BoosterInventory>;
    themeId?: ThemeId | null;
  }): void {
    const coinsAdd = safeNonNegInt(reward.coins, 0);
    const gemsAdd = safeNonNegInt(reward.gems, 0);
    const nextBoosters: BoosterInventory = { ...this.state.boosters };
    if (reward.boosters) {
      for (const k of ['undo', 'hold', 'override', 'hint', 'ctExtraMoves', 'ctSwap', 'ctColorMagnet'] as const) {
        const val = safeNonNegInt(reward.boosters[k], 0);
        if (val > 0) nextBoosters[k] += val;
      }
    }
    let nextOwnedThemes = this.state.ownedThemes;
    let themesBought = this.state.achievements.stats.themesBought;
    if (
      reward.themeId &&
      THEME_CATALOG.some((t) => t.id === reward.themeId) &&
      !this.state.ownedThemes.includes(reward.themeId)
    ) {
      nextOwnedThemes = [...this.state.ownedThemes, reward.themeId];
      themesBought = Math.max(themesBought + 1, nextOwnedThemes.length - 1);
    }
    this.commit({
      ...this.state,
      coins: this.state.coins + coinsAdd,
      gems: this.state.gems + gemsAdd,
      boosters: nextBoosters,
      ownedThemes: nextOwnedThemes,
      achievements: {
        ...this.state.achievements,
        stats: {
          ...this.state.achievements.stats,
          themesBought,
        },
      },
    });
  }

  addStarChestProgress(newStars: number): void {
    if (!Number.isFinite(newStars) || newStars <= 0) return;
    this.commit({
      ...this.state,
      starChestProgress: this.state.starChestProgress + Math.floor(newStars),
    });
  }

  canClaimStarChest(): boolean {
    return this.state.starChestProgress >= STAR_CHEST_TARGET;
  }

  claimStarChest(): StarChestReward | null {
    if (this.state.starChestProgress < STAR_CHEST_TARGET) return null;
    const pool: BoosterType[] = ['undo', 'hold', 'override', 'hint'];
    const pick1 = pool[Math.floor(Math.random() * pool.length)];
    const pick2 = pool[(pool.indexOf(pick1) + 1 + Math.floor(Math.random() * 3)) % pool.length];

    const nextBoosters = { ...this.state.boosters };
    nextBoosters[pick1] += 1;
    nextBoosters[pick2] += 1;

    this.commit({
      ...this.state,
      coins: this.state.coins + STAR_CHEST_COINS,
      gems: this.state.gems + STAR_CHEST_GEMS,
      boosters: nextBoosters,
      starChestProgress: this.state.starChestProgress - STAR_CHEST_TARGET,
    });

    return {
      coins: STAR_CHEST_COINS,
      gems: STAR_CHEST_GEMS,
      boosters: [
        { type: pick1, count: 1 },
        { type: pick2, count: 1 },
      ],
    };
  }

  buyShopItem(itemId: CoinShopItemId, payWith: 'coins' | 'gems' = 'coins'): boolean {
    const item = COIN_SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return false;
    if (item.isLivesRefill && this.state.lives >= MAX_LIVES) return false;

    const next: EconomyState = {
      ...this.state,
      boosters: { ...this.state.boosters },
    };

    if (payWith === 'gems') {
      if (typeof item.priceGems !== 'number' || item.priceGems <= 0) return false;
      if (this.state.gems < item.priceGems) return false;
      next.gems = Math.max(0, this.state.gems - item.priceGems);
    } else {
      if (item.priceCoins <= 0 || this.state.coins < item.priceCoins) return false;
      next.coins = Math.max(0, this.state.coins - item.priceCoins);
    }

    if (item.isLivesRefill) {
      next.lives = MAX_LIVES;
      next.lastLifeRegenTimestamp = Date.now();
    } else if (item.ctBoosterType && item.amount) {
      next.boosters[item.ctBoosterType] += item.amount;
    } else if (item.boosterType && item.amount) {
      next.boosters[item.boosterType] += item.amount;
    }

    this.commit(next);
    return true;
  }

  buySpecialBundle(bundleId: SpecialBundleId): boolean {
    const bundle = SPECIAL_SHOP_BUNDLES.find((b) => b.id === bundleId);
    if (!bundle || bundle.price <= 0) return false;
    if (bundle.currency === 'gems') {
      if (this.state.gems < bundle.price) return false;
    } else if (this.state.coins < bundle.price) {
      return false;
    }

    const nextBoosters: BoosterInventory = { ...this.state.boosters };
    if (bundle.boosters) {
      for (const [k, v] of Object.entries(bundle.boosters)) {
        if (v && v > 0) nextBoosters[k as BoosterType] += Math.floor(v);
      }
    }
    if (bundle.ctBoosters) {
      for (const [k, v] of Object.entries(bundle.ctBoosters)) {
        if (v && v > 0) nextBoosters[k as ColorTilesBoosterType] += Math.floor(v);
      }
    }

    let nextCoins = bundle.currency === 'coins' ? Math.max(0, this.state.coins - bundle.price) : this.state.coins;
    const nextGems = bundle.currency === 'gems' ? Math.max(0, this.state.gems - bundle.price) : this.state.gems;
    let nextOwnedThemes = this.state.ownedThemes;
    let nextActiveThemeId = this.state.activeThemeId;
    let themesBought = this.state.achievements.stats.themesBought;

    if (bundle.themeId) {
      if (this.state.ownedThemes.includes(bundle.themeId)) {
        if (bundle.themeOwnedFallbackCoins && bundle.themeOwnedFallbackCoins > 0) {
          nextCoins += Math.floor(bundle.themeOwnedFallbackCoins);
        }
      } else {
        nextOwnedThemes = [...this.state.ownedThemes, bundle.themeId];
        nextActiveThemeId = bundle.themeId;
        themesBought = Math.max(themesBought + 1, nextOwnedThemes.length - 1);
      }
    }

    this.commit({
      ...this.state,
      coins: nextCoins,
      gems: nextGems,
      boosters: nextBoosters,
      ownedThemes: nextOwnedThemes,
      activeThemeId: nextActiveThemeId,
      achievements: {
        ...this.state.achievements,
        stats: {
          ...this.state.achievements.stats,
          themesBought,
        },
      },
    });
    achievementStore.incrementStat('shopBundlesBought', 1);
    return true;
  }

  buyTheme(themeId: ThemeId): boolean {
    const entry = THEME_CATALOG.find((t) => t.id === themeId);
    if (!entry) return false;
    if (this.state.ownedThemes.includes(themeId)) {
      this.selectTheme(themeId);
      return true;
    }
    const price = safeNonNegInt(entry.priceCoins, -1);
    if (price < 0) return false;
    if (entry.currency === 'gems') {
      if (this.state.gems < price) return false;
    } else if (this.state.coins < price) {
      return false;
    }
    const nextOwned = [...this.state.ownedThemes, themeId];
    this.commit({
      ...this.state,
      coins: entry.currency === 'coins' ? Math.max(0, this.state.coins - price) : this.state.coins,
      gems: entry.currency === 'gems' ? Math.max(0, this.state.gems - price) : this.state.gems,
      ownedThemes: nextOwned,
      activeThemeId: themeId,
      achievements: {
        ...this.state.achievements,
        stats: {
          ...this.state.achievements.stats,
          themesBought: Math.max(this.state.achievements.stats.themesBought + 1, nextOwned.length - 1),
        },
      },
    });
    return true;
  }

  buyOrSelectSkin(skinId: BlockSkinId): boolean {
    const entry = BLOCK_SKIN_CATALOG.find((s) => s.id === skinId);
    if (!entry) return false;
    if (this.state.ownedSkins.includes(skinId)) {
      this.commit({ ...this.state, activeSkinId: skinId });
      return true;
    }
    const price = safeNonNegInt(entry.price, -1);
    if (price < 0) return false;
    if (entry.currency === 'gems' ? this.state.gems < price : this.state.coins < price) return false;
    this.commit({
      ...this.state,
      coins: entry.currency === 'coins' ? Math.max(0, this.state.coins - price) : this.state.coins,
      gems: entry.currency === 'gems' ? Math.max(0, this.state.gems - price) : this.state.gems,
      ownedSkins: [...this.state.ownedSkins, skinId],
      activeSkinId: skinId,
    });
    return true;
  }

  buyOrSelectEffect(effectId: ClearEffectId): boolean {
    const entry = CLEAR_EFFECT_CATALOG.find((e) => e.id === effectId);
    if (!entry) return false;
    if (this.state.ownedEffects.includes(effectId)) {
      this.commit({ ...this.state, activeEffectId: effectId });
      return true;
    }
    const price = safeNonNegInt(entry.price, -1);
    if (price < 0) return false;
    if (entry.currency === 'gems' ? this.state.gems < price : this.state.coins < price) return false;
    this.commit({
      ...this.state,
      coins: entry.currency === 'coins' ? Math.max(0, this.state.coins - price) : this.state.coins,
      gems: entry.currency === 'gems' ? Math.max(0, this.state.gems - price) : this.state.gems,
      ownedEffects: [...this.state.ownedEffects, effectId],
      activeEffectId: effectId,
    });
    return true;
  }

  buyOrSelectFrame(frameId: ProfileFrameId): boolean {
    const entry = PROFILE_FRAME_CATALOG.find((f) => f.id === frameId);
    if (!entry) return false;
    if (this.state.ownedFrames.includes(frameId)) {
      this.commit({ ...this.state, activeFrameId: frameId });
      return true;
    }
    const price = safeNonNegInt(entry.price, -1);
    if (price < 0) return false;
    if (entry.currency === 'gems' ? this.state.gems < price : this.state.coins < price) return false;
    this.commit({
      ...this.state,
      coins: entry.currency === 'coins' ? Math.max(0, this.state.coins - price) : this.state.coins,
      gems: entry.currency === 'gems' ? Math.max(0, this.state.gems - price) : this.state.gems,
      ownedFrames: [...this.state.ownedFrames, frameId],
      activeFrameId: frameId,
    });
    return true;
  }

  selectFrame(frameId: ProfileFrameId): boolean {
    if (!this.state.ownedFrames.includes(frameId)) return false;
    this.commit({ ...this.state, activeFrameId: frameId });
    return true;
  }

  selectTheme(themeId: ThemeId): boolean {
    if (!this.state.ownedThemes.includes(themeId)) return false;
    if (this.state.activeThemeId === themeId) return true;
    this.commit({
      ...this.state,
      activeThemeId: themeId,
    });
    return true;
  }

  recordEndlessScore(score: number): boolean {
    const clean = safeNonNegInt(score, 0);
    const isNew = clean > this.state.endlessHighScore;
    if (!isNew && clean <= this.state.achievements.stats.endlessBest) return false;
    this.commit({
      ...this.state,
      endlessHighScore: Math.max(this.state.endlessHighScore, clean),
      achievements: {
        ...this.state.achievements,
        stats: {
          ...this.state.achievements.stats,
          endlessBest: Math.max(this.state.achievements.stats.endlessBest, clean),
        },
      },
    });
    return isNew;
  }

  recordEndlessProgress(
    score: number,
    linesJustCleared: number,
    combo: number,
    mode: EndlessModeId = 'classic'
  ): void {
    const cleanScore = safeNonNegInt(score, 0);
    const cleanLines = safeNonNegInt(linesJustCleared, 0);
    const cleanCombo = safeNonNegInt(combo, 0);
    const st = this.state.achievements.stats;
    if (mode !== 'classic') {
      recordModeBestScore(mode, cleanScore);
    }
    const nextBest = mode === 'classic' ? Math.max(st.endlessBest, cleanScore) : st.endlessBest;
    const nextHigh = mode === 'classic' ? Math.max(this.state.endlessHighScore, cleanScore) : this.state.endlessHighScore;
    const nextLines = st.totalLinesCleared + cleanLines;
    const nextCombo = Math.max(st.maxCombo, cleanCombo);
    if (
      nextBest === st.endlessBest &&
      nextHigh === this.state.endlessHighScore &&
      nextLines === st.totalLinesCleared &&
      nextCombo === st.maxCombo
    ) {
      return;
    }
    this.commit({
      ...this.state,
      endlessHighScore: nextHigh,
      achievements: {
        ...this.state.achievements,
        stats: {
          ...st,
          endlessBest: nextBest,
          totalLinesCleared: nextLines,
          maxCombo: nextCombo,
        },
      },
    });
  }

  syncLevelsCompleted(completedCount: number): void {
    const clean = safeNonNegInt(completedCount, 0);
    if (clean <= this.state.achievements.stats.levelsCompleted) return;
    this.commit({
      ...this.state,
      achievements: {
        ...this.state.achievements,
        stats: {
          ...this.state.achievements.stats,
          levelsCompleted: clean,
        },
      },
    });
  }

  // --- Daily Login (7-day cycle) ---
  canClaimDailyLogin(todayKey: string): boolean {
    return this.state.dailyLogin.lastClaimDate !== todayKey;
  }

  getNextDailyLoginDay(todayKey: string): number {
    if (!this.canClaimDailyLogin(todayKey)) {
      return Math.max(1, this.state.dailyLogin.streakDay);
    }
    return (this.state.dailyLogin.streakDay % 7) + 1;
  }

  claimDailyLogin(todayKey: string): DailyLoginRewardSpec | null {
    if (!this.canClaimDailyLogin(todayKey)) return null;
    const nextDay = (this.state.dailyLogin.streakDay % 7) + 1;
    const reward = DAILY_LOGIN_REWARDS.find((r) => r.day === nextDay)!;
    const nextBoosters = { ...this.state.boosters };
    if (reward.boosters) {
      for (const [k, v] of Object.entries(reward.boosters)) {
        if (v) nextBoosters[k as BoosterType] += v;
      }
    }
    this.commit({
      ...this.state,
      coins: this.state.coins + (reward.coins ?? 0),
      gems: this.state.gems + (reward.gems ?? 0),
      boosters: nextBoosters,
      dailyLogin: {
        streakDay: nextDay,
        lastClaimDate: todayKey,
      },
    });
    return reward;
  }

  // --- Spin Wheel (daily 1 free + max 3 ad + unlimited 25 gems) ---
  getSpinStatus(todayKey: string): {
    freeAvailable: boolean;
    adSpinsLeft: number;
    gemCost: number;
  } {
    const sameDay = this.state.spinWheel.dateKey === todayKey;
    return {
      freeAvailable: !sameDay || !this.state.spinWheel.freeUsed,
      adSpinsLeft: sameDay
        ? Math.max(0, SPIN_MAX_AD_PER_DAY - this.state.spinWheel.adSpinsUsed)
        : SPIN_MAX_AD_PER_DAY,
      gemCost: SPIN_GEM_COST,
    };
  }

  consumeSpinCost(mode: 'free' | 'ad' | 'gems', todayKey: string): string | null {
    if (this.pendingSpinToken !== null) return null;
    const sameDay = this.state.spinWheel.dateKey === todayKey;
    const curFreeUsed = sameDay ? this.state.spinWheel.freeUsed : false;
    const curAdUsed = sameDay ? this.state.spinWheel.adSpinsUsed : 0;

    if (mode === 'free') {
      if (curFreeUsed) return null;
      const token = `spin_${Date.now()}_${++this.spinTokenSeq}`;
      this.pendingSpinToken = token;
      this.commit({
        ...this.state,
        spinWheel: { dateKey: todayKey, freeUsed: true, adSpinsUsed: curAdUsed },
      });
      achievementStore.incrementStat('wheelSpins', 1);
      return token;
    }
    if (mode === 'ad') {
      if (curAdUsed >= SPIN_MAX_AD_PER_DAY) return null;
      const token = `spin_${Date.now()}_${++this.spinTokenSeq}`;
      this.pendingSpinToken = token;
      this.commit({
        ...this.state,
        spinWheel: { dateKey: todayKey, freeUsed: curFreeUsed, adSpinsUsed: curAdUsed + 1 },
      });
      achievementStore.incrementStat('wheelSpins', 1);
      return token;
    }
    if (this.state.gems < SPIN_GEM_COST) return null;
    const token = `spin_${Date.now()}_${++this.spinTokenSeq}`;
    this.pendingSpinToken = token;
    this.commit({
      ...this.state,
      gems: this.state.gems - SPIN_GEM_COST,
    });
    achievementStore.incrementStat('wheelSpins', 1);
    return token;
  }

  grantSpinSliceReward(sliceIndex: number, spinToken: string): SpinSliceSpec | null {
    if (!spinToken || typeof spinToken !== 'string' || this.pendingSpinToken !== spinToken) {
      return null;
    }
    this.pendingSpinToken = null;
    const safeIdx = ((sliceIndex % SPIN_WHEEL_SLICES.length) + SPIN_WHEEL_SLICES.length) % SPIN_WHEEL_SLICES.length;
    const slice = SPIN_WHEEL_SLICES[safeIdx];
    const nextBoosters = { ...this.state.boosters };
    if (slice.boosters) {
      for (const [k, v] of Object.entries(slice.boosters)) {
        if (v) nextBoosters[k as BoosterType] += v;
      }
    }
    this.commit({
      ...this.state,
      coins: this.state.coins + (slice.coins ?? 0),
      gems: this.state.gems + (slice.gems ?? 0),
      boosters: nextBoosters,
    });
    return slice;
  }

  // --- No Ads & Daily Rewarded Ad Coins Cap ---
  hasNoAds(): boolean {
    return this.state.noAds === true;
  }

  grantNoAds(): void {
    if (this.state.noAds) return;
    this.commit({ ...this.state, noAds: true });
  }

  getRemainingAdCoins(todayKey: string, maxPerDay = 5): number {
    const used =
      this.state.adCoinsDaily.dateKey === todayKey ? this.state.adCoinsDaily.count : 0;
    return Math.max(0, maxPerDay - used);
  }

  recordAdCoinsClaim(todayKey: string, maxPerDay = 5): boolean {
    const used =
      this.state.adCoinsDaily.dateKey === todayKey ? this.state.adCoinsDaily.count : 0;
    if (used >= maxPerDay) return false;
    this.commit({
      ...this.state,
      adCoinsDaily: { dateKey: todayKey, count: used + 1 },
    });
    return true;
  }

  // --- Shop 5-Step Daily Ad Track ---
  getShopAdTrackStep(todayKey: string): number {
    return this.state.shopAdTrack.dateKey === todayKey
      ? this.state.shopAdTrack.claimedStep
      : 0;
  }

  claimNextShopAdStep(todayKey: string): ShopAdTrackStep | null {
    const current = this.getShopAdTrackStep(todayKey);
    if (current >= SHOP_AD_TRACK_STEPS.length) return null;
    const stepSpec = SHOP_AD_TRACK_STEPS[current];
    const nextBoosters = { ...this.state.boosters };
    if (stepSpec.boosters) {
      for (const [k, v] of Object.entries(stepSpec.boosters)) {
        if (v) nextBoosters[k as BoosterType] += v;
      }
    }
    this.commit({
      ...this.state,
      coins: this.state.coins + (stepSpec.coins ?? 0),
      gems: this.state.gems + (stepSpec.gems ?? 0),
      boosters: nextBoosters,
      shopAdTrack: {
        dateKey: todayKey,
        claimedStep: current + 1,
      },
    });
    return stepSpec;
  }

  resetEconomy(): void {
    this.pendingSpinToken = null;
    this.commit(cloneEconomy({
      ...DEFAULT_ECONOMY_STATE,
      lastLifeRegenTimestamp: Date.now(),
    }));
  }

  reloadFromStorage(): void {
    this.pendingSpinToken = null;
    this.state = loadEconomyState();
    this.syncLifeRegen();
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }
}

export const economyStore = new EconomyStore();
