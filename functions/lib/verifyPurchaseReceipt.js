"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyPurchaseReceipt = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const REGION = 'europe-west1';
const ALLOWED_SKUS = new Set([
    'no_ads',
    'gems_handful',
    'gems_pouch',
    'gems_vault',
    'gems_80',
    'gems_250',
    'gems_700',
    'gems_1600',
    'starter_pack',
    'gold_vault',
    'mega_pack',
    'remove_ads',
]);
async function verifyWithStoreProvider(platform, sku, receiptToken) {
    // Emulator-only deterministic test hook so unit tests can exercise entitlement persistence.
    if (process.env.FUNCTIONS_EMULATOR === 'true') {
        return receiptToken.startsWith('test_valid_');
    }
    // Production fail-closed skeleton until store verification secrets are wired:
    // - Android: Google Play Developer API (`purchases.products.get`) using GOOGLE_PLAY_SERVICE_ACCOUNT
    // - iOS: App Store Server API / verifyReceipt using APPLE_SHARED_SECRET
    // - Cross-platform alternative: RevenueCat REST API using REVENUECAT_API_KEY
    if (platform === 'android' && !process.env.GOOGLE_PLAY_SERVICE_ACCOUNT && !process.env.REVENUECAT_API_KEY) {
        throw new https_1.HttpsError('failed-precondition', `Receipt verifier not configured for ${platform}:${sku}`);
    }
    if (platform === 'ios' && !process.env.APPLE_SHARED_SECRET && !process.env.REVENUECAT_API_KEY) {
        throw new https_1.HttpsError('failed-precondition', `Receipt verifier not configured for ${platform}:${sku}`);
    }
    return false;
}
exports.verifyPurchaseReceipt = (0, https_1.onCall)({ region: REGION }, async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    const data = (request.data ?? {});
    const platform = data.platform === 'android' || data.platform === 'ios' ? data.platform : null;
    const sku = typeof data.sku === 'string' ? data.sku.trim() : '';
    const receiptToken = typeof data.receiptToken === 'string' ? data.receiptToken.trim() : '';
    const transactionId = typeof data.transactionId === 'string' ? data.transactionId.trim() : '';
    if (!platform || !ALLOWED_SKUS.has(sku) || receiptToken.length < 6 || transactionId.length < 4 || transactionId.length > 128) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid receipt verification payload.');
    }
    const isValid = await verifyWithStoreProvider(platform, sku, receiptToken);
    if (!isValid) {
        throw new https_1.HttpsError('permission-denied', 'Receipt verification failed.');
    }
    const db = (0, firestore_1.getFirestore)();
    const entRef = db.collection('entitlements').doc(uid);
    const txKey = `${platform}:${transactionId}`;
    return db.runTransaction(async (tx) => {
        const snap = await tx.get(entRef);
        const existing = snap.data() ?? {};
        const processedTxIds = Array.isArray(existing.processedTxIds)
            ? existing.processedTxIds.filter((x) => typeof x === 'string')
            : [];
        if (processedTxIds.includes(txKey)) {
            return { ok: true, sku, alreadyGranted: true };
        }
        const grantedSkus = Array.isArray(existing.grantedSkus)
            ? existing.grantedSkus.filter((x) => typeof x === 'string')
            : [];
        const nextSkus = grantedSkus.includes(sku) ? grantedSkus : [...grantedSkus, sku];
        const nextTxIds = [...processedTxIds, txKey].slice(-500);
        tx.set(entRef, {
            uid,
            grantedSkus: nextSkus,
            processedTxIds: nextTxIds,
            lastSku: sku,
            lastPlatform: platform,
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        }, { merge: true });
        return { ok: true, sku, alreadyGranted: false };
    });
});
//# sourceMappingURL=verifyPurchaseReceipt.js.map