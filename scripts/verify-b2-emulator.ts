import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInAnonymously,
} from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  terminate,
} from 'firebase/firestore';
import {
  connectFunctionsEmulator,
  getFunctions,
  httpsCallable,
} from 'firebase/functions';

const require = createRequire(import.meta.url);
const admin = require('../functions/node_modules/firebase-admin');

function parseHostPort(raw: string | undefined, fallbackHost: string, fallbackPort: number): [string, number] {
  if (!raw) return [fallbackHost, fallbackPort];
  const idx = raw.lastIndexOf(':');
  if (idx <= 0) return [raw, fallbackPort];
  const host = raw.slice(0, idx);
  const port = Number(raw.slice(idx + 1));
  return [host || fallbackHost, Number.isFinite(port) && port > 0 ? port : fallbackPort];
}

async function expectErrorCode(label: string, expectedSubstr: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
    assert.fail(`${label}: expected error containing "${expectedSubstr}", but succeeded`);
  } catch (err: unknown) {
    const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
    assert.ok(
      code.includes(expectedSubstr),
      `${label}: expected code containing "${expectedSubstr}", got "${code || String(err)}"`
    );
    console.log(`[PASS] ${label} -> rejected (${code})`);
  }
}

async function main(): Promise<void> {
  const projectId = 'demo-block-in-jam';
  const [fsHost, fsPort] = parseHostPort(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1', 8082);
  const [authHost, authPort] = parseHostPort(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1', 9101);
  const [fnHost, fnPort] = parseHostPort(process.env.FUNCTIONS_EMULATOR_HOST, '127.0.0.1', 5002);

  // Admin SDK connected strictly to local emulators for test fixtures.
  process.env.FIRESTORE_EMULATOR_HOST = `${fsHost}:${fsPort}`;
  process.env.FIREBASE_AUTH_EMULATOR_HOST = `${authHost}:${authPort}`;
  admin.initializeApp({ projectId });
  const adminDb = admin.firestore();

  const app = initializeApp({ projectId, apiKey: 'demo-api-key' });
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${authHost}:${authPort}`, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, fsHost, fsPort);
  const fns = getFunctions(app, 'europe-west1');
  connectFunctionsEmulator(fns, fnHost, fnPort);

  // Seed one active announcement via Admin SDK (emulator only)
  await adminDb.collection('announcements').doc('ann_b2_test').set({
    title: 'Test Reward',
    message: 'Phase B2 reward claim check',
    rewardCoins: 50,
    rewardGems: 2,
    active: true,
    createdBy: 'emulator-seed',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // Sign in anonymous player
  const cred = await signInAnonymously(auth);
  const uid = cred.user.uid;

  // --- A. FIRESTORE RULES CHECKS ---
  const colRef = collection(db, 'leaderboard');

  // Seed valid profile-only leaderboard entry (score == 0)
  await setDoc(doc(db, 'leaderboard', uid), {
    uid,
    name: 'RuleTester',
    country: 'TR',
    score: 0,
    frameId: 'default-frame',
    updatedAt: serverTimestamp(),
  });
  console.log(`[PASS] leaderboard profile create (score=0) -> allowed`);

  // 1. limit(100) allowed
  const okSnap = await getDocs(query(colRef, orderBy('score', 'desc'), limit(100)));
  assert.ok(okSnap.size >= 1);
  console.log(`[PASS] leaderboard limit(100) -> allowed (${okSnap.size} doc)`);

  // 2-4. limit(101), unbounded, getCountFromServer denied
  await expectErrorCode('leaderboard limit(101)', 'permission-denied', () =>
    getDocs(query(colRef, orderBy('score', 'desc'), limit(101)))
  );
  await expectErrorCode('leaderboard unbounded getDocs', 'permission-denied', () => getDocs(colRef));
  await expectErrorCode('leaderboard getCountFromServer', 'permission-denied', () => getCountFromServer(colRef));

  // 5. Direct client score manipulation denied
  await expectErrorCode('client leaderboard score tamper', 'permission-denied', () =>
    setDoc(doc(db, 'leaderboard', uid), {
      uid,
      name: 'RuleTester',
      country: 'TR',
      score: 99999,
      frameId: 'default-frame',
      updatedAt: serverTimestamp(),
    })
  );

  // 6. Direct client write to claimedAnnouncements denied
  await expectErrorCode('client claimedAnnouncements write', 'permission-denied', () =>
    setDoc(doc(db, 'claimedAnnouncements', `${uid}_ann_b2_test`), {
      uid,
      announcementId: 'ann_b2_test',
      rewardCoins: 9999,
    })
  );

  // 7. Direct client write to entitlements denied
  await expectErrorCode('client entitlements write', 'permission-denied', () =>
    setDoc(doc(db, 'entitlements', uid), {
      uid,
      grantedSkus: ['remove_ads'],
    })
  );

  // --- B. CLOUD FUNCTIONS CHECKS (as anonymous player) ---
  const submitScoreFn = httpsCallable(fns, 'submitScore');
  const claimAnnFn = httpsCallable(fns, 'claimAnnouncementReward');
  const serverTimeFn = httpsCallable(fns, 'getServerTimeAndDaily');
  const verifyReceiptFn = httpsCallable(fns, 'verifyPurchaseReceipt');

  // 1. Valid submitScore
  const validScoreRes = (await submitScoreFn({
    score: 2450,
    name: 'RuleTester',
    country: 'TR',
    frameId: 'default-frame',
    movesCount: 25,
    durationSec: 60,
  })) as { data: { ok: boolean; finalScore: number; updated: boolean } };
  assert.equal(validScoreRes.data.ok, true);
  assert.equal(validScoreRes.data.finalScore, 2450);
  const lbAfter = await getDoc(doc(db, 'leaderboard', uid));
  assert.equal(lbAfter.data()?.score, 2450);
  console.log('[PASS] submitScore valid -> persisted score=2450');

  // 2. Rapid repeat -> rate-limited
  await expectErrorCode('submitScore rate-limit', 'resource-exhausted', () =>
    submitScoreFn({
      score: 2500,
      name: 'RuleTester',
      country: 'TR',
      frameId: 'default-frame',
      movesCount: 26,
      durationSec: 65,
    })
  );

  // 3. Impossible score -> invalid-argument
  await expectErrorCode('submitScore anti-cheat impossible score', 'invalid-argument', () =>
    submitScoreFn({
      score: 9999999,
      name: 'RuleTester',
      country: 'TR',
      frameId: 'default-frame',
      movesCount: 1,
      durationSec: 1,
    })
  );

  // 4. claimAnnouncementReward once -> allowed; twice -> already-exists
  const claim1 = (await claimAnnFn({ announcementId: 'ann_b2_test' })) as {
    data: { ok: boolean; rewardCoins: number; rewardGems: number };
  };
  assert.equal(claim1.data.ok, true);
  assert.equal(claim1.data.rewardCoins, 50);
  assert.equal(claim1.data.rewardGems, 2);
  console.log('[PASS] claimAnnouncementReward first -> allowed (50 coins, 2 gems)');

  await expectErrorCode('claimAnnouncementReward duplicate', 'already-exists', () =>
    claimAnnFn({ announcementId: 'ann_b2_test' })
  );

  // 5. getServerTimeAndDaily detects spoofed client clock
  const timeRes = (await serverTimeFn({ clientDateKey: '2099-01-01' })) as {
    data: { serverTimeMs: number; utcDateKey: string; clockSkewDetected: boolean };
  };
  assert.match(timeRes.data.utcDateKey, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(timeRes.data.clockSkewDetected, true);
  console.log(`[PASS] getServerTimeAndDaily -> utc=${timeRes.data.utcDateKey}, clockSkewDetected=true`);

  // 6. verifyPurchaseReceipt valid emulator token + idempotent replay
  const rec1 = (await verifyReceiptFn({
    platform: 'android',
    sku: 'remove_ads',
    receiptToken: 'test_valid_receipt_token_123',
    transactionId: 'tx_emu_001',
  })) as { data: { ok: boolean; sku: string; alreadyGranted: boolean } };
  assert.equal(rec1.data.ok, true);
  assert.equal(rec1.data.alreadyGranted, false);
  const entSnap = await getDoc(doc(db, 'entitlements', uid));
  assert.ok(entSnap.data()?.grantedSkus?.includes('remove_ads'));
  console.log('[PASS] verifyPurchaseReceipt first -> entitlements granted');

  const rec2 = (await verifyReceiptFn({
    platform: 'android',
    sku: 'remove_ads',
    receiptToken: 'test_valid_receipt_token_123',
    transactionId: 'tx_emu_001',
  })) as { data: { ok: boolean; sku: string; alreadyGranted: boolean } };
  assert.equal(rec2.data.alreadyGranted, true);
  console.log('[PASS] verifyPurchaseReceipt replay -> idempotent (alreadyGranted=true)');

  // --- C. HARDCODED FOUNDER EMAIL REMOVED CHECK ---
  const founderApp = initializeApp({ projectId, apiKey: 'demo-api-key' }, 'no-claim-founder');
  const founderAuth = getAuth(founderApp);
  connectAuthEmulator(founderAuth, `http://${authHost}:${authPort}`, { disableWarnings: true });
  const founderDb = getFirestore(founderApp);
  connectFirestoreEmulator(founderDb, fsHost, fsPort);
  await createUserWithEmailAndPassword(founderAuth, 'yunuscelix6@gmail.com', 'TestPass123!');

  await expectErrorCode('legacy founder email WITHOUT admin claim', 'permission-denied', () =>
    setDoc(doc(founderDb, 'announcements', 'should_fail'), {
      title: 'Nope',
      message: 'Should be rejected',
      rewardCoins: 0,
      rewardGems: 0,
      active: true,
      createdBy: 'test',
      createdAt: serverTimestamp(),
    })
  );

  await terminate(db);
  await terminate(founderDb);
  console.log('\nALL PHASE B2 RULES + FUNCTIONS EMULATOR CHECKS PASSED!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Phase B2 emulator verification FAILED:', err);
  process.exit(1);
});
