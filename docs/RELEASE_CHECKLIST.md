# Block In Jam — Store Release Checklist

## 1. Pre-Build Verification Gate
- [ ] `npx tsc --noEmit` — 0 errors
- [ ] `npm run build` — 0 errors (confirm 0 Admin / Functions chunks in `dist/assets/`)
- [ ] `npm run verify` — 200/200 Campaign + 100/100 Prism Shift verified
- [ ] `npm run verify:core` — all core unit tests passed
- [ ] `npm run verify:i18n` — 6-locale parity passed
- [ ] Emulator rules + functions check passed (`scripts/verify-b2-emulator.ts`) before deploying rules/functions

## 2. Android Signed `.aab` (Google Play Console)
1. **SDK Requirements:** Confirm `android/variables.gradle` has `compileSdkVersion >= 35` and `targetSdkVersion >= 35` (currently **37**).
2. **Version Bump:** Sync `package.json` `version` with `android/app/build.gradle` `versionName`, and increment `versionCode` monotonically (+1 per upload; currently **10006** / `1.0.6`).
3. **Create `android/key.properties` (NEVER commit — already in `.gitignore`):**
   ```properties
   storeFile=C:/secure/block-in-jam-release.jks
   storePassword=YOUR_STORE_PASSWORD
   keyAlias=block-in-jam
   keyPassword=YOUR_KEY_PASSWORD
   ```
   *(CI alternative: set `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` secrets.)*
4. **Sync & Build Release Bundle:**
   ```powershell
   npm run cap:sync
   cd android
   .\gradlew.bat bundleRelease
   ```
   Output: `android/app/build/outputs/bundle/release/app-release.aab` (R8 `minifyEnabled` + `shrinkResources` enabled).
5. **Google Play Closed Testing Rollout:**
   - Upload `app-release.aab` to **Closed testing** track.
   - Complete **App Content** declarations: Privacy Policy URL (`privacy-policy.html`), Data Safety (see `docs/STORE_COMPLIANCE.md`), Ads (`Yes`), IARC rating.
   - Verify SHA-256 Play App Signing fingerprint in Firebase Console (Auth + App Check Play Integrity).
   - Recruit required testers (minimum 12 testers opted in for 14 continuous days for personal developer accounts) before requesting Production access.
   - Smoke test: fresh install lands on Level 1 in <3s, Rewarded Ad caps at 5/day, `No Ads` disables interstitials, Restore Purchases works, Account Deletion works.

## 3. Apple App Store Release (iOS Guideline 2.5.2 Safe)
1. **Build with OTA Strictly Disabled:**
   ```powershell
   npm run build:ios
   npx cap sync ios
   ```
   `isOtaEnabledRuntime()` also enforces `false` on `Capacitor.getPlatform() === 'ios'`, guaranteeing zero dynamic JS/ZIP downloads per Apple Guideline 2.5.2.
2. **Xcode Capabilities:** Enable **Sign in with Apple**, **In-App Purchase**, and **App Attest** (App Check).
3. **App Store Connect Review Checklist:**
   - Complete **App Privacy** nutrition labels per `docs/STORE_COMPLIANCE.md`.
   - Attach Privacy Policy & Terms of Service URLs.
   - Verify **Sign in with Apple** is offered alongside Google Sign-In.
   - Verify **Restore Purchases** works in both Shop and Settings.
   - Verify two-step **Delete Account** works cleanly from Settings.
   - Confirm no Admin panel, debug tokens, or test AdMob unit IDs are shipped (`VITE_ENABLE_ADMIN=false`, `VITE_ADMOB_USE_TEST_IDS=false`).
