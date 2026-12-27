import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { FOUNDER_ADMIN_EMAIL } from '../config/firebaseConfig';
import type { BoosterInventory } from '../core/EconomyStore';
import type { ThemeId } from '../core/ThemeConfig';
import {
  ensureAnonymousAuth,
  getFirebaseAuth,
  getFirebaseDb,
  toMillis,
  type AnnouncementRecord,
} from './firebaseService';

export interface AdminSession {
  email: string;
  isFounder: boolean;
}

export interface AdminRecord {
  email: string;
  active: boolean;
  addedBy: string;
  createdAtMs: number;
}

export interface GiftKeyBoosterRewards {
  undo: number;
  hold: number;
  override: number;
  hint: number;
}

export interface GiftKeyRecord {
  code: string;
  active: boolean;
  maxUses: number; // 0 = unlimited
  usedCount: number;
  rewardCoins: number;
  rewardGems: number;
  rewardBoosters: GiftKeyBoosterRewards;
  rewardThemeId: ThemeId | null;
  createdBy: string;
  createdAtMs: number;
}

export interface CreateGiftKeyInput {
  code: string;
  maxUses: number;
  rewardCoins: number;
  rewardGems: number;
  rewardBoosters: Partial<GiftKeyBoosterRewards>;
  rewardThemeId: ThemeId | null;
}

export interface GiftRewardPayload {
  coins: number;
  gems: number;
  boosters: Partial<BoosterInventory>;
  themeId: ThemeId | null;
}

export type RedeemKeyResult =
  | { ok: true; code: string; reward: GiftRewardPayload }
  | {
      ok: false;
      error:
        | 'unconfigured'
        | 'invalid_code'
        | 'not_found'
        | 'inactive'
        | 'limit_reached'
        | 'already_redeemed'
        | 'network';
    };

export function isFounderEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === FOUNDER_ADMIN_EMAIL.toLowerCase());
}

export async function checkAdminAccess(
  email: string
): Promise<{ allowed: boolean; isFounder: boolean }> {
  const clean = email.trim().toLowerCase();
  if (!clean) return { allowed: false, isFounder: false };
  if (isFounderEmail(clean)) return { allowed: true, isFounder: true };
  const db = getFirebaseDb();
  if (!db) return { allowed: false, isFounder: false };
  try {
    const snap = await getDoc(doc(db, 'admins', clean));
    return { allowed: snap.exists() && snap.data().active === true, isFounder: false };
  } catch {
    return { allowed: false, isFounder: false };
  }
}

export async function getCurrentAdminSession(): Promise<AdminSession | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const user = auth.currentUser;
  if (!user || user.isAnonymous || !user.email) return null;
  const access = await checkAdminAccess(user.email);
  if (!access.allowed) return null;
  return { email: user.email.toLowerCase(), isFounder: access.isFounder };
}

export async function signInAdmin(
  email: string,
  password: string
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: 'unconfigured' | 'invalid' | 'unauthorized' }> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: 'unconfigured' };
  const cleanEmail = email.trim().toLowerCase();
  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    const signedEmail = cred.user.email ?? cleanEmail;
    const access = await checkAdminAccess(signedEmail);
    if (!access.allowed) {
      await signOut(auth);
      await ensureAnonymousAuth();
      return { ok: false, error: 'unauthorized' };
    }
    return { ok: true, session: { email: signedEmail.toLowerCase(), isFounder: access.isFounder } };
  } catch {
    return { ok: false, error: 'invalid' };
  }
}

export async function signOutAdmin(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  try {
    await signOut(auth);
  } finally {
    await ensureAnonymousAuth();
  }
}

// --- Admins CRUD (Founder only) ---
export async function listAdmins(): Promise<AdminRecord[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const snap = await getDocs(collection(db, 'admins'));
  return snap.docs
    .map((d) => {
      const data = d.data();
      return {
        email: String(data.email ?? d.id),
        active: data.active === true,
        addedBy: String(data.addedBy ?? ''),
        createdAtMs: toMillis(data.createdAt),
      };
    })
    .sort((a, b) => a.email.localeCompare(b.email));
}

export async function addAdmin(email: string): Promise<void> {
  const db = getFirebaseDb();
  const actor = getFirebaseAuth()?.currentUser?.email?.toLowerCase();
  if (!db || !actor) throw new Error('unconfigured');
  const clean = email.trim().toLowerCase();
  if (!clean.includes('@') || !clean.includes('.')) throw new Error('invalid_email');
  await setDoc(doc(db, 'admins', clean), {
    email: clean,
    active: true,
    addedBy: actor,
    createdAt: serverTimestamp(),
  });
}

export async function removeAdmin(email: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('unconfigured');
  await deleteDoc(doc(db, 'admins', email.trim().toLowerCase()));
}

// --- Announcements CRUD ---
export async function createAnnouncement(input: {
  title: string;
  message: string;
  rewardCoins: number;
  rewardGems: number;
}): Promise<string> {
  const db = getFirebaseDb();
  const actor = getFirebaseAuth()?.currentUser?.email?.toLowerCase();
  if (!db || !actor) throw new Error('unconfigured');
  const ref = await addDoc(collection(db, 'announcements'), {
    title: input.title.trim().slice(0, 120),
    message: input.message.trim().slice(0, 1000),
    rewardCoins: Math.max(0, Math.floor(input.rewardCoins)),
    rewardGems: Math.max(0, Math.floor(input.rewardGems)),
    active: true,
    createdBy: 'Block In Jam Team',
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function listAnnouncementsAdmin(): Promise<AnnouncementRecord[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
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
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('unconfigured');
  await deleteDoc(doc(db, 'announcements', id));
}

// --- Gift Keys ---
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomSegment(len: number): string {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function generateGiftCode(): string {
  return `BIJ-${randomSegment(4)}-${randomSegment(4)}`;
}

export function normalizeGiftCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export async function createGiftKey(input: CreateGiftKeyInput): Promise<string> {
  const db = getFirebaseDb();
  const actor = getFirebaseAuth()?.currentUser?.email?.toLowerCase();
  if (!db || !actor) throw new Error('unconfigured');
  const code = normalizeGiftCode(input.code);
  if (code.length < 4 || code.length > 32) throw new Error('invalid_code');
  const ref = doc(db, 'gift_keys', code);
  const existing = await getDoc(ref);
  if (existing.exists()) throw new Error('duplicate_code');

  await setDoc(ref, {
    code,
    active: true,
    maxUses: Math.max(0, Math.floor(input.maxUses)),
    usedCount: 0,
    rewardCoins: Math.max(0, Math.floor(input.rewardCoins)),
    rewardGems: Math.max(0, Math.floor(input.rewardGems)),
    rewardBoosters: {
      undo: Math.max(0, Math.floor(input.rewardBoosters.undo ?? 0)),
      hold: Math.max(0, Math.floor(input.rewardBoosters.hold ?? 0)),
      override: Math.max(0, Math.floor(input.rewardBoosters.override ?? 0)),
      hint: Math.max(0, Math.floor(input.rewardBoosters.hint ?? 0)),
    },
    rewardThemeId: input.rewardThemeId ?? null,
    createdBy: actor,
    createdAt: serverTimestamp(),
  });
  return code;
}

export async function listGiftKeys(): Promise<GiftKeyRecord[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const q = query(collection(db, 'gift_keys'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    const b = (data.rewardBoosters ?? {}) as Partial<GiftKeyBoosterRewards>;
    return {
      code: String(data.code ?? d.id),
      active: data.active !== false,
      maxUses: Math.max(0, Math.floor(Number(data.maxUses ?? 0))),
      usedCount: Math.max(0, Math.floor(Number(data.usedCount ?? 0))),
      rewardCoins: Math.max(0, Math.floor(Number(data.rewardCoins ?? 0))),
      rewardGems: Math.max(0, Math.floor(Number(data.rewardGems ?? 0))),
      rewardBoosters: {
        undo: Math.max(0, Math.floor(Number(b.undo ?? 0))),
        hold: Math.max(0, Math.floor(Number(b.hold ?? 0))),
        override: Math.max(0, Math.floor(Number(b.override ?? 0))),
        hint: Math.max(0, Math.floor(Number(b.hint ?? 0))),
      },
      rewardThemeId: typeof data.rewardThemeId === 'string' ? (data.rewardThemeId as ThemeId) : null,
      createdBy: String(data.createdBy ?? ''),
      createdAtMs: toMillis(data.createdAt),
    };
  });
}

export async function revokeGiftKey(code: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('unconfigured');
  await updateDoc(doc(db, 'gift_keys', code), { active: false });
}

export async function redeemGiftKey(rawCode: string): Promise<RedeemKeyResult> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'unconfigured' };
  const code = normalizeGiftCode(rawCode);
  if (code.length < 4 || code.length > 32) return { ok: false, error: 'invalid_code' };

  const user = await ensureAnonymousAuth();
  if (!user) return { ok: false, error: 'network' };

  const keyRef = doc(db, 'gift_keys', code);
  const redRef = doc(db, 'gift_keys', code, 'redemptions', user.uid);

  try {
    const reward = await runTransaction(db, async (tx) => {
      const keySnap = await tx.get(keyRef);
      if (!keySnap.exists()) throw new Error('not_found');
      const data = keySnap.data();
      if (data.active !== true) throw new Error('inactive');
      const maxUses = Math.max(0, Math.floor(Number(data.maxUses ?? 0)));
      const usedCount = Math.max(0, Math.floor(Number(data.usedCount ?? 0)));
      if (maxUses > 0 && usedCount >= maxUses) throw new Error('limit_reached');

      const redSnap = await tx.get(redRef);
      if (redSnap.exists()) throw new Error('already_redeemed');

      tx.update(keyRef, { usedCount: usedCount + 1 });
      tx.set(redRef, { uid: user.uid, code, redeemedAt: serverTimestamp() });

      const b = (data.rewardBoosters ?? {}) as Partial<GiftKeyBoosterRewards>;
      return {
        coins: Math.max(0, Math.floor(Number(data.rewardCoins ?? 0))),
        gems: Math.max(0, Math.floor(Number(data.rewardGems ?? 0))),
        boosters: {
          undo: Math.max(0, Math.floor(Number(b.undo ?? 0))),
          hold: Math.max(0, Math.floor(Number(b.hold ?? 0))),
          override: Math.max(0, Math.floor(Number(b.override ?? 0))),
          hint: Math.max(0, Math.floor(Number(b.hint ?? 0))),
        },
        themeId: typeof data.rewardThemeId === 'string' ? (data.rewardThemeId as ThemeId) : null,
      } satisfies GiftRewardPayload;
    });

    return { ok: true, code, reward };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (
      msg === 'not_found' ||
      msg === 'inactive' ||
      msg === 'limit_reached' ||
      msg === 'already_redeemed'
    ) {
      return { ok: false, error: msg };
    }
    return { ok: false, error: 'network' };
  }
}
