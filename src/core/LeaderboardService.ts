import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import type { ProfileFrameId } from './CosmeticRegistry';
import { ensureAnonymousAuth, getFirebaseDb } from '../services/firebaseService';
import { notifyLocalSaveWrite } from '../services/persistenceService';

export const PROFILE_STORAGE_KEY = 'pack_in_profile_v1';

export type LeaderboardScope = 'global' | 'country';

export interface CountryInfo {
  readonly code: string;
  readonly name: string;
  readonly flag: string;
}

export const COUNTRY_LIST: ReadonlyArray<CountryInfo> = [
  { code: 'TR', name: 'Türkiye', flag: '🇹🇷' },
  { code: 'US', name: 'ABD', flag: '🇺🇸' },
  { code: 'DE', name: 'Almanya', flag: '🇩🇪' },
  { code: 'GB', name: 'Birleşik Krallık', flag: '🇬🇧' },
  { code: 'FR', name: 'Fransa', flag: '🇫🇷' },
  { code: 'JP', name: 'Japonya', flag: '🇯🇵' },
  { code: 'KR', name: 'Güney Kore', flag: '🇰🇷' },
  { code: 'BR', name: 'Brezilya', flag: '🇧🇷' },
  { code: 'CA', name: 'Kanada', flag: '🇨🇦' },
  { code: 'NL', name: 'Hollanda', flag: '🇳🇱' },
  { code: 'IT', name: 'İtalya', flag: '🇮🇹' },
  { code: 'ES', name: 'İspanya', flag: '🇪🇸' },
];

export interface PlayerProfile {
  nickname: string;
  countryCode: string;
}

export interface LeaderboardEntry {
  uid?: string;
  rank: number;
  nickname: string;
  countryCode: string;
  countryFlag: string;
  frameId: ProfileFrameId;
  score: number;
  isCurrentPlayer?: boolean;
}

export interface LeaderboardResult {
  scope: LeaderboardScope;
  country: CountryInfo;
  entries: LeaderboardEntry[]; // Real Top 100 from Firestore (zero bots)
  playerEntry: LeaderboardEntry;
  isInTop100: boolean;
  pointsToTop100: number;
  error?: boolean;
}

const DEFAULT_PROFILE: PlayerProfile = {
  nickname: 'Feanor Oyuncusu',
  countryCode: 'TR',
};

export function getCountryInfo(code: string): CountryInfo {
  return COUNTRY_LIST.find((c) => c.code === code) ?? COUNTRY_LIST[0];
}

export function loadPlayerProfile(): PlayerProfile {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_PROFILE };
    }
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const p = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      nickname:
        typeof p.nickname === 'string' && p.nickname.trim().length > 0
          ? p.nickname.trim().slice(0, 16)
          : DEFAULT_PROFILE.nickname,
      countryCode:
        typeof p.countryCode === 'string' && COUNTRY_LIST.some((c) => c.code === p.countryCode)
          ? p.countryCode
          : DEFAULT_PROFILE.countryCode,
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function savePlayerProfile(profile: PlayerProfile): PlayerProfile {
  const clean: PlayerProfile = {
    nickname: profile.nickname.trim().slice(0, 16) || DEFAULT_PROFILE.nickname,
    countryCode: COUNTRY_LIST.some((c) => c.code === profile.countryCode)
      ? profile.countryCode
      : 'TR',
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(clean));
      notifyLocalSaveWrite();
    }
  } catch {
    // Ignore storage errors
  }
  return clean;
}

export function needsNicknameSetup(profile: PlayerProfile): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return true;
  } catch {
    return false;
  }
  const nick = profile.nickname.trim();
  if (nick.length < 3) return true;
  const lower = nick.toLowerCase();
  return lower === 'feanor oyuncusu' || lower === 'player';
}

const LEADERBOARD_TTL_MS = 3 * 60 * 1000; // 3-minute in-memory TTL cache
interface CachedLeaderboard {
  entries: LeaderboardEntry[];
  fetchedAtMs: number;
  pointsToTop100Base: number;
}
const leaderboardCache = new Map<string, CachedLeaderboard>();
const leaderboardInFlight = new Map<string, Promise<LeaderboardEntry[]>>();
let lastSyncedRecord: { uid: string; score: number; name: string; country: string; frameId: string } | null = null;

/**
 * Persists the current player's profile & real Endless high score to Firestore.
 * Writes ONLY when the score strictly beats the last synced high score (or when
 * `allowZeroScore` registers/updates a profile whose fields changed).
 */
export async function syncPlayerLeaderboard(
  profile: PlayerProfile,
  activeFrameId: ProfileFrameId,
  score: number,
  allowZeroScore = false
): Promise<void> {
  let cleanScore = Math.min(10000000, Math.floor(Math.max(0, score)));
  if (cleanScore <= 0 && !allowZeroScore) return;
  const db = getFirebaseDb();
  if (!db) return;
  const user = await ensureAnonymousAuth();
  if (!user) return;
  const name = profile.nickname.trim().slice(0, 16) || 'Player';
  const country = getCountryInfo(profile.countryCode);

  if (lastSyncedRecord && lastSyncedRecord.uid === user.uid) {
    const profileChanged =
      lastSyncedRecord.name !== name ||
      lastSyncedRecord.country !== country.code ||
      lastSyncedRecord.frameId !== activeFrameId;
    if (!allowZeroScore && cleanScore <= lastSyncedRecord.score) return;
    if (allowZeroScore && cleanScore <= lastSyncedRecord.score && !profileChanged) return;
    if (cleanScore < lastSyncedRecord.score) cleanScore = lastSyncedRecord.score;
  }

  const ref = doc(db, 'leaderboard', user.uid);
  if (allowZeroScore && cleanScore === 0) {
    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        const srvScore = Math.floor(Number(existing.data().score ?? 0));
        if (srvScore > cleanScore) cleanScore = srvScore;
      }
    } catch {
      // Proceed with cleanScore
    }
  }
  try {
    await setDoc(ref, {
      uid: user.uid,
      name,
      country: country.code,
      score: cleanScore,
      frameId: activeFrameId,
      updatedAt: serverTimestamp(),
    });
    lastSyncedRecord = { uid: user.uid, score: cleanScore, name, country: country.code, frameId: activeFrameId };
    // Patch cached Top 100 lists in place instead of invalidating and re-reading 100 docs
    for (const cached of leaderboardCache.values()) {
      const idx = cached.entries.findIndex((e) => e.uid === user.uid);
      if (idx >= 0) {
        cached.entries[idx] = {
          ...cached.entries[idx],
          nickname: name,
          countryCode: country.code,
          countryFlag: country.flag,
          frameId: activeFrameId,
          score: cleanScore,
        };
        cached.entries.sort((a, b) => b.score - a.score);
        cached.entries.forEach((e, i) => { e.rank = i + 1; });
      }
    }
  } catch {
    // Silent fallback when offline
  }
}

/**
 * Fetches 100% real player rankings from Firestore (zero bots/fake scores).
 * Uses strict `limit(100)` + 3-minute in-memory TTL cache to protect Spark read quota.
 */
export async function fetchLeaderboard(
  scope: LeaderboardScope,
  profile: PlayerProfile,
  activeFrameId: ProfileFrameId,
  playerScore: number
): Promise<LeaderboardResult> {
  const country = getCountryInfo(profile.countryCode);
  const cleanScore = Math.max(0, Math.floor(playerScore));
  const cacheKey = `${scope}:${scope === 'country' ? country.code : 'ALL'}`;
  const basePlayer: LeaderboardEntry = {
    rank: 0,
    nickname: profile.nickname,
    countryCode: country.code,
    countryFlag: country.flag,
    frameId: activeFrameId,
    score: cleanScore,
    isCurrentPlayer: true,
  };

  const db = getFirebaseDb();
  if (!db) {
    return {
      scope,
      country,
      entries: [],
      playerEntry: basePlayer,
      isInTop100: false,
      pointsToTop100: 0,
      error: true,
    };
  }

  try {
    const user = await ensureAnonymousAuth();
    const uid = user?.uid ?? null;
    const cached = leaderboardCache.get(cacheKey);
    let entries: LeaderboardEntry[];

    if (cached && Date.now() - cached.fetchedAtMs < LEADERBOARD_TTL_MS) {
      entries = cached.entries.map((e) => ({ ...e, isCurrentPlayer: Boolean(uid && e.uid === uid) }));
    } else {
      let pending = leaderboardInFlight.get(cacheKey);
      if (!pending) {
        const colRef = collection(db, 'leaderboard');
        const q =
          scope === 'country'
            ? query(colRef, where('country', '==', country.code), orderBy('score', 'desc'), limit(100))
            : query(colRef, orderBy('score', 'desc'), limit(100));
        pending = getDocs(q)
          .then((snap) =>
            snap.docs.map((d, idx) => {
              const data = d.data();
              const cInfo = getCountryInfo(String(data.country ?? 'TR'));
              return {
                uid: d.id,
                rank: idx + 1,
                nickname: String(data.name ?? 'Player').slice(0, 16),
                countryCode: cInfo.code,
                countryFlag: cInfo.flag,
                frameId: (typeof data.frameId === 'string' ? data.frameId : 'default-frame') as ProfileFrameId,
                score: Math.max(0, Math.floor(Number(data.score ?? 0))),
                isCurrentPlayer: Boolean(uid && d.id === uid),
              };
            })
          )
          .finally(() => {
            leaderboardInFlight.delete(cacheKey);
          });
        leaderboardInFlight.set(cacheKey, pending);
      }
      entries = await pending;
      leaderboardCache.set(cacheKey, {
        entries,
        fetchedAtMs: Date.now(),
        pointsToTop100Base: entries.length >= 100 ? entries[99].score : 0,
      });
    }

    const found = entries.find((e) => e.isCurrentPlayer);
    if (found) {
      if (uid && (!lastSyncedRecord || found.score > lastSyncedRecord.score)) {
        lastSyncedRecord = {
          uid,
          score: found.score,
          name: found.nickname,
          country: found.countryCode,
          frameId: found.frameId,
        };
      }
      return {
        scope,
        country,
        entries,
        playerEntry: found,
        isInTop100: true,
        pointsToTop100: 0,
      };
    }

    let rank = 0;
    if (cleanScore > 0 && !(cached && Date.now() - cached.fetchedAtMs < LEADERBOARD_TTL_MS)) {
      const colRef = collection(db, 'leaderboard');
      const countQuery =
        scope === 'country'
          ? query(colRef, where('country', '==', country.code), where('score', '>', cleanScore))
          : query(colRef, where('score', '>', cleanScore));
      const countSnap = await getCountFromServer(countQuery);
      rank = countSnap.data().count + 1;
    }

    const pointsToTop100 =
      entries.length >= 100 ? Math.max(1, entries[99].score - cleanScore) : 0;

    return {
      scope,
      country,
      entries,
      playerEntry: { ...basePlayer, uid: uid ?? undefined, rank },
      isInTop100: false,
      pointsToTop100,
    };
  } catch {
    return {
      scope,
      country,
      entries: [],
      playerEntry: basePlayer,
      isInTop100: false,
      pointsToTop100: 0,
      error: true,
    };
  }
}
