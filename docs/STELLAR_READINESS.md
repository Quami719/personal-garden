# Current status — 2026-12-06

The owner approved the final stellar appearance on 2026-12-06: 8-second fresh reference interval, 20 meaningful starts/minute scene ceiling, two simultaneous prominent events, current halos, luminosity and doubled nova-ray brightness. Artistic approval is complete. Historical entries below record earlier stages and their then-open items; they do not override this status.

Adaptive scheduling, persisted activity, Rediscovery/Thread illumination, Context, schema-3 preservation and full Thread restoration are implemented. The Apple simulator build and native unit tests passed in run 47579178861. Physical-device integration and final responsiveness/resource acceptance remain separate; see [release readiness](RELEASE_READINESS.md). Further significance-size redesign is not required by this approved appearance.

---

# Ascendant Arc and stellar activity — implementation record

The 2026-12-04 objective in STELLAR_OBJECTIVE.md supersedes the previous active goal. Existing durability, capture, model and spatial work remains part of the application and must continue working. The user subsequently established Lumari as the application name, Atlas for the 3D graph and Garden for the weighted 2D collection; see TERMINOLOGY.md.

## Supplied artwork

The user located the approved kit in Downloads/chart-design-kit-luminous/chart-design-kit. The repository's branding directory preserves the supplied files and SHA-256 provenance. Its DESIGN.md is supporting design guidance; STELLAR_OBJECTIVE.md contains the requested work. The concept/reference images are evidence, not literal production interfaces.

The canonical luminous PNG and raster-backed app-icon.svg must retain their supplied bytes. The editable SVG approximation is not the production icon. Standalone Ascendant Arc and Chart glyphs use the supplied neutral geometry; installation icons retain their original soft warm light. Default browser-toolbar PNGs rasterize the supplied neutral glyph (compact at 16–20px) in #767676 for unknown chrome backgrounds; explicitly themed feedback uses the supplied PNG bytes. Geometry is retained. No icon generation service, stock replacement or new product name is used.

## Incremental scope

- Phase 1: supplied app/header/favicon/PWA/native icon resources and Chart/Charted capture branding are applied locally, including the user-directed Lumari / Atlas / Garden terminology. Automated and visual results are recorded in ACCEPTANCE.md. Native asset compilation and actual platform toolbar legibility remain separate gates.
- Foundation: Atlas uses demand-based drawing, with no repeated GPU draws when settled. Existing camera interpolation/damping is retained. The WebKit high-density software-rendering test needs longer to settle than lower-density runs; this is not a change in navigation behavior.
- Stellar calculations: centralized provisional parameters, real-time exponential decay, deterministic independent event slots, actual camera-distance attenuation, bounded screen-space sizes, screen-space density budgets and static reduced-motion signals have deterministic tests. The distance/projection foundation is now connected to Atlas rendering in the review app. Core and halo sizes are bounded in CSS pixels; visible-cell density attenuates halo effects; stable selected/focused halos use the shared soft texture in Night Sky and a charcoal outline texture in Ink. Intrinsic light is derived independently from relationship strength and engagement. New Charts now persist explicit event identity, type, creation time and strength. The renderer derives real-time decay and independent 3.2-second twinkles without persisting frames. A single timeout wakes visible events; established/offscreen/inactive/hidden views avoid ongoing animation. Reduced motion uses static emphasis. Explicit imports and recovery retain event history with replay suppressed.
- Still to implement: qualifying Rediscovery events; hysteresis/cooldown/deduplication; safe suppression during imports/restores/migrations; restrained node/connection effects; optional automatically saved context with embedding maintenance; accessible evidence/state descriptions; comprehensive visual/recording and collection-scale performance comparisons.

The calculation tests do not establish subjective visual quality or physical mobile performance. No established observation is made newly charted merely by installing these changes. Current Garden weights, relationship scores and stored spatial coordinates are not changed by this foundation.

## Verification procedure

Keep observation IDs, coordinates, relationship data, camera angles and wall-clock activity timestamps fixed between Night Sky and Ink. Retain overview, mid-distance and close screenshots for recent/rediscovered/selected/dense and multiple-new observations, 24-hour and three-day ages, reduced motion, desktop and mobile viewports. Test approximately 40/250/500/1000 items. Record short asynchronous activity clips and before/after resource measurements. These records are pending for the integrated activity feature.

Browser emulation and Windows WebKit are not physical iOS evidence. Mobile planning estimates remain explicitly separate from measured workstation readouts. Existing deferred human relevance review is not inferred from automated results.

## Baseline before integrating stellar effects

Resource probe 2026-12-04T21-47-56-692Z-resources-abc98114 records the current demand-rendered Atlas with stellar calculations still inactive. It is the baseline for the next rendering phases. Comparison against 2026-12-04T18-04-41-924Z-resources-d4092bc2 is one observation per condition, not a statistical speedup or physical energy test. Idle Atlas 40 CPU: 115.3% → 6.8% of one desktop core; the new blank browser baseline is 6.3%. Idle Atlas 1000: 139.5% → 5.1%. Save feedback remains slow: event-to-toast DOM 321ms / following frame proxy 456ms; the older 479ms workflow value included automation and is not a directly comparable intrinsic-save measurement. Models retain roughly 1150MiB sampled resident sum after disposal. Low resource and responsiveness acceptance remain open.


## Stellar-foundation resource observation (2026-12-04 local)

The canonical rewrite and steady lighting foundation are running at http://127.0.0.1:5173/. Source promotion preflight found no conflicting original edits; changed original files were retained outside the repository. The fresh-profile review smoke reads schema 2 with 40 example Sparks and no legacy root fields. This does not inspect or modify the user's browser profile.

Resource run `2026-12-05T03-33-27-461Z-resources-6f9aae9a` completed with 106 process samples and no measurement errors. On the same Windows workstation/headless WebKit mobile-sized viewport, idle Atlas CPU was 5.4% of one core at 40 Sparks and 6.2% at 1000. Save click-to-feedback DOM was 315 ms; the following animation-frame proxy was 471 ms. Garden entry at 1000 Sparks was 653 ms. Sampled peak resident working-set sum was 1503 MiB; after model release the observed sum remained 1110 MiB. These are sampled desktop process sums and timing proxies, not physical phone RAM requirements, scanout timing, GPU memory, energy or thermal measurements. Compared with the immediately prior demand-rendered baseline, idle behavior remains quiet; responsiveness/model memory acceptance is still open.

Native web/Safari resources were regenerated successfully from canonical source. Xcode compilation, signing, Apple execution and identity-upgrade recovery are still unverified. Package audit `2026-12-05T03-35-29-610Z-package-ea68b9f7` records prepared bytes, not an installed native size.

Review artifacts: `<local-workspace>/2026-12-03/re/outputs/stellar-review/index.html` and `<local-workspace>/2026-12-03/re/outputs/performance-review/index.html`. Both load without browser errors; all eight theme/view image choices load; phone-sized layouts fit horizontally; hardware/timing phase and mobile-assumption controls were exercised. Mobile ranges remain disclosed estimates.

Persisted Chart activity, twinkling, Rediscovery/Thread illumination and Context remain the next implementation work. This record does not claim final objective completion. Subsequent Chart-activity work is recorded below.


## Chart activity integration

New manual and delivered Charts persist `stellarActivity` only through a successful durable commit. Failed writes and duplicate acknowledgments cannot refresh it. Optional metadata is absent from pre-feature Sparks; their dates alone never make them newly charted. Event sampling uses real elapsed time and cached absolute event boundaries, preserving independent timing across reloads while avoiding repeated per-frame event hashing.

Activity regulates luminosity and halo opacity without changing physical core size, scores, saved positions or Garden weights. At most eight competing effects and two per screen cell are admitted; effects soften with actual distance and local density. Stable selection remains distinct. Night Sky uses soft light and Ink uses grayscale outlines. The ambient radial profile and selected halo strength were corrected after the first foundation appeared too muted.

173 JavaScript checks and 21 targeted three-engine browser checks pass. Those include durable activity/reload, import suppression, native-adapter fallback behavior, actual Three scene effects at 1000 Sparks, independent phases, bounded sizes, reduced motion and demand drawing. The full 81-case application regression run, 6 production/offline cases, 12 model cases and 4 installed Chromium extension cases also pass. The model cases explicitly verify that routine processing does not manufacture activity on established Sparks. A final native-response guard is additionally covered by the targeted JavaScript native-adapter cases. Native restore source/tests preserve event history with suppression, but Swift remains uncompiled on Windows.

The header Chart button is icon-only and 44 by 44 pixels, with an accessible Chart label. The dialog has no separate heading; its opening sentence emphasizes Chart with the main theme text color, weight 600 and 1.14em size. Desktop/mobile browser inspection confirms the requested copy, sizing and square button.

Rediscovery qualification, temporary Thread illumination, autosaved Context, final scale/motion/performance acceptance and physical Apple verification remain open.


User direction: prioritize completing the application. Do not run further resource calculations during implementation unless requested; the earlier baseline is sufficient for now.


## Open compatibility gate before checkpointing personal notes

Context and Rediscovery are implemented and pass focused browser/model checks, but the current optional fields still use Collection schema 2. Older schema-2 clients could discard fields they do not understand. Before treating the new data model as a release-ready checkpoint, add a versioned read/import boundary and prevent older browser/native writers from reopening the upgraded store. Preserve checksummed recovery snapshots and old portable imports. Do not initialize activity during migration. This is data-integrity work, not permission to resume resource profiling.

## Navigation regression

2026-12-05: blank-space double-click now clears both selected Spark and Constellation scope without requiring details to have been closed first. Reset clears scope/selection/filters and restores the full Atlas. Twelve three-engine navigation/rendering regression checks pass; see .test-data/thread-refresh-regressions.log and test-results/navigation-results.json. A second defect let sparse Rediscovery color uploads override the full Thread refresh after clearing focus. The renderer now preserves that full upload. The added GPU check verifies exact restoration against a fresh unfocused scene in both themes and demonstrates stale pixels when the former behavior is simulated. Both Reset and blank-space double-click were visually verified in the existing 40-Spark in-app browser collection.

## Bundled stellar examples

Intrinsic luminosity and ambient/selected halos were already active. The original example data had no persisted Chart/Rediscovery events, so its creation dates did not trigger twinkling. Fresh example collections now seed three explicitly identified sample events: Coastal architecture / field notes (recent Chart), The rhythm of a quiet sentence (24-hour fading activity), and The architecture of a fern (Rediscovery on an actual existing Thread). The other 37 Sparks remain established. Introductory bursts use independent initial phases around 3 and 9 seconds, then the normal irregular, distance/density-bounded schedule and 24-hour half-life. Reduced motion retains static emphasis.

An untouched existing forty-Spark example receives this once. Stored timestamps survive reopening; personal additions, Context, content edits and changed relationships opt out. Original content, dates, positions, scores and Garden weighting are preserved. Existing real event metadata is retained. Imports and recovery suppress activity and prevent old example snapshots from gaining sample events on their next opening. Sample descriptions appear in existing Spark details; no production controls were added. README reflects the current implementation. The live in-app collection was refreshed and its recent-Chart example explanation verified.

Verification: 194 unit checks pass and the production build succeeds. Three-engine browser coverage passes for sample rendering in both themes, reduced motion, actual draw wake/sleep, activity persistence/import suppression, deselection and GPU Thread restoration. The first browser run passed 25/27; two reload assertions also compared the legitimate visit added when opening a Spark. Those assertions now compare event identity/timestamps instead, and all six targeted persistence/import reruns pass. Logs: .test-data/example-all-unit.log, .test-data/example-browser.log, .test-data/example-persistence-verified.log and .test-data/example-build.log. No resource profiling was run.


## 2026-12-05 - more legible stellar activity

Visual review found the effects too faint. Distance, ambient density, concurrent-event budgets and the halo texture were attenuating the same light repeatedly. Night Sky now uses a broader, stronger radial profile, clearer ambient/selection halos and a faint relevance halo between bursts. Ink uses stronger charcoal outlines. Transient strength keeps the existing activity budget without a second ambient-density reduction. Actual distance still fades activity to zero beyond its range. Cores retain their existing physical sizes and 9-pixel cap; halos are capped at 22 CSS pixels.

Twinkles now rise and settle over 3.2 seconds, with irregular initial spacing around 28 seconds that lengthens naturally with age. Timing remains independent and persisted event timestamps/24-hour decay are unchanged. Rediscovery Thread illumination is clearer. The maximum concurrent activity and per-cell budgets remain eight/two. A steady relevance halo uses the existing demand-rendered scheduler; it does not add a continuous animation loop. Reduced motion remains static. No production controls or resource calculations were added.

Before/after actual-render captures cover overview/close, resting/peak/selected states in both themes. The updated live collection was reviewed in Night Sky and Ink and left in Night Sky. Captures are in .test-data/stellar-before-artifacts and test-results/example-artifacts; no real timestamps were rewritten for comparison.

Verification: all 195 unit checks and the production build pass. The initial three-engine browser run passed 27/30; three prior assertions expected an already opaque core to brighten further. They now check the visible halo increase, and a new GPU-image check requires clear halo pixel contrast away from the saturated core at overview distance. All six targeted rendering/visibility reruns pass across Chromium, Firefox and Windows WebKit. Navigation, Thread restoration, persistence, demand drawing and reduced-motion coverage pass. Evidence: .test-data/stellar-pronounced-unit.log, .test-data/stellar-pronounced-browser.log, .test-data/stellar-pronounced-verified.log and .test-data/stellar-pronounced-build.log. No resource profiling was run.


## 2026-12-05 - distant nova twinkles and quieter halos

Distant activity now forms a soft four-point nova during a twinkle. Its rays fade smoothly between normalized camera distances 220 and 110, leaving the previous close-up treatment. The round halo multiplier transitions over the same range from 0.8 at overview distance to 1 nearby: a 20% distant reduction, with core luminosity, core radius, halo radius and real event timestamps unchanged. Ink uses a charcoal equivalent. Reduced motion uses a steady nova for active distant Sparks.

A single procedural texture is shared by a reusable sprite pool governed by the existing eight-total/two-per-cell activity budget. Established Sparks do not gain rays; resting bursts hide/reuse their sprites, and scene disposal releases them. No branding assets, new production controls or continuous idle animation were introduced. The first rendering diagnostic showed rays too thin to distinguish clearly in two engines; the tapered profile was broadened and the actual GPU ray-versus-diagonal check now passes there. README is updated and the live example collection was reloaded without resetting event ages.

Verification: 197 unit checks, the production build and all 12 final browser checks pass across Chromium, Firefox and Windows WebKit. Coverage includes actual four-ray GPU contrast, overview/close captures in both themes, static reduced motion, sprite reuse, activity budgets and actual draw wake/sleep. Earlier Thread-restoration cases also pass. Evidence: .test-data/stellar-nova-unit.log, .test-data/stellar-nova-browser.log (initial diagnostics), .test-data/stellar-nova-verified.log and .test-data/stellar-nova-build.log. No resource profiling was run.


## Privacy closes the data-version boundary

The privacy foundation introduces Collection schema 3, browser store version 3 and native storage protocol 3, with explicit older-schema adapters. The previous personal-notes compatibility gate is now addressed in browser/portable formats: older store writers are rejected and older readers cannot silently strip new fields. Checksummed recovery bytes remain verified before in-memory conversion. Context, activity timestamps, model provenance and positions survive the transition. Native normalization/upgrade source is prepared and still awaits Apple execution. The privacy feature does not finish the wider stellar visual/significance or native acceptance work.
