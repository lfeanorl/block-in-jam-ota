import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import type { ProfileFrameId } from '../CosmeticRegistry';
import {
  DEFAULT_NICKNAME_KEY,
  getCountryInfo,
  isPlaceholderNickname,
  sanitizeNickname,
  type PlayerProfile,
} from '../LeaderboardService';
import { ensureAnonymousAuth, getFirebaseDb } from '../../services/firebaseService';
import { t } from '../../i18n';

export const LEAGUE_STORAGE_KEY = 'block_in_jam_league_v1';
export const LEAGUE_GROUP_SIZE = 30;
export const LEAGUE_PROMOTE_COUNT = 10;
export const LEAGUE_DEMOTE_COUNT = 5;
const LEAGUE_CACHE_TTL_MS = 3 * 60 * 1000;

export type LeagueTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
export type LeagueZone = 'promote' | 'stay' | 'demote';

export const LEAGUE_TIER_ORDER: ReadonlyArray<LeagueTier> = [
  'bronze',
  'silver',
  'gold',
  'platinum',
  'diamond',
];

export interface PendingLeagueReward {
  weekKey: string;
  tier: LeagueTier;
  rank: number;
  coins: number;
  gems: number;
  nextTier: LeagueTier;
}

export interface LocalLeagueState {
  tier: LeagueTier;
  weekKey: string;
  weeklyScore: number;
  groupId: string;
  lastKnownRank: number;
  pendingReward: PendingLeagueReward | null;
}

export interface LeagueMemberEntry {
  uid: string;
  rank: number;
  name: string;
  countryCode: string;
  countryFlag: string;
  frameId: ProfileFrameId;
  score: number;
  zone: LeagueZone;
  isCurrentPlayer: boolean;
}

export interface WeeklyLeagueResult {
  weekKey: string;
  tier: LeagueTier;
  entries: LeagueMemberEntry[];
  playerEntry: LeagueMemberEntry;
  pendingReward: PendingLeagueReward | null;
  secondsLeft: number;
  offline: boolean;
}

/**
 * Computes deterministic ISO-8601 UTC week key (`YYYY-Www`).
 */
export function getIsoWeekKey(date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = tmp.getUTCDay() || 7; // Mon=1..Sun=7
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Seconds remaining until next Monday 00:00:00 UTC.
 */
export function getSecondsUntilNextMondayUtc(date = new Date()): number {
  const day = date.getUTCDay(); // Sun=0, Mon=1..Sat=6
  const daysToMonday = day === 0 ? 1 : 8 - day;
  const nextMonday = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + daysToMonday,
    0,
    0,
    0,
    0
  );
  return Math.max(0, Math.floor((nextMonday - date.getTime()) / 1000));
}

export function evaluateLeagueZone(
  rank: number,
  totalMembers: number,
  tier: LeagueTier
): LeagueZone {
  if (rank >= 1 && rank <= LEAGUE_PROMOTE_COUNT) {
    return tier === 'diamond' ? 'stay' : 'promote';
  }
  if (tier !== 'bronze' && totalMembers >= 15 && rank > totalMembers - LEAGUE_DEMOTE_COUNT) {
    return 'demote';
  }
  return 'stay';
}

export function computeWeekEndReward(
  tier: LeagueTier,
  rank: number
): { coins: number; gems: number; nextTier: LeagueTier } {
  const tierIdx = Math.max(0, LEAGUE_TIER_ORDER.indexOf(tier));
  const baseCoins = 50 + tierIdx * 40;
  const baseGems = 2 + tierIdx * 3;
  const topBonus = rank === 1 ? 3 : rank <= 3 ? 2 : rank <= 10 ? 1.5 : 1;
  const coins = Math.round(baseCoins * topBonus);
  const gems = Math.round(baseGems * (rank <= 3 ? 2 : rank <= 10 ? 1.5 : 1));
  const nextIdx =
    rank >= 1 && rank <= LEAGUE_PROMOTE_COUNT
      ? Math.min(LEAGUE_TIER_ORDER.length - 1, tierIdx + 1)
      : tierIdx;
  return { coins, gems, nextTier: LEAGUE_TIER_ORDER[nextIdx] };
}

function loadLeagueState(): LocalLeagueState {
  const weekKey = getIsoWeekKey();
  const fallback: LocalLeagueState = {
    tier: 'bronze',
    weekKey,
    weeklyScore: 0,
    groupId: 'g1',
    lastKnownRank: 0,
    pendingReward: null,
  };
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(LEAGUE_STORAGE_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<LocalLeagueState>;
    const tier = LEAGUE_TIER_ORDER.includes(p.tier as LeagueTier) ? (p.tier as LeagueTier) : 'bronze';
    const state: LocalLeagueState = {
      tier,
      weekKey: typeof p.weekKey === 'string' && p.weekKey ? p.weekKey : weekKey,
      weeklyScore: Math.max(0, Math.floor(Number(p.weeklyScore ?? 0) || 0)),
      groupId: typeof p.groupId === 'string' && p.groupId ? p.groupId : 'g1',
      lastKnownRank: Math.max(0, Math.floor(Number(p.lastKnownRank ?? 0) || 0)),
      pendingReward: p.pendingReward ?? null,
    };

    if (state.weekKey !== weekKey) {
      if (state.weeklyScore > 0 && !state.pendingReward) {
        const reward = computeWeekEndReward(state.tier, state.lastKnownRank || 15);
        state.pendingReward = {
          weekKey: state.weekKey,
          tier: state.tier,
          rank: state.lastKnownRank || 15,
          coins: reward.coins,
          gems: reward.gems,
          nextTier: reward.nextTier,
        };
        state.tier = reward.nextTier;
      }
      state.weekKey = weekKey;
      state.weeklyScore = 0;
      state.lastKnownRank = 0;
      saveLeagueState(state);
    }
    return state;
  } catch {
    return fallback;
  }
}

function saveLeagueState(state: LocalLeagueState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LEAGUE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage issues
  }
}

let cachedLeague: { key: string; fetchedAtMs: number; entries: LeagueMemberEntry[] } | null = null;

export function claimWeeklyLeagueReward(): PendingLeagueReward | null {
  const state = loadLeagueState();
  if (!state.pendingReward) return null;
  const reward = state.pendingReward;
  state.pendingReward = null;
  saveLeagueState(state);
  return reward;
}

export async function recordWeeklyLeaguePoints(
  delta: number,
  profile: PlayerProfile,
  frameId: ProfileFrameId
): Promise<void> {
  const add = Number.isFinite(delta) ? Math.floor(delta) : 0;
  if (add <= 0) return;
  const state = loadLeagueState();
  state.weeklyScore = Math.min(10_000_000, state.weeklyScore + add);
  saveLeagueState(state);

  const db = getFirebaseDb();
  if (!db) return;
  const user = await ensureAnonymousAuth();
  if (!user) return;
  const groupKey = `${state.weekKey}_${state.tier}_${state.groupId}`;
  const name = isPlaceholderNickname(profile.nickname)
    ? t(DEFAULT_NICKNAME_KEY)
    : sanitizeNickname(profile.nickname);
  const country = getCountryInfo(profile.countryCode);

  try {
    await setDoc(doc(db, 'weeklyLeagues', groupKey, 'members', user.uid), {
      uid: user.uid,
      name,
      country: country.code,
      frameId,
      score: state.weeklyScore,
      updatedAt: serverTimestamp(),
    });
    cachedLeague = null;
  } catch {
    // Offline fallback: local weeklyScore remains persisted
  }
}

export async function fetchWeeklyLeague(
  profile: PlayerProfile,
  frameId: ProfileFrameId
): Promise<WeeklyLeagueResult> {
  const state = loadLeagueState();
  const groupKey = `${state.weekKey}_${state.tier}_${state.groupId}`;
  const secondsLeft = getSecondsUntilNextMondayUtc();
  const country = getCountryInfo(profile.countryCode);
  const displayName = isPlaceholderNickname(profile.nickname)
    ? t(DEFAULT_NICKNAME_KEY)
    : sanitizeNickname(profile.nickname);
  const fallbackMe: LeagueMemberEntry = {
    uid: 'me',
    rank: 1,
    name: displayName,
    countryCode: country.code,
    countryFlag: country.flag,
    frameId,
    score: state.weeklyScore,
    zone: 'stay',
    isCurrentPlayer: true,
  };

  const db = getFirebaseDb();
  if (!db) {
    return {
      weekKey: state.weekKey,
      tier: state.tier,
      entries: [fallbackMe],
      playerEntry: fallbackMe,
      pendingReward: state.pendingReward,
      secondsLeft,
      offline: true,
    };
  }

  try {
    const user = await ensureAnonymousAuth();
    const uid = user?.uid ?? null;
    let rawEntries: LeagueMemberEntry[];

    if (cachedLeague && cachedLeague.key === groupKey && Date.now() - cachedLeague.fetchedAtMs < LEAGUE_CACHE_TTL_MS) {
      rawEntries = cachedLeague.entries.map((e) => ({ ...e, isCurrentPlayer: Boolean(uid && e.uid === uid) }));
    } else {
      const q = query(
        collection(db, 'weeklyLeagues', groupKey, 'members'),
        orderBy('score', 'desc'),
        limit(LEAGUE_GROUP_SIZE)
      );
      const snap = await getDocs(q);
      rawEntries = snap.docs.map((d, idx) => {
        const data = d.data();
        const cInfo = getCountryInfo(String(data.country ?? 'GL'));
        const rank = idx + 1;
        return {
          uid: d.id,
          rank,
          name: sanitizeNickname(String(data.name ?? '')) || t(DEFAULT_NICKNAME_KEY),
          countryCode: cInfo.code,
          countryFlag: cInfo.flag,
          frameId: (typeof data.frameId === 'string' ? data.frameId : 'default-frame') as ProfileFrameId,
          score: Math.max(0, Math.floor(Number(data.score ?? 0))),
          zone: evaluateLeagueZone(rank, snap.size, state.tier),
          isCurrentPlayer: Boolean(uid && d.id === uid),
        };
      });
      cachedLeague = { key: groupKey, fetchedAtMs: Date.now(), entries: rawEntries };
    }

    const found = rawEntries.find((e) => e.isCurrentPlayer);
    const playerEntry = found ?? { ...fallbackMe, uid: uid ?? 'me', rank: rawEntries.length + 1 };
    if (found) {
      state.lastKnownRank = found.rank;
      saveLeagueState(state);
    }

    return {
      weekKey: state.weekKey,
      tier: state.tier,
      entries: rawEntries.length > 0 ? rawEntries : [playerEntry],
      playerEntry,
      pendingReward: state.pendingReward,
      secondsLeft,
      offline: false,
    };
  } catch {
    return {
      weekKey: state.weekKey,
      tier: state.tier,
      entries: [fallbackMe],
      playerEntry: fallbackMe,
      pendingReward: state.pendingReward,
      secondsLeft,
      offline: true,
    };
  }
}
