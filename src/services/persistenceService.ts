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

type PersistedKey = (typeof PERSISTED_KEYS)[number];

interface PlayerSaveBundle {
  schemaVersion: number;
  updatedAtMs: number;
  entries: Partial<Record<PersistedKey, string>>;
}

const DB_NAME = 'block_in_jam_persistence_v1';
const STORE_NAME = 'kv';
const BUNDLE_KEY = 'player_save_bundle_v1';
const CLOUD_DEBOUNCE_MS = 45_000;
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
let cloudDirty = false;
let bgListenersBound = false;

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

function flushCloudBackupNow(): void {
  if (suppressWrites || !cloudDirty || !hasLocalStorage()) return;
  if (cloudTimer !== null) {
    window.clearTimeout(cloudTimer);
    cloudTimer = null;
  }
  const entries = readLocalEntries();
  if (Object.keys(entries).length === 0) return;
  void uploadBundleToCloud({ schemaVersion: 1, updatedAtMs: Date.now(), entries });
}

function bindBackgroundFlushListeners(): void {
  if (bgListenersBound || typeof window === 'undefined' || typeof document === 'undefined') return;
  bgListenersBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushCloudBackupNow();
  });
  window.addEventListener('pagehide', () => {
    flushCloudBackupNow();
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

function mergeProgressJson(localRaw: string, backupRaw: string): string {
  const l = safeParseJson<{ lastLevelId?: number; unlockedCampaignLevel?: number; muted?: boolean; levels?: Record<string, Record<string, unknown>> }>(localRaw);
  const b = safeParseJson<{ lastLevelId?: number; unlockedCampaignLevel?: number; muted?: boolean; levels?: Record<string, Record<string, unknown>> }>(backupRaw);
  if (!l) return backupRaw;
  if (!b) return localRaw;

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
  const unlockedCampaignLevel = Math.min(
    200,
    Math.max(
      Number(l.unlockedCampaignLevel ?? 1),
      Number(b.unlockedCampaignLevel ?? 1),
      maxCompleted + 1
    )
  );
  return JSON.stringify({
    lastLevelId: Math.max(Number(l.lastLevelId ?? 1), Number(b.lastLevelId ?? 1)),
    unlockedCampaignLevel,
    muted: typeof l.muted === 'boolean' ? l.muted : Boolean(b.muted),
    levels,
  });
}

function mergeEconomyJson(
  localRaw: string,
  backupRaw: string,
  preferBackup: boolean
): string {
  const l = safeParseJson<Record<string, unknown>>(localRaw);
  const b = safeParseJson<Record<string, unknown>>(backupRaw);
  if (!l) return backupRaw;
  if (!b) return localRaw;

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
  if (!l) return backupRaw;
  if (!b) return localRaw;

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

function mergeBundles(local: PlayerSaveBundle, backup: PlayerSaveBundle): Partial<Record<PersistedKey, string>> {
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
      const lCt = safeParseJson<{ currentLevel?: number; unlockedColorTilesLevel?: number; completedLevels?: number[] }>(lVal);
      const bCt = safeParseJson<{ currentLevel?: number; unlockedColorTilesLevel?: number; completedLevels?: number[] }>(bVal);
      if (!lCt) merged[key] = bVal;
      else if (!bCt) merged[key] = lVal;
      else {
        const set = new Set<number>([
          ...(Array.isArray(bCt.completedLevels) ? bCt.completedLevels : []),
          ...(Array.isArray(lCt.completedLevels) ? lCt.completedLevels : []),
        ]);
        const completedLevels = Array.from(set).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
        const maxCompleted = completedLevels.length > 0 ? completedLevels[completedLevels.length - 1] : 0;
        const unlockedColorTilesLevel = Math.min(
          100,
          Math.max(
            Number(lCt.unlockedColorTilesLevel ?? 1),
            Number(bCt.unlockedColorTilesLevel ?? 1),
            maxCompleted + 1
          )
        );
        merged[key] = JSON.stringify({
          currentLevel: Math.max(Number(lCt.currentLevel ?? 1), Number(bCt.currentLevel ?? 1)),
          unlockedColorTilesLevel,
          completedLevels,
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
      if (!lDm) merged[key] = bVal;
      else if (!bDm) merged[key] = lVal;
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
      if (!lAc) merged[key] = bVal;
      else if (!bAc) merged[key] = lVal;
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
      merged[key] = lVal.length > 0 ? lVal : bVal;
    }
  }
  return merged;
}

function openDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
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
      req.onsuccess = () => { window.clearTimeout(timer); finish(req.result); };
      req.onerror = () => { window.clearTimeout(timer); finish(null); };
    } catch {
      window.clearTimeout(timer);
      finish(null);
    }
  });
}

async function readIdbBundle(): Promise<PlayerSaveBundle | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => { db.close(); resolve(null); }, IDB_TIMEOUT_MS);
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(BUNDLE_KEY);
      req.onsuccess = () => {
        window.clearTimeout(timer);
        db.close();
        const res = req.result as PlayerSaveBundle | undefined;
        resolve(res && typeof res === 'object' && res.entries ? res : null);
      };
      req.onerror = () => { window.clearTimeout(timer); db.close(); resolve(null); };
    } catch {
      window.clearTimeout(timer);
      db.close();
      resolve(null);
    }
  });
}

async function writeIdbBundle(bundle: PlayerSaveBundle): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(bundle, BUNDLE_KEY);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); resolve(); };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function deleteIdbBundle(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(BUNDLE_KEY);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); resolve(); };
    } catch {
      db.close();
      resolve();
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
  // Do not reset an already-pending timer so sustained play checkpoints once per ~45s
  if (cloudTimer !== null) return;
  cloudTimer = window.setTimeout(() => {
    cloudTimer = null;
    if (suppressWrites || !cloudDirty) return;
    const entries = readLocalEntries();
    if (Object.keys(entries).length === 0) return;
    void uploadBundleToCloud({ schemaVersion: 1, updatedAtMs: Date.now(), entries });
  }, CLOUD_DEBOUNCE_MS);
}

export function notifyLocalSaveWrite(): void {
  if (suppressWrites || !hasLocalStorage()) return;
  const entries = readLocalEntries();
  if (Object.keys(entries).length === 0) return;
  const bundle: PlayerSaveBundle = { schemaVersion: 1, updatedAtMs: Date.now(), entries };
  void writeIdbBundle(bundle);
  scheduleCloudUpload(hashPayload(JSON.stringify(entries)));
}

export async function hydrateFromIndexedDb(): Promise<boolean> {
  if (!hasLocalStorage()) return false;
  const localEntries = readLocalEntries();
  const idbBundle = await readIdbBundle();

  if (!idbBundle || Object.keys(idbBundle.entries).length === 0) {
    if (Object.keys(localEntries).length > 0) {
      await writeIdbBundle({ schemaVersion: 1, updatedAtMs: Date.now(), entries: localEntries });
    }
    return false;
  }

  const localEmpty = Object.keys(localEntries).length === 0;
  const merged = localEmpty
    ? idbBundle.entries
    : mergeBundles({ schemaVersion: 1, updatedAtMs: 0, entries: localEntries }, idbBundle);

  const changed = writeLocalEntries(merged);
  if (changed && !localEmpty) {
    await writeIdbBundle({ schemaVersion: 1, updatedAtMs: Date.now(), entries: merged });
  }
  return changed;
}

export async function hydrateFromCloud(): Promise<boolean> {
  const db = getFirebaseDb();
  if (!db || !hasLocalStorage()) return false;
  bindBackgroundFlushListeners();
  const localEntries = readLocalEntries();
  const hasCoreLocalSave = CORE_SAVE_KEYS.some((k) => Boolean(localEntries[k]));
  // Spark quota guard: if localStorage/IndexedDB already holds player data, skip Firestore read on boot
  if (hasCoreLocalSave) {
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
    if (!parsedEntries || typeof parsedEntries !== 'object') return false;

    const cloudBundle: PlayerSaveBundle = {
      schemaVersion: Number(data.schemaVersion ?? 1),
      updatedAtMs: Number(data.updatedAtMs ?? 0),
      entries: parsedEntries,
    };
    const merged = mergeBundles(
      { schemaVersion: 1, updatedAtMs: 0, entries: localEntries },
      cloudBundle
    );
    const changed = writeLocalEntries(merged);
    lastUploadedHash = hashPayload(JSON.stringify(merged));
    cloudDirty = false;
    if (changed) {
      await writeIdbBundle({ schemaVersion: 1, updatedAtMs: Date.now(), entries: merged });
    }
    return changed;
  } catch {
    return false;
  }
}

export async function wipeAllSavedData(): Promise<void> {
  suppressWrites = true;
  cloudDirty = false;
  lastUploadedHash = null;
  if (cloudTimer !== null) {
    window.clearTimeout(cloudTimer);
    cloudTimer = null;
  }
  try {
    if (hasLocalStorage()) {
      for (const key of PERSISTED_KEYS) {
        window.localStorage.removeItem(key);
      }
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
