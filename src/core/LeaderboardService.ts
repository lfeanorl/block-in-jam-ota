import {
  collection,
  doc,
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
import { callSubmitScore } from '../services/serverAuthorityService';
import { notifyLocalSaveWrite } from '../services/persistenceService';
import { getTranslationsForKey, t } from '../i18n';

export const PROFILE_STORAGE_KEY = 'pack_in_profile_v1';

export type LeaderboardScope = 'global' | 'country';

export interface CountryInfo {
  readonly code: string;
  readonly nameKey: string;
  readonly flag: string;
}

export const GLOBAL_COUNTRY_INFO: CountryInfo = {
  code: 'GL',
  nameKey: 'country.GL',
  flag: '🌍',
};

export const COUNTRY_LIST: ReadonlyArray<CountryInfo> = [
  GLOBAL_COUNTRY_INFO,
  { code: 'TR', nameKey: 'country.TR', flag: '🇹🇷' },
  { code: 'US', nameKey: 'country.US', flag: '🇺🇸' },
  { code: 'DE', nameKey: 'country.DE', flag: '🇩🇪' },
  { code: 'GB', nameKey: 'country.GB', flag: '🇬🇧' },
  { code: 'FR', nameKey: 'country.FR', flag: '🇫🇷' },
  { code: 'ES', nameKey: 'country.ES', flag: '🇪🇸' },
  { code: 'IT', nameKey: 'country.IT', flag: '🇮🇹' },
  { code: 'PT', nameKey: 'country.PT', flag: '🇵🇹' },
  { code: 'BR', nameKey: 'country.BR', flag: '🇧🇷' },
  { code: 'CA', nameKey: 'country.CA', flag: '🇨🇦' },
  { code: 'MX', nameKey: 'country.MX', flag: '🇲🇽' },
  { code: 'AR', nameKey: 'country.AR', flag: '🇦🇷' },
  { code: 'NL', nameKey: 'country.NL', flag: '🇳🇱' },
  { code: 'BE', nameKey: 'country.BE', flag: '🇧🇪' },
  { code: 'CH', nameKey: 'country.CH', flag: '🇨🇭' },
  { code: 'AT', nameKey: 'country.AT', flag: '🇦🇹' },
  { code: 'SE', nameKey: 'country.SE', flag: '🇸🇪' },
  { code: 'NO', nameKey: 'country.NO', flag: '🇳🇴' },
  { code: 'DK', nameKey: 'country.DK', flag: '🇩🇰' },
  { code: 'FI', nameKey: 'country.FI', flag: '🇫🇮' },
  { code: 'PL', nameKey: 'country.PL', flag: '🇵🇱' },
  { code: 'RO', nameKey: 'country.RO', flag: '🇷🇴' },
  { code: 'GR', nameKey: 'country.GR', flag: '🇬🇷' },
  { code: 'UA', nameKey: 'country.UA', flag: '🇺🇦' },
  { code: 'AZ', nameKey: 'country.AZ', flag: '🇦🇿' },
  { code: 'SA', nameKey: 'country.SA', flag: '🇸🇦' },
  { code: 'EG', nameKey: 'country.EG', flag: '🇪🇬' },
  { code: 'ZA', nameKey: 'country.ZA', flag: '🇿🇦' },
  { code: 'IN', nameKey: 'country.IN', flag: '🇮🇳' },
  { code: 'CN', nameKey: 'country.CN', flag: '🇨🇳' },
  { code: 'JP', nameKey: 'country.JP', flag: '🇯🇵' },
  { code: 'KR', nameKey: 'country.KR', flag: '🇰🇷' },
  { code: 'SG', nameKey: 'country.SG', flag: '🇸🇬' },
  { code: 'ID', nameKey: 'country.ID', flag: '🇮🇩' },
  { code: 'TH', nameKey: 'country.TH', flag: '🇹🇭' },
  { code: 'AU', nameKey: 'country.AU', flag: '🇦🇺' },
];

const LANG_TO_DEFAULT_COUNTRY: Readonly<Record<string, string>> = {
  tr: 'TR',
  de: 'DE',
  es: 'ES',
  fr: 'FR',
  pt: 'BR',
  ja: 'JP',
  ko: 'KR',
  it: 'IT',
  nl: 'NL',
  pl: 'PL',
  uk: 'UA',
  az: 'AZ',
  zh: 'CN',
  sv: 'SE',
  no: 'NO',
  da: 'DK',
  fi: 'FI',
  ro: 'RO',
  el: 'GR',
  ar: 'SA',
  th: 'TH',
  id: 'ID',
};

export interface PlayerProfile {
  nickname: string;
  countryCode: string;
  hasCustomNickname?: boolean;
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

export interface LeaderboardProfileSnapshot {
  name: string;
  country: string;
  frameId: string;
}

export const DEFAULT_NICKNAME_KEY = 'profile.defaultName';

// Basic multilingual profanity / abuse filter.
const BLOCKED_NICKNAME_PATTERNS: ReadonlyArray<RegExp> = [
  /(?:^|[^a-z])(fuck|shit|bitch|cunt|nigger|nigga|faggot|retard|whore|slut|dickhead|asshole|motherfucker)(?:[^a-z]|$)/i,
  /(?:^|[^a-z])(orospu|sikerim|siktir|yarrak|götveren|gotveren|kahpe|pezevenk|hitler|nazi)(?:[^a-z]|$)/i,
  /\b(amk|aq|piç|pic|isis)\b/i,
];

export function sanitizeNickname(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
}

export function isNicknameAllowed(raw: string): boolean {
  const clean = sanitizeNickname(raw);
  if (clean.length < 3 || clean.length > 16) return false;
  return !BLOCKED_NICKNAME_PATTERNS.some((re) => re.test(clean));
}

export function detectDefaultCountryCode(): string {
  try {
    if (typeof navigator === 'undefined') return 'GL';
    const candidates = [
      ...(Array.isArray(navigator.languages) ? navigator.languages : []),
      navigator.language ?? '',
    ].filter(Boolean);
    for (const tag of candidates) {
      const parts = tag.replace('_', '-').split('-');
      if (parts.length >= 2) {
        const region = parts[1].toUpperCase();
        if (COUNTRY_LIST.some((c) => c.code === region)) return region;
      }
      const lang = parts[0].toLowerCase();
      const mapped = LANG_TO_DEFAULT_COUNTRY[lang];
      if (mapped && COUNTRY_LIST.some((c) => c.code === mapped)) return mapped;
    }
  } catch {
    // Ignore navigator issues
  }
  return 'GL';
}

export function getCountryInfo(code: string): CountryInfo {
  const normalized = (code ?? '').trim().toUpperCase();
  return COUNTRY_LIST.find((c) => c.code === normalized) ?? GLOBAL_COUNTRY_INFO;
}

export function isPlaceholderNickname(nickname: string): boolean {
  const trimmed = sanitizeNickname(nickname);
  if (!trimmed) return true;
  if (trimmed === DEFAULT_NICKNAME_KEY) return true;
  const lower = trimmed.toLowerCase();
  return getTranslationsForKey(DEFAULT_NICKNAME_KEY).some((val) => val.toLowerCase() === lower);
}

function createDefaultProfile(): PlayerProfile {
  return {
    nickname: '',
    countryCode: detectDefaultCountryCode(),
    hasCustomNickname: false,
  };
}

export function loadPlayerProfile(): PlayerProfile {
  const fallback = createDefaultProfile();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<PlayerProfile>;
    const normalizedCountry =
      typeof p.countryCode === 'string' ? p.countryCode.trim().toUpperCase() : '';
    const nickname = typeof p.nickname === 'string' ? sanitizeNickname(p.nickname) : '';
    return {
      nickname,
      countryCode: COUNTRY_LIST.some((c) => c.code === normalizedCountry)
        ? normalizedCountry
        : fallback.countryCode,
      ...(typeof p.hasCustomNickname === 'boolean'
        ? { hasCustomNickname: p.hasCustomNickname }
        : {}),
    };
  } catch {
    return fallback;
  }
}

export function savePlayerProfile(profile: PlayerProfile): PlayerProfile {
  const sanitized = sanitizeNickname(profile.nickname);
  const normalizedCountry = (profile.countryCode ?? '').trim().toUpperCase();
  const hasCustomNickname = !isPlaceholderNickname(sanitized) && sanitized.length >= 3;
  const clean: PlayerProfile = {
    nickname: sanitized,
    countryCode: COUNTRY_LIST.some((c) => c.code === normalizedCountry)
      ? normalizedCountry
      : detectDefaultCountryCode(),
    hasCustomNickname,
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
  const clean = sanitizeNickname(profile.nickname);
  if (profile.hasCustomNickname === true && clean.length >= 3) {
    return false;
  }
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return true;
  } catch {
    return false;
  }
  if (clean.length < 3) return true;
  return isPlaceholderNickname(clean);
}

/**
 * Pure score reconciliation helper used before writing to Firestore.
 * Never downgrades a higher server score on cold start or stale client state.
 */
export function resolveSyncedLeaderboardScore(
  localScore: number,
  serverScore: number | null,
  localProfile: LeaderboardProfileSnapshot,
  serverProfile: LeaderboardProfileSnapshot | null,
  allowZeroScore = false
): { shouldWrite: boolean; finalScore: number } {
  const cleanLocal = Number.isFinite(localScore)
    ? Math.min(10000000, Math.floor(Math.max(0, localScore)))
    : 0;
  const cleanServer =
    serverScore !== null && Number.isFinite(serverScore)
      ? Math.min(10000000, Math.floor(Math.max(0, serverScore)))
      : null;

  const finalScore = cleanServer !== null ? Math.max(cleanServer, cleanLocal) : cleanLocal;
  if (finalScore <= 0 && !allowZeroScore) {
    return { shouldWrite: false, finalScore: 0 };
  }

  if (serverProfile === null) {
    return { shouldWrite: true, finalScore };
  }

  const profileChanged =
    serverProfile.name !== localProfile.name ||
    serverProfile.country !== localProfile.country ||
    serverProfile.frameId !== localProfile.frameId;

  const scoreImproved = cleanLocal > (cleanServer ?? 0);
  if (!scoreImproved && !profileChanged) {
    return { shouldWrite: false, finalScore };
  }
  return { shouldWrite: true, finalScore };
}

/**
 * Updates a cached Top 100 list in place or promotes a qualifying new record into it.
 */
export function patchCachedTop100(
  entries: ReadonlyArray<LeaderboardEntry>,
  updated: LeaderboardEntry,
  maxEntries = 100
): { entries: LeaderboardEntry[]; promoted: boolean } {
  const list = entries.map((e) => ({ ...e }));
  const existingIdx = updated.uid ? list.findIndex((e) => e.uid === updated.uid) : -1;
  let promoted = false;

  if (existingIdx >= 0) {
    list[existingIdx] = { ...list[existingIdx], ...updated };
    promoted = true;
  } else if (updated.score > 0) {
    const cutoff = list.length >= maxEntries ? list[list.length - 1].score : -1;
    if (list.length < maxEntries || updated.score > cutoff) {
      list.push({ ...updated });
      promoted = true;
    }
  }

  if (!promoted) {
    return { entries: list, promoted: false };
  }

  list.sort((a, b) => b.score - a.score);
  const sliced = list.slice(0, maxEntries);
  sliced.forEach((e, i) => {
    e.rank = i + 1;
  });
  return { entries: sliced, promoted: true };
}

const LEADERBOARD_TTL_MS = 3 * 60 * 1000; // 3-minute in-memory TTL cache
interface CachedLeaderboard {
  entries: LeaderboardEntry[];
  fetchedAtMs: number;
}
const leaderboardCache = new Map<string, CachedLeaderboard>();
const leaderboardInFlight = new Map<string, Promise<LeaderboardEntry[]>>();
let lastSyncedRecord: { uid: string; score: number; name: string; country: string; frameId: string } | null = null;

/**
 * Persists the current player's profile & real Endless high score to Firestore.
 * On cold start (`lastSyncedRecord === null`), reads the server document once so
 * a higher server score is never overwritten by a stale local value.
 */
export async function syncPlayerLeaderboard(
  profile: PlayerProfile,
  activeFrameId: ProfileFrameId,
  score: number,
  allowZeroScore = false
): Promise<void> {
  const cleanScore = Number.isFinite(score)
    ? Math.min(10000000, Math.floor(Math.max(0, score)))
    : 0;
  if (cleanScore <= 0 && !allowZeroScore) return;
  const db = getFirebaseDb();
  if (!db) return;
  const user = await ensureAnonymousAuth();
  if (!user) return;
  const name = isPlaceholderNickname(profile.nickname)
    ? t(DEFAULT_NICKNAME_KEY)
    : sanitizeNickname(profile.nickname);
  const country = getCountryInfo(profile.countryCode);
  const localProfile: LeaderboardProfileSnapshot = {
    name,
    country: country.code,
    frameId: activeFrameId,
  };

  const ref = doc(db, 'leaderboard', user.uid);
  let serverScore: number | null = null;
  let serverProfile: LeaderboardProfileSnapshot | null = null;

  if (lastSyncedRecord && lastSyncedRecord.uid === user.uid) {
    serverScore = lastSyncedRecord.score;
    serverProfile = {
      name: lastSyncedRecord.name,
      country: lastSyncedRecord.country,
      frameId: lastSyncedRecord.frameId,
    };
  } else {
    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        const d = existing.data();
        const srvScore = Math.floor(Number(d.score ?? 0));
        serverScore = Number.isFinite(srvScore) ? Math.max(0, srvScore) : 0;
        serverProfile = {
          name: String(d.name ?? ''),
          country: String(d.country ?? 'GL').toUpperCase(),
          frameId: String(d.frameId ?? 'default-frame'),
        };
        lastSyncedRecord = {
          uid: user.uid,
          score: serverScore,
          ...serverProfile,
        };
      }
    } catch {
      // Offline fallback: cannot safely overwrite server score without reading first
      return;
    }
  }

  const decision = resolveSyncedLeaderboardScore(
    cleanScore,
    serverScore,
    localProfile,
    serverProfile,
    allowZeroScore
  );
  if (!decision.shouldWrite) return;

  try {
    let wroteScore = false;
    if (decision.finalScore > 0) {
      const serverRes = await callSubmitScore({
        score: decision.finalScore,
        name,
        country: country.code,
        frameId: activeFrameId,
      });
      if (serverRes.ok) {
        wroteScore = true;
      } else if (serverRes.reason !== 'not_deployed') {
        return;
      }
    }

    if (!wroteScore) {
      // Tighten-rule safe profile-only write: never push an unverified non-zero score on create.
      const createScore = serverScore !== null ? serverScore : 0;
      await setDoc(ref, {
        uid: user.uid,
        name,
        country: country.code,
        score: createScore,
        frameId: activeFrameId,
        updatedAt: serverTimestamp(),
      });
    }
    lastSyncedRecord = { uid: user.uid, score: decision.finalScore, ...localProfile };

    const updatedEntry: LeaderboardEntry = {
      uid: user.uid,
      rank: 0,
      nickname: name,
      countryCode: country.code,
      countryFlag: country.flag,
      frameId: activeFrameId,
      score: decision.finalScore,
      isCurrentPlayer: true,
    };

    for (const [cacheKey, cached] of leaderboardCache.entries()) {
      const applies = cacheKey === 'global:ALL' || cacheKey === `country:${country.code}`;
      if (!applies) continue;
      const patched = patchCachedTop100(cached.entries, updatedEntry, 100);
      if (patched.promoted) {
        cached.entries = patched.entries;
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
  const cleanScore = Number.isFinite(playerScore) ? Math.max(0, Math.floor(playerScore)) : 0;
  const cacheKey = `${scope}:${scope === 'country' ? country.code : 'ALL'}`;
  const displayNickname = isPlaceholderNickname(profile.nickname)
    ? t(DEFAULT_NICKNAME_KEY)
    : sanitizeNickname(profile.nickname);
  const basePlayer: LeaderboardEntry = {
    rank: 0,
    nickname: displayNickname,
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
    const cacheWarm = Boolean(cached && Date.now() - cached.fetchedAtMs < LEADERBOARD_TTL_MS);
    let entries: LeaderboardEntry[];
    let cacheEntry = cached;

    if (cacheWarm && cached) {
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
              const cInfo = getCountryInfo(String(data.country ?? 'GL'));
              return {
                uid: d.id,
                rank: idx + 1,
                nickname: sanitizeNickname(String(data.name ?? '')) || t(DEFAULT_NICKNAME_KEY),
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
      cacheEntry = {
        entries,
        fetchedAtMs: Date.now(),
      };
      leaderboardCache.set(cacheKey, cacheEntry);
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

    // Firestore rules strictly cap non-admin `leaderboard` list queries to `limit <= 100`.
    // Players outside the fetched Top 100 always receive `rank = 0` and display "100+"
    // alongside `pointsToTop100` (no unbounded count query).
    const rank = 0;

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
