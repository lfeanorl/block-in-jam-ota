import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ensureAnonymousAuth, getFirebaseDb } from './firebaseService';

export const PERSISTED_KEYS = [
  'pack_in_progress_v1',
  'pack_in_economy_v1',
  'pack_in_daily_v1',
  'pack_in_profile_v1',
  'pack_in_settings_v1',
  'block_in_jam_lang_v1',
  'block_in_jam_seen_announcements_v1',
  'block_in_jam_best_color_exit_v1',
  'block_in_jam_best_color_clash_v1',
  'block_in_jam_best_marathon_v1',
  'block_in_jam_color_tiles_v1',
  'block_in_jam_daily_missions_v1',
  'block_in_jam_achievements_v1',
] as const;

export type PersistedKey = (typeof PERSISTED_KEYS)[number];

export interface PlayerSaveBundle {
  schemaVersion: number;
  updatedAtMs: number;
  entries: Partial<Record<PersistedKey, string>>;
}

export const DEFAULT_CAMPAIGN_LEVEL_CAP = 200;
export const DEFAULT_COLOR_TILES_LEVEL_CAP = 300;

const LOCAL_UPDATED_AT_KEY = 'block_in_jam_local_updated_at_v1';
const DB_NAME = 'block_in_jam_persistence_v1';
const STORE_NAME = 'kv';
const BUNDLE_KEY = 'player_save_bundle_v1';
const CLOUD_DEBOUNCE_MS = 300_000; // 5-minute Spark free-tier quota shield
const VISIBILITY_FLUSH_MIN_INTERVAL_MS = 120_000; // Min 2 min between background flushes
const IDB_TIMEOUT_MS = 400;

const CORE_SAVE_KEYS: ReadonlyArray<PersistedKey> = [
  'pack_in_progress_v1',
  'pack_in_economy_v1',
  'pack_in_profile_v1',
  'block_in_jam_color_tiles_v1',
];

let cloudTimer: number | null = null;
let suppressWrites = false;
let lastUploadedHash: string | null = null;
let lastCloudUploadAtMs = 0;
let cloudDirty = false;
let bgListenersBound = false;

let idbConn: IDBDatabase | null = null;
let idbOpening: Promise<IDBDatabase | null> | null = null;

/**
 * Fast deterministic FNV-1a 32-bit payload hash to avoid redundant Firestore writes.
 */
function hashPayload(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${input.length}:${(h >>> 0).toString(36)}`;
}

function readLocalUpdatedAtMs(): number {
  if (!hasLocalStorage()) return 0;
  try {
    const raw = window.localStorage.getItem(LOCAL_UPDATED_AT_KEY);
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function writeLocalUpdatedAtMs(ts: number): void {
  if (!hasLocalStorage() || !Number.isFinite(ts) || ts <= 0) return;
  try {
    window.localStorage.setItem(LOCAL_UPDATED_AT_KEY, String(Math.floor(ts)));
  } catch {
    // Ignore quota errors
  }
}

function flushCloudBackupNow(force = false): void {
  if (suppressWrites || !cloudDirty || !hasLocalStorage()) return;
  if (
    !force &&
    lastCloudUploadAtMs > 0 &&
    Date.now() - lastCloudUploadAtMs < VISIBILITY_FLUSH_MIN_INTERVAL_MS
  ) {
    return;
  }
  if (cloudTimer !== null) {
    window.clearTimeout(cloudTimer);
    cloudTimer = null;
  }
  const entries = readLocalEntries();
  if (Object.keys(entries).length === 0) return;
  const updatedAtMs = readLocalUpdatedAtMs() || Date.now();
  void uploadBundleToCloud({ schemaVersion: 1, updatedAtMs, entries });
}

/**
 * Expedites a cloud backup for high-value events (purchases, gift keys, level wins)
 * while still coalescing bursts into a single Firestore write.
 */
export function forceCloudBackupSoon(delayMs = 3_000): void {
  if (typeof window === 'undefined' || suppressWrites || !hasLocalStorage()) return;
  bindBackgroundFlushListeners();
  const entries = readLocalEntries();
  if (Object.keys(entries).length === 0) return;
  const hash = hashPayload(JSON.stringify(entries));
  if (hash === lastUploadedHash) return;
  cloudDirty = true;
  if (cloudTimer !== null) {
    window.clearTimeout(cloudTimer);
    cloudTimer = null;
  }
  cloudTimer = window.setTimeout(() => {
    cloudTimer = null;
    flushCloudBackupNow(true);
  }, Math.max(0, Math.floor(delayMs)));
}

function bindBackgroundFlushListeners(): void {
  if (bgListenersBound || typeof window === 'undefined' || typeof document === 'undefined') return;
  bgListenersBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushCloudBackupNow(false);
  });
  window.addEventListener('pagehide', () => {
    flushCloudBackupNow(false);
  });
}

function hasLocalStorage(): boolean {
  return typeof window !== 'undefined' && Boolean(window.localStorage);
}

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function safeParseJson<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Verifies at least one core save key contains valid parseable JSON object data
 * so corrupted local strings never block cloud recovery.
 */
export function hasValidCoreLocalSave(
  entries: Partial<Record<PersistedKey, string>>
): boolean {
  for (const key of CORE_SAVE_KEYS) {
    const raw = entries[key];
    if (typeof raw !== 'string' || raw.trim().length < 2) continue;
    const parsed = safeParseJson<unknown>(raw);
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return true;
    }
  }
  return false;
}

function readLocalEntries(): Partial<Record<PersistedKey, string>> {
  const entries: Partial<Record<PersistedKey, string>> = {};
  if (!hasLocalStorage()) return entries;
  try {
    for (const key of PERSISTED_KEYS) {
      const val = window.localStorage.getItem(key);
      if (val !== null) entries[key] = val;
    }
  } catch {
    // Ignore storage read issues
  }
  return entries;
}

function writeLocalEntries(entries: Partial<Record<PersistedKey, string>>): boolean {
  if (!hasLocalStorage()) return false;
  let changed = false;
  try {
    for (const key of PERSISTED_KEYS) {
      const next = entries[key];
      if (typeof next !== 'string') continue;
      if (window.localStorage.getItem(key) !== next) {
        window.localStorage.setItem(key, next);
        changed = true;
      }
    }
  } catch {
    // Ignore quota errors
  }
  return changed;
}

function unionStrings(a: unknown, b: unknown): string[] {
  const out = new Set<string>();
  if (Array.isArray(a)) for (const x of a) if (typeof x === 'string') out.add(x);
  if (Array.isArray(b)) for (const x of b) if (typeof x === 'string') out.add(x);
  return Array.from(out);
}

export function mergeProgressJson(localRaw: string, backupRaw: string): string {
  const l = safeParseJson<{ lastLevelId?: number; unlockedCampaignLevel?: number; muted?: boolean; levels?: Record<string, Record<string, unknown>> }>(localRaw);
  const b = safeParseJson<{ lastLevelId?: number; unlockedCampaignLevel?: number; muted?: boolean; levels?: Record<string, Record<string, unknown>> }>(backupRaw);
  if (!l || typeof l !== 'object') return backupRaw;
  if (!b || typeof b !== 'object') return localRaw;

  const levels: Record<string, Record<string, unknown>> = { ...(b.levels ?? {}) };
  for (const [id, rec] of Object.entries(l.levels ?? {})) {
    const prev = levels[id];
    if (!prev) {
      levels[id] = rec;
      continue;
    }
    const bestMovesL = typeof rec.bestMoves === 'number' ? rec.bestMoves : Infinity;
    const bestMovesB = typeof prev.bestMoves === 'number' ? prev.bestMoves : Infinity;
    const bestMoves = Math.min(bestMovesL, bestMovesB);
    levels[id] = {
      ...prev,
      ...rec,
      completed: Boolean(prev.completed) || Boolean(rec.completed),
      stars: Math.max(Number(prev.stars ?? 0), Number(rec.stars ?? 0)),
      ...(Number.isFinite(bestMoves) ? { bestMoves } : {}),
    };
  }
  let maxCompleted = 0;
  for (const [idStr, rec] of Object.entries(levels)) {
    if (rec?.completed) {
      const n = Number(idStr);
      if (Number.isFinite(n) && n > maxCompleted) maxCompleted = Math.floor(n);
    }
  }
  const storedL = Number.isFinite(Number(l.unlockedCampaignLevel)) ? Number(l.unlockedCampaignLevel) : 1;
  const storedB = Number.isFinite(Number(b.unlockedCampaignLevel)) ? Number(b.unlockedCampaignLevel) : 1;
  const ceiling = Math.max(DEFAULT_CAMPAIGN_LEVEL_CAP, storedL, storedB, maxCompleted);
  const unlockedCampaignLevel = Math.min(
    ceiling,
    Math.max(storedL, storedB, maxCompleted + 1)
  );
  return JSON.stringify({
    lastLevelId: Math.max(Number(l.lastLevelId ?? 1), Number(b.lastLevelId ?? 1)),
    unlockedCampaignLevel,
    muted: typeof l.muted === 'boolean' ? l.muted : Boolean(b.muted),
    levels,
  });
}

export function mergeEconomyJson(
  localRaw: string,
  backupRaw: string,
  preferBackup: boolean
): string {
  const l = safeParseJson<Record<string, unknown>>(localRaw);
  const b = safeParseJson<Record<string, unknown>>(backupRaw);
  if (!l || typeof l !== 'object') return backupRaw;
  if (!b || typeof b !== 'object') return localRaw;

  const primary = preferBackup ? b : l;
  const secondary = preferBackup ? l : b;
  const pAch = (primary.achievements ?? {}) as { stats?: Record<string, number>; claimedIds?: string[] };
  const sAch = (secondary.achievements ?? {}) as { stats?: Record<string, number>; claimedIds?: string[] };
  const pBoosters = (primary.boosters && typeof primary.boosters === 'object' ? primary.boosters : {}) as Record<string, number>;
  const sBoosters = (secondary.boosters && typeof secondary.boosters === 'object' ? secondary.boosters : {}) as Record<string, number>;

  return JSON.stringify({
    ...secondary,
    ...primary,
    boosters: {
      ...sBoosters,
      ...pBoosters,
    },
    ownedThemes: unionStrings(l.ownedThemes, b.ownedThemes),
    ownedSkins: unionStrings(l.ownedSkins, b.ownedSkins),
    ownedEffects: unionStrings(l.ownedEffects, b.ownedEffects),
    ownedFrames: unionStrings(l.ownedFrames, b.ownedFrames),
    endlessHighScore: Math.max(Number(l.endlessHighScore ?? 0), Number(b.endlessHighScore ?? 0)),
    achievements: {
      stats: {
        levelsCompleted: Math.max(Number(pAch.stats?.levelsCompleted ?? 0), Number(sAch.stats?.levelsCompleted ?? 0)),
        endlessBest: Math.max(Number(pAch.stats?.endlessBest ?? 0), Number(sAch.stats?.endlessBest ?? 0)),
        totalLinesCleared: Math.max(Number(pAch.stats?.totalLinesCleared ?? 0), Number(sAch.stats?.totalLinesCleared ?? 0)),
        maxCombo: Math.max(Number(pAch.stats?.maxCombo ?? 0), Number(sAch.stats?.maxCombo ?? 0)),
        themesBought: Math.max(Number(pAch.stats?.themesBought ?? 0), Number(sAch.stats?.themesBought ?? 0)),
      },
      claimedIds: unionStrings(pAch.claimedIds, sAch.claimedIds),
    },
  });
}

function mergeDailyJson(localRaw: string, backupRaw: string): string {
  const l = safeParseJson<{ completedDates?: string[]; unlockedPastDates?: string[]; claimedMilestones?: Record<string, number[]> }>(localRaw);
  const b = safeParseJson<{ completedDates?: string[]; unlockedPastDates?: string[]; claimedMilestones?: Record<string, number[]> }>(backupRaw);
  if (!l || typeof l !== 'object') return backupRaw;
  if (!b || typeof b !== 'object') return localRaw;

  const claimedMilestones: Record<string, number[]> = {};
  const months = new Set([...Object.keys(b.claimedMilestones ?? {}), ...Object.keys(l.claimedMilestones ?? {})]);
  for (const m of months) {
    const nums = new Set<number>([...(b.claimedMilestones?.[m] ?? []), ...(l.claimedMilestones?.[m] ?? [])]);
    claimedMilestones[m] = Array.from(nums).sort((x, y) => x - y);
  }
  return JSON.stringify({
    completedDates: unionStrings(l.completedDates, b.completedDates),
    unlockedPastDates: unionStrings(l.unlockedPastDates, b.unlockedPastDates),
    claimedMilestones,
  });
}

export function mergeBundles(
  local: PlayerSaveBundle,
  backup: PlayerSaveBundle
): Partial<Record<PersistedKey, string>> {
  const merged: Partial<Record<PersistedKey, string>> = {};
  const preferBackup = backup.updatedAtMs > local.updatedAtMs;
  for (const key of PERSISTED_KEYS) {
    const lVal = local.entries[key];
    const bVal = backup.entries[key];
    if (lVal === undefined && bVal === undefined) continue;
    if (lVal === undefined) { merged[key] = bVal; continue; }
    if (bVal === undefined) { merged[key] = lVal; continue; }
    if (lVal === bVal) { merged[key] = lVal; continue; }

    if (key === 'pack_in_progress_v1') {
      merged[key] = mergeProgressJson(lVal, bVal);
    } else if (key === 'pack_in_economy_v1') {
      merged[key] = mergeEconomyJson(lVal, bVal, preferBackup);
    } else if (key === 'pack_in_daily_v1') {
      merged[key] = mergeDailyJson(lVal, bVal);
    } else if (key === 'block_in_jam_seen_announcements_v1') {
      merged[key] = JSON.stringify(unionStrings(safeParseJson(lVal), safeParseJson(bVal)));
    } else if (key === 'block_in_jam_color_tiles_v1') {
      interface CtSaveShape {
        currentLevel?: number;
        unlockedColorTilesLevel?: number;
        completedLevels?: number[];
        starsByLevel?: Record<string, number>;
        prismLives?: number;
        unlockedStage?: number;
        activeStage?: number;
        claimedStageChests?: string[];
      }
      const lCt = safeParseJson<CtSaveShape>(lVal);
      const bCt = safeParseJson<CtSaveShape>(bVal);
      if (!lCt || typeof lCt !== 'object') merged[key] = bVal;
      else if (!bCt || typeof bCt !== 'object') merged[key] = lVal;
      else {
        const set = new Set<number>([
          ...(Array.isArray(bCt.completedLevels) ? bCt.completedLevels : []),
          ...(Array.isArray(lCt.completedLevels) ? lCt.completedLevels : []),
        ]);
        const completedLevels = Array.from(set).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
        const maxCompleted = completedLevels.length > 0 ? completedLevels[completedLevels.length - 1] : 0;
        const storedL = Number.isFinite(Number(lCt.unlockedColorTilesLevel)) ? Number(lCt.unlockedColorTilesLevel) : 1;
        const storedB = Number.isFinite(Number(bCt.unlockedColorTilesLevel)) ? Number(bCt.unlockedColorTilesLevel) : 1;
        const ceiling = Math.max(DEFAULT_COLOR_TILES_LEVEL_CAP, storedL, storedB, maxCompleted);
        const unlockedColorTilesLevel = Math.min(
          ceiling,
          Math.max(storedL, storedB, maxCompleted + 1)
        );
        const starsByLevel: Record<string, number> = {};
        const starKeys = new Set([
          ...Object.keys(bCt.starsByLevel ?? {}),
          ...Object.keys(lCt.starsByLevel ?? {}),
        ]);
        for (const sk of starKeys) {
          const val = Math.max(
            Number(bCt.starsByLevel?.[sk] ?? 0) || 0,
            Number(lCt.starsByLevel?.[sk] ?? 0) || 0
          );
          if (val >= 1 && val <= 3) starsByLevel[sk] = Math.floor(val);
        }
        const primaryCt = preferBackup ? bCt : lCt;
        const unlockedStage = Math.max(
          Number(lCt.unlockedStage ?? 1) || 1,
          Number(bCt.unlockedStage ?? 1) || 1,
          Math.ceil(unlockedColorTilesLevel / 10)
        );
        const activeStage = Math.min(
          unlockedStage,
          Math.max(1, Number(primaryCt.activeStage ?? Math.ceil(Number(primaryCt.currentLevel ?? 1) / 10)) || 1)
        );
        const rawLives = Number(primaryCt.prismLives);
        const prismLives = Number.isFinite(rawLives) ? Math.max(0, Math.min(3, Math.floor(rawLives))) : 3;
        merged[key] = JSON.stringify({
          currentLevel: Math.max(Number(lCt.currentLevel ?? 1), Number(bCt.currentLevel ?? 1)),
          unlockedColorTilesLevel,
          completedLevels,
          starsByLevel,
          prismLives,
          unlockedStage,
          activeStage,
          claimedStageChests: unionStrings(lCt.claimedStageChests, bCt.claimedStageChests),
        });
      }
    } else if (key === 'block_in_jam_daily_missions_v1') {
      const lDm = safeParseJson<{
        dateKey?: string;
        progressById?: Record<string, number>;
        claimedMissionIds?: string[];
        claimedChest2?: boolean;
        claimedChest4?: boolean;
        streakDays?: number;
        lastCompletedDay?: string | null;
      }>(lVal);
      const bDm = safeParseJson<{
        dateKey?: string;
        progressById?: Record<string, number>;
        claimedMissionIds?: string[];
        claimedChest2?: boolean;
        claimedChest4?: boolean;
        streakDays?: number;
        lastCompletedDay?: string | null;
      }>(bVal);
      if (!lDm || typeof lDm !== 'object') merged[key] = bVal;
      else if (!bDm || typeof bDm !== 'object') merged[key] = lVal;
      else {
        const lDate = String(lDm.dateKey ?? '');
        const bDate = String(bDm.dateKey ?? '');
        const streakDays = Math.max(Number(lDm.streakDays ?? 0), Number(bDm.streakDays ?? 0));
        const lastCompletedDay =
          String(lDm.lastCompletedDay ?? '') >= String(bDm.lastCompletedDay ?? '')
            ? (lDm.lastCompletedDay ?? null)
            : (bDm.lastCompletedDay ?? null);
        if (lDate === bDate) {
          const progressById: Record<string, number> = {};
          const ids = new Set([...Object.keys(bDm.progressById ?? {}), ...Object.keys(lDm.progressById ?? {})]);
          for (const id of ids) {
            progressById[id] = Math.max(Number(lDm.progressById?.[id] ?? 0), Number(bDm.progressById?.[id] ?? 0));
          }
          merged[key] = JSON.stringify({
            dateKey: lDate,
            progressById,
            claimedMissionIds: unionStrings(lDm.claimedMissionIds, bDm.claimedMissionIds),
            claimedChest2: Boolean(lDm.claimedChest2) || Boolean(bDm.claimedChest2),
            claimedChest4: Boolean(lDm.claimedChest4) || Boolean(bDm.claimedChest4),
            streakDays,
            lastCompletedDay,
          });
        } else {
          const newer = lDate >= bDate ? lDm : bDm;
          merged[key] = JSON.stringify({
            ...newer,
            streakDays,
            lastCompletedDay,
          });
        }
      }
    } else if (key === 'block_in_jam_achievements_v1') {
      const lAc = safeParseJson<{ stats?: Record<string, number>; claimedIds?: string[]; notifiedIds?: string[] }>(lVal);
      const bAc = safeParseJson<{ stats?: Record<string, number>; claimedIds?: string[]; notifiedIds?: string[] }>(bVal);
      if (!lAc || typeof lAc !== 'object') merged[key] = bVal;
      else if (!bAc || typeof bAc !== 'object') merged[key] = lVal;
      else {
        const stats: Record<string, number> = {};
        const keys = new Set([...Object.keys(bAc.stats ?? {}), ...Object.keys(lAc.stats ?? {})]);
        for (const k of keys) {
          stats[k] = Math.max(Number(lAc.stats?.[k] ?? 0), Number(bAc.stats?.[k] ?? 0));
        }
        merged[key] = JSON.stringify({
          stats,
          claimedIds: unionStrings(lAc.claimedIds, bAc.claimedIds),
          notifiedIds: unionStrings(lAc.notifiedIds, bAc.notifiedIds),
        });
      }
    } else if (key.startsWith('block_in_jam_best_')) {
      merged[key] = String(Math.max(Number(lVal) || 0, Number(bVal) || 0));
    } else {
      merged[key] = preferBackup
        ? (bVal.length > 0 ? bVal : lVal)
        : (lVal.length > 0 ? lVal : bVal);
    }
  }
  return merged;
}

function getIdbConnection(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  if (idbConn) return Promise.resolve(idbConn);
  if (idbOpening) return idbOpening;

  idbOpening = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      idbOpening = null;
      resolve(db);
    };
    const timer = window.setTimeout(() => finish(null), IDB_TIMEOUT_MS);
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => {
        window.clearTimeout(timer);
        const db = req.result;
        db.onclose = () => { if (idbConn === db) idbConn = null; };
        db.onversionchange = () => {
          try { db.close(); } catch { /* Ignore */ }
          if (idbConn === db) idbConn = null;
        };
        idbConn = db;
        finish(db);
      };
      req.onerror = () => { window.clearTimeout(timer); finish(null); };
    } catch {
      window.clearTimeout(timer);
      finish(null);
    }
  });
  return idbOpening;
}

async function readIdbBundle(retry = true): Promise<PlayerSaveBundle | null> {
  const db = await getIdbConnection();
  if (!db) return null;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: PlayerSaveBundle | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const timer = window.setTimeout(() => finish(null), IDB_TIMEOUT_MS);
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(BUNDLE_KEY);
      req.onsuccess = () => {
        window.clearTimeout(timer);
        const res = req.result as PlayerSaveBundle | undefined;
        finish(res && typeof res === 'object' && res.entries ? res : null);
      };
      req.onerror = () => { window.clearTimeout(timer); finish(null); };
    } catch {
      window.clearTimeout(timer);
      if (idbConn === db) idbConn = null;
      if (retry) {
        void readIdbBundle(false).then(finish);
      } else {
        finish(null);
      }
    }
  });
}

async function writeIdbBundle(bundle: PlayerSaveBundle, retry = true): Promise<void> {
  const db = await getIdbConnection();
  if (!db) return;
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = window.setTimeout(finish, IDB_TIMEOUT_MS);
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(bundle, BUNDLE_KEY);
      tx.oncomplete = () => { window.clearTimeout(timer); finish(); };
      tx.onerror = () => { window.clearTimeout(timer); finish(); };
      tx.onabort = () => { window.clearTimeout(timer); finish(); };
    } catch {
      window.clearTimeout(timer);
      if (idbConn === db) idbConn = null;
      if (retry) {
        void writeIdbBundle(bundle, false).then(finish);
      } else {
        finish();
      }
    }
  });
}

async function deleteIdbBundle(retry = true): Promise<void> {
  const db = await getIdbConnection();
  if (!db) return;
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = window.setTimeout(finish, IDB_TIMEOUT_MS);
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(BUNDLE_KEY);
      tx.oncomplete = () => { window.clearTimeout(timer); finish(); };
      tx.onerror = () => { window.clearTimeout(timer); finish(); };
      tx.onabort = () => { window.clearTimeout(timer); finish(); };
    } catch {
      window.clearTimeout(timer);
      if (idbConn === db) idbConn = null;
      if (retry) {
        void deleteIdbBundle(false).then(finish);
      } else {
        finish();
      }
    }
  });
}

async function uploadBundleToCloud(bundle: PlayerSaveBundle): Promise<void> {
  const db = getFirebaseDb();
  if (!db || Object.keys(bundle.entries).length === 0) return;
  try {
    const payload = JSON.stringify(bundle.entries);
    if (payload.length > 195000) return;
    const hash = hashPayload(payload);
    if (hash === lastUploadedHash) {
      cloudDirty = false;
      return;
    }
    const user = await ensureAnonymousAuth();
    if (!user) return;
    await setDoc(doc(db, 'playerSaves', user.uid), {
      uid: user.uid,
      schemaVersion: 1,
      updatedAtMs: bundle.updatedAtMs,
      payload,
      updatedAt: serverTimestamp(),
    });
    lastUploadedHash = hash;
    lastCloudUploadAtMs = Date.now();
    cloudDirty = false;
  } catch {
    // Silent offline fallback; keep cloudDirty for next flush
  }
}

function scheduleCloudUpload(hash: string): void {
  if (typeof window === 'undefined' || suppressWrites) return;
  if (hash === lastUploadedHash) return;
  bindBackgroundFlushListeners();
  cloudDirty = true;
  // Do not reset an already-pending timer so sustained play checkpoints once per ~5 min
  if (cloudTimer !== null) return;
  cloudTimer = window.setTimeout(() => {
    cloudTimer = null;
    if (suppressWrites || !cloudDirty) return;
    const entries = readLocalEntries();
    if (Object.keys(entries).length === 0) return;
    const updatedAtMs = readLocalUpdatedAtMs() || Date.now();
    void uploadBundleToCloud({ schemaVersion: 1, updatedAtMs, entries });
  }, CLOUD_DEBOUNCE_MS);
}

export function notifyLocalSaveWrite(): void {
  if (suppressWrites || !hasLocalStorage()) return;
  const entries = readLocalEntries();
  if (Object.keys(entries).length === 0) return;
  const now = Date.now();
  writeLocalUpdatedAtMs(now);
  const bundle: PlayerSaveBundle = { schemaVersion: 1, updatedAtMs: now, entries };
  void writeIdbBundle(bundle);
  scheduleCloudUpload(hashPayload(JSON.stringify(entries)));
}

export async function hydrateFromIndexedDb(): Promise<boolean> {
  if (!hasLocalStorage()) return false;
  const localEntries = readLocalEntries();
  const localUpdatedAtMs = readLocalUpdatedAtMs();
  const idbBundle = await readIdbBundle();

  if (!idbBundle || Object.keys(idbBundle.entries).length === 0) {
    if (Object.keys(localEntries).length > 0) {
      const ts = localUpdatedAtMs || Date.now();
      if (!localUpdatedAtMs) writeLocalUpdatedAtMs(ts);
      await writeIdbBundle({ schemaVersion: 1, updatedAtMs: ts, entries: localEntries });
    }
    return false;
  }

  const localEmpty = Object.keys(localEntries).length === 0;
  const merged = localEmpty
    ? idbBundle.entries
    : mergeBundles(
        { schemaVersion: 1, updatedAtMs: localUpdatedAtMs, entries: localEntries },
        idbBundle
      );

  const changed = writeLocalEntries(merged);
  const nextTs = Math.max(localUpdatedAtMs, Number(idbBundle.updatedAtMs ?? 0) || 0);
  if (nextTs > 0) writeLocalUpdatedAtMs(nextTs);
  if (changed && !localEmpty) {
    await writeIdbBundle({ schemaVersion: 1, updatedAtMs: nextTs || Date.now(), entries: merged });
  }
  return changed;
}

export async function hydrateFromCloud(): Promise<boolean> {
  const db = getFirebaseDb();
  if (!db || !hasLocalStorage()) return false;
  bindBackgroundFlushListeners();
  const localEntries = readLocalEntries();
  const localUpdatedAtMs = readLocalUpdatedAtMs();
  // Spark quota guard: skip Firestore read only if localStorage holds valid parseable core JSON
  if (hasValidCoreLocalSave(localEntries)) {
    lastUploadedHash = hashPayload(JSON.stringify(localEntries));
    return false;
  }
  try {
    const user = await ensureAnonymousAuth();
    if (!user) return false;
    const snap = await getDoc(doc(db, 'playerSaves', user.uid));
    if (!snap.exists()) {
      return false;
    }
    const data = snap.data();
    const parsedEntries = safeParseJson<Partial<Record<PersistedKey, string>>>(
      typeof data.payload === 'string' ? data.payload : undefined
    );
    if (!parsedEntries || typeof parsedEntries !== 'object' || Array.isArray(parsedEntries)) {
      return false;
    }

    const cloudBundle: PlayerSaveBundle = {
      schemaVersion: Number(data.schemaVersion ?? 1),
      updatedAtMs: Number(data.updatedAtMs ?? 0),
      entries: parsedEntries,
    };
    const merged = mergeBundles(
      { schemaVersion: 1, updatedAtMs: localUpdatedAtMs, entries: localEntries },
      cloudBundle
    );
    const changed = writeLocalEntries(merged);
    const nextTs = Math.max(localUpdatedAtMs, cloudBundle.updatedAtMs || 0);
    if (nextTs > 0) writeLocalUpdatedAtMs(nextTs);
    lastUploadedHash = hashPayload(JSON.stringify(merged));
    cloudDirty = false;
    if (changed) {
      await writeIdbBundle({ schemaVersion: 1, updatedAtMs: nextTs || Date.now(), entries: merged });
    }
    return changed;
  } catch {
    return false;
  }
}

export function readLocalSaveSnapshot(): PlayerSaveBundle {
  const entries = readLocalEntries();
  const updatedAtMs = readLocalUpdatedAtMs() || Date.now();
  return { schemaVersion: 1, updatedAtMs, entries };
}

export async function fetchCloudSaveBundle(uid: string): Promise<PlayerSaveBundle | null> {
  const db = getFirebaseDb();
  if (!db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, 'playerSaves', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const parsedEntries = safeParseJson<Partial<Record<PersistedKey, string>>>(
      typeof data.payload === 'string' ? data.payload : undefined
    );
    if (!parsedEntries || typeof parsedEntries !== 'object' || Array.isArray(parsedEntries)) {
      return null;
    }
    return {
      schemaVersion: Number(data.schemaVersion ?? 1),
      updatedAtMs: Number(data.updatedAtMs ?? 0),
      entries: parsedEntries,
    };
  } catch {
    return null;
  }
}

export async function applyChosenSaveBundle(
  mode: 'cloud' | 'local',
  bundle: PlayerSaveBundle
): Promise<void> {
  if (!hasLocalStorage()) return;
  suppressWrites = true;
  try {
    if (mode === 'cloud') {
      for (const key of PERSISTED_KEYS) {
        window.localStorage.removeItem(key);
      }
      writeLocalEntries(bundle.entries);
      const ts = bundle.updatedAtMs > 0 ? bundle.updatedAtMs : Date.now();
      writeLocalUpdatedAtMs(ts);
      await writeIdbBundle({ schemaVersion: 1, updatedAtMs: ts, entries: bundle.entries });
      lastUploadedHash = hashPayload(JSON.stringify(bundle.entries));
      cloudDirty = false;
      return;
    }

    const entries = Object.keys(bundle.entries).length > 0 ? bundle.entries : readLocalEntries();
    const ts = bundle.updatedAtMs > 0 ? bundle.updatedAtMs : Date.now();
    writeLocalUpdatedAtMs(ts);
    await writeIdbBundle({ schemaVersion: 1, updatedAtMs: ts, entries });
    lastUploadedHash = null;
    cloudDirty = true;
  } finally {
    suppressWrites = false;
  }
  if (mode === 'local') {
    await uploadBundleToCloud({
      schemaVersion: 1,
      updatedAtMs: bundle.updatedAtMs > 0 ? bundle.updatedAtMs : Date.now(),
      entries: Object.keys(bundle.entries).length > 0 ? bundle.entries : readLocalEntries(),
    });
  }
}

export async function wipeAllSavedData(): Promise<void> {
  suppressWrites = true;
  cloudDirty = false;
  lastUploadedHash = null;
  lastCloudUploadAtMs = 0;
  if (cloudTimer !== null) {
    window.clearTimeout(cloudTimer);
    cloudTimer = null;
  }
  try {
    if (hasLocalStorage()) {
      for (const key of PERSISTED_KEYS) {
        window.localStorage.removeItem(key);
      }
      window.localStorage.removeItem(LOCAL_UPDATED_AT_KEY);
    }
    await deleteIdbBundle();
    const db = getFirebaseDb();
    if (db) {
      const user = await ensureAnonymousAuth().catch(() => null);
      if (user) {
        await deleteDoc(doc(db, 'playerSaves', user.uid)).catch(() => {});
      }
    }
  } finally {
    suppressWrites = false;
  }
}
