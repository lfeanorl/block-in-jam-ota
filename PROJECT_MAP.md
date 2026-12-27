# BLOCK IN JAM — Project Map

Compact index of the codebase for low-token navigation. Read this file first before inspecting source files.

## Source Layout (`src/`)
- `src/App.tsx` — Root screen router (`splash`, `home`, `levels`, `game`, `endless`, `daily`), OTA/back button wiring, economy timers.
- `src/main.tsx` — React root mount & CSS entry.
- `src/index.css` — Global tactile/acrylic animations, ambient keyframes, reset rules.
- `src/audio/SoundEngine.ts` — Procedural Web Audio SFX synthesizer (no external audio assets).
- `src/config/firebaseConfig.ts` — Firebase Web SDK client config & founder admin email.
- `src/services/firebaseService.ts` — Silent anonymous auth, Firestore client, live `announcements` listener & seen-ID storage.
- `src/services/persistenceService.ts` — Dual-layer `localStorage` + `IndexedDB` + Firestore `playerSaves/{uid}` backup, additive non-destructive merge & auto-hydration.
- `src/services/adminService.ts` — Admin RBAC auth, announcements CRUD, gift key generator/CRUD & atomic redemption transaction.
- `src/services/adminStatsService.ts` — Admin overview KPIs, player management (reset/delete), and announcement active toggles.
- `src/services/otaUpdater.ts` — Controlled `@capgo/capacitor-updater` ZIP OTA checker (`notifyAppReady`, offline-safe manual/confirmed updates; never clears `localStorage`).
- `src/utils/mobileBridge.ts` — Capacitor Android StatusBar sync & hardware back button bridge.
- `src/utils/backButtonGuard.ts` — Active-drag & 450ms post-touch Android edge-back suppression guard.
- `src/utils/appVersion.ts` — Exported `APP_VERSION` helper bound to Vite `__APP_VERSION__`.
- `src/utils/secretAdminTrigger.ts` — Easy hidden admin trigger (2s long-press or 3 calm taps).
- `src/i18n/index.ts` — Lightweight i18n router (`useI18n`, `t`, `setLang`, locale date formatters).
- `src/i18n/locales/{tr,en,de,es,fr,pt}.ts` — Complete 6-language translation dictionaries (full key parity).

### Core Engine & Data (`src/core/`)
- `src/core/types.ts` — Shared board, gate, piece, level, and booster types.
- `src/core/GridEngine.ts` — **PROTECTED:** 2D polyomino shapes, collision, continuous drag/corner-slide physics, target checks.
- `src/core/GateSystem.ts` — Gate entry checks, pressure-plate lock map, counter-gate logic.
- `src/core/LevelGenerator.ts` — **PROTECTED:** Reverse-solver deterministic generator for 200 campaign levels (1–100 preserved + 101–200 master series up to 8×8).
- `src/core/GameController.ts` — Campaign state machine, undo stack, boosters (Undo/Hold/Override/Hint), progress saves.
- `src/core/EndlessEngine.ts` — 9×9 Endless mode state, 3-slot Vault Dock waves, tactical slides, 1×1 crumb auto-pop & fair deadlock detection.
- `src/core/EndlessPhysics.ts` — 9×9 occupancy, narrow-corridor lane-magnet drag physics, line-clear preview & magnetic drop snap.
- `src/core/endlessModes/{modeCommon,slidePhysics,colorExitEngine,colorClashEngine,vaultMarathonEngine}.ts` — Shared 7×7 physics, flick/corner-assist slide engine, weighted agile pieces, Color Exit, Color Clash & Vault Marathon engines.
- `src/core/colorTiles/{colorTilesTypes,colorTilesEngine,colorTilesSolver,colorTilesLevels}.ts` — Color Tiles 100-level 1-step slide/merge puzzle engine, BFS shortest-path solver & verified level catalog.
- `src/core/EconomyStore.ts` — Coins, gems, lives regen, streak, star chest, daily login, spin wheel, achievements, ad track.
- `src/core/EconomyHook.ts` — IAP/Gem pack catalogs & mocked ad/purchase service adapter.
- `src/core/DailyChallenge.ts` — Daily 5×5 Vault generator, calendar completion, monthly trophy milestones.
- `src/core/CosmeticRegistry.ts` — Catalogs for block skins, clear effects, and profile frames.
- `src/core/LeaderboardService.ts` — Local profile + 100% real Firestore Global/Country Top 100 leaderboard (zero bots).
- `src/core/SettingsStore.ts` — Audio, haptics, ghost preview, tap-to-enter, and animated background preferences.
- `src/core/ThemeConfig.ts` — Theme registry/catalog re-exporter (`getActiveTheme`).
- `src/core/themes/{types,standardThemes,liveThemes,natureLiveThemes,celestialLiveThemes}.ts` — Theme token types, 4 classic themes, and 8 live animated themes.

### UI Screens & Modals (`src/components/`)
- `src/components/SplashScreen.tsx` & `BrandLogo.tsx` — Launch splash and vector brand mark.
- `src/components/HomeScreen.tsx` — Main menu HUD, economy pills, star chest, quick actions, mode cards.
- `src/components/LevelSelectScreen.tsx` — 200-level campaign map (smooth 2-page switcher `1–100` / `101–200`, sequential unlock lock) with mechanic chapters & star chest bar.
- `src/components/CampaignGameView.tsx` — Campaign game screen wrapper (`TopBar`, banners, `GameBoard`, `BottomBar`).
- `src/components/AppModals.tsx` — Centralized overlay host for Pause, Settings, Shop, Daily, Spin, Achievements, Leaderboard, Win/Fail/Lives/Chest modals.
- `src/components/GameBoard.tsx` — Campaign pointer drag/slide physics, gate pull controller, piece layer.
- `src/components/board/{BoardHoldSlot,BoardGates,BoardFloorLayers,BoardOverlays}.tsx` — Modular board UI layers.
- `src/components/EndlessScreen.tsx` — 9×9 Endless Vault Dock drag controller, tactical sliding, line-clear preview & crumb pop bursts.
- `src/components/endless/{EndlessBoard,EndlessVaultDock,EndlessPieceSvg,EndlessHud,EndlessTempoBar,EndlessGameOverModal,EndlessHubModal,EndlessModeFooter,MarathonPerkModal,ColorExitScreen,ColorClashScreen,VaultMarathonScreen}.tsx` — Gate-free 9×9 board, 3-slot dock, live Tempo Bar, Tactical Draft modal, 4-mode Hub, Color Exit, Color Clash & Vault Marathon screens.
- `src/components/colorTiles/{ColorTileCell,ColorTilesScreen,ColorTilesMapModal}.tsx` — Color Tiles 2.5D symbol tiles, 120ms glide board, BFS hint arrow, undo & 100-level map modal.
- `src/components/DailyChallengeScreen.tsx` — Monthly Daily Vault calendar & milestone bar.
- `src/components/ShopModal.tsx` — 5-tab Vault Shop shell.
- `src/components/shop/{ShopItemsTab,ShopThemesTab,ShopCosmeticsTab}.tsx` — Ad track/packs, themes, skins/effects/frames tabs.
- `src/components/{TopBar,BottomBar,PolyominoSvg,AmbientBackground}.tsx` — Shared game chrome, 2.5D acrylic SVG, live canvases.
- `src/components/visuals/{BlockSkinOverlay,BoardSurfaceTexture,AmbientScenes}.tsx` — Shared 8-skin SVG overlays, 12-theme frame textures, and extra live animated scenes.
- `src/components/{PauseModal,SettingsModal,OtaUpdateModal,Modals,EconomyModals,DailyLoginModal,SpinWheelModal,AchievementsModal,LeaderboardModal,NicknameModal,AnnouncementModal,RedeemKeyModal,AdminPanelModal}.tsx` — Feature, nickname, OTA & admin modals.
- `src/components/admin/{AdminOverviewTab,AdminPlayersTab,AdminAnnouncementsTab,AdminKeysTab,AdminManagersTab}.tsx` — Hidden admin panel tabs.

## Protected `localStorage` Keys (NEVER Rename or Reset)
- `pack_in_progress_v1` — Campaign completed levels, stars, `lastLevelId`.
- `pack_in_economy_v1` — Coins, gems, lives, streak, boosters, cosmetics, daily login, spin, achievements, ad track.
- `pack_in_daily_v1` — Daily Vault completed/unlocked dates & claimed monthly milestones.
- `pack_in_profile_v1` — Player nickname & country code for Leaderboard.
- `pack_in_settings_v1` — SFX, volume, haptics, ghost preview, tap-to-enter, animated background toggles.
- `block_in_jam_lang_v1` — Active locale (`tr` | `en` | `de` | `es` | `fr` | `pt`).
- `block_in_jam_build_id_v1` — Last seen OTA `buildId` from `version.json`.
- `block_in_jam_seen_announcements_v1` — Seen/claimed live announcement IDs.
- `block_in_jam_best_color_exit_v1`, `block_in_jam_best_color_clash_v1`, `block_in_jam_best_marathon_v1` — Per-mode Endless best scores.
- `block_in_jam_color_tiles_v1` — Color Tiles current & completed levels.

## Build, Verify, OTA & Capacitor Commands
- Type-check: `npx tsc --noEmit`
- Production build (+ auto-emits `dist/version.json`): `npm run build`
- Solver/level verification script: `npm run verify`
- Dev server: `npm run dev`
- OTA deploy: Push to `main` triggers `.github/workflows/deploy.yml` -> packages `dist/` into `ota-out/bundle.zip` + `ota-out/version.json` + empty `ota-out/index.html` on GitHub Pages (`lfeanorl.github.io/block-in-jam-ota/`). Native app loads bundled local `dist/` (`autoUpdate: false`).
- Capacitor Android (`capacitor.config.ts` -> `com.feanorgames.blockinjam`): `npm run cap:sync` | `npm run cap:open`
