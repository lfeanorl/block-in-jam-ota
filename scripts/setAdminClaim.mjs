#!/usr/bin/env node
/**
 * Local-only CLI script to grant Firebase Auth custom claims (`admin`, `founder`)
 * to a verified operator account. NEVER import this file from `src/` or commit
 * service-account JSON keys to the repository.
 *
 * Usage:
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
 *   node scripts/setAdminClaim.mjs --email admin@example.com --founder --verify-email
 *   node scripts/setAdminClaim.mjs --uid <FIREBASE_UID>
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx < 0 || idx + 1 >= process.argv.length) return null;
  return process.argv[idx + 1];
}

async function main() {
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!credPath || !fs.existsSync(credPath)) {
    console.error(
      'ERROR: Set GOOGLE_APPLICATION_CREDENTIALS to a valid service account JSON path.'
    );
    process.exit(1);
  }

  const email = getArg('--email');
  const uidArg = getArg('--uid');
  const isFounder = process.argv.includes('--founder');
  const verifyEmail = process.argv.includes('--verify-email');
  const revoke = process.argv.includes('--revoke');

  if (!email && !uidArg) {
    console.error('ERROR: Provide either --email <address> or --uid <uid>.');
    process.exit(1);
  }

  let adminApp;
  let adminAuth;
  try {
    adminApp = require('../functions/node_modules/firebase-admin/app');
    adminAuth = require('../functions/node_modules/firebase-admin/auth');
  } catch {
    console.error(
      'ERROR: Could not load firebase-admin from functions/node_modules. Run `npm install` inside functions/ first.'
    );
    process.exit(1);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  adminApp.initializeApp({
    credential: adminApp.cert(serviceAccount),
  });

  const auth = adminAuth.getAuth();
  const user = email ? await auth.getUserByEmail(email.trim().toLowerCase()) : await auth.getUser(uidArg);

  if (verifyEmail && !user.emailVerified) {
    await auth.updateUser(user.uid, { emailVerified: true });
    console.log(`Marked emailVerified=true for ${user.uid}`);
  }

  const nextClaims = revoke
    ? { admin: null, founder: null }
    : { admin: true, ...(isFounder ? { founder: true } : { founder: false }) };

  await auth.setCustomUserClaims(user.uid, nextClaims);
  console.log(
    revoke
      ? `Revoked admin/founder claims for uid=${user.uid} (${user.email ?? 'no-email'}).`
      : `Assigned claims ${JSON.stringify(nextClaims)} to uid=${user.uid} (${user.email ?? 'no-email'}).`
  );
  console.log(
    'Next step: Operator must sign out and sign back in (or call user.getIdToken(true)) to refresh ID token claims.'
  );
  console.log('Reminder: Ensure 2FA/MFA is enabled on this admin account.');
}

main().catch((err) => {
  console.error('Failed to update custom claims:', err);
  process.exit(1);
});
