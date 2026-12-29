import assert from 'node:assert/strict';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getCountFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  terminate,
} from 'firebase/firestore';

function parseHostPort(raw: string | undefined, fallbackHost: string, fallbackPort: number): [string, number] {
  if (!raw) return [fallbackHost, fallbackPort];
  const idx = raw.lastIndexOf(':');
  if (idx <= 0) return [raw, fallbackPort];
  const host = raw.slice(0, idx);
  const port = Number(raw.slice(idx + 1));
  return [host || fallbackHost, Number.isFinite(port) && port > 0 ? port : fallbackPort];
}

async function expectPermissionDenied(label: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
    assert.fail(`${label}: expected permission-denied, but operation succeeded`);
  } catch (err: unknown) {
    const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
    assert.equal(code, 'permission-denied', `${label}: expected permission-denied, got "${code || String(err)}"`);
    console.log(`[PASS] ${label} -> rejected (${code})`);
  }
}

async function main(): Promise<void> {
  const [fsHost, fsPort] = parseHostPort(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1', 8080);
  const [authHost, authPort] = parseHostPort(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1', 9099);

  const app = initializeApp({
    projectId: 'demo-block-in-jam',
    apiKey: 'demo-api-key',
  });

  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${authHost}:${authPort}`, { disableWarnings: true });

  const db = getFirestore(app);
  connectFirestoreEmulator(db, fsHost, fsPort);

  const cred = await signInAnonymously(auth);
  const uid = cred.user.uid;
  assert.ok(uid, 'Anonymous auth must return a UID');

  await setDoc(doc(db, 'leaderboard', uid), {
    uid,
    name: 'RuleTester',
    country: 'TR',
    score: 0,
    frameId: 'default-frame',
    updatedAt: serverTimestamp(),
  });
  console.log(`[SEED] leaderboard/${uid} created`);

  const colRef = collection(db, 'leaderboard');

  // 1. limit(100) must be ALLOWED
  const okSnap = await getDocs(query(colRef, orderBy('score', 'desc'), limit(100)));
  assert.ok(okSnap.size >= 1, `Expected at least 1 leaderboard row, got ${okSnap.size}`);
  console.log(`[PASS] leaderboard limit(100) -> allowed (${okSnap.size} doc)`);

  // 2. limit(101) must be DENIED
  await expectPermissionDenied('leaderboard limit(101)', () =>
    getDocs(query(colRef, orderBy('score', 'desc'), limit(101)))
  );

  // 3. unbounded getDocs must be DENIED
  await expectPermissionDenied('leaderboard unbounded getDocs', () => getDocs(colRef));

  // 4. getCountFromServer must be DENIED
  await expectPermissionDenied('leaderboard getCountFromServer', () => getCountFromServer(colRef));

  await terminate(db);
  console.log('\nALL FIRESTORE LEADERBOARD RULE CHECKS PASSED!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Firestore rules verification FAILED:', err);
  process.exit(1);
});
