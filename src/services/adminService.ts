import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { ENABLE_ADMIN_PANEL, LOCAL_ADMIN_EMAILS } from '../config/featureFlags';
import type { BoosterInventory } from '../core/EconomyStore';
import type { ThemeId } from '../core/ThemeConfig';
import {
  ensureAnonymousAuth,
  getAdminFirebaseAuth,
  getAdminFirebaseDb,
  getFirebaseDb,
  toMillis,
  type AnnouncementRecord,
} from './firebaseService';

export const PENDING_GIFT_REWARDS_KEY = 'block_in_jam_pending_gift_rewards_v1';

export interface AdminSession {
  email: string;
  isFounder: boolean;
  emailVerified: boolean;
}

export type AdminSignInError =
  | 'unconfigured'
  | 'invalid'
  | 'unauthorized'
  | 'too_many_requests'
  | 'network'
  | 'user_disabled'
  | 'generic';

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

export interface PendingGiftReward {
  code: string;
  reward: GiftRewardPayload;
  createdAtMs: number;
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

function isLocalAdminEmailAllowed(email: string): boolean {
  if (!ENABLE_ADMIN_PANEL) return false;
  const clean = email.trim().toLowerCase();
  return clean.length > 0 && LOCAL_ADMIN_EMAILS.includes(clean);
}

export async function getCurrentAdminSession(): Promise<AdminSession | null> {
  const auth = getAdminFirebaseAuth();
  if (!auth) return null;
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const user = auth.currentUser;
  if (!user || user.isAnonymous || !user.email) return null;
  try {
    if (typeof user.reload === 'function') {
      await user.reload().catch(() => {});
    }
    const tokenResult = await user.getIdTokenResult(true);
    const claims = tokenResult.claims;
    const lowerEmail = user.email.toLowerCase();
    const hasAdminClaim = claims.admin === true;
    const isLocalAllowed = isLocalAdminEmailAllowed(lowerEmail);
    if (!hasAdminClaim && !isLocalAllowed) return null;
    return {
      email: lowerEmail,
      isFounder: claims.founder === true || isLocalAllowed,
      emailVerified: user.emailVerified === true || claims.email_verified === true,
    };
  } catch {
    return null;
  }
}

/**
 * Signs into the isolated secondary Firebase app so admin sessions
 * never sign out or replace the local player's anonymous UID.
 * Clears any stale cached session first and refreshes the ID token (`getIdTokenResult(true)`).
 * Allows access when `claims.admin === true`, or in local `--mode admin` builds when the
 * signed-in email matches `VITE_LOCAL_ADMIN_EMAILS`.
 */
export async function signInAdmin(
  email: string,
  password: string
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: AdminSignInError; detail?: string }> {
  const auth = getAdminFirebaseAuth();
  if (!auth) return { ok: false, error: 'unconfigured' };
  const cleanEmail = email.trim().toLowerCase();
  try {
    if (auth.currentUser) {
      await signOut(auth).catch(() => {});
    }
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    if (typeof cred.user.reload === 'function') {
      await cred.user.reload().catch(() => {});
    }
    const tokenResult = await cred.user.getIdTokenResult(true);
    const claims = tokenResult.claims;
    const signedEmail = (cred.user.email ?? cleanEmail).toLowerCase();
    const hasAdminClaim = claims.admin === true;
    const isLocalAllowed = isLocalAdminEmailAllowed(signedEmail);
    if (!hasAdminClaim && !isLocalAllowed) {
      await signOut(auth);
      return { ok: false, error: 'unauthorized' };
    }
    return {
      ok: true,
      session: {
        email: signedEmail,
        isFounder: claims.founder === true || isLocalAllowed,
        emailVerified: cred.user.emailVerified === true || claims.email_verified === true,
      },
    };
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code ?? '') : '';
    if (code === 'auth/too-many-requests') return { ok: false, error: 'too_many_requests' };
    if (code === 'auth/network-request-failed') return { ok: false, error: 'network' };
    if (code === 'auth/user-disabled') return { ok: false, error: 'user_disabled' };
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found' ||
      code === 'auth/invalid-email'
    ) {
      return { ok: false, error: 'invalid' };
    }
    return { ok: false, error: 'generic', detail: code || undefined };
  }
}

export async function signOutAdmin(): Promise<void> {
  const auth = getAdminFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

// --- Admins CRUD (Founder only) ---
export async function listAdmins(): Promise<AdminRecord[]> {
  const db = getAdminFirebaseDb();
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
  const db = getAdminFirebaseDb();
  const actor = getAdminFirebaseAuth()?.currentUser?.email?.toLowerCase();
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
  const db = getAdminFirebaseDb();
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
  const db = getAdminFirebaseDb();
  const actor = getAdminFirebaseAuth()?.currentUser?.email?.toLowerCase();
  if (!db || !actor) throw new Error('unconfigured');
  const ref = await addDoc(collection(db, 'announcements'), {
    title: input.title.trim().slice(0, 120),
    message: input.message.trim().slice(0, 1000),
    rewardCoins: Math.max(0, Math.min(50000, Math.floor(input.rewardCoins))),
    rewardGems: Math.max(0, Math.min(1000, Math.floor(input.rewardGems))),
    active: true,
    createdBy: 'Block In Jam Team',
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function listAnnouncementsAdmin(): Promise<AnnouncementRecord[]> {
  const db = getAdminFirebaseDb();
  if (!db) return [];
  const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(100));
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
  const db = getAdminFirebaseDb();
  if (!db) throw new Error('unconfigured');
  await deleteDoc(doc(db, 'announcements', id));
}

// --- Gift Keys ---
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars (power of 2 => unbiased modulo)

function randomSegment(len: number): string {
  const bytes = new Uint8Array(len);
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    cryptoObj.getRandomValues(bytes);
  } else {
    for (let i = 0; i < len; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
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
  const db = getAdminFirebaseDb();
  const actor = getAdminFirebaseAuth()?.currentUser?.email?.toLowerCase();
  if (!db || !actor) throw new Error('unconfigured');
  const code = normalizeGiftCode(input.code);
  if (code.length < 4 || code.length > 32) throw new Error('invalid_code');
  const ref = doc(db, 'gift_keys', code);
  const existing = await getDoc(ref);
  if (existing.exists()) throw new Error('duplicate_code');

  const rawTheme = typeof input.rewardThemeId === 'string' ? input.rewardThemeId.trim() : '';
  const rewardThemeId = rawTheme.length > 0 ? (rawTheme as ThemeId) : null;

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
    rewardThemeId,
    createdBy: 'Block In Jam Team',
    createdAt: serverTimestamp(),
  });
  return code;
}

export async function listGiftKeys(): Promise<GiftKeyRecord[]> {
  const db = getAdminFirebaseDb();
  if (!db) return [];
  const q = query(collection(db, 'gift_keys'), orderBy('createdAt', 'desc'), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    const b = (data.rewardBoosters ?? {}) as Partial<GiftKeyBoosterRewards>;
    const rawTheme = typeof data.rewardThemeId === 'string' ? data.rewardThemeId.trim() : '';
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
      rewardThemeId: rawTheme.length > 0 ? (rawTheme as ThemeId) : null,
      createdBy: String(data.createdBy ?? ''),
      createdAtMs: toMillis(data.createdAt),
    };
  });
}

export async function revokeGiftKey(code: string): Promise<void> {
  const db = getAdminFirebaseDb();
  if (!db) throw new Error('unconfigured');
  await updateDoc(doc(db, 'gift_keys', code), { active: false });
}

// --- Local Crash-Recovery Queue for Redeemed Gift Rewards ---
function writePendingGiftRewards(list: PendingGiftReward[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (list.length === 0) {
      window.localStorage.removeItem(PENDING_GIFT_REWARDS_KEY);
    } else {
      window.localStorage.setItem(PENDING_GIFT_REWARDS_KEY, JSON.stringify(list));
    }
  } catch {
    // Ignore storage issues
  }
}

export function loadPendingGiftRewards(): PendingGiftReward[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(PENDING_GIFT_REWARDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is PendingGiftReward => Boolean(x && typeof x === 'object' && 'reward' in x))
      : [];
  } catch {
    return [];
  }
}

export function enqueuePendingGiftReward(code: string, reward: GiftRewardPayload): void {
  const list = loadPendingGiftRewards();
  if (list.some((item) => item.code === code)) return;
  list.push({ code, reward, createdAtMs: Date.now() });
  writePendingGiftRewards(list);
}

function sameRewardPayload(a: GiftRewardPayload, b: GiftRewardPayload): boolean {
  return (
    a.coins === b.coins &&
    a.gems === b.gems &&
    (a.themeId ?? null) === (b.themeId ?? null) &&
    (a.boosters.undo ?? 0) === (b.boosters.undo ?? 0) &&
    (a.boosters.hold ?? 0) === (b.boosters.hold ?? 0) &&
    (a.boosters.override ?? 0) === (b.boosters.override ?? 0) &&
    (a.boosters.hint ?? 0) === (b.boosters.hint ?? 0)
  );
}

export function dequeueMatchingPendingGiftReward(reward: GiftRewardPayload): void {
  const list = loadPendingGiftRewards();
  const idx = list.findIndex((item) => sameRewardPayload(item.reward, reward));
  if (idx < 0) return;
  list.splice(idx, 1);
  writePendingGiftRewards(list);
}

export function drainPendingGiftRewards(): PendingGiftReward[] {
  const list = loadPendingGiftRewards();
  if (list.length > 0) writePendingGiftRewards([]);
  return list;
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
      const rawTheme = typeof data.rewardThemeId === 'string' ? data.rewardThemeId.trim() : '';
      return {
        coins: Math.max(0, Math.floor(Number(data.rewardCoins ?? 0))),
        gems: Math.max(0, Math.floor(Number(data.rewardGems ?? 0))),
        boosters: {
          undo: Math.max(0, Math.floor(Number(b.undo ?? 0))),
          hold: Math.max(0, Math.floor(Number(b.hold ?? 0))),
          override: Math.max(0, Math.floor(Number(b.override ?? 0))),
          hint: Math.max(0, Math.floor(Number(b.hint ?? 0))),
        },
        themeId: rawTheme.length > 0 ? (rawTheme as ThemeId) : null,
      } satisfies GiftRewardPayload;
    });

    // Persist locally immediately so a crash before UI grants the reward cannot lose it.
    enqueuePendingGiftReward(code, reward);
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
