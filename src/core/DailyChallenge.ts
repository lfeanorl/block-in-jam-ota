import type { BoosterType, LevelConfig, MechanicTag } from './types';
import { generateLevelFromSeed } from './LevelGenerator';
import { notifyLocalSaveWrite } from '../services/persistenceService';

export const DAILY_STORAGE_KEY = 'pack_in_daily_v1';
export const DAILY_UNLOCK_PAST_COST = 50;
export const DAILY_FIRST_WIN_COINS = 75;

export interface DailyMilestone {
  daysRequired: number;
  title: string;
  medal: 'bronze' | 'silver' | 'gold';
  coins: number;
  gems: number;
  boosters: Partial<Record<BoosterType, number>>;
}

export const MONTHLY_MILESTONES: ReadonlyArray<DailyMilestone> = [
  {
    daysRequired: 3,
    title: 'Bronz Kupa',
    medal: 'bronze',
    coins: 100,
    gems: 10,
    boosters: { undo: 1 },
  },
  {
    daysRequired: 10,
    title: 'Gümüş Kupa',
    medal: 'silver',
    coins: 250,
    gems: 25,
    boosters: { hold: 1, override: 1 },
  },
  {
    daysRequired: 20,
    title: 'Altın Kupa',
    medal: 'gold',
    coins: 500,
    gems: 50,
    boosters: { undo: 2, hold: 2, override: 2, hint: 2 },
  },
];

export interface DailySaveState {
  completedDates: string[];
  unlockedPastDates: string[];
  claimedMilestones: Record<string, number[]>; // "YYYY-MM" -> [3, 10, 20]
}

const DEFAULT_DAILY_STATE: DailySaveState = {
  completedDates: [],
  unlockedPastDates: [],
  claimedMilestones: {},
};

function loadDailyState(): DailySaveState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_DAILY_STATE, completedDates: [], unlockedPastDates: [], claimedMilestones: {} };
    }
    const raw = window.localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_DAILY_STATE, completedDates: [], unlockedPastDates: [], claimedMilestones: {} };
    }
    const p = JSON.parse(raw) as Partial<DailySaveState>;
    return {
      completedDates: Array.isArray(p.completedDates) ? p.completedDates : [],
      unlockedPastDates: Array.isArray(p.unlockedPastDates) ? p.unlockedPastDates : [],
      claimedMilestones:
        p.claimedMilestones && typeof p.claimedMilestones === 'object' ? p.claimedMilestones : {},
    };
  } catch {
    return { ...DEFAULT_DAILY_STATE, completedDates: [], unlockedPastDates: [], claimedMilestones: {} };
  }
}

function saveDailyState(s: DailySaveState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(s));
    notifyLocalSaveWrite();
  } catch {
    // Ignore storage errors
  }
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortTurkishDate(dateKey: string): string {
  const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const [, mStr, dStr] = dateKey.split('-');
  const mIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return `${Number(dStr)} ${months[mIdx]}`;
}

export function getMonthLabelTurkish(year: number, monthIndex0: number): string {
  const months = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
  ];
  return `${months[monthIndex0]} ${year}`;
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 900000000;
}

const dailyLevelCache = new Map<string, LevelConfig>();

/**
 * Generates a deterministic, 100% solvable 5x5 Daily Special Vault for any `YYYY-MM-DD` date.
 */
export function generateDailyLevel(dateKey: string): LevelConfig {
  const cached = dailyLevelCache.get(dateKey);
  if (cached) return cached;

  const seed = hashDateKey(dateKey);
  const [y, m, d] = dateKey.split('-').map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay(); // 0..6

  const mechanics: MechanicTag[] = [];
  let targetCount = 0;
  let railCount = 0;
  let plateCount = 0;
  let pillarCount = 0;
  let counterCount = 0;
  let iceCount = 0;

  // Weekly rotating signature vault mix
  if (dayOfWeek === 0 || dayOfWeek === 3) {
    targetCount = 2;
    railCount = 2;
    mechanics.push('target', 'rail');
  } else if (dayOfWeek === 1 || dayOfWeek === 4) {
    plateCount = 1;
    counterCount = 1;
    mechanics.push('plate', 'counter');
  } else if (dayOfWeek === 2 || dayOfWeek === 5) {
    iceCount = 2;
    pillarCount = 1;
    mechanics.push('ice', 'pillar');
  } else {
    targetCount = 2;
    iceCount = 1;
    counterCount = 1;
    mechanics.push('target', 'ice', 'counter');
  }

  const level = generateLevelFromSeed(
    {
      gridSize: 5,
      seed,
      minRequiredSlides: 2,
      shapePool: 'withL',
      targetCount,
      railCount,
      plateCount,
      pillarCount,
      counterCount,
      iceCount,
    },
    {
      id: 900 + d,
      name: `Günlük ${formatShortTurkishDate(dateKey)}`,
      mode: 'moves',
      difficulty: 'hard',
      coinReward: DAILY_FIRST_WIN_COINS,
      moveBuffer: 4,
      mechanics,
    }
  );

  dailyLevelCache.set(dateKey, level);
  return level;
}

export class DailyStore {
  private state: DailySaveState;
  private listeners = new Set<(s: DailySaveState) => void>();

  constructor() {
    this.state = loadDailyState();
  }

  getState(): DailySaveState {
    return this.state;
  }

  subscribe(fn: (s: DailySaveState) => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private commit(next: DailySaveState): void {
    this.state = next;
    saveDailyState(next);
    for (const fn of this.listeners) fn(next);
  }

  isCompleted(dateKey: string): boolean {
    return this.state.completedDates.includes(dateKey);
  }

  isUnlockedPast(dateKey: string): boolean {
    return this.state.unlockedPastDates.includes(dateKey);
  }

  unlockPastDate(dateKey: string): void {
    if (this.state.unlockedPastDates.includes(dateKey)) return;
    this.commit({
      ...this.state,
      unlockedPastDates: [...this.state.unlockedPastDates, dateKey],
    });
  }

  markCompleted(dateKey: string): boolean {
    if (this.state.completedDates.includes(dateKey)) return false;
    this.commit({
      ...this.state,
      completedDates: [...this.state.completedDates, dateKey],
    });
    return true;
  }

  getMonthCompletedCount(monthPrefix: string): number {
    return this.state.completedDates.filter((d) => d.startsWith(monthPrefix)).length;
  }

  isMilestoneClaimed(monthPrefix: string, daysRequired: number): boolean {
    return Boolean(this.state.claimedMilestones[monthPrefix]?.includes(daysRequired));
  }

  claimMilestone(monthPrefix: string, daysRequired: number): DailyMilestone | null {
    const milestone = MONTHLY_MILESTONES.find((m) => m.daysRequired === daysRequired);
    if (!milestone) return null;
    if (this.getMonthCompletedCount(monthPrefix) < daysRequired) return null;
    if (this.isMilestoneClaimed(monthPrefix, daysRequired)) return null;

    const existing = this.state.claimedMilestones[monthPrefix] ?? [];
    this.commit({
      ...this.state,
      claimedMilestones: {
        ...this.state.claimedMilestones,
        [monthPrefix]: [...existing, daysRequired],
      },
    });
    return milestone;
  }

  reset(): void {
    this.commit({
      completedDates: [],
      unlockedPastDates: [],
      claimedMilestones: {},
    });
  }

  reloadFromStorage(): void {
    this.state = loadDailyState();
    for (const fn of this.listeners) fn(this.state);
  }
}

export const dailyStore = new DailyStore();
