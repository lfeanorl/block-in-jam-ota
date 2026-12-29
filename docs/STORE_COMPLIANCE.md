# Block In Jam — Store Compliance Matrix (Google Play & Apple App Store)

Last updated: `2026-12-29` · Publisher: **Feanor Games** · App ID: `com.feanorgames.blockinjam`

## 1. Google Play Data Safety Table

| Data Category | Data Type | Collected | Shared | Purpose | Encrypted in Transit | User Can Delete |
| --- | --- | --- | --- | --- | --- | --- |
| Personal info | User IDs (Firebase UID) | Yes | No | Account management, cloud save, leaderboards | Yes | Yes (`Delete Account`) |
| Personal info | Email (optional linked Google/Apple) | Optional | No | Permanent account backup & cross-device sync | Yes | Yes |
| App activity | App interactions & gameplay events | Optional (Analytics toggle) | No | Product analytics, D1–D7 retention, balance | Yes | Yes |
| App info & performance | Crash logs & diagnostics | Optional (Analytics toggle) | No | Crashlytics stability & bug fixing | Yes | Yes |
| Financial info | Purchase history (RevenueCat / Play Billing) | Yes | RevenueCat | Entitlement verification (`No Ads`, packs) | Yes | Yes |
| Device or other IDs | Advertising ID (AdMob) | Yes (unless restricted) | Google AdMob | Optional rewarded ads & post-L10 interstitials | Yes | Resettable via OS |

## 2. Apple App Privacy Nutrition Labels

- **Data Used to Track You:** None by Feanor Games directly (AdMob follows ATT prompt if enabled in native iOS release).
- **Data Linked to You:**
  - *Identifiers* (User ID — Firebase Auth UID): App Functionality, Fraud Prevention (App Check).
  - *Contact Info* (Email — optional Sign in with Apple / Google): Account Backup.
  - *Purchases* (Purchase History via StoreKit / RevenueCat): App Functionality (`No Ads` restoration).
- **Data Not Linked to You:**
  - *Usage Data* (Product Interaction — Firebase Analytics, opt-out in Settings): Analytics.
  - *Diagnostics* (Crash Data & Performance Data — Crashlytics, opt-out in Settings): App Functionality.

## 3. Store Policy Verification Checklist
- [x] **In-app Account Deletion:** Two-step confirmation under `Settings → Delete Account` (`deleteCurrentAccount()`).
- [x] **Restore Purchases:** Available in both `Shop → Packs` and `Settings`.
- [x] **Sign in with Apple:** Offered alongside Google Sign-In on iOS & Web (`AccountLinkCard.tsx`).
- [x] **iOS Guideline 2.5.2 (No Dynamic Code Downloads):** `isOtaEnabledRuntime()` returns `false` on `ios` and whenever `VITE_ENABLE_OTA=false`; `npm run build:ios` forces `VITE_ENABLE_OTA=false`.
- [x] **Ad Policy:** Zero interstitials during first 10 campaign levels; `No Ads` disables interstitials permanently.
- [x] **Trademark & Copyright Audit:** All visible product names standardized to **BLOCK IN JAM** and **Prism Shift** (`Prizma Kaydır` / `Prisma-Schub` / `Cambio Prisma` / `Glisse Prisme` / `Deslize Prisma`). Zero leftover third-party game titles in visible UI, `index.html`, Android manifest/strings, or 6 locale files.
