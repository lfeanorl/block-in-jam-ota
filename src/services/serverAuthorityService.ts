import { connectFunctionsEmulator, getFunctions, httpsCallable, type Functions } from 'firebase/functions';
import { ensureAnonymousAuth, getFirebaseApp } from './firebaseService';

let functionsInstance: Functions | null = null;

function getFunctionsClient(): Functions | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!functionsInstance) {
    functionsInstance = getFunctions(app, 'europe-west1');
    const emuHost = String(import.meta.env.VITE_FUNCTIONS_EMULATOR_HOST ?? '').trim();
    if (emuHost) {
      const [host, portStr] = emuHost.split(':');
      const port = Number(portStr);
      if (host && Number.isFinite(port) && port > 0) {
        connectFunctionsEmulator(functionsInstance, host, port);
      }
    }
  }
  return functionsInstance;
}

function classifyCallableError(err: unknown): 'not_deployed' | 'already_claimed' | 'rate_limited' | 'invalid' | 'error' {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code ?? '') : '';
  if (code.includes('already-exists')) return 'already_claimed';
  if (code.includes('resource-exhausted')) return 'rate_limited';
  if (code.includes('invalid-argument')) return 'invalid';
  if (
    code.includes('not-found') ||
    code.includes('unimplemented') ||
    code.includes('internal') ||
    code.includes('unavailable')
  ) {
    return 'not_deployed';
  }
  return 'error';
}

export interface SubmitScoreRequest {
  score: number;
  name: string;
  country: string;
  frameId: string;
  movesCount?: number;
  durationSec?: number;
}

export type SubmitScoreResult =
  | { ok: true; finalScore: number; updated: boolean }
  | { ok: false; reason: 'not_deployed' | 'rate_limited' | 'invalid' | 'error' };

export async function callSubmitScore(payload: SubmitScoreRequest): Promise<SubmitScoreResult> {
  const fns = getFunctionsClient();
  if (!fns) return { ok: false, reason: 'not_deployed' };
  const user = await ensureAnonymousAuth();
  if (!user) return { ok: false, reason: 'error' };
  try {
    const fn = httpsCallable<SubmitScoreRequest, { ok: boolean; finalScore: number; updated: boolean }>(
      fns,
      'submitScore'
    );
    const res = await fn(payload);
    return {
      ok: true,
      finalScore: Math.max(0, Math.floor(Number(res.data?.finalScore ?? payload.score))),
      updated: Boolean(res.data?.updated),
    };
  } catch (err) {
    const c = classifyCallableError(err);
    return { ok: false, reason: c === 'already_claimed' ? 'error' : c };
  }
}

export type ClaimAnnouncementResult =
  | { ok: true; rewardCoins: number; rewardGems: number }
  | { ok: false; reason: 'already_claimed' | 'not_deployed' | 'invalid' | 'error' };

export async function callClaimAnnouncementReward(
  announcementId: string
): Promise<ClaimAnnouncementResult> {
  const fns = getFunctionsClient();
  if (!fns) return { ok: false, reason: 'not_deployed' };
  const user = await ensureAnonymousAuth();
  if (!user) return { ok: false, reason: 'error' };
  try {
    const fn = httpsCallable<
      { announcementId: string },
      { ok: boolean; rewardCoins: number; rewardGems: number }
    >(fns, 'claimAnnouncementReward');
    const res = await fn({ announcementId });
    return {
      ok: true,
      rewardCoins: Math.max(0, Math.floor(Number(res.data?.rewardCoins ?? 0))),
      rewardGems: Math.max(0, Math.floor(Number(res.data?.rewardGems ?? 0))),
    };
  } catch (err) {
    const c = classifyCallableError(err);
    return { ok: false, reason: c === 'rate_limited' ? 'error' : c };
  }
}

export interface ServerTimeResult {
  serverTimeMs: number;
  utcDateKey: string;
  secondsUntilNextUtcMidnight: number;
  clockSkewDetected: boolean;
}

export async function callGetServerTimeAndDaily(
  clientDateKey?: string
): Promise<ServerTimeResult | null> {
  const fns = getFunctionsClient();
  if (!fns) return null;
  const user = await ensureAnonymousAuth();
  if (!user) return null;
  try {
    const fn = httpsCallable<{ clientDateKey?: string }, ServerTimeResult>(
      fns,
      'getServerTimeAndDaily'
    );
    const res = await fn({ clientDateKey });
    if (!res.data || typeof res.data.utcDateKey !== 'string') return null;
    return res.data;
  } catch {
    return null;
  }
}

export interface VerifyReceiptRequest {
  platform: 'android' | 'ios';
  sku: string;
  receiptToken: string;
  transactionId: string;
}

export type VerifyReceiptResult =
  | { ok: true; sku: string; alreadyGranted: boolean }
  | { ok: false; reason: 'not_deployed' | 'invalid' | 'error' };

export async function callVerifyPurchaseReceipt(
  payload: VerifyReceiptRequest
): Promise<VerifyReceiptResult> {
  const fns = getFunctionsClient();
  if (!fns) return { ok: false, reason: 'not_deployed' };
  const user = await ensureAnonymousAuth();
  if (!user) return { ok: false, reason: 'error' };
  try {
    const fn = httpsCallable<VerifyReceiptRequest, { ok: boolean; sku: string; alreadyGranted: boolean }>(
      fns,
      'verifyPurchaseReceipt'
    );
    const res = await fn(payload);
    return {
      ok: true,
      sku: String(res.data?.sku ?? payload.sku),
      alreadyGranted: Boolean(res.data?.alreadyGranted),
    };
  } catch (err) {
    const c = classifyCallableError(err);
    return {
      ok: false,
      reason: c === 'already_claimed' || c === 'rate_limited' ? 'error' : c,
    };
  }
}
