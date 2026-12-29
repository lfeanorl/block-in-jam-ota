# Block In Jam — Security Setup (Phase B2)

This guide covers operator setup for hardened Firebase RBAC, App Check, and Server-Authority Cloud Functions. Never commit service-account keys, debug tokens, or store secrets to Git.

## 1. Founder & Admin Custom Claims (No Hardcoded Emails)

`firestore.rules` and `src/services/adminService.ts` no longer contain any hardcoded founder email address or `/admins/{email}` document fallback. Admin access requires **both**:
- `request.auth.token.admin == true`
- `request.auth.token.email_verified == true`

Founder access additionally requires:
- `request.auth.token.founder == true`

### Mandatory Founder Account 2FA / MFA
- Enable **2-Step Verification (2FA/MFA)** on the founder's Google/email account and Firebase Console account immediately.
- Use a strong unique password and hardware security key or authenticator app (avoid SMS-only 2FA).
- Restrict IAM `Owner` / `Service Account Key Creator` roles to the founder account only.

### Assigning Admin Claims via Local CLI
1. Install dependencies in `functions/` (`cd functions && npm install`).
2. Download a temporary service-account key outside the repo directory (e.g., outside Git working tree), run the script, then delete the key file if no longer needed.
3. Run:
   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\secure\path\service-account.json"
   node scripts/setAdminClaim.mjs --email operator@example.com --founder --verify-email
   ```
   - Omit `--founder` for delegated admins.
   - Pass `--revoke` to remove `admin` and `founder` claims.
4. Have the operator sign out and back in (or refresh the ID token with `user.getIdToken(true)`) so new claims take effect.

## 2. Firebase App Check

Client initialization lives in `src/services/appCheckService.ts`.

| Platform | Provider | Configuration |
| --- | --- | --- |
| Android | Play Integrity | Install/wire native `@capacitor-firebase/app-check` (or `Capacitor.Plugins.FirebaseAppCheck`) and register SHA-256 fingerprints in Firebase Console. |
| iOS | App Attest | Configure App Attest capability in Xcode + Apple Developer Console and register in Firebase Console. |
| Web | reCAPTCHA v3 | Set `VITE_RECAPTCHA_V3_SITE_KEY` in `.env.local` / CI secrets. |
| Local Dev | Debug Token | Set `VITE_APPCHECK_DEBUG_TOKEN=true` (or a registered token string). Never enable debug tokens in production builds. |

Enable App Check **Enforcement** for Firestore, Auth, and Cloud Functions in Firebase Console only after verifying valid tokens from Android, iOS, and Web builds in Monitoring mode.

## 3. Cloud Functions Server Authority (`functions/`)

Server-authoritative callables live in `functions/src/`:
- `submitScore` — monotonic leaderboard high-score write with anti-cheat bounds & 5s rate-limit.
- `claimAnnouncementReward` — idempotent per-account reward claim using `claimedAnnouncements/{uid}_{announcementId}`.
- `getServerTimeAndDaily` — authoritative UTC date/time check preventing device clock-skew exploits.
- `verifyPurchaseReceipt` — receipt verification skeleton writing `entitlements/{uid}` (fails closed in production until store secrets are configured).

Required production secrets (set via `firebase functions:secrets:set`):
- `GOOGLE_PLAY_SERVICE_ACCOUNT` (Play Developer API verification)
- `APPLE_SHARED_SECRET` (or App Store Server API credentials)
- `REVENUECAT_API_KEY` (if using RevenueCat webhook/REST verification)

## 4. Pre-Deploy Emulator Verification Checklist

Never deploy rules or functions blindly:
1. Build functions: `cd functions && npm run build`
2. Run Auth + Firestore + Functions emulator tests:
   `npx firebase-tools@13 emulators:exec --only auth,firestore,functions --project demo-block-in-jam "npx tsx scripts/verify-b2-emulator.ts"`
3. Confirm `npx tsc --noEmit`, `npm run build`, `npm run verify`, `npm run verify:core`, `npm run verify:i18n` all pass with 0 errors.
