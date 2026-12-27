import { notifyLocalSaveWrite } from '../../services/persistenceService';

export const ACHIEVEMENTS_STORAGE_KEY = 'block_in_jam_achievements_v1';

export type AchievementCategory = 'all' | 'campaign' | 'endless' | 'colorTiles' | 'mastery';
export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'diamond';

export interface CareerAchievementStats {
  campaignCompleted: number;
  ctCompleted: number;
  ctColorsCleared: number;
  endlessClassicBest: number;
  colorExitBest: number;
  colorExitOverloads: number;
  colorClashSpecials: number;
  marathonBestVaults: number;
  maxCombo: number;
  totalMoves: number;
  noUndoWins: number;
  boostersUsed: number;
  dailyMissionStreak: number;
  themesOwnedExtra: number;
  maxCoinsHeld: number;
  wheelSpins: number;
  shopBundlesBought: number;
}

export interface CareerAchievementDef {
  id: string;
  category: Exclude<AchievementCategory, 'all'>;
  tier: AchievementTier;
  stat: keyof CareerAchievementStats;
  target: number;
  coins: number;
  gems: number;
  icon: string;
}

export const TIER_COLORS: Record<AchievementTier, { border: string; bg: string; text: string }> = {
  bronze: { border: '#CD7F32', bg: 'rgba(205,127,50,0.16)', text: '#CD7F32' },
  silver: { border: '#94A3B8', bg: 'rgba(148,163,184,0.18)', text: '#64748B' },
  gold: { border: '#F59E0B', bg: 'rgba(245,158,11,0.18)', text: '#D97706' },
  diamond: { border: '#38BDF8', bg: 'rgba(56,189,248,0.2)', text: '#0284C7' },
};

/** Exact 32 career achievements across Campaign (7), Color Tiles (6), Endless (7), Mastery (6), Collection & Economy (6). */
export const CAREER_ACHIEVEMENTS: ReadonlyArray<CareerAchievementDef> = [
  // Campaign (7)
  { id: 'camp_1', category: 'campaign', tier: 'bronze', stat: 'campaignCompleted', target: 1, coins: 50, gems: 3, icon: '▦' },
  { id: 'camp_10', category: 'campaign', tier: 'bronze', stat: 'campaignCompleted', target: 10, coins: 100, gems: 5, icon: '▣' },
  { id: 'camp_25', category: 'campaign', tier: 'silver', stat: 'campaignCompleted', target: 25, coins: 150, gems: 10, icon: '⭐' },
  { id: 'camp_50', category: 'campaign', tier: 'silver', stat: 'campaignCompleted', target: 50, coins: 220, gems: 15, icon: '🌟' },
  { id: 'camp_100', category: 'campaign', tier: 'gold', stat: 'campaignCompleted', target: 100, coins: 350, gems: 25, icon: '🏅' },
  { id: 'camp_150', category: 'campaign', tier: 'gold', stat: 'campaignCompleted', target: 150, coins: 500, gems: 35, icon: '🥇' },
  { id: 'camp_200', category: 'campaign', tier: 'diamond', stat: 'campaignCompleted', target: 200, coins: 1000, gems: 60, icon: '👑' },

  // Color Tiles (6)
  { id: 'ct_1', category: 'colorTiles', tier: 'bronze', stat: 'ctCompleted', target: 1, coins: 50, gems: 3, icon: '🧩' },
  { id: 'ct_10', category: 'colorTiles', tier: 'bronze', stat: 'ctCompleted', target: 10, coins: 100, gems: 6, icon: '🔹' },
  { id: 'ct_25', category: 'colorTiles', tier: 'silver', stat: 'ctCompleted', target: 25, coins: 180, gems: 12, icon: '💠' },
  { id: 'ct_50', category: 'colorTiles', tier: 'gold', stat: 'ctCompleted', target: 50, coins: 300, gems: 20, icon: '🌈' },
  { id: 'ct_100', category: 'colorTiles', tier: 'diamond', stat: 'ctCompleted', target: 100, coins: 800, gems: 50, icon: '💎' },
  { id: 'ct_colors_50', category: 'colorTiles', tier: 'gold', stat: 'ctColorsCleared', target: 50, coins: 250, gems: 15, icon: '🎨' },

  // Endless Modes (7)
  { id: 'end_classic_1000', category: 'endless', tier: 'silver', stat: 'endlessClassicBest', target: 1000, coins: 120, gems: 10, icon: '♾' },
  { id: 'end_classic_3000', category: 'endless', tier: 'gold', stat: 'endlessClassicBest', target: 3000, coins: 300, gems: 25, icon: '🏆' },
  { id: 'end_exit_1000', category: 'endless', tier: 'silver', stat: 'colorExitBest', target: 1000, coins: 120, gems: 10, icon: '🚪' },
  { id: 'end_exit_overload', category: 'endless', tier: 'gold', stat: 'colorExitOverloads', target: 1, coins: 150, gems: 12, icon: '💥' },
  { id: 'end_clash_special', category: 'endless', tier: 'silver', stat: 'colorClashSpecials', target: 1, coins: 150, gems: 12, icon: '⚡' },
  { id: 'end_marathon_5', category: 'endless', tier: 'silver', stat: 'marathonBestVaults', target: 5, coins: 150, gems: 10, icon: '🏃' },
  { id: 'end_marathon_15', category: 'endless', tier: 'diamond', stat: 'marathonBestVaults', target: 15, coins: 450, gems: 30, icon: '🔥' },

  // Mastery (6)
  { id: 'mas_combo_4', category: 'mastery', tier: 'gold', stat: 'maxCombo', target: 4, coins: 180, gems: 15, icon: '🔥' },
  { id: 'mas_moves_100', category: 'mastery', tier: 'bronze', stat: 'totalMoves', target: 100, coins: 80, gems: 5, icon: '👆' },
  { id: 'mas_moves_500', category: 'mastery', tier: 'silver', stat: 'totalMoves', target: 500, coins: 200, gems: 15, icon: '✋' },
  { id: 'mas_no_undo_5', category: 'mastery', tier: 'gold', stat: 'noUndoWins', target: 5, coins: 200, gems: 15, icon: '🎯' },
  { id: 'mas_boosters_10', category: 'mastery', tier: 'silver', stat: 'boostersUsed', target: 10, coins: 150, gems: 10, icon: '🧪' },
  { id: 'mas_daily_streak_3', category: 'mastery', tier: 'gold', stat: 'dailyMissionStreak', target: 3, coins: 250, gems: 20, icon: '📅' },

  // Collection & Economy (6) — grouped under 'mastery' ("Ustalık & Koleksiyon")
  { id: 'col_theme_1', category: 'mastery', tier: 'bronze', stat: 'themesOwnedExtra', target: 1, coins: 100, gems: 8, icon: '🎭' },
  { id: 'col_theme_3', category: 'mastery', tier: 'silver', stat: 'themesOwnedExtra', target: 3, coins: 220, gems: 15, icon: '🖼' },
  { id: 'col_theme_6', category: 'mastery', tier: 'diamond', stat: 'themesOwnedExtra', target: 6, coins: 500, gems: 35, icon: '✨' },
  { id: 'col_coins_1000', category: 'mastery', tier: 'silver', stat: 'maxCoinsHeld', target: 1000, coins: 150, gems: 12, icon: '🪙' },
  { id: 'col_spin_5', category: 'mastery', tier: 'bronze', stat: 'wheelSpins', target: 5, coins: 120, gems: 8, icon: '🎡' },
  { id: 'col_bundle_1', category: 'mastery', tier: 'gold', stat: 'shopBundlesBought', target: 1, coins: 200, gems: 15, icon: '🛍' },
];

export interface CareerAchievementsState {
  stats: CareerAchievementStats;
  claimedIds: string[];
  notifiedIds: string[];
}

export const DEFAULT_STATS: CareerAchievementStats = {
  campaignCompleted: 0,
  ctCompleted: 0,
  ctColorsCleared: 0,
  endlessClassicBest: 0,
  colorExitBest: 0,
  colorExitOverloads: 0,
  colorClashSpecials: 0,
  marathonBestVaults: 0,
  maxCombo: 0,
  totalMoves: 0,
  noUndoWins: 0,
  boostersUsed: 0,
  dailyMissionStreak: 0,
  themesOwnedExtra: 0,
  maxCoinsHeld: 0,
  wheelSpins: 0,
  shopBundlesBought: 0,
};

function safeJson<T>(key: string): T | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function safeNumKey(key: string): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const n = Number(window.localStorage.getItem(key));
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  } catch {
    return 0;
  }
}

function seedStatsFromExistingSaves(stats: CareerAchievementStats): CareerAchievementStats {
  const next = { ...stats };
  const prog = safeJson<{ levels?: Record<string, { completed?: boolean }> }>('pack_in_progress_v1');
  if (prog?.levels) {
    const done = Object.values(prog.levels).filter((r) => r?.completed).length;
    next.campaignCompleted = Math.max(next.campaignCompleted, done);
  }
  const ct = safeJson<{ completedLevels?: number[] }>('block_in_jam_color_tiles_v1');
  if (Array.isArray(ct?.completedLevels)) {
    next.ctCompleted = Math.max(next.ctCompleted, ct.completedLevels.length);
  }
  const econ = safeJson<{
    coins?: number;
    endlessHighScore?: number;
    ownedThemes?: string[];
    achievements?: { stats?: { maxCombo?: number; endlessBest?: number; levelsCompleted?: number; themesBought?: number } };
  }>('pack_in_economy_v1');
  if (econ) {
    next.maxCoinsHeld = Math.max(next.maxCoinsHeld, Math.floor(econ.coins ?? 0));
    next.endlessClassicBest = Math.max(
      next.endlessClassicBest,
      Math.floor(econ.endlessHighScore ?? 0),
      Math.floor(econ.achievements?.stats?.endlessBest ?? 0)
    );
    next.campaignCompleted = Math.max(
      next.campaignCompleted,
      Math.floor(econ.achievements?.stats?.levelsCompleted ?? 0)
    );
    next.maxCombo = Math.max(next.maxCombo, Math.floor(econ.achievements?.stats?.maxCombo ?? 0));
    const extraThemes = Array.isArray(econ.ownedThemes) ? Math.max(0, econ.ownedThemes.length - 1) : 0;
    next.themesOwnedExtra = Math.max(
      next.themesOwnedExtra,
      extraThemes,
      Math.floor(econ.achievements?.stats?.themesBought ?? 0)
    );
  }
  next.colorExitBest = Math.max(next.colorExitBest, safeNumKey('block_in_jam_best_color_exit_v1'));
  return next;
}

function loadAchievementsState(): CareerAchievementsState {
  const parsed = safeJson<Partial<CareerAchievementsState>>(ACHIEVEMENTS_STORAGE_KEY);
  const rawStats: CareerAchievementStats = { ...DEFAULT_STATS };
  if (parsed?.stats && typeof parsed.stats === 'object') {
    for (const k of Object.keys(DEFAULT_STATS) as Array<keyof CareerAchievementStats>) {
      const val = parsed.stats[k];
      if (typeof val === 'number' && Number.isFinite(val)) {
        rawStats[k] = Math.max(0, Math.floor(val));
      }
    }
  }
  const seeded = seedStatsFromExistingSaves(rawStats);
  const claimedIds = Array.isArray(parsed?.claimedIds)
    ? parsed.claimedIds.filter((x): x is string => typeof x === 'string')
    : [];
  const notifiedSet = new Set<string>(
    Array.isArray(parsed?.notifiedIds)
      ? parsed.notifiedIds.filter((x): x is string => typeof x === 'string')
      : []
  );
  // Pre-mark already-completed achievements as notified at boot so no toast storm fires on load
  for (const def of CAREER_ACHIEVEMENTS) {
    if (seeded[def.stat] >= def.target || claimedIds.includes(def.id)) {
      notifiedSet.add(def.id);
    }
  }
  return {
    stats: seeded,
    claimedIds,
    notifiedIds: Array.from(notifiedSet),
  };
}

function saveAchievementsState(state: CareerAchievementsState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(state));
    notifyLocalSaveWrite();
  } catch {
    // Ignore storage errors
  }
}

export type AchievementsListener = (state: CareerAchievementsState) => void;
export type AchievementUnlockListener = (def: CareerAchievementDef) => void;

export class CareerAchievementStore {
  private state: CareerAchievementsState;
  private listeners = new Set<AchievementsListener>();
  private unlockListeners = new Set<AchievementUnlockListener>();

  constructor() {
    this.state = loadAchievementsState();
  }

  getState(): CareerAchievementsState {
    return this.state;
  }

  subscribe(listener: AchievementsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  subscribeUnlocks(listener: AchievementUnlockListener): () => void {
    this.unlockListeners.add(listener);
    return () => {
      this.unlockListeners.delete(listener);
    };
  }

  private commit(next: CareerAchievementsState, newlyUnlocked: CareerAchievementDef[] = []): void {
    this.state = next;
    saveAchievementsState(next);
    for (const l of this.listeners) l(this.state);
    for (const def of newlyUnlocked) {
      for (const ul of this.unlockListeners) ul(def);
    }
  }

  private checkUnlocks(nextStats: CareerAchievementStats): {
    notifiedIds: string[];
    newlyUnlocked: CareerAchievementDef[];
  } {
    const notified = new Set(this.state.notifiedIds);
    const newlyUnlocked: CareerAchievementDef[] = [];
    for (const def of CAREER_ACHIEVEMENTS) {
      if (notified.has(def.id) || this.state.claimedIds.includes(def.id)) continue;
      if (nextStats[def.stat] >= def.target) {
        notified.add(def.id);
        newlyUnlocked.push(def);
      }
    }
    return {
      notifiedIds: Array.from(notified),
      newlyUnlocked,
    };
  }

  incrementStat(key: keyof CareerAchievementStats, delta = 1): void {
    const add = Math.floor(delta);
    if (add <= 0) return;
    const nextStats: CareerAchievementStats = {
      ...this.state.stats,
      [key]: this.state.stats[key] + add,
    };
    const { notifiedIds, newlyUnlocked } = this.checkUnlocks(nextStats);
    this.commit({ ...this.state, stats: nextStats, notifiedIds }, newlyUnlocked);
  }

  setStatMax(key: keyof CareerAchievementStats, value: number): void {
    const clean = Math.max(0, Math.floor(value));
    if (clean <= this.state.stats[key]) return;
    const nextStats: CareerAchievementStats = {
      ...this.state.stats,
      [key]: clean,
    };
    const { notifiedIds, newlyUnlocked } = this.checkUnlocks(nextStats);
    this.commit({ ...this.state, stats: nextStats, notifiedIds }, newlyUnlocked);
  }

  claim(id: string): { def: CareerAchievementDef; coins: number; gems: number } | null {
    const def = CAREER_ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return null;
    if (this.state.claimedIds.includes(id)) return null;
    if (this.state.stats[def.stat] < def.target) return null;
    const notifiedIds = this.state.notifiedIds.includes(id)
      ? this.state.notifiedIds
      : [...this.state.notifiedIds, id];
    this.commit({
      ...this.state,
      claimedIds: [...this.state.claimedIds, id],
      notifiedIds,
    });
    return { def, coins: def.coins, gems: def.gems };
  }

  getUnclaimedCount(category: AchievementCategory = 'all'): number {
    return CAREER_ACHIEVEMENTS.filter(
      (def) =>
        (category === 'all' || def.category === category) &&
        !this.state.claimedIds.includes(def.id) &&
        this.state.stats[def.stat] >= def.target
    ).length;
  }

  reset(): void {
    this.commit({
      stats: { ...DEFAULT_STATS },
      claimedIds: [],
      notifiedIds: [],
    });
  }

  reloadFromStorage(): void {
    this.state = loadAchievementsState();
    for (const l of this.listeners) l(this.state);
  }
}

export const achievementStore = new CareerAchievementStore();
