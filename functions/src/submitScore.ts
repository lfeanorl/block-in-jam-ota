import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

const REGION = 'europe-west1';
const MAX_SCORE = 10_000_000;
const MIN_SUBMIT_INTERVAL_MS = 5_000;
const MAX_SCORE_PER_MOVE = 25_000;
const MAX_SCORE_PER_SEC = 10_000;
const COUNTRY_RE = /^[A-Z]{2}$/;

interface SubmitScoreInput {
  score?: unknown;
  name?: unknown;
  country?: unknown;
  frameId?: unknown;
  movesCount?: unknown;
  durationSec?: unknown;
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
}

export const submitScore = onCall({ region: REGION }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const data = (request.data ?? {}) as SubmitScoreInput;
  const rawScore = Number(data.score);
  if (!Number.isFinite(rawScore) || !Number.isInteger(rawScore) || rawScore < 0 || rawScore > MAX_SCORE) {
    throw new HttpsError('invalid-argument', 'Score must be an integer between 0 and 10,000,000.');
  }

  const name = sanitizeName(data.name);
  if (name.length < 1 || name.length > 16) {
    throw new HttpsError('invalid-argument', 'Invalid display name.');
  }

  const country = typeof data.country === 'string' ? data.country.trim().toUpperCase() : '';
  if (!COUNTRY_RE.test(country)) {
    throw new HttpsError('invalid-argument', 'Country must be a 2-letter ISO code.');
  }

  const frameId = typeof data.frameId === 'string' ? data.frameId.trim().slice(0, 32) : '';
  if (frameId.length < 1 || frameId.length > 32) {
    throw new HttpsError('invalid-argument', 'Invalid frameId.');
  }

  // Optional anti-cheat sanity bounds on moves/duration
  if (data.movesCount !== undefined) {
    const moves = Number(data.movesCount);
    if (!Number.isFinite(moves) || moves < 0 || (moves > 0 && rawScore > moves * MAX_SCORE_PER_MOVE)) {
      throw new HttpsError('invalid-argument', 'Score exceeds plausible moves ratio.');
    }
    if (moves === 0 && rawScore > 0) {
      throw new HttpsError('invalid-argument', 'Non-zero score cannot have 0 moves.');
    }
  }
  if (data.durationSec !== undefined) {
    const dur = Number(data.durationSec);
    if (!Number.isFinite(dur) || dur < 0 || (dur > 0 && rawScore > dur * MAX_SCORE_PER_SEC)) {
      throw new HttpsError('invalid-argument', 'Score exceeds plausible duration ratio.');
    }
    if (dur < 2 && rawScore > 5000) {
      throw new HttpsError('invalid-argument', 'Score achieved impossibly fast.');
    }
  }

  const db = getFirestore();
  const rateRef = db.collection('scoreRateLimits').doc(uid);
  const entryRef = db.collection('leaderboard').doc(uid);
  const nowMs = Date.now();

  return db.runTransaction(async (tx) => {
    const [rateSnap, entrySnap] = await Promise.all([tx.get(rateRef), tx.get(entryRef)]);
    if (rateSnap.exists) {
      const lastMs = Number(rateSnap.data()?.lastSubmittedAtMs ?? 0);
      if (Number.isFinite(lastMs) && nowMs - lastMs < MIN_SUBMIT_INTERVAL_MS) {
        throw new HttpsError('resource-exhausted', 'Rate limit exceeded. Try again shortly.');
      }
    }

    const prevScore = entrySnap.exists ? Math.max(0, Math.floor(Number(entrySnap.data()?.score ?? 0))) : 0;
    const finalScore = Math.max(prevScore, rawScore);
    const ts = FieldValue.serverTimestamp();

    tx.set(rateRef, { lastSubmittedAtMs: nowMs, updatedAt: ts }, { merge: true });
    tx.set(entryRef, {
      uid,
      name,
      country,
      score: finalScore,
      frameId,
      updatedAt: ts,
    });

    return {
      ok: true,
      finalScore,
      updated: !entrySnap.exists || rawScore > prevScore,
    };
  });
});
