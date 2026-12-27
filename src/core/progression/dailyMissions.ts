import { notifyLocalSaveWrite } from '../../services/persistenceService';

export const DAILY_MISSIONS_STORAGE_KEY = 'block_in_jam_daily_missions_v1';

export type DailyMissionEvent =
  | { type: 'move'; amount?: number }
  | { type: 'campaign_win'; noUndo?: boolean }
  | { type: 'ct_colors'; amount: number }
  | { type: 'ct_win' }
  | { type: 'endless_score'; score: number }
  | { type: 'combo'; combo: number }
  | { type: 'booster' };

export type DailyChestBooster =
  | 'undo'
  | 'hold'
  | 'override'
  | 'hint'
  | 'ctExtraMoves'
  | 'ctSwap'
  | 'ctColorMagnet';

export interface DailyMissionDef {
  id: string;
  slot: 'campaign' | 'colorTiles' | 'endless' | 'universal';
  icon: string;
  target: number;
  coins: number;
  gems: number;
  mode: 'count' | 'max';
}

export interface DailyChestReward {
  coins: number;
  gems: number;
  booster?: DailyChestBooster;
}

export const DAILY_CHEST_2_REWARD: DailyChestReward = {
  coins: 120,
  gems: 0,
};

export const DAILY_CHEST_4_GEMS = 15;

export const DAILY_CHEST_BOOSTER_POOL: ReadonlyArray<DailyChestBooster> = [
  'undo',
  'hold',
  'override',
  'hint',
  'ctExtraMoves',
  'ctSwap',
  'ctColorMagnet',
];

const SLOT_POOLS: Record<DailyMissionDef['slot'], ReadonlyArray<DailyMissionDef>> = {
  campaign: [
    { id: 'dm_camp_2', slot: 'campaign', icon: '▦', target: 2, coins: 90, gems: 0, mode: 'count' },
    { id: 'dm_camp_1_noundo', slot: 'campaign', icon: '🎯', target: 1, coins: 80, gems: 0, mode: 'count' },
  ],
  colorTiles: [
    { id: 'dm_ct_colors_4', slot: 'colorTiles', icon: '🧩', target: 4, coins: 85, gems: 0, mode: 'count' },
    { id: 'dm_ct_lvl_2', slot: 'colorTiles', icon: '🌈', target: 2, coins: 100, gems: 0, mode: 'count' },
  ],
  endless: [
    { id: 'dm_endless_600', slot: 'endless', icon: '♾', target: 600, coins: 100, gems: 0, mode: 'max' },
    { id: 'dm_combo_3', slot: 'endless', icon: '🔥', target: 3, coins: 95, gems: 0, mode: 'max' },
  ],
  universal: [
    { id: 'dm_moves_25', slot: 'universal', icon: '👆', target: 25, coins: 75, gems: 0, mode: 'count' },
    { id: 'dm_booster_1', slot: 'universal', icon: '⚡', target: 1, coins: 0, gems: 5, mode: 'count' },
  ],
};

export interface DailyMissionsState {
  dateKey: string;
  progressById: Record<string, number>;
  claimedMissionIds: string[];
  claimedChest2: boolean;
  claimedChest4: boolean;
  streakDays: number;
  lastCompletedDay: string | null;
}

export function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return '';
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function getSecondsUntilNextLocalMidnight(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, Math.ceil((next.getTime() - now.getTime()) / 1000));
}

export function formatCountdownHMS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function fnv1a(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyMissionsForDate(dateKey: string): DailyMissionDef[] {
  const seed = fnv1a(`dm:${dateKey}`);
  const pick = (pool: ReadonlyArray<DailyMissionDef>, shift: number): DailyMissionDef =>
    pool[((seed >>> shift) + shift) % pool.length];
  return [
    pick(SLOT_POOLS.campaign, 0),
    pick(SLOT_POOLS.colorTiles, 3),
    pick(SLOT_POOLS.endless, 7),
    pick(SLOT_POOLS.universal, 11),
  ];
}

function createFreshState(dateKey: string, streakDays = 0, lastCompletedDay: string | null = null): DailyMissionsState {
  return {
    dateKey,
    progressById: {},
    claimedMissionIds: [],
    claimedChest2: false,
    claimedChest4: false,
    streakDays,
    lastCompletedDay,
  };
}

function loadState(): DailyMissionsState {
  const today = getLocalDateKey();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createFreshState(today);
    }
    const raw = window.localStorage.getItem(DAILY_MISSIONS_STORAGE_KEY);
    if (!raw) return createFreshState(today);
    const parsed = JSON.parse(raw) as Partial<DailyMissionsState>;
    const streakDays = typeof parsed.streakDays === 'number' ? Math.max(0, Math.floor(parsed.streakDays)) : 0;
    const lastCompletedDay = typeof parsed.lastCompletedDay === 'string' ? parsed.lastCompletedDay : null;
    if (parsed.dateKey !== today) {
      return createFreshState(today, streakDays, lastCompletedDay);
    }
    const progressById: Record<string, number> = {};
    if (parsed.progressById && typeof parsed.progressById === 'object') {
      for (const [k, v] of Object.entries(parsed.progressById)) {
        if (typeof v === 'number' && Number.isFinite(v)) progressById[k] = Math.max(0, Math.floor(v));
      }
    }
    return {
      dateKey: today,
      progressById,
      claimedMissionIds: Array.isArray(parsed.claimedMissionIds)
        ? parsed.claimedMissionIds.filter((x): x is string => typeof x === 'string')
        : [],
      claimedChest2: Boolean(parsed.claimedChest2),
      claimedChest4: Boolean(parsed.claimedChest4),
      streakDays,
      lastCompletedDay,
    };
  } catch {
    return createFreshState(today);
  }
}

function saveState(state: DailyMissionsState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(DAILY_MISSIONS_STORAGE_KEY, JSON.stringify(state));
    notifyLocalSaveWrite();
  } catch {
    // Ignore storage errors
  }
}

export type DailyMissionsListener = (state: DailyMissionsState) => void;
export type DailyStreakListener = (streakDays: number) => void;

export class DailyMissionStore {
  private state: DailyMissionsState;
  private listeners = new Set<DailyMissionsListener>();
  private streakListeners = new Set<DailyStreakListener>();

  constructor() {
    this.state = loadState();
  }

  getState(): DailyMissionsState {
    return this.state;
  }

  subscribe(listener: DailyMissionsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  subscribeStreak(listener: DailyStreakListener): () => void {
    this.streakListeners.add(listener);
    return () => {
      this.streakListeners.delete(listener);
    };
  }

  private commit(next: DailyMissionsState): void {
    this.state = next;
    saveState(next);
    for (const l of this.listeners) l(this.state);
  }

  private emitStreak(streakDays: number): void {
    for (const l of this.streakListeners) l(streakDays);
  }

  ensureDate(todayKey = getLocalDateKey()): boolean {
    if (this.state.dateKey === todayKey) return false;
    this.commit(createFreshState(todayKey, this.state.streakDays, this.state.lastCompletedDay));
    return true;
  }

  getCompletedCount(todayKey = getLocalDateKey()): number {
    const missions = getDailyMissionsForDate(todayKey);
    const prog = this.state.dateKey === todayKey ? this.state.progressById : {};
    return missions.filter((m) => (prog[m.id] ?? 0) >= m.target).length;
  }

  getUnclaimedCount(todayKey = getLocalDateKey()): number {
    const missions = getDailyMissionsForDate(todayKey);
    const isSame = this.state.dateKey === todayKey;
    const prog = isSame ? this.state.progressById : {};
    const claimed = isSame ? this.state.claimedMissionIds : [];
    const readyMissions = missions.filter(
      (m) => !claimed.includes(m.id) && (prog[m.id] ?? 0) >= m.target
    ).length;
    const completed = missions.filter((m) => (prog[m.id] ?? 0) >= m.target).length;
    const chest2Ready = isSame ? !this.state.claimedChest2 && completed >= 2 : false;
    const chest4Ready = isSame ? !this.state.claimedChest4 && completed >= 4 : false;
    return readyMissions + (chest2Ready ? 1 : 0) + (chest4Ready ? 1 : 0);
  }

  private bumpStreakIfNeeded(state: DailyMissionsState, todayKey: string): DailyMissionsState {
    if (state.lastCompletedDay === todayKey) return state;
    const yesterday = getYesterdayDateKey(todayKey);
    const nextStreak = state.lastCompletedDay === yesterday ? state.streakDays + 1 : 1;
    return {
      ...state,
      streakDays: nextStreak,
      lastCompletedDay: todayKey,
    };
  }

  recordEvent(event: DailyMissionEvent, todayKey = getLocalDateKey()): void {
    const base =
      this.state.dateKey === todayKey
        ? this.state
        : createFreshState(todayKey, this.state.streakDays, this.state.lastCompletedDay);

    const missions = getDailyMissionsForDate(todayKey);
    const nextProgress = { ...base.progressById };
    let changed = base.dateKey !== this.state.dateKey;
    let newlyCompletedAny = false;

    const applyDelta = (missionId: string, value: number) => {
      const def = missions.find((m) => m.id === missionId);
      if (!def || value <= 0) return;
      const prev = nextProgress[def.id] ?? 0;
      if (prev >= def.target) return;
      const nextVal = def.mode === 'max' ? Math.max(prev, Math.floor(value)) : prev + Math.floor(value);
      const clamped = Math.min(def.target, nextVal);
      if (clamped !== prev) {
        nextProgress[def.id] = clamped;
        changed = true;
        if (clamped >= def.target) newlyCompletedAny = true;
      }
    };

    switch (event.type) {
      case 'move':
        applyDelta('dm_moves_25', event.amount ?? 1);
        break;
      case 'campaign_win':
        applyDelta('dm_camp_2', 1);
        if (event.noUndo) applyDelta('dm_camp_1_noundo', 1);
        break;
      case 'ct_colors':
        applyDelta('dm_ct_colors_4', event.amount);
        break;
      case 'ct_win':
        applyDelta('dm_ct_lvl_2', 1);
        break;
      case 'endless_score':
        applyDelta('dm_endless_600', event.score);
        break;
      case 'combo':
        applyDelta('dm_combo_3', event.combo);
        break;
      case 'booster':
        applyDelta('dm_booster_1', 1);
        break;
    }

    if (!changed) return;
    let nextState: DailyMissionsState = {
      ...base,
      progressById: nextProgress,
    };
    const prevStreak = nextState.streakDays;
    if (newlyCompletedAny) {
      nextState = this.bumpStreakIfNeeded(nextState, todayKey);
    }
    this.commit(nextState);
    if (nextState.streakDays !== prevStreak) {
      this.emitStreak(nextState.streakDays);
    }
  }

  claimMission(missionId: string, todayKey = getLocalDateKey()): { coins: number; gems: number } | null {
    this.ensureDate(todayKey);
    const def = getDailyMissionsForDate(todayKey).find((m) => m.id === missionId);
    if (!def) return null;
    if (this.state.claimedMissionIds.includes(missionId)) return null;
    if ((this.state.progressById[missionId] ?? 0) < def.target) return null;

    let nextState: DailyMissionsState = {
      ...this.state,
      claimedMissionIds: [...this.state.claimedMissionIds, missionId],
    };
    const prevStreak = nextState.streakDays;
    nextState = this.bumpStreakIfNeeded(nextState, todayKey);
    this.commit(nextState);
    if (nextState.streakDays !== prevStreak) {
      this.emitStreak(nextState.streakDays);
    }
    return { coins: def.coins, gems: def.gems };
  }

  claimChest(tier: 2 | 4, todayKey = getLocalDateKey()): DailyChestReward | null {
    this.ensureDate(todayKey);
    const completed = this.getCompletedCount(todayKey);
    if (tier === 2) {
      if (this.state.claimedChest2 || completed < 2) return null;
      this.commit({ ...this.state, claimedChest2: true });
      return { ...DAILY_CHEST_2_REWARD };
    }
    if (this.state.claimedChest4 || completed < 4) return null;
    const booster =
      DAILY_CHEST_BOOSTER_POOL[Math.floor(Math.random() * DAILY_CHEST_BOOSTER_POOL.length)];
    this.commit({ ...this.state, claimedChest4: true });
    return { coins: 0, gems: DAILY_CHEST_4_GEMS, booster };
  }

  reset(): void {
    this.commit(createFreshState(getLocalDateKey()));
  }

  reloadFromStorage(): void {
    this.state = loadState();
    for (const l of this.listeners) l(this.state);
  }
}

export const dailyMissionStore = new DailyMissionStore();
