import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  where,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore';
import { firebaseConfig, isFirebaseConfigured } from '../config/firebaseConfig';
import { initAppCheckSafe } from './appCheckService';

export const SEEN_ANNOUNCEMENTS_KEY = 'block_in_jam_seen_announcements_v1';
export const ANNOUNCEMENTS_CACHE_KEY = 'block_in_jam_announcements_cache_v1';

export interface AnnouncementRecord {
  id: string;
  title: string;
  message: string;
  rewardCoins: number;
  rewardGems: number;
  active: boolean;
  createdBy: string;
  createdAtMs: number;
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let authBootPromise: Promise<User | null> | null = null;

// Secondary isolated Firebase app so admin sign-in / sign-out never destroys the player's anonymous UID.
let adminAppInstance: FirebaseApp | null = null;
let adminAuthInstance: Auth | null = null;
let adminDbInstance: Firestore | null = null;

function initInstances(): void {
  if (!isFirebaseConfigured() || appInstance) return;
  appInstance = initializeApp(firebaseConfig);
  initAppCheckSafe(appInstance);
  authInstance = getAuth(appInstance);
  dbInstance = getFirestore(appInstance);
}

export function getFirebaseApp(): FirebaseApp | null {
  initInstances();
  return appInstance;
}

function initAdminInstances(): void {
  if (!isFirebaseConfigured() || adminAppInstance) return;
  adminAppInstance = initializeApp(firebaseConfig, 'block-in-jam-admin');
  adminAuthInstance = getAuth(adminAppInstance);
  adminDbInstance = getFirestore(adminAppInstance);
}

export function getFirebaseAuth(): Auth | null {
  initInstances();
  return authInstance;
}

export function getFirebaseDb(): Firestore | null {
  initInstances();
  return dbInstance;
}

export function getAdminFirebaseAuth(): Auth | null {
  initAdminInstances();
  return adminAuthInstance;
}

export function getAdminFirebaseDb(): Firestore | null {
  initAdminInstances();
  return adminDbInstance;
}

export function getCurrentUid(): string | null {
  return getFirebaseAuth()?.currentUser?.uid ?? null;
}

export async function ensureAnonymousAuth(): Promise<User | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  if (auth.currentUser) return auth.currentUser;
  if (authBootPromise) return authBootPromise;

  authBootPromise = new Promise<User | null>((resolve) => {
    let settled = false;
    const finish = (user: User | null) => {
      if (settled) return;
      settled = true;
      resolve(user);
    };

    const unsub = onAuthStateChanged(auth, async (user) => {
      unsub();
      if (user) {
        finish(user);
        return;
      }
      try {
        const cred = await signInAnonymously(auth);
        finish(cred.user);
      } catch {
        finish(null);
      }
    });
  }).finally(() => {
    authBootPromise = null;
  });

  return authBootPromise;
}

export function toMillis(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const ts = value as Partial<Timestamp> | null | undefined;
  if (ts && typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  return Date.now();
}

const ANNOUNCEMENTS_TTL_MS = 30 * 60 * 1000; // 30-minute persistent cache (protects Spark read quota)
interface AnnouncementsCacheEntry {
  items: AnnouncementRecord[];
  fetchedAtMs: number;
}
let announcementsCache: AnnouncementsCacheEntry | null = null;
let announcementsInFlight: Promise<AnnouncementRecord[]> | null = null;

function readAnnouncementsLocalCache(): AnnouncementsCacheEntry | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(ANNOUNCEMENTS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AnnouncementsCacheEntry>;
    if (
      !parsed ||
      !Array.isArray(parsed.items) ||
      typeof parsed.fetchedAtMs !== 'number' ||
      !Number.isFinite(parsed.fetchedAtMs)
    ) {
      return null;
    }
    return { items: parsed.items, fetchedAtMs: parsed.fetchedAtMs };
  } catch {
    return null;
  }
}

function writeAnnouncementsLocalCache(entry: AnnouncementsCacheEntry): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ANNOUNCEMENTS_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

function getFreshAnnouncementsCache(): AnnouncementsCacheEntry | null {
  if (!announcementsCache) {
    announcementsCache = readAnnouncementsLocalCache();
  }
  if (announcementsCache && Date.now() - announcementsCache.fetchedAtMs < ANNOUNCEMENTS_TTL_MS) {
    return announcementsCache;
  }
  return null;
}

async function fetchAnnouncementsOnce(db: Firestore): Promise<AnnouncementRecord[]> {
  const fresh = getFreshAnnouncementsCache();
  if (fresh) return fresh.items;
  if (announcementsInFlight) return announcementsInFlight;

  announcementsInFlight = (async () => {
    const user = await ensureAnonymousAuth();
    if (!user) return announcementsCache?.items ?? [];
    const q = query(
      collection(db, 'announcements'),
      where('active', '==', true),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    const items: AnnouncementRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? ''),
        message: String(data.message ?? ''),
        rewardCoins: Math.max(0, Math.floor(Number(data.rewardCoins ?? 0))),
        rewardGems: Math.max(0, Math.floor(Number(data.rewardGems ?? 0))),
        active: data.active !== false,
        createdBy: String(data.createdBy ?? ''),
        createdAtMs: toMillis(data.createdAt),
      };
    });
    const entry: AnnouncementsCacheEntry = { items, fetchedAtMs: Date.now() };
    announcementsCache = entry;
    writeAnnouncementsLocalCache(entry);
    return items;
  })()
    .catch(() => announcementsCache?.items ?? [])
    .finally(() => {
      announcementsInFlight = null;
    });

  return announcementsInFlight;
}

/**
 * Quota-safe announcements loader: uses one-shot `getDocs` + 30-minute persistent
 * localStorage/in-memory TTL cache instead of a persistent `onSnapshot` listener.
 */
export function subscribeAnnouncements(
  onUpdate: (list: AnnouncementRecord[]) => void
): () => void {
  const db = getFirebaseDb();
  if (!db) {
    onUpdate([]);
    return () => {};
  }

  let disposed = false;
  const fresh = getFreshAnnouncementsCache();
  if (fresh) {
    onUpdate(fresh.items);
    return () => {
      disposed = true;
    };
  }

  void fetchAnnouncementsOnce(db).then((items) => {
    if (!disposed) onUpdate(items);
  });

  return () => {
    disposed = true;
  };
}

export function loadSeenAnnouncementIds(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(SEEN_ANNOUNCEMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function markAnnouncementSeen(id: string): string[] {
  const existing = loadSeenAnnouncementIds();
  if (existing.includes(id)) return existing;
  const next = [...existing, id].slice(-200);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SEEN_ANNOUNCEMENTS_KEY, JSON.stringify(next));
      void import('./persistenceService').then((m) => m.notifyLocalSaveWrite());
    }
  } catch {
    // Ignore storage errors
  }
  return next;
}
