"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getServerTimeAndDaily = void 0;
const https_1 = require("firebase-functions/v2/https");
const REGION = 'europe-west1';
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
function formatUtcDateKey(date) {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}
exports.getServerTimeAndDaily = (0, https_1.onCall)({ region: REGION }, async (request) => {
    if (!request.auth?.uid) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    const now = new Date();
    const serverTimeMs = now.getTime();
    const utcDateKey = formatUtcDateKey(now);
    const nextUtcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0);
    const secondsUntilNextUtcMidnight = Math.max(0, Math.floor((nextUtcMidnight - serverTimeMs) / 1000));
    const data = (request.data ?? {});
    const clientDateKey = typeof data.clientDateKey === 'string' ? data.clientDateKey.trim() : '';
    let clockSkewDetected = false;
    if (DATE_KEY_RE.test(clientDateKey)) {
        const clientMs = Date.parse(`${clientDateKey}T00:00:00Z`);
        const serverDayMs = Date.parse(`${utcDateKey}T00:00:00Z`);
        if (Number.isFinite(clientMs) && Number.isFinite(serverDayMs)) {
            const diffDays = Math.abs(clientMs - serverDayMs) / (24 * 60 * 60 * 1000);
            // Local timezones vary at most ±1 day from UTC; >1 day indicates clock tampering.
            clockSkewDetected = diffDays > 1;
        }
    }
    return {
        serverTimeMs,
        utcDateKey,
        secondsUntilNextUtcMidnight,
        clockSkewDetected,
    };
});
//# sourceMappingURL=getServerTimeAndDaily.js.map