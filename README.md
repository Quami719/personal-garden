# Lumari

A quiet, local-first place for thoughts, images and websites. Explore automatic relationships in a persistent three-dimensional constellation or an editorial Garden. No account, required cloud service, analytics or passive browsing collection.

[Lumari website](https://quami719.github.io/personal-garden/) · [Source](https://github.com/Quami719/personal-garden)

The public introduction and the local-first app share this repository. See [ACCEPTANCE.md](./ACCEPTANCE.md) for deployment evidence, measured results and separate model/native review gates.

## The philosophy

Some things stay with you before you know why: a line from a poem, the light in a photograph, an idea you keep returning to. Lumari gives them a place to gather. Chart a Spark, add your own Context if you want to, and let Threads and Constellations emerge as the collection grows. Rediscovery gives an older Spark a new place in your thinking.

Meaning grows through attention. The Atlas offers an expansive space to explore; the Garden brings the same collection into a deliberate composition. Your collection begins private and stays on your device, leaving room to be entirely yourself.

[Explore the interactive sample](https://quami719.github.io/personal-garden/#explore) or [open Lumari](https://quami719.github.io/personal-garden/?app=1). The public sample uses forty built-in illustrative Sparks in memory. It never opens collection storage, saves visits or installs models, and cannot replace an existing collection.

## Run and review

Use this repository folder as the independent Lumari project root; it does not depend on a Codex workspace. Run the commands below from this folder. Local review packages live in `reports/`, with the performance report at `reports/performance-review/index.html` and its pending human review record at `reports/performance-review/HUMAN_REVIEW.md`. Reports and machine-specific evidence are excluded from Git and app builds.

Node.js 22 or newer (Lumari 0.2.0, Collection schema 3 / Chart protocol 2 / native storage protocol 3):

```sh
npm ci
npm run dev
```

Open the printed local URL, normally `http://127.0.0.1:5173/`. Preview the public introduction at `http://127.0.0.1:5173/?about=1`. The app remains available without optional model downloads. Human relevance review is prepared at `http://127.0.0.1:5173/benchmarks/review.html`; replacement-model selection is approved; reviewed exports are still needed to measure human relevance.

```sh
npm test
npm run build
npm run test:browser
npm run test:extension
# With pinned model fixtures prepared:
npm run build
npm run test:production
```

The first visit contains 40 clearly labeled example Sparks. Three demonstrate recent Chart activity, activity fading after 24 hours, and Rediscovery on an actual existing Thread; the remaining 37 have no meaningful activity events. Night Sky adds subtle core-only ambient variation to established Sparks. Sample events are identified in Spark details, persist once and fade normally across reloads. Untouched earlier examples receive the same one-time introduction; personal edits opt out. Settings → Remove example collection removes those examples while keeping your additions. Local and published origins have separate collections; export/import transfers between them.

## Publish and verify the introduction

`npm run build` retains the normal app entry. `npm run build:pages` makes the introduction the public entry, with `?app=1` opening the real app on the same origin. Installed apps start directly in Lumari. The shared renderer, Garden layout and example data provide the preview; personal storage and model processing are loaded only after explicitly opening the app.

After `npm run build:pages`, run `npm run test:public` and `npm run audit:privacy-artifacts`. Tests cover the compiled public page, themes, touch-sized layouts, keyboard navigation, zero collection-database access and preservation of an existing saved Spark. The Pages workflow checks the published-mode build before deployment.

## Terminology

Lumari is the application. **Atlas** is the navigable 3D graph; **Garden** is the automatic weighted 2D collection. A saved item is a **Spark**, a relationship is a **Thread**, and an emerging cluster is a **Constellation**. **Chart** means collect; **Context** is personal thought attached to a Spark; **Rediscovery** is a meaningful new relationship involving older content. See [the naming record and compatibility notes](./docs/TERMINOLOGY.md). Context and Rediscovery are implemented; their wider visual/platform acceptance remains recorded separately.

## Use it

- Chart opens the existing note/page/image capture form and saves notes, page addresses or PNG/JPEG/WebP/GIF images. Images are optimized locally; original retention is off by default. Existing positions and source attribution persist.
- Drag to rotate, scroll to zoom, right-drag or Shift-drag to pan. Touch uses one finger to rotate and two to pan/pinch; pan mode changes one-finger movement. Reset returns to the overview.
- Selecting a point centers exploration around it while retaining camera angle/zoom. Closing details or clicking empty space keeps that center. Double-click empty space to clear Spark and Constellation selection and return the orbit pivot to the Atlas center. Dragging does not dismiss details.
- Explore automatic temporal, textual, visual and revisit relationships; inspect separate evidence/scores, dismiss incorrect threads or connect manually. Clustering labels are approximate. An exact-input relationship cache recomputes pairs affected by content, visits or embeddings while retaining stable evidence and tie order; settings/position-only changes reuse existing scores.
- Garden preserves scope/scroll/camera context and supports search/date/dimension filters. Its new default Organic layout uses weighted spatial allocation and complementary shared edges; Traditional remains available only in Settings. Both express significance automatically, with no Standard/Weighted controls. Settings also offers On Focus (default), Always Visible and Image Only for image titles; thoughts, notes and poems retain their text. Night Sky, Ink and reduced motion remain available.

## Ascendant Arc and Chart

The supplied Ascendant Arc glyph identifies the existing Lumari application. The canonical luminous icon is copied byte for byte to favicon/PWA/install/native resources; the application is now named Lumari. Chart replaces the capture mark. The form uses Chart a thought / Chart this page / Chart this image and reports Charted only after preservation. Browser capture distinguishes Chart queued from the receiving application's committed acknowledgment; native toolbar animation is not promised. The implementation uses the same terminology as the interface; [versioned migration adapters](./docs/DATA_MIGRATION.md) handle older data without exporting old aliases.

The current refinement is [Atlas spatial, chromatic, stellar and adaptive-label integration](./docs/ATLAS_REFINEMENT.md), building on [adaptive stellar activity](./docs/STELLAR_ACTIVITY.md), preserving the [privacy foundation](./docs/PRIVACY.md) and [Ascendant Arc direction](./docs/STELLAR_OBJECTIVE.md). [Implementation status](./docs/STELLAR_READINESS.md) separates supplied artwork, completed checks and remaining phases. Atlas uses demand drawing for navigation and meaningful activity, plus a capped 20 Hz experimental ambient layer in Night Sky. Quiet Ink and reduced-motion scenes stop drawing when settled; hidden/inactive Atlas work is suspended. Production rendering applies intrinsic luminosity, distance/density attenuation, bounded halos and independent decaying twinkles. Rediscovery and optional autosaved Context are implemented with focused checks; the wider stellar visual acceptance matrix remains open. Privacy adds versioned data-upgrade protection for personal fields and preferences. Settings now includes Chromatic affinity, Label density and Stellar activity preferences; these do not change relationship interpretation.

Settings uses monochrome sliding On/Off switches for binary preferences and consistently sized dropdowns. The chromatic saturation slider adjusts regional color from 0–200%; 100% preserves the approved Expressive appearance. It previews while adjusting and saves on release or a brief pause, without changing the 3% regional opacity, Spark cores or halos. The preference persists across reloads and collection export/import. Labels and controls align on desktop and reflow on narrow screens, including enlarged text. Keyboard operation, saved preferences and device-enforced reduced motion retain their existing behavior.

## Spatial and editorial refinements

Atlas regional color fields currently use the owner's Regional continuity review setting: 3% base opacity, Expressive regional chroma (up to 3.5× with hue/lightness preserved), softer independent falloff and a 2.3× field radius. Regional color renders as a separate, stable backdrop with continuous density attenuation; it does not inherit Spark luminosity or switch sources at screen-grid boundaries. Nearby, weakly related regions with similar hues receive bounded warm/cool distinctions anchored to their existing identities; already distinct areas stay unchanged. Spark cores and stellar halos retain their existing treatment; this adjustment awaits live visual review.

Selection reconciles lightweight Spark records, pooled labels and shared GPU buffers in the same Three.js renderer. Resize paints immediately; camera and orbit target translate together while retaining angle, distance and navigation sensitivity. Constellation labels orient the overview; ordinary Spark titles emerge through actual camera proximity using the previous distance envelope, then fade when passing a memory. Activity and prominence do not bypass that envelope or outrank nearer titles. Explicit hover, selection and keyboard focus reveal complete readable titles. Measured screen-space collision checks, bounded title counts and brief motion hysteresis regulate density. Hover clears when leaving the Atlas or starting navigation; a remembered orbit pivot does not preserve title focus. Existing weighted core radii and intrinsic luminosity hierarchy are preserved. Meaningful activity strengthens bounded halos; steady selected/established halo dimensions retain their preceding limits. Labels soften overlaps without moving their world anchors.

New captures use deterministic relationship-driven placement with neighborhood geometry and collision avoidance. Established saved/imported coordinates remain authoritative anchors. A separate finite, deterministic spatial refinement resolves local congestion and applies bounded semantic gravity without overwriting those anchors. Actual rendered positions may differ; camera movement never reconstructs them. Fresh collections use a deterministic whole-graph layout with variable density and transitional relationships. The untouched bundled example receives a one-time versioned refresh; synthetic multi-angle comparisons retain exactly the same relationship digests and displayed-edge counts.

The Organic Garden computes a complete, windowed composition before entry animation. Weighted power allocation guides rectilinear regions with shared complementary curves and steps; actual visible area expresses existing weights. Natural Fill is preferred, with non-destructive, image-derived color-only Refracted Edges when filling would require excessive cropping. Original available imagery remains accessible in Spark details. A bounded local visual heuristic guides crop positioning and quieter title placement; it does not alter semantic models. Shared image jobs retain their results safely across consumers, fall back from broken thumbnails, and release on leaving the Garden. Derived-field eviction uses a 12 MiB soft budget while displayed fields remain pinned; this is not a total-memory claim. Text shapes favor useful reading widths over narrow vertical ribbons. Focused image titles stay over their own cards at a geometry-safe edge or corner. Longer titles use a bounded reading strip on that card; narrow or partly visible cards keep their fallback attached to the same Spark, never at an unrelated screen position. Body excerpts end with an ellipsis when truncated. Focus does not change geometry, image framing, weights or scroll. Mouse hover reveals and one click opens; touch first tap reveals and a later second tap opens. Keyboard and native assistive activation remain direct. Deliberate dimension/scope/content changes may recompose; background activity preserves the reading layout. The [implementation record](docs/ORGANIC_GARDEN_PROGRESS.md) documents the completed corrections and validation. The owner-local [review package](http://127.0.0.1:5202/outputs/organic-garden/review.html), under `outputs/organic-garden/`, includes current screenshots, recordings, long-title examples, requirement audit, measured rendering results and review records. Current checks pass: 292 unit tests, 36 final header/input cases, 12 public preview cases, four capture-extension cases and six built-offline/model cases. Earlier full-app failures and their affected reruns are recorded separately. Visual and human performance acceptance remain pending; phone/tablet evidence is desktop emulation and physical-device/battery/thermal checks remain unverified.

See [design decisions and evidence](./docs/SPATIAL_REVIEW.md), [design objective](./docs/SPATIAL_OBJECTIVE.md) and [acceptance record](./ACCEPTANCE.md). Comparison recordings, synthetic fixtures and source checksums distinguish genuine improvements from physical-device claims.

## Automatic preservation

Every change commits before success feedback. Six checksummed recovery points share content-addressed images. Corrupt latest state requires explicit recovery; older deleted content never reappears through automatic fallback. Confirming an older recovery point may bring deleted content back. Stale tabs are rejected rather than silently overwriting another tab.

Settings shows storage/persistence status and recent recovery points. On supported desktop browsers, authorize a folder for two alternating validated backups while Lumari is running. Reconnect if permission expires. Other browsers/mobile use portable JSON export/import with a shared 512 MiB UTF-8 safeguard. The prepared iOS host uses native Files/sharing via checked 256 KiB transfers; picking a file still requires validation and explicit replacement review. Native UI/device execution is pending. Browser clearing/profile loss/eviction can remove the collection and its local recovery points; external backups matter. Export files are unencrypted personal data.

## Chart capture (existing Plant integration)

`npm run build:chart` prepares the minimal Chart WebExtension for Chromium, Firefox and Safari. Explicit toolbar/context actions capture the page, selected text or image into an extension-owned durable queue. Origin-bound delivery removes entries only after Lumari confirms a committed receipt. Retries/restarts/lost acknowledgements are deduplicated, including after item deletion. Browser alarms reschedule queued retries after background restarts; browsers without alarm support retain application-ready/manual delivery. Inaccessible images retain actionable queued requests.

See [extension/README.md](./extension/README.md) for loading, permissions and tested-platform limits. Chromium transport has automated unpacked-extension evidence; Firefox/Edge/Safari installed gestures and Safari native delivery remain pending. No store publication was performed.

## Optional local intelligence

Lightweight lexical overlap and a 64-bin color histogram work immediately. Optional pinned MiniLM q8 (384D) and DINOv2 Small q8 (384D CLS) run locally through Transformers.js/WASM. Explicit download consent is required. New items process automatically after enabling a model; cache-only automatic runs never silently redownload missing/corrupt weights. Hidden-page work pauses, stale results are rejected, and resumable migrations retain active embeddings until the full new space is ready. Model provenance and full-content fingerprints are exported; incompatible spaces are never compared. Inference uses an owned local runtime that is removed after 30 idle seconds or when the app is hidden, releasing its worker/heap rather than retaining the largest model allocation. Verified model downloads stay in the app cache for offline reuse.

The owner approved the DINOv2 visual replacement on 2026-12-06. Combined text/visual weights are about 47.4 MB, compared with 112.1 MB previously. Existing CLIP embeddings remain active until all replacement visual embeddings are ready; interrupted work resumes safely. Historical agreement results and unmeasured human relevance remain disclosed in [model selection](docs/MODEL_SELECTION.md). MobileCLIP2 remains excluded. Physical iOS intelligence acceptance is separate from model selection.

See [model decision](./docs/MODEL_SELECTION.md), [evaluation instructions](./docs/MODEL_EVALUATION.md), [corpus/review](./benchmarks/README.md) and permanent JSON/CSV/Markdown [run history](./benchmarks/results/runs/).

## Privacy preferences

Every Spark is **Only me** by default. The fixed-width eye toggle in the details header records Only me or Public without shifting its label. Public records a local preference; this implementation publishes/uploads nothing. Public Sparks have a collapsed **Disclosure permissions** section: **Content** protects the original item, and **Personal Context**, off by default, separately protects attached thoughts and the date charted. Visits, relationships, embeddings and internal activity/storage information stay local. Privacy never dims, resizes, hides or rearranges the owner's Sparks.

Manage visibility for the filtered Garden, selected Constellation or entire collection. Exclude individual Sparks, review multiple private Sparks before confirming Public, or make every Spark private in one action. Bulk membership is fixed at review; later associations do not inherit permission. Independent disclosure choices remain unchanged unless explicitly selected.

An internal allowlisted boundary can construct sanitized local content; graph-derived information is omitted rather than filtered from the private Atlas. Raster derivatives remove embedded metadata while originals stay unchanged. Unsupported document/vector assets have no disclosure path. Full backups remain complete, sensitive, unencrypted owner data. See [privacy semantics, migration, test evidence and limits](./docs/PRIVACY.md). Local storage is not encryption or protection from another person using the same browser profile.

## Privacy, offline and native readiness

Content stays in browser IndexedDB, or app-managed native files when running inside the prepared iOS host. Optional model installation contacts Hugging Face/CDNs for public artifacts. The inference runtime is bundled with the app and runs in a local worker; it does not require a runtime CDN. Installed models support offline relaunch while browser caches remain available. Page-details retrieval contacts only an explicitly entered source without credentials/referrer. The PWA caches its shell after a successful load; cache availability and eviction remain browser-controlled.

`npm run prepare:ios` prepares a bundled SwiftUI/WKWebView app and Safari App Group capture source. Xcode compilation and native simulator units have passed in CI. Signing, installed Safari integration and physical-device acceptance remain unverified. No signed App Store/TestFlight download is provided. See [iOS readiness](./docs/IOS_READINESS.md) and [privacy/storage](./docs/PRIVACY_AND_STORAGE.md).

## Verification tiers and limits

Fast tests avoid model downloads. Browser tests cover Chromium, Firefox and desktop WebKit; these are not physical Safari tests. Cached model smoke and full benchmarks are separate commands/workflows. Human-labeled relevance measurements, peak mobile memory, energy/thermal behavior and physical iOS acceptance remain unmeasured. Replacement-model selection and final stellar appearance are owner-approved. GitHub Pages publication and Apple simulator build/unit execution passed on the published revision. Cross-browser release verification and physical-device checks are tracked in [release readiness](docs/RELEASE_READINESS.md).

Collections are capped at 1,000 items. Relationship scoring remains quadratic; large dense collections have measured responsiveness limits. Browser storage is not encryption, and no cross-device synchronization or simultaneous-edit merge is provided. The complete requested objective is retained in [docs/OBJECTIVE.md](./docs/OBJECTIVE.md).


### Canonical terminology and stellar foundation

The source and persisted schema now use Collection, Spark, Thread, Constellation and Chart consistently with Lumari, Atlas and Garden. Historical schema/protocol names are isolated in one-way migration adapters. See [data migration](docs/DATA_MIGRATION.md) before replacing an older native/Firefox installation; native identities have changed and their private containers are not automatically shared.

The Atlas uses actual camera distance and projected density to coordinate meaningful activity. A fresh isolated Spark has a 8-second reference mean; visible active Sparks share a maximum average of 20 starts/minute, with at most two prominent twinkles and one overlapping halo. Independent seeded waits, ±20% duration variation and an early peak/soft decline keep 3.2-second events irregular. The 24-hour half-life and approximately seven-day cutoff use elapsed real time; reloads never refresh saved event ages. Mid/far views reduce frequency, core intensity and halos independently. The existing distant four-point shape now has a 2x nova-ray opacity boost for clearer twinkles. Its size, the 22-pixel halo cap and navigation remain unchanged.

Night Sky adds independently configurable experimental core-only scintillation, up to 3%, without changing sizes or halos. Ink disables this atmosphere and translates meaningful activity into charcoal emphasis. Reduced motion retains static information. Quiet Ink/reduced-motion views sleep; ambient-only Night Sky drawing is capped at 20 Hz and all hidden/inactive Atlas work stops. No per-Spark timers or new production controls are added.

The development-only [stellar laboratory](http://127.0.0.1:5173/dev/stellar) provides isolated synthetic presets, linked before/after cameras and timing/render-submission readouts. Run `npm run test:stellar` and `npm run verify:stellar-scheduling` for regression coverage and reproducible sustained rate evidence. See [activity implementation and verification](docs/STELLAR_ACTIVITY.md), [acceptance](ACCEPTANCE.md) and [wider stellar readiness](docs/STELLAR_READINESS.md). Physical-device performance and long-session comfort are distinct from browser checks.


The header Chart button is icon-only and square (44 by 44 pixels), retaining its accessible label. Its dialog begins with **Chart** a thought, an image, a corner of the internet. Connections will find their own way. There is no separate dialog heading; Chart uses the main theme text color and slightly larger bold type.


Atlas navigation: click empty space to dismiss Spark details; double-click empty space to clear the Spark/Constellation selection and orbit pivot. Reset clears the current focus and filters and returns to the full Atlas, including normal visibility of all Sparks and Threads.

## Human performance acceptance

Human review of the performance report package is required. Sign-off is PENDING; complete the [review record](docs/PERFORMANCE_REVIEW.md) before accepting a stated performance scope. Automated passes and model/appearance approvals do not close this gate.

The [approved design-preserving delivery changes](docs/DESIGN_PRESERVING_DELIVERY.md) add exact pair updates, private compact Thread persistence, and viewport-aware presentation of the complete Garden. The owner also approved compact text-card sizing. Discovery criteria, relationship scores, Atlas appearance and the 1,000-Spark safeguard remain intact. Local investigation/review evidence lives in `outputs/design-preserving-optimization/`; it is excluded from publication. Production-performance acceptance remains pending.


Current privacy verification and requirement coverage are recorded in [the privacy acceptance audit](docs/PRIVACY_ACCEPTANCE.md): 236 unit checks, 51 targeted three-engine application cases, fresh local-model/extension/visual checks and 15 Apple simulator storage/file-transfer tests. Full remote regression outcomes are available in [draft PR #3 checks](https://github.com/Quami719/personal-garden/pull/3/checks). Signed physical-device integration and human performance acceptance remain separate.
