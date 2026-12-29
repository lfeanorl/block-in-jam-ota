import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { getAdminFirebaseDb, toMillis } from './firebaseService';
import { APP_VERSION } from '../utils/appVersion';

export interface AdminOverviewStats {
  totalPlayers: number;
  totalPlayersCapped?: boolean;
  activeKeys: number;
  totalKeyUses: number;
  activeAnnouncements: number;
  appVersion: string;
}

export interface AdminPlayerRecord {
  uid: string;
  name: string;
  country: string;
  score: number;
  frameId: string;
  updatedAtMs: number;
}

export async function fetchAdminOverviewStats(): Promise<AdminOverviewStats> {
  const db = getAdminFirebaseDb();
  if (!db) {
    return {
      totalPlayers: 0,
      activeKeys: 0,
      totalKeyUses: 0,
      activeAnnouncements: 0,
      appVersion: APP_VERSION,
    };
  }

  const [playersSnap, keysSnap, annSnap] = await Promise.all([
    getDocs(query(collection(db, 'leaderboard'), limit(100))),
    getDocs(query(collection(db, 'gift_keys'), limit(100))),
    getDocs(query(collection(db, 'announcements'), limit(100))),
  ]);

  let activeKeys = 0;
  let totalKeyUses = 0;
  for (const d of keysSnap.docs) {
    const data = d.data();
    if (data.active !== false) activeKeys++;
    totalKeyUses += Math.max(0, Math.floor(Number(data.usedCount ?? 0)));
  }

  let activeAnnouncements = 0;
  for (const d of annSnap.docs) {
    if (d.data().active !== false) activeAnnouncements++;
  }

  return {
    totalPlayers: playersSnap.size,
    totalPlayersCapped: playersSnap.size >= 100,
    activeKeys,
    totalKeyUses,
    activeAnnouncements,
    appVersion: APP_VERSION,
  };
}

export async function listLeaderboardPlayersAdmin(maxRows = 100): Promise<AdminPlayerRecord[]> {
  const db = getAdminFirebaseDb();
  if (!db) return [];
  const safeLimit = Math.min(100, Math.max(1, Math.floor(maxRows)));
  const q = query(collection(db, 'leaderboard'), orderBy('score', 'desc'), limit(safeLimit));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      uid: d.id,
      name: String(data.name ?? 'Player'),
      country: String(data.country ?? 'TR'),
      score: Math.max(0, Math.floor(Number(data.score ?? 0))),
      frameId: String(data.frameId ?? 'default-frame'),
      updatedAtMs: toMillis(data.updatedAt),
    };
  });
}

export async function resetLeaderboardScoreAdmin(uid: string): Promise<void> {
  const db = getAdminFirebaseDb();
  if (!db) throw new Error('unconfigured');
  await updateDoc(doc(db, 'leaderboard', uid), {
    score: 0,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteLeaderboardPlayerAdmin(uid: string): Promise<void> {
  const db = getAdminFirebaseDb();
  if (!db) throw new Error('unconfigured');
  await deleteDoc(doc(db, 'leaderboard', uid));
}

export async function setAnnouncementActiveAdmin(id: string, active: boolean): Promise<void> {
  const db = getAdminFirebaseDb();
  if (!db) throw new Error('unconfigured');
  await updateDoc(doc(db, 'announcements', id), { active });
}
