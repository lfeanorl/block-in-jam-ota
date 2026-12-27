# BLOCK IN JAM — Project Map

Compact index of the codebase for low-token navigation. Read this file first before inspecting source files.

## Source Layout (`src/`)
- `src/App.tsx` — Root screen router (`splash`, `home`, `levels`, `game`, `endless`, `color_exit`, `color_clash`, `vault_marathon`, `color_tiles`, `daily`), `openShop(tab)` deep-linking, OTA/back button wiring, economy timers.
- `src/main.tsx` — React root mount & CSS entry.
- `src/index.css` — Global tactile/acrylic animations, ambient keyframes, reset rules.
- `src/audio/SoundEngine.ts` — Backward-compatible facade over the procedural Web Audio studio engine (no external audio assets).
- `src/audio/proSoundEngine.ts` — Master chain (`lowshelf`/`highshelf` warmth + `DynamicsCompressorNode`), cached white/warm noise buffers, auto-unlock & rate limiter.
- `src/audio/soundProfiles.ts` — 18 multi-layered tactile acrylic/ceramic/vault sound synthesis profiles with ±3% micro pitch/filter jitter.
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
- `src/core/colorTiles/{colorTilesTypes,colorTilesEngine,colorTilesSolver,colorTilesLevels}.ts` — Color Tiles 100-level 1-step slide/merge puzzle engine, 3 power-up ops (`applyColorTilesExtraMoves`, `applyColorTilesSwap`, `applyColorTilesColorMagnet`), BFS shortest-path solver & verified level catalog.
- `src/core/EconomyStore.ts` — Coins, gems, lives regen, streak, star chest, daily login, spin wheel, achievements, ad track, Color Tiles boosters (`ctExtraMoves`, `ctSwap`, `ctColorMagnet`), 1×/3× booster shop items & `SPECIAL_SHOP_BUNDLES`.
- `src/core/progression/{dailyMissions,achievements}.ts` — Standalone deterministic 4-mission daily engine (2/4 & 4/4 bonus chests, `HH:MM:SS` midnight reset) and 32-achievement career tracker with live unlock event bus.
- `src/core/EconomyHook.ts` — IAP/Gem pack catalogs & mocked ad/purchase service adapter.
- `src/core/DailyChallenge.ts` — Daily 5×5 Vault generator, calendar completion, monthly trophy milestones.
- `src/core/CosmeticRegistry.ts` — Catalogs for block skins, clear effects, and profile frames.
- `src/core/LeaderboardService.ts` — Local profile + 100% real Firestore Global/Country Top 100 leaderboard (zero bots).
- `src/core/SettingsStore.ts` — Audio, haptics, ghost preview, tap-to-enter, and animated background preferences.
- `src/core/ThemeConfig.ts` — Theme registry/catalog re-exporter (`getActiveTheme`).
- `src/core/themes/{types,standardThemes,liveThemes,natureLiveThemes,celestialLiveThemes,luxuryThemes,elementalThemes,atelierThemes}.ts` — Theme token types, 5 classic themes, and 13 live animated themes (18 total).

### UI Screens & Modals (`src/components/`)
- `src/components/SplashScreen.tsx` & `BrandLogo.tsx` — Launch splash and vector brand mark.
- `src/components/HomeScreen.tsx` — Modern mobile main menu HUD (profile badge, economy pills, utility row, 5-icon bottom dock, hidden admin footer).
- `src/components/home/HomeModeCards.tsx` — 3 main mode cards (Campaign hero card with lives/progress/map, Endless Hub card, Color Tiles progress/map card).
- `src/components/LevelSelectScreen.tsx` — 200-level campaign map (smooth 2-page switcher `1–100` / `101–200`, sequential unlock lock) with mechanic chapters & star chest bar.
- `src/components/CampaignGameView.tsx` — Campaign game screen wrapper (`TopBar`, banners, `GameBoard`, `BottomBar`).
- `src/components/AppModals.tsx` — Centralized overlay host for Pause, Settings, Shop, Daily, Spin, Achievements, Leaderboard, Win/Fail/Lives/Chest modals.
- `src/components/GameBoard.tsx` — Campaign pointer drag/slide physics, gate pull controller, piece layer.
- `src/components/board/{BoardHoldSlot,BoardGates,BoardFloorLayers,BoardOverlays}.tsx` — Modular board UI layers.
- `src/components/EndlessScreen.tsx` — 9×9 Endless Vault Dock drag controller, tactical sliding, line-clear preview & crumb pop bursts.
- `src/components/endless/{EndlessBoard,EndlessVaultDock,EndlessPieceSvg,EndlessHud,EndlessTempoBar,EndlessGameOverModal,EndlessHubModal,EndlessModeFooter,MarathonPerkModal,ColorExitScreen,ColorClashScreen,VaultMarathonScreen}.tsx` — Gate-free 9×9 board, 3-slot dock, live Tempo Bar, Tactical Draft modal, 4-mode Hub, Color Exit, Color Clash & Vault Marathon screens.
- `src/components/colorTiles/{ColorTileCell,ColorTilesControls,ColorTilesScreen,ColorTilesMapModal}.tsx` — Color Tiles 2.5D symbol tiles, 2-row controls + 3 power-ups (+3 Moves, Swap, Color Magnet), 120ms glide board, BFS hint arrow, undo & 100-level map modal.
- `src/components/DailyChallengeScreen.tsx` — Monthly Daily Vault calendar & milestone bar.
- `src/components/ShopModal.tsx` — 4-tab sticky Vault Shop shell (`themes`, `cosmetics`, `boosters`, `packs`) with purchase lock & shake warnings.
- `src/components/shop/{ShopThemesTab,ShopCosmeticsTab,ShopBoostersTab,ShopPacksTab}.tsx` — Themes with live mini vault previews, skins/effects/frames, Campaign & Color Tiles boosters (1×/3×), special bundles, ad track & IAP packs.
- `src/components/{TopBar,BottomBar,PolyominoSvg,AmbientBackground}.tsx` — Shared game chrome, 2.5D acrylic SVG, live canvases.
- `src/components/visuals/{BlockSkinOverlay,BoardSurfaceTexture,AmbientScenes,PremiumAmbientScenes,PremiumSurfaceTextures}.tsx` — Shared 8-skin SVG overlays, 18-theme frame textures, and GPU-composited live animated scenes.
- `src/components/{PauseModal,SettingsModal,OtaUpdateModal,Modals,EconomyModals,DailyLoginModal,SpinWheelModal,LeaderboardModal,NicknameModal,AnnouncementModal,RedeemKeyModal,AdminPanelModal}.tsx` — Feature, nickname, OTA & admin modals.
- `src/components/progression/{DailyMissionsModal,AchievementsModal,AchievementToast}.tsx` — Separate Daily Missions modal (4 quests, 2/4 & 4/4 chests, live countdown), 5-category 32-achievement modal, and top-sliding unlock toast.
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
- `block_in_jam_daily_missions_v1` — Daily 4-mission progress, 2/4 & 4/4 chest claims, and daily streak.
- `block_in_jam_achievements_v1` — 32 career achievement counters, claimed IDs, and toast-notified IDs.

## Build, Verify, OTA & Capacitor Commands
- Type-check: `npx tsc --noEmit`
- Production build (+ auto-emits `dist/version.json`): `npm run build`
- Solver/level verification script: `npm run verify`
- Dev server: `npm run dev`
- OTA deploy: Push to `main` triggers `.github/workflows/deploy.yml` -> packages `dist/` into `ota-out/bundle.zip` + `ota-out/version.json` + empty `ota-out/index.html` on GitHub Pages (`lfeanorl.github.io/block-in-jam-ota/`). Native app loads bundled local `dist/` (`autoUpdate: false`).
- Capacitor Android (`capacitor.config.ts` -> `com.feanorgames.blockinjam`): `npm run cap:sync` | `npm run cap:open`
