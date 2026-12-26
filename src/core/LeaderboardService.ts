import type { ProfileFrameId } from './CosmeticRegistry';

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
  entries: LeaderboardEntry[]; // Top 100
  playerEntry: LeaderboardEntry; // Current player's real or estimated position
  isInTop100: boolean;
  pointsToTop100: number;
}

const DEFAULT_PROFILE: PlayerProfile = {
  nickname: 'Feanor Oyuncusu',
  countryCode: 'TR',
};

const TR_NAMES = [
  'Kaan', 'Ece', 'Mert', 'Zeynep', 'Kerem', 'Deniz', 'Emre', 'Selin',
  'Arda', 'Buse', 'Baran', 'Irem', 'Tuna', 'Melis', 'Cem', 'Sude',
  'Okan', 'Duru', 'Berk', 'Asli', 'Yigit', 'Ceyda', 'Furkan', 'Nisa',
  'Sinan', 'Ela', 'Umut', 'Defne', 'Alper', 'Hira', 'Burak', 'Lina',
];

const GLOBAL_PREFIXES = [
  'Nova', 'Kairo', 'Hexa', 'Vex', 'Sora', 'Miko', 'Lucas', 'Chloe',
  'Kenji', 'Hana', 'Nico', 'Elena', 'Max', 'Aria', 'Leo', 'Mina',
  'Pulse', 'Volt', 'Prism', 'Echo', 'Apex', 'Zero', 'Pixel', 'Zen',
];

const SUFFIXES = ['99', 'TR', 'Pro', 'X', 'Master', 'Dev', 'Play', '42', '07', 'GG', 'Up', 'K'];
const FRAMES_POOL: ReadonlyArray<ProfileFrameId> = [
  'default-frame',
  'bronze-steel',
  'ice-crystal',
  'neon-flame',
  'matrix-ring',
  'golden-crown',
];

function seededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
    }
  } catch {
    // Ignore storage errors
  }
  return clean;
}

function buildSeededTop100(
  scope: LeaderboardScope,
  countryCode: string
): Omit<LeaderboardEntry, 'rank'>[] {
  const seed =
    scope === 'global'
      ? 20261226
      : 770000 + countryCode.split('').reduce((s, ch) => s * 31 + ch.charCodeAt(0), 0);
  const rng = seededRand(seed);
  const minScore = scope === 'global' ? 1800 : 1100;
  const maxScore = scope === 'global' ? 28500 : 19400;

  const list: Omit<LeaderboardEntry, 'rank'>[] = [];
  for (let i = 0; i < 100; i++) {
    // Smooth exponential curve from #1 down to #100
    const t = i / 99;
    const curved = Math.pow(1 - t, 1.85);
    const jitter = Math.floor((rng() - 0.5) * (scope === 'global' ? 180 : 120));
    const score = Math.max(minScore, Math.round(minScore + (maxScore - minScore) * curved + jitter));

    const cInfo =
      scope === 'country'
        ? getCountryInfo(countryCode)
        : COUNTRY_LIST[Math.floor(rng() * COUNTRY_LIST.length)];

    const baseName =
      cInfo.code === 'TR'
        ? TR_NAMES[i % TR_NAMES.length]
        : GLOBAL_PREFIXES[i % GLOBAL_PREFIXES.length];
    const suf = i % 3 === 0 ? '' : SUFFIXES[Math.floor(rng() * SUFFIXES.length)];
    const nickname = `${baseName}${suf}`.slice(0, 16);

    const frameId =
      i < 3
        ? 'golden-crown'
        : i < 12
          ? FRAMES_POOL[3 + Math.floor(rng() * 3)]
          : FRAMES_POOL[Math.floor(rng() * 4)];

    list.push({
      nickname,
      countryCode: cInfo.code,
      countryFlag: cInfo.flag,
      frameId,
      score,
    });
  }

  return list.sort((a, b) => b.score - a.score);
}

/**
 * Estimates a realistic global or country rank when the player is below Top 100.
 */
function estimateRankOutsideTop100(
  score: number,
  thresholdScore: number,
  scope: LeaderboardScope
): number {
  const safeScore = Math.max(0, score);
  const ratio = Math.min(0.999, safeScore / Math.max(1, thresholdScore));
  if (scope === 'global') {
    return Math.max(101, Math.round(101 + (1 - ratio) * (1 - ratio) * 18400));
  }
  return Math.max(101, Math.round(101 + (1 - ratio) * (1 - ratio) * 1950));
}

/**
 * Async Leaderboard service interface — ready to swap in Firebase / Google Play Games later.
 */
export async function fetchLeaderboard(
  scope: LeaderboardScope,
  profile: PlayerProfile,
  activeFrameId: ProfileFrameId,
  playerScore: number
): Promise<LeaderboardResult> {
  const country = getCountryInfo(profile.countryCode);
  const seeded = buildSeededTop100(scope, country.code);
  const threshold100 = seeded[seeded.length - 1].score;
  const cleanScore = Math.max(0, Math.floor(playerScore));

  const playerRaw: Omit<LeaderboardEntry, 'rank'> = {
    nickname: profile.nickname,
    countryCode: country.code,
    countryFlag: country.flag,
    frameId: activeFrameId,
    score: cleanScore,
    isCurrentPlayer: true,
  };

  if (cleanScore >= threshold100) {
    const merged = [...seeded, playerRaw].sort((a, b) => b.score - a.score).slice(0, 100);
    const entries: LeaderboardEntry[] = merged.map((e, i) => ({ ...e, rank: i + 1 }));
    const playerEntry = entries.find((e) => e.isCurrentPlayer) ?? {
      ...playerRaw,
      rank: 100,
    };
    return {
      scope,
      country,
      entries,
      playerEntry,
      isInTop100: true,
      pointsToTop100: 0,
    };
  }

  const entries: LeaderboardEntry[] = seeded.map((e, i) => ({ ...e, rank: i + 1 }));
  const estimatedRank = estimateRankOutsideTop100(cleanScore, threshold100, scope);
  return {
    scope,
    country,
    entries,
    playerEntry: {
      ...playerRaw,
      rank: estimatedRank,
    },
    isInTop100: false,
    pointsToTop100: Math.max(1, threshold100 - cleanScore),
  };
}
