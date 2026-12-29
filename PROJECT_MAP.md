# BLOCK IN JAM — Project Map

Compact index of the codebase for low-token navigation. Read this file first before inspecting source files.

## Config, Docs & Scripts
- `src/config/featureFlags.ts` — Compile-time flags: `ENABLE_EXPERIMENTAL_MODES` (default `false`), `ENABLE_ADMIN_PANEL` (default `false`), `ENABLE_OTA_UPDATES` (default `true`).
- `src/config/firebaseConfig.ts` — Firebase Web SDK client config & founder admin email.
- `scripts/verify-game.ts` — `v1.0.5` solver/level, endless, color-tiles, missions/achievements, sound & 18-theme WCAG AA verification.
- `scripts/verify-i18n.ts` — 6-locale key parity, non-empty value, placeholder & core-referenced key verifier.
- `scripts/verify-core.ts` — Core A1/A2 tests: `EconomyStore`, `GameController`, `LeaderboardService`, `EconomyHook`, `persistenceService` merge & `adminService` gift queue.
- `CHANGELOG.md` — Release history (`v1.0.0`–`v1.0.6` Phase 0 notes).

## Source Layout (`src/`)
- `src/App.tsx` — Root router (`splash`, `home`, `levels`, `game`, `endless`, `daily` + flag-gated lazy experimental screens), OTA/back button wiring, economy timers.
- `src/main.tsx` — React root mount & CSS entry.
- `src/index.css` — Global tactile/acrylic animations, ambient keyframes, reset rules.
- `src/styles/tactileArt.css` — GPU-composited tactile acrylic, vault gate, ceramic tile, logo sheen & victory burst keyframes.
- `src/audio/SoundEngine.ts` — Backward-compatible facade over the procedural Web Audio studio engine.
- `src/audio/proSoundEngine.ts` — Master chain (`lowshelf`/`highshelf` warmth + `DynamicsCompressorNode`), noise buffers, auto-unlock & rate limiter.
- `src/audio/soundProfiles.ts` — 18 multi-layered tactile acrylic/ceramic/vault sound synthesis profiles with ±3% micro pitch/filter jitter.
- `src/services/firebaseService.ts` — Silent anonymous auth, Firestore client, live `announcements` listener & seen-ID storage.
- `src/services/persistenceService.ts` — Dual-layer `localStorage` + `IndexedDB` + Firestore `playerSaves/{uid}` backup, additive merge & auto-hydration.
- `src/services/adminService.ts` — Admin RBAC auth, announcements CRUD, gift key generator/CRUD & atomic redemption transaction.
- `src/services/adminStatsService.ts` — Admin overview KPIs, player management (reset/delete), and announcement active toggles.
- `src/services/otaUpdater.ts` — Controlled `@capgo/capacitor-updater` ZIP OTA checker (`notifyAppReady`, offline-safe; never clears `localStorage`).
- `src/utils/mobileBridge.ts` — Capacitor Android StatusBar sync & hardware back button bridge.
- `src/utils/backButtonGuard.ts` — Active-drag & 450ms post-touch Android edge-back suppression guard.
- `src/utils/appVersion.ts` — Exported `APP_VERSION` helper bound to Vite `__APP_VERSION__`.
- `src/utils/secretAdminTrigger.ts` — Hidden admin trigger (2s long-press or 3 calm taps); inert when `ENABLE_ADMIN_PANEL === false`.
- `src/i18n/index.ts` — Lightweight i18n router (`useI18n`, `t`, `getTranslationsForKey`, `setLang`, locale date formatters).
- `src/i18n/locales/{tr,en,de,es,fr,pt}.ts` — Complete 6-language translation dictionaries (full key & placeholder parity).

### Core Engine & Data (`src/core/`)
- `src/core/types.ts` — Shared board, gate, piece, level, booster, `HintMessageKey`, and `GameState` types.
- `src/core/GridEngine.ts` — **PROTECTED:** 2D polyomino shapes, collision, continuous drag/corner-slide physics, target checks.
- `src/core/GateSystem.ts` — Gate entry checks, pressure-plate lock map, counter-gate logic.
- `src/core/LevelGenerator.ts` — **PROTECTED:** Reverse-solver deterministic generator for 200 campaign levels (1–100 + 101–200 up to 8×8).
- `src/core/GameController.ts` — Campaign state machine, undo stack, boosters, progress saves, i18n-keyed `streakBonusKey`/`hintMessage`.
- `src/core/EndlessEngine.ts` — 9×9 Endless mode state, 3-slot Vault Dock waves, tactical slides, 1×1 crumb auto-pop & deadlock detection.
- `src/core/EndlessPhysics.ts` — 9×9 occupancy, narrow-corridor lane-magnet drag physics, line-clear preview & magnetic drop snap.
- `src/core/endlessModes/{modeCommon,slidePhysics,colorExitEngine,colorClashEngine,vaultMarathonEngine}.ts` — Experimental 7×7 Endless engines (kept on disk, flag-gated).
- `src/core/colorTiles/{colorTilesTypes,colorTilesEngine,colorTilesSolver,colorTilesLevels}.ts` — Experimental Color Tiles 100-level engine & BFS solver (kept on disk, flag-gated).
- `src/core/EconomyStore.ts` — Coins, gems, lives, streak, star chest, daily login, spin wheel, ad track, boosters & bundles using i18n keys. Passively preserves `pack_in_economy_v1.achievements` save schema.
- `src/core/progression/{dailyMissions,achievements}.ts` — Daily 4-mission engine (2/4 & 4/4 chests) and sole active 32-achievement career tracker.
- `src/core/EconomyHook.ts` — IAP/Gem pack catalogs & mocked ad/purchase service adapter.
- `src/core/DailyChallenge.ts` — Daily 5×5 Vault generator, calendar completion, monthly trophy milestones.
- `src/core/CosmeticRegistry.ts` — Catalogs for block skins, clear effects, and profile frames.
- `src/core/LeaderboardService.ts` — Local profile (`DEFAULT_NICKNAME_KEY`, `isPlaceholderNickname`) + Firestore Global/Country Top 100.
- `src/core/SettingsStore.ts` — Audio, haptics, ghost preview, tap-to-enter, and animated background preferences.
- `src/core/ThemeConfig.ts` — Theme registry/catalog re-exporter (`getActiveTheme`).
- `src/core/themes/{types,standardThemes,liveThemes,natureLiveThemes,celestialLiveThemes,luxuryThemes,elementalThemes,atelierThemes}.ts` — 5 classic + 13 live animated themes (18 total).

### UI Screens & Modals (`src/components/`)
- `src/components/SplashScreen.tsx` & `BrandLogo.tsx` — Launch splash and vector brand mark.
- `src/components/HomeScreen.tsx` — Modern mobile main menu HUD (profile badge, economy pills, utility row, 5-icon dock, flag-gated admin footer).
- `src/components/home/HomeModeCards.tsx` — Campaign hero card, Endless card, and flag-gated Color Tiles card.
- `src/components/LevelSelectScreen.tsx` — 200-level campaign map (`1–100` / `101–200`, sequential unlock lock) & star chest bar.
- `src/components/CampaignGameView.tsx` — Campaign game screen wrapper (`TopBar`, banners, `GameBoard`, `BottomBar`).
- `src/components/AppModals.tsx` — Overlay host; lazy-loads `AdminPanelModal` only when `ENABLE_ADMIN_PANEL` is true; gates `OtaUpdateModal`.
- `src/components/GameBoard.tsx` — Campaign pointer drag/slide physics, gate pull controller, piece layer.
- `src/components/board/{BoardHoldSlot,BoardGates,BoardFloorLayers,BoardOverlays}.tsx` — Modular board UI layers.
- `src/components/EndlessScreen.tsx` — Classic 9×9 Endless Vault Dock drag controller, tactical sliding & line-clear preview.
- `src/components/endless/{EndlessBoard,EndlessVaultDock,EndlessPieceSvg,EndlessHud,EndlessTempoBar,EndlessGameOverModal,EndlessModeFooter,MarathonPerkModal}.tsx` — 9×9 Endless board/HUD & shared components.
- `src/components/endless/{EndlessHubModal,ColorExitScreen,ColorClashScreen,VaultMarathonScreen}.tsx` — Kept on disk; lazy-loaded only when `ENABLE_EXPERIMENTAL_MODES` is true.
- `src/components/colorTiles/{ColorTileCell,ColorTilesControls,ColorTilesScreen,ColorTilesMapModal}.tsx` — Kept on disk; lazy-loaded only when `ENABLE_EXPERIMENTAL_MODES` is true.
- `src/components/DailyChallengeScreen.tsx` — Monthly Daily Vault calendar & milestone bar.
- `src/components/ShopModal.tsx` — 4-tab sticky Vault Shop shell (`themes`, `cosmetics`, `boosters`, `packs`).
- `src/components/shop/{ShopThemesTab,ShopCosmeticsTab,ShopBoostersTab,ShopPacksTab}.tsx` — Themes, skins/effects/frames, boosters, bundles & ad track.
- `src/components/{TopBar,BottomBar,PolyominoSvg,AmbientBackground}.tsx` — Shared game chrome, 2.5D acrylic SVG, live canvases.
- `src/components/visuals/{BlockSkinOverlay,BoardSurfaceTexture,AmbientScenes,PremiumAmbientScenes,PremiumSurfaceTextures}.tsx` — 8-skin SVG overlays, 18-theme textures & ambient scenes.
- `src/components/art/{AcrylicLayers,BlockArt,TitaniumArt,VaultFrameArt,CeramicTileArt,UiIllustrationKit,UiRewardArt,ThemeBackdrops}.tsx` — 2.5D acrylic layers, frames, ceramic tiles, UI icon kit & backdrops.
- `src/components/{PauseModal,SettingsModal,OtaUpdateModal,Modals,EconomyModals,DailyLoginModal,SpinWheelModal,LeaderboardModal,NicknameModal,AnnouncementModal,RedeemKeyModal}.tsx` — Core feature modals.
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

## Feature Flags & Env Overrides
- Default production build (`npm run build`): Campaign + Classic 9×9 Endless, Admin excluded, OTA enabled.
- Experimental modes: `VITE_ENABLE_EXPERIMENTAL_MODES=true`
- Admin panel: `VITE_ENABLE_ADMIN=true`
- Disable OTA for store builds: `VITE_ENABLE_OTA=false`

## Build, Verify, OTA & Capacitor Commands
- Type-check: `npx tsc --noEmit` (Windows PowerShell: `npx.cmd tsc --noEmit`)
- Production build (+ auto-emits `dist/version.json`): `npm run build`
- Solver/level & 18-theme WCAG AA verification: `npm run verify`
- i18n parity & core key verification: `npm run verify:i18n`
- Core logic, economy & leaderboard verification: `npm run verify:core`
- Dev server: `npm run dev`
- OTA deploy: Push to `main` triggers `.github/workflows/deploy.yml` -> `ota-out/bundle.zip` + `ota-out/version.json` on GitHub Pages.
- Capacitor Android (`capacitor.config.ts` -> `com.feanorgames.blockinjam`): `npm run cap:sync` | `npm run cap:open`
