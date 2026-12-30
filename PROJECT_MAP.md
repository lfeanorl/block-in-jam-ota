# BLOCK IN JAM — Project Map

Compact index of the codebase for low-token navigation. Read this file first before inspecting source files.

## Config, Docs & Scripts
- `src/config/featureFlags.ts` — Compile-time flags: `ENABLE_EXPERIMENTAL_MODES` (default `false`), `ENABLE_ADMIN_PANEL` (default `false`), `LOCAL_ADMIN_EMAILS` (empty unless `--mode admin`), `ENABLE_OTA_UPDATES` (default `true`).
- `src/config/firebaseConfig.ts` — Firebase Web SDK client config (no hardcoded founder email).
- `scripts/verify-game.ts` — `v1.0.5` solver/level, endless, color-tiles, missions/achievements, sound & 18-theme WCAG AA verification.
- `scripts/verify-i18n.ts` — 6-locale key parity, non-empty value, placeholder & core-referenced key verifier.
- `scripts/verify-core.ts` — Core A1/A2 tests: `EconomyStore`, `GameController`, `LeaderboardService`, `EconomyHook`, `persistenceService` merge & `adminService` gift queue.
- `scripts/verify-firestore-rules.ts` — Firestore Emulator security-rule verification (`leaderboard` `limit <= 100` allow vs `limit(101)`/unbounded `getDocs`/`getCountFromServer` deny).
- `scripts/verify-b2-emulator.ts` — Phase B2 end-to-end Auth + Firestore + Functions emulator suite (16 rule/anti-cheat/idempotency/claim checks).
- `scripts/setAdminClaim.mjs` — Local-only CLI to assign/revoke Firebase Auth custom claims (`admin`, `founder`, `--verify-email`).
- `docs/SECURITY_SETUP.md` — Founder 2FA mandate, custom claims CLI, App Check & pre-deploy emulator checklist.
- `docs/STORE_COMPLIANCE.md` — Google Play Data Safety, Apple App Privacy labels & trademark audit notes.
- `docs/RELEASE_CHECKLIST.md` — Signed `.aab`, Google Play Closed Testing & App Store review checklist.
- `docs/legal/{privacy-policy,terms-of-service}.html` (+ mirrored in `public/legal/`) — Host-ready TR/EN legal pages covering Firebase, AdMob, RevenueCat & Account Deletion.
- `functions/src/{index,submitScore,claimAnnouncementReward,getServerTimeAndDaily,verifyPurchaseReceipt}.ts` — Isolated server-authoritative Cloud Functions (`europe-west1`, excluded from client bundle).
- `CHANGELOG.md` — Release history (`v1.0.0`–`v1.0.6` Phase 0 notes).

## Source Layout (`src/`)
- `src/App.tsx` — Root router (`splash`, `home`, `levels`, `game`, `endless`, `color_tiles` + flag-gated lazy experimental endless screens), always launches to Main Menu after Splash, single-modal post-Level-2+ auto-popup gate, on-demand Nickname prompt on Leaderboard/Profile, 750ms Campaign win-modal delay, in-app legal doc back-button gate, OTA/back button wiring, economy timers.
- `src/main.tsx` — React root mount & CSS entry.
- `src/index.css` — Global tactile/acrylic animations, ambient keyframes, reset rules.
- `src/styles/tactileArt.css` — GPU-composited tactile acrylic, vault gate, ceramic tile, logo sheen & victory burst keyframes.
- `src/audio/SoundEngine.ts` — Backward-compatible facade over the procedural Web Audio studio engine (adds `setSoundProfile`, `setUiSoundsEnabled`, `playUiConfirm`, `playUiBack`, `grab`, `cellStep`, `doorExit`, boosters & `deadlock` cues).
- `src/audio/proSoundEngine.ts` — Master chain (warmth EQ -> silk lowpass -> dry/wet procedural room reverb `ConvolverNode` -> `DynamicsCompressorNode`), noise buffers, guaranteed `AudioContext.resume()` first-tap playback, UI sound toggle & 55ms dedup, rate limiter, velocity-sensitive drag friction & seat foley.
- `src/audio/soundProfiles.ts` — Multi-layered tactile acrylic/wood/marimba/vault sound synthesis profiles with ±3% micro pitch/filter jitter & velocity scaling.
- `src/audio/modeSoundProfiles.ts` — Distinct mode soundscapes (`campaign`, `prism`, `endless`, `menu`) and `uiConfirm`/`uiClick`/`uiBack`/`modalOpen` synthesis.
- `src/audio/uiSoundDelegator.ts` — Capture-phase global button/tab/modal UI sound delegator (ignores board interaction surfaces).
- `src/services/firebaseService.ts` — Silent anonymous auth, App Check hook, Firestore client, quota-safe `announcements` loader & seen-ID storage.
- `src/services/appCheckService.ts` — Safe Firebase App Check init (Play Integrity / App Attest / reCAPTCHA v3 / `VITE_APPCHECK_DEBUG_TOKEN`).
- `src/services/accountAuthService.ts` — Anonymous-to-Google/Apple account linking (`linkWithCredential`/`linkWithPopup`), cloud-save conflict resolution & store-compliant deletion.
- `src/services/serverAuthorityService.ts` — Safe callable wrappers for `submitScore`, `claimAnnouncementReward`, `getServerTimeAndDaily`, `verifyPurchaseReceipt`.
- `src/services/adService.ts` — AdMob adapter (`@capacitor-community/admob` + interactive Test Ad presenter bridge), test/prod unit ID separation, 10-level interstitial shield, 3-level interval & `noAds` gate.
- `src/services/iapService.ts` — RevenueCat adapter (`@revenuecat/purchases-capacitor`), blocks free-grant simulation unless `DEV` + `VITE_ALLOW_MOCK_IAP=true`, dynamic `priceString` loader & `restorePurchases()` (+ Firestore entitlements fallback).
- `src/services/telemetryService.ts` — Privacy-aware Firebase Analytics + native Crashlytics bridge, global error hooks & product event trackers.
- `src/services/persistenceService.ts` — Dual-layer `localStorage` + `IndexedDB` + Firestore `playerSaves/{uid}` backup, additive merge, auto-hydration & account-link conflict helpers.
- `src/services/adminService.ts` — Claim-based Admin RBAC auth (`admin === true` with fresh `getIdTokenResult(true)`, or local `--mode admin` `VITE_LOCAL_ADMIN_EMAILS` allowlist; warns if `!emailVerified`, clears stale session on login), announcements CRUD, gift key generator/CRUD & atomic redemption transaction.
- `src/services/adminStatsService.ts` — Admin overview KPIs (bounded `limit(100)` player count, no `getCountFromServer`), player management (reset/delete), and announcement active toggles.
- `src/services/otaUpdater.ts` — Controlled `@capgo/capacitor-updater` ZIP OTA checker (`isOtaEnabledRuntime` enforces `false` on iOS Guideline 2.5.2 and `VITE_ENABLE_OTA=false`; never clears `localStorage`).
- `src/utils/mobileBridge.ts` — Capacitor Android StatusBar sync & hardware back button bridge.
- `src/utils/hapticsBridge.ts` — Native `@capacitor/haptics` impact bridge with Web `navigator.vibrate` fallback.
- `src/utils/backButtonGuard.ts` — Active-drag & 450ms post-touch Android edge-back suppression guard.
- `src/utils/appVersion.ts` — Exported `APP_VERSION` helper bound to Vite `__APP_VERSION__`.
- `src/utils/secretAdminTrigger.ts` — Hidden admin trigger (2s long-press or 3 calm taps); inert when `ENABLE_ADMIN_PANEL === false`.
- `src/i18n/index.ts` — Lightweight i18n router (`useI18n`, `t`, `getTranslationsForKey`, `setLang`, locale date formatters).
- `src/i18n/locales/{tr,en,de,es,fr,pt}.ts` — Complete 6-language translation dictionaries (full key & placeholder parity).

### Core Engine & Data (`src/core/`)
- `src/core/types.ts` — Shared board, gate, piece, level, booster, `HintMessageKey`, and `GameState` types.
- `src/core/GridEngine.ts` — **PROTECTED:** 2D polyomino shapes, collision, continuous drag/corner-slide physics, target checks, and ice-aware non-false-positive BFS `detectDeadlock`.
- `src/core/boardHitTest.ts` — Pixel-accurate two-pass grid hit-tester (exact occupied cell priority + 18% empty-seam fallback).
- `src/core/GateSystem.ts` — Gate entry checks, pressure-plate lock map, counter-gate logic.
- `src/core/LevelGenerator.ts` — **PROTECTED:** Reverse-solver deterministic generator for 200 campaign levels (1–100 + 101–200 up to 8×8).
- `src/core/GameController.ts` — Campaign state machine, undo stack, boosters, progress saves, i18n-keyed `streakBonusKey`/`hintMessage`.
- `src/core/EndlessEngine.ts` — 9×9 Endless mode state, 3-slot Vault Dock waves, tactical slides, 1×1 crumb auto-pop & deadlock detection.
- `src/core/EndlessPhysics.ts` — 9×9 occupancy, narrow-corridor lane-magnet drag physics, line-clear preview & magnetic drop snap.
- `src/core/endlessModes/{modeCommon,slidePhysics,colorExitEngine,colorClashEngine,vaultMarathonEngine}.ts` — Experimental 7×7 Endless engines (kept on disk, flag-gated).
- `src/core/colorTiles/{colorTilesTypes,colorTilesProgress,colorTilesEngine,colorTilesSolver,colorTilesLevels,colorTilesLevelsData}.ts` — Prism Shift 2.0 (300 BFS-verified levels, 30 stages × 10, Mini-Boss finales, locked color tiles, separate 3 Prism lives, 1–3★ stars & 20★/30★ stage reward chests).
- `src/core/EconomyStore.ts` — Coins, gems, lives, streak, star chest, daily login, spin wheel, ad track, boosters & bundles using i18n keys. Balanced new-profile defaults (`100` coins, `5` gems, `1` of each booster) without altering existing saves; passively preserves `pack_in_economy_v1.achievements`.
- `src/core/progression/{dailyMissions,achievements}.ts` — Daily 4-mission engine (2/4 & 4/4 chests) and sole active 32-achievement career tracker.
- `src/core/EconomyHook.ts` — IAP/Gem pack catalogs & mocked ad/purchase service adapter.
- `src/core/DailyChallenge.ts` — Daily 5×5 Vault generator, calendar completion, monthly trophy milestones.
- `src/core/CosmeticRegistry.ts` — Catalogs for block skins, clear effects, and profile frames.
- `src/core/LeaderboardService.ts` — Local profile (`DEFAULT_NICKNAME_KEY`, `isPlaceholderNickname`) + Firestore Global/Country Top 100 (`"100+"` rank outside Top 100, no `getCountFromServer`).
- `src/core/leagues/leagueService.ts` — Weekly ISO-week (`YYYY-Www`) 5-tier leagues (`Bronze`–`Diamond`), 30-seat `limit <= 30` Firestore groups, promotion/demotion zones & week-end reward claims.
- `src/core/SettingsStore.ts` — Audio (`sfxEnabled`, `uiSoundsEnabled`, `sfxVolume`), haptics, ghost preview, tap-to-enter, analytics, and animated background preferences.
- `src/core/ThemeConfig.ts` — Theme registry/catalog re-exporter (`getActiveTheme`).
- `src/core/themes/{types,standardThemes,liveThemes,natureLiveThemes,celestialLiveThemes,luxuryThemes,elementalThemes,atelierThemes}.ts` — 5 classic + 13 live animated themes (18 total).

### UI Screens & Modals (`src/components/`)
- `src/components/SplashScreen.tsx` & `BrandLogo.tsx` — Launch splash and vector brand mark.
- `src/components/HomeScreen.tsx` — Modern mobile main menu HUD (profile badge, economy pills, utility row, 5-icon dock, flag-gated admin footer).
- `src/components/home/HomeModeCards.tsx` — Campaign hero card, matching-size Prism Shift (`Prizma Kaydır`) 300-level hero card (stage/level, stars, separate `♥ 3/3`), and Endless card.
- `src/components/LevelSelectScreen.tsx` — 200-level campaign map (`1–100` / `101–200`, sequential unlock lock) & star chest bar.
- `src/components/CampaignGameView.tsx` — Campaign game screen wrapper (`TopBar`, banners, `GameBoard`, `BottomBar`).
- `src/components/AppModals.tsx` — Overlay host; lazy-loads `AdminPanelModal` only when `ENABLE_ADMIN_PANEL` is true; gates `OtaUpdateModal`.
- `src/components/GameBoard.tsx` — Campaign pointer drag/slide physics, pixel-accurate grid hit-test (`pointer-events: none` piece boxes, multi-touch `pointerId` guard), aligned-gate proximity glow, gate pull combo badges, 60 FPS Canvas particles.
- `src/components/board/{BoardHoldSlot,BoardGates,BoardFloorLayers,BoardOverlays,BoardParticlesCanvas}.tsx` — Modular board UI layers & DPR-capped idle-sleeping Canvas particle/ring system.
- `src/components/EndlessScreen.tsx` — Classic 9×9 Endless Vault Dock drag controller, tactical sliding & line-clear preview.
- `src/components/endless/{EndlessBoard,EndlessVaultDock,EndlessPieceSvg,EndlessHud,EndlessTempoBar,EndlessGameOverModal,EndlessModeFooter,MarathonPerkModal}.tsx` — 9×9 Endless board/HUD & shared components.
- `src/components/endless/{EndlessHubModal,ColorExitScreen,ColorClashScreen,VaultMarathonScreen}.tsx` — `EndlessHubModal` always shows Classic 9×9 + 3 locked experimental modes (`Yakında` when `ENABLE_EXPERIMENTAL_MODES === false`); the 3 experimental screens remain on disk and lazy-load only when flag is `true`.
- `src/components/colorTiles/{ColorTileCell,ColorTilesControls,ColorTilesScreen,ColorTilesMapModal,ColorTilesModals,ColorTilesQuickBuyModal}.tsx` — Prism Shift 2.0 UI (30-stage map, 20★/30★ chests, separate 3-life rescue flow, inventory-bound Undo/Hint + Quick Buy modal, guarded Reset, locked tile clasp, 750ms win delay).
- `src/components/DailyChallengeScreen.tsx` — Legacy Daily 5×5 Vault calendar (kept on disk for save safety; removed from default production navigation).
- `src/components/ShopModal.tsx` — 4-tab sticky Vault Shop shell (`themes`, `cosmetics`, `boosters`, `packs`).
- `src/components/shop/{ShopThemesTab,ShopCosmeticsTab,ShopBoostersTab,ShopPacksTab}.tsx` — Themes, skins/effects/frames, boosters, bundles & ad track.
- `src/components/BottomBar.tsx` — Campaign booster dock with 1-tap Deadlock `Restart` action banner and subtle Undo/Hold pulse highlight.
- `src/components/{TopBar,PolyominoSvg,AmbientBackground}.tsx` — Shared game chrome, 2.5D acrylic SVG, live canvases.
- `src/components/visuals/{BlockSkinOverlay,BoardSurfaceTexture,AmbientScenes,PremiumAmbientScenes,PremiumSurfaceTextures}.tsx` — 8-skin SVG overlays, 18-theme textures & ambient scenes.
- `src/components/art/{AcrylicLayers,BlockArt,TitaniumArt,VaultFrameArt,CeramicTileArt,UiIllustrationKit,UiRewardArt,ThemeBackdrops}.tsx` — 2.5D acrylic layers, frames, ceramic tiles, UI icon kit & backdrops.
- `src/components/{PauseModal,SettingsModal,LegalDocumentModal,TestAdOverlay,AccountLinkCard,OtaUpdateModal,Modals,EconomyModals,DailyLoginModal,SpinWheelModal,LeaderboardModal,LeaderboardLeagueTab,NicknameModal,AnnouncementModal,RedeemKeyModal}.tsx` — Core feature modals (including in-app scrollable legal doc modal, fullscreen 5s/3s test ad player, account link/deletion & Weekly League tab).
- `src/components/AdminPanelModal.tsx` & `src/components/admin/{AdminOverviewTab,AdminPlayersTab,AdminAnnouncementsTab,AdminKeysTab,AdminManagersTab}.tsx` — Kept on disk; excluded from default bundle (`ENABLE_ADMIN_PANEL`).
- `src/components/progression/{DailyMissionsModal,AchievementsModal,AchievementToast}.tsx` — Daily Missions modal, 32-achievement modal & unlock toast.

## Protected `localStorage` Keys (NEVER Rename or Reset)
- `pack_in_progress_v1` — Campaign completed levels, stars, `lastLevelId`, `unlockedCampaignLevel`.
- `pack_in_economy_v1` — Coins, gems, lives, streak, boosters, cosmetics, daily login, spin, ad track, passive `achievements` schema.
- `pack_in_daily_v1` — Daily Vault completed/unlocked dates & claimed monthly milestones.
- `pack_in_profile_v1` — Player nickname & country code for Leaderboard.
- `pack_in_settings_v1` — SFX, volume, haptics, ghost preview, tap-to-enter, animated background toggles.
- `block_in_jam_lang_v1` — Active locale (`tr` | `en` | `de` | `es` | `fr` | `pt`).
- `block_in_jam_build_id_v1` — Last seen OTA `buildId` from `version.json`.
- `block_in_jam_seen_announcements_v1` — Seen/claimed live announcement IDs.
- `block_in_jam_best_color_exit_v1`, `block_in_jam_best_color_clash_v1`, `block_in_jam_best_marathon_v1` — Per-mode Endless best scores.
- `block_in_jam_color_tiles_v1` — Color Tiles current & completed levels.
- `block_in_jam_daily_missions_v1` — Daily 4-mission progress, 2/4 & 4/4 chest claims, and daily streak.
- `block_in_jam_achievements_v1` — 32 career achievement counters, claimed IDs, and toast-notified IDs.
- `block_in_jam_league_v1` — Weekly league tier, ISO week key, weekly points & pending week-end reward.

## Feature Flags & Env Overrides
- Default production build (`npm run build`): Campaign (1–200) + Classic 9×9 Endless + Prism Shift (`Prizma Kaydır`, 1–100); 3 experimental Endless modes shown locked in hub; Admin excluded; OTA enabled (post-Level-2+ single-popup gate).
- Experimental modes: `VITE_ENABLE_EXPERIMENTAL_MODES=true`
- Admin panel: `npm run admin` (loads `.env.admin` with `VITE_ENABLE_ADMIN=true` only in `--mode admin`; excluded from `npm run build` / APK / OTA)
- Disable OTA for store builds: `VITE_ENABLE_OTA=false`

## Build, Verify, OTA & Capacitor Commands
- Type-check: `npx tsc --noEmit` (Windows PowerShell: `npx.cmd tsc --noEmit`)
- Production build (+ auto-emits `dist/version.json`): `npm run build`
- iOS store build (OTA strictly disabled, Guideline 2.5.2): `npm run build:ios`
- Solver/level & 18-theme WCAG AA verification: `npm run verify`
- i18n parity & core key verification: `npm run verify:i18n`
- Core logic, economy & leaderboard verification: `npm run verify:core`
- Dev server: `npm run dev`
- OTA deploy: Push to `main` triggers `.github/workflows/deploy.yml` -> `ota-out/bundle.zip` + `ota-out/version.json` on GitHub Pages.
- Capacitor Android (`capacitor.config.ts` -> `com.feanorgames.blockinjam`): `npm run cap:sync` | `npm run cap:open`
