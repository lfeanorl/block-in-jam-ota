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

export const SEEN_ANNOUNCEMENTS_KEY = 'block_in_jam_seen_announcements_v1';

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

function initInstances(): void {
  if (!isFirebaseConfigured() || appInstance) return;
  appInstance = initializeApp(firebaseConfig);
  authInstance = getAuth(appInstance);
  dbInstance = getFirestore(appInstance);
}

export function getFirebaseAuth(): Auth | null {
  initInstances();
  return authInstance;
}

export function getFirebaseDb(): Firestore | null {
  initInstances();
  return dbInstance;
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

const ANNOUNCEMENTS_TTL_MS = 3 * 60 * 1000; // 3-minute in-memory cache
let announcementsCache: { items: AnnouncementRecord[]; fetchedAtMs: number } | null = null;
let announcementsInFlight: Promise<AnnouncementRecord[]> | null = null;

async function fetchAnnouncementsOnce(db: Firestore): Promise<AnnouncementRecord[]> {
  if (announcementsCache && Date.now() - announcementsCache.fetchedAtMs < ANNOUNCEMENTS_TTL_MS) {
    return announcementsCache.items;
  }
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
    announcementsCache = { items, fetchedAtMs: Date.now() };
    return items;
  })()
    .catch(() => announcementsCache?.items ?? [])
    .finally(() => {
      announcementsInFlight = null;
    });

  return announcementsInFlight;
}

/**
 * Quota-safe announcements loader: uses one-shot `getDocs` + 3-minute TTL cache
 * instead of keeping a persistent `onSnapshot` listener open per player.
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
  if (announcementsCache && Date.now() - announcementsCache.fetchedAtMs < ANNOUNCEMENTS_TTL_MS) {
    onUpdate(announcementsCache.items);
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
