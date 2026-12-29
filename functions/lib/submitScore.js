"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.submitScore = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const REGION = 'europe-west1';
const MAX_SCORE = 10_000_000;
const MIN_SUBMIT_INTERVAL_MS = 5_000;
const MAX_SCORE_PER_MOVE = 25_000;
const MAX_SCORE_PER_SEC = 10_000;
const COUNTRY_RE = /^[A-Z]{2}$/;
function sanitizeName(raw) {
    if (typeof raw !== 'string')
        return '';
    return raw
        .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 16);
}
exports.submitScore = (0, https_1.onCall)({ region: REGION }, async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    const data = (request.data ?? {});
    const rawScore = Number(data.score);
    if (!Number.isFinite(rawScore) || !Number.isInteger(rawScore) || rawScore < 0 || rawScore > MAX_SCORE) {
        throw new https_1.HttpsError('invalid-argument', 'Score must be an integer between 0 and 10,000,000.');
    }
    const name = sanitizeName(data.name);
    if (name.length < 1 || name.length > 16) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid display name.');
    }
    const country = typeof data.country === 'string' ? data.country.trim().toUpperCase() : '';
    if (!COUNTRY_RE.test(country)) {
        throw new https_1.HttpsError('invalid-argument', 'Country must be a 2-letter ISO code.');
    }
    const frameId = typeof data.frameId === 'string' ? data.frameId.trim().slice(0, 32) : '';
    if (frameId.length < 1 || frameId.length > 32) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid frameId.');
    }
    // Optional anti-cheat sanity bounds on moves/duration
    if (data.movesCount !== undefined) {
        const moves = Number(data.movesCount);
        if (!Number.isFinite(moves) || moves < 0 || (moves > 0 && rawScore > moves * MAX_SCORE_PER_MOVE)) {
            throw new https_1.HttpsError('invalid-argument', 'Score exceeds plausible moves ratio.');
        }
        if (moves === 0 && rawScore > 0) {
            throw new https_1.HttpsError('invalid-argument', 'Non-zero score cannot have 0 moves.');
        }
    }
    if (data.durationSec !== undefined) {
        const dur = Number(data.durationSec);
        if (!Number.isFinite(dur) || dur < 0 || (dur > 0 && rawScore > dur * MAX_SCORE_PER_SEC)) {
            throw new https_1.HttpsError('invalid-argument', 'Score exceeds plausible duration ratio.');
        }
        if (dur < 2 && rawScore > 5000) {
            throw new https_1.HttpsError('invalid-argument', 'Score achieved impossibly fast.');
        }
    }
    const db = (0, firestore_1.getFirestore)();
    const rateRef = db.collection('scoreRateLimits').doc(uid);
    const entryRef = db.collection('leaderboard').doc(uid);
    const nowMs = Date.now();
    return db.runTransaction(async (tx) => {
        const [rateSnap, entrySnap] = await Promise.all([tx.get(rateRef), tx.get(entryRef)]);
        if (rateSnap.exists) {
            const lastMs = Number(rateSnap.data()?.lastSubmittedAtMs ?? 0);
            if (Number.isFinite(lastMs) && nowMs - lastMs < MIN_SUBMIT_INTERVAL_MS) {
                throw new https_1.HttpsError('resource-exhausted', 'Rate limit exceeded. Try again shortly.');
            }
        }
        const prevScore = entrySnap.exists ? Math.max(0, Math.floor(Number(entrySnap.data()?.score ?? 0))) : 0;
        const finalScore = Math.max(prevScore, rawScore);
        const ts = firestore_1.FieldValue.serverTimestamp();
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
//# sourceMappingURL=submitScore.js.map