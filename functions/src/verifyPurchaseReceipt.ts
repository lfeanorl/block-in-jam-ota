import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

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

interface VerifyReceiptInput {
  platform?: unknown;
  sku?: unknown;
  receiptToken?: unknown;
  transactionId?: unknown;
}

async function verifyWithStoreProvider(
  platform: 'android' | 'ios',
  sku: string,
  receiptToken: string
): Promise<boolean> {
  // Emulator-only deterministic test hook so unit tests can exercise entitlement persistence.
  if (process.env.FUNCTIONS_EMULATOR === 'true') {
    return receiptToken.startsWith('test_valid_');
  }

  // Production fail-closed skeleton until store verification secrets are wired:
  // - Android: Google Play Developer API (`purchases.products.get`) using GOOGLE_PLAY_SERVICE_ACCOUNT
  // - iOS: App Store Server API / verifyReceipt using APPLE_SHARED_SECRET
  // - Cross-platform alternative: RevenueCat REST API using REVENUECAT_API_KEY
  if (platform === 'android' && !process.env.GOOGLE_PLAY_SERVICE_ACCOUNT && !process.env.REVENUECAT_API_KEY) {
    throw new HttpsError('failed-precondition', `Receipt verifier not configured for ${platform}:${sku}`);
  }
  if (platform === 'ios' && !process.env.APPLE_SHARED_SECRET && !process.env.REVENUECAT_API_KEY) {
    throw new HttpsError('failed-precondition', `Receipt verifier not configured for ${platform}:${sku}`);
  }
  return false;
}

export const verifyPurchaseReceipt = onCall({ region: REGION }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const data = (request.data ?? {}) as VerifyReceiptInput;
  const platform = data.platform === 'android' || data.platform === 'ios' ? data.platform : null;
  const sku = typeof data.sku === 'string' ? data.sku.trim() : '';
  const receiptToken = typeof data.receiptToken === 'string' ? data.receiptToken.trim() : '';
  const transactionId = typeof data.transactionId === 'string' ? data.transactionId.trim() : '';

  if (!platform || !ALLOWED_SKUS.has(sku) || receiptToken.length < 6 || transactionId.length < 4 || transactionId.length > 128) {
    throw new HttpsError('invalid-argument', 'Invalid receipt verification payload.');
  }

  const isValid = await verifyWithStoreProvider(platform, sku, receiptToken);
  if (!isValid) {
    throw new HttpsError('permission-denied', 'Receipt verification failed.');
  }

  const db = getFirestore();
  const entRef = db.collection('entitlements').doc(uid);
  const txKey = `${platform}:${transactionId}`;

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(entRef);
    const existing = snap.data() ?? {};
    const processedTxIds: string[] = Array.isArray(existing.processedTxIds)
      ? existing.processedTxIds.filter((x): x is string => typeof x === 'string')
      : [];

    if (processedTxIds.includes(txKey)) {
      return { ok: true, sku, alreadyGranted: true };
    }

    const grantedSkus: string[] = Array.isArray(existing.grantedSkus)
      ? existing.grantedSkus.filter((x): x is string => typeof x === 'string')
      : [];
    const nextSkus = grantedSkus.includes(sku) ? grantedSkus : [...grantedSkus, sku];
    const nextTxIds = [...processedTxIds, txKey].slice(-500);

    tx.set(
      entRef,
      {
        uid,
        grantedSkus: nextSkus,
        processedTxIds: nextTxIds,
        lastSku: sku,
        lastPlatform: platform,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return { ok: true, sku, alreadyGranted: false };
  });
});
