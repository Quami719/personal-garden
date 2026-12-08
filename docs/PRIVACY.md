# Lumari privacy foundation

The local privacy foundation has current browser, model, installed-extension and Apple simulator unit evidence. Signed native UI, Safari activation and physical-device integration remain separate release gates. See [the requirement audit](PRIVACY_ACCEPTANCE.md).

## Principles and controls

Privacy is permission to disclose, not significance. Every new Spark is **Only me**, including browser/extension/image/note/website captures and migrated collections. The owner continues exploring all Sparks, Threads, Constellations, Context, local embeddings, significance and stellar activity normally.

The fixed-width eye toggle in the Spark details header records **Only me** or **Public**. Public is a local disclosure preference. It does not upload, publish, create a link, offer remote access or change browser permissions. A pending save is indicated accessibly; failed saves restore the prior preference. Its icon and label occupy fixed columns in both states. The visible explanatory sentence was removed at the owner’s request; accessible disclosure semantics remain attached to the toggle. There are no privacy markers on the Atlas or Garden cards.

Public details include a collapsed **Disclosure permissions** section:

- **Content** authorizes the original title, body/description, note or poem, image derivative, website address and source attribution. A poem you wrote is original Content, not an annotation.
- **Personal Context**, off by default, authorizes attached thoughts and the date charted together. There is no independent date control.

The capture form calls the original non-note text **Description**, so it is not confused with separately protected Personal Context. Older body fields remain original Content: migration cannot reliably infer which sentences were annotations, and never splits or destroys them. Owners should review older descriptions before authorizing them.

Only me overrides both permissions. Changing visibility preserves independently chosen permissions; it does not implicitly authorize Context. Revisit history, interaction frequency, behavioral associations, private relationship history, embeddings, activity metadata, device/storage details and recovery information are never authorized by either checkbox.

## Scoped bulk management

Garden offers **Manage visibility** for its current filtered Sparks. A selected Constellation offers scoped management. Settings offers the entire collection and **Make every Spark private** in one action. Management presents a fixed list with individual exclusions, Select all and Clear selection. Multiple private Sparks require a separate Public review/confirmation. Users can return to edit the selection before confirming.

The operation records explicit Spark IDs at review time. Deleted IDs are skipped; subsequent additions or changes in Constellation membership are never enrolled. Content and Personal Context keep each Spark's preference unless the owner explicitly selects a bulk permission change. The actual mutation is one durable commit. Making a collection private does not erase its Content, Context or earlier permission choices.

## Data and migration

Collection schema **3**, browser IndexedDB **3**, native storage/backup bridge **3**. Chart capture and its queue retain their separate wire protocol **2**. Per-Spark metadata is:

```json
{"version":1,"visibility":"private","content":true,"personalContext":false}
```

Content's eligibility flag has no effect while visibility is private. Metadata must have exactly these supported fields and types. Missing, malformed, unknown-version or unknown-field privacy metadata normalizes to private with Personal Context disabled.

Schema 1 and 2 import adapters force every Spark private; those older formats cannot provide disclosure consent. Context, original content, IDs, coordinates, visits, images, relationships, activity timestamps and model provenance are preserved. Canonical schema 3 backups retain explicit valid preferences. Browser recovery verifies original checksummed snapshot and asset bytes before translating old documents in memory. Old checkpoint bytes are not rewritten by reading them. Older database-version writers cannot reopen the upgraded store, and older schema importers reject new backups rather than silently stripping privacy fields. Existing native identities/containers remain unchanged by this privacy update.

Native source normalizes privacy on read/write/recovery and upgrades schema 2 reads. The storage bridge rejects older protocol requests; nested Chart messages remain protocol 2. The privacy foundation has Apple simulator unit evidence recorded below; later native source changes require their own Apple compilation/execution. Windows JavaScript tests are not that evidence.

## Internal disclosure boundary

`src/privacy-boundary.js` constructs an independent local `lumari-authorized-content` representation using explicit field allowlists. It is an architectural safeguard with no publication/export button or remote consumer in this task. Full personal backups use a different serializer.

Only explicitly Public, authorized fields are included. Private Sparks and records with neither permission are omitted. Context and dates require Personal Context permission. Internal IDs, visits, embeddings, activity, recovery data, settings, unknown fields and private relationships never enter the output. URLs are limited to HTTP(S), with credentials and fragments removed; approved query strings may still contain information the owner should review.

All graph-derived information is deliberately omitted: Threads/scores, evidence, Constellation labels, prominence, coordinates and owner statistics. No private-node skeleton or references survive. Records are ordered only by their authorized bytes, not by the owner's Atlas positions, history or collection order. Authorized record count is implicit in that authorized list; private counts are absent. Embeddings that include private Context are never repurposed for disclosure.

## Asset metadata

`src/privacy-assets.js` creates a separate local PNG derivative from approved embedded raster images. PNG/JPEG/WebP/GIF are decoded on device, drawn as pixels, re-encoded, integrity checked and restricted to IHDR/PLTE/tRNS/IDAT/IEND chunks. Text, EXIF/GPS, file paths, author/device fields, creation timestamps, arbitrary ancillary chunks and trailing bytes are excluded. Originals are retained unchanged. Animated sources yield a still derivative. Existing byte/decoding safeguards apply and derivatives are bounded to 2560 pixels on the long side.

External asset addresses, SVG and document attachments have no asset disclosure path and are omitted. Lumari currently collects notes, websites and raster images; it does not collect arbitrary documents. Future document disclosure must supply its own reviewed derivative mechanism. Unsupported assets are not passed through as originals. Invalid supported rasters fail the boundary operation rather than returning unsanitized bytes.

Metadata removal does not redact private information visible in pixels or original content and does not guarantee anonymity, erase steganography, infer consent from a face or verify copyright/ownership. This is not a general document sanitizer.

## Local processing, networks and diagnostics

Privacy operations use local persistence only. No accounts, analytics, remote storage, external processing of Context, passive browsing surveillance or new browser permissions are added. Text and image models continue local WASM inference. Model installation explicitly downloads public pinned model files. User-requested website details or Chart image retrieval contact their source without cookies/referrers; source availability, CORS and existing narrow extension host permissions still apply.

Internal owner representations are not diagnostic payloads. Tests use synthetic fixtures and synthetic metadata canaries. Deployed assets must not include personal exports, browser stores, logs, test output or private model inputs. No new collection telemetry or logging is introduced.

## Backups and limits

Personal backup files retain the complete owner collection: Only me Sparks, original media, Context, privacy preferences, relationships, embeddings, visits and supported local metadata. Checkpoint restoration preserves the selected snapshot's permissions while suppressing activity replay. Recovery metadata remains local to preservation where applicable. Backups are never sanitized disclosure representations.

Backups are unencrypted and may contain sensitive information. User-authorized backup folders and operating-system Files/share destinations may have their own synchronization or transmission behavior. Browser-local storage is not encryption and does not protect against another person using the same browser profile, compromised same-origin code, profile loss, device access, browser clearing/eviction or native app deletion. Local checksums detect corruption; they are not authentication against a hostile actor controlling the device.

## Earlier privacy checkpoint evidence

- **209 unit checks pass.** Coverage includes defaults/malformed metadata; schema 1/2 conversion; preserved checksum-validated records; older-writer rejection; independent permissions; explicit bulk confirmation; unchanged owner graph/significance; complete backup/recovery; and private-input noninterference even when the owner graph changes.
- **147 distinct application browser cases are covered across Chromium, Firefox and Windows WebKit.** The broad run passed 139/147. Eight failures exposed two test assumptions: the demo now intentionally twinkles, and the request guard assumed a fixed test port. The established-star fixture is now explicitly quiet and the guard uses the actual origin. All nine targeted reruns pass, covering every affected case. The broad suite also covers Context, Garden composition, navigation, images, legacy migration, native backup adapters, Rediscovery and stellar rendering.
- **42 focused privacy/navigation/capture/Context cases pass.** Six additional header/failure checks prove fixed icon/label geometry, keyboard activation, rollback and retained preferences. Nine lifecycle/asset checks prove actual browser-store migration, old-writer rejection, and PNG/JPEG/WebP/GIF metadata removal while retaining decoded pixels and untouched originals.
- **15 pinned-model browser checks pass**, including local processing of private Sparks and a Public preference change that leaves the vector/fingerprint unchanged while offline. **6 built/offline checks pass. 4 installed Chromium extension cases pass**, including a queued older-version capture that arrives private.
- Visual inspection covers Night Sky and Ink, desktop and phone-sized layouts, closed/open eyes, collapsed disclosure controls and reversible bulk selection. Header columns are fixed, and the owner-requested explanatory sentence is removed from the visible interface. Touch targets are at least 44 pixels for the privacy controls.
- Production build, approved-artwork verification and native resource preparation pass. The deployment privacy audit passes on both dist and the prepared native Web bundle. The audit enforces a packaging allowlist and private-fixture canaries; it is not a general detector of arbitrary private prose or pixels in approved source.
- **Native XCTest execution passed on Apple simulator.** [Run 47579178861](https://github.com/Quami719/personal-garden/actions/runs/47579178861) built the native target and executed the storage/file-transfer unit suites. Signing, physical-device and Safari activation remain unverified.
- Raw diagnostics/source snapshots remain local and unchanged. Only synthetic/public corpus assets, application code and portable documentation belong in the GitHub checkpoint. Resource benchmarks remain manual and deferred.

Local evidence: .test-data/privacy-final-unit.log; privacy-full-browser.log; privacy-final-harness.log; privacy-browser-verified.log; privacy-header-verified.log; privacy-lifecycle.log; privacy-models.log; privacy-production.log; privacy-extension.log; privacy-native-prepare.log. These files contain test-environment records and are not committed. Browser captures live under test-results/ and are likewise local/CI artifacts.

## Current verification — 7 December 2026

The current shared/browser unit suite passes **236 tests** and the targeted three-engine integration suite passes **51 cases**. Three fresh real-model cases verify pinned local inference and unchanged vectors/provenance after a Public preference change with model downloads unavailable. Four fresh installed Chromium extension cases verify durable/legacy private capture delivery. Three corrected visual/privacy reruns explicitly wait for the applied Ink theme and light background before capture; both visibility states are also inspected at desktop and phone widths in both themes. The earlier mislabeled Ink capture is superseded, not counted as light-theme proof. Pages and application builds, 12 public-sample cases, three built-shell offline reload cases and all three deployment-package privacy audits pass.

Apple simulator run [47957003357](https://github.com/Quami719/personal-garden/actions/runs/47957003357) builds and executes **15 tests with zero failures** at source `d553502`, including private defaults, recovery, disposable-cache separation and file transfers. Subsequent changes to the visual test/documentation do not modify native or bundled application inputs. Raw current evidence remains local in `.test-data/privacy-current-model.log`, `privacy-current-extension.log`, `privacy-current-visual.log`, `privacy-current-native.log`, `privacy-current-native/` and `privacy-verified-visuals/`. The complete remote browser suite runs against the review branch; current outcomes are available in [draft PR #3 checks](https://github.com/Quami719/personal-garden/pull/3/checks). This is distinct from human performance and signed physical-device acceptance.

## Objective audit

### Subsequent exact-cache and Garden integration — 7 December 2026

The approved execution improvements add a private, disposable exact-Thread cache and windowed Garden presentation. The cache is separate from authoritative collection checkpoints, receipt ledgers, complete owner backups and sanitized disclosure documents. Browser storage uses a dedicated binary record; native source uses a separate atomic file and utility queue. Cache corruption, incompatibility or its 16 MiB binary budget causes exact recalculation, never relationship pruning or replacement of an invalid collection. Browser quota recovery may evict the optional cache before retrying an aborted authoritative write once.

Bulk privacy continues to use the complete filtered logical collection, independent of mounted cards. Owner graph caches, scores and layout do not cross the disclosure boundary. The current unit suite passes 236 checks; targeted three-engine integration results are recorded in the current acceptance entry. Earlier privacy/model/offline/native results above retain their original scope and are not silently presented as new runs. Fresh Apple run [47957003357](https://github.com/Quami719/personal-garden/actions/runs/47957003357) passes all 15 native storage/file-transfer tests, including the new derived-cache separation and existing privacy/recovery cases. It uses Xcode 26.6 and an iPhone 17 simulator running iOS 26.2, with no physical-device or resource acceptance claim. See [delivery details](DESIGN_PRESERVING_DELIVERY.md).

| Goal sections | Implemented safeguard and evidence |
| --- | --- |
| 1–2: foundation and identity | Existing local architecture/terminology/themes/approved artwork retained; artwork hashes, rendering, Garden and navigation regression cases. |
| 3: private defaults | Canonical validation plus explicit legacy adapters; private manual, website, image and extension captures; real store-version upgrade test. |
| 4: visibility | Fixed header eye toggle, autosave/rollback, accessible state/help, no graph badges; header geometry and visual checks. |
| 5: granular permissions | Content and independent Personal Context/date permissions; permanently local fields excluded; boundary allowlist tests. |
| 6: bulk scope | Individual, fixed multi-selection, Constellation, filtered Garden, entire collection; exclusions, Public confirmation and preserved independent choices. |
| 7: versioning | Collection/store/native bridge 3, privacy metadata 1, Chart wire 2; fail-closed normalization at read/write/import/recovery. |
| 8–9: enforcement and indirect disclosure | New authorized-content document; no owner IDs, graph, evidence, embeddings, prominence, positions or statistics; deterministic permitted-byte order and noninterference tests. |
| 10: asset metadata | Local raster derivatives re-encode pixels; restricted valid PNG chunks; original bytes retained; unsupported documents/vector assets omitted. |
| 11: local protection | No privacy network calls, local/offline inference, no new permissions or telemetry; deployment allowlist/canaries and documented platform limits. |
| 12: owner backups | Separate complete serialization and explicit restore; privacy, Context, relationships, visits, vectors and originals preserved. |
| 13: permanent regressions | Unit, application, model, offline, extension and packaging tests; source is versioned and CI-enabled. Native XCTest build/execution passed on Apple simulator; physical integration remains open. |
| 14: visual/accessibility | Both themes/phone-sized rendering, fixed header spacing, keyboard state, 44-pixel targets, collapsed permissions and reversible bulk review. |
| 15: documentation | This document, README, ACCEPTANCE, migration/storage/native readiness describe current behavior and limits. |
| 16–17: scope/acceptance | No publication, remote consumer, accounts, synchronization or new product service. Browser implementation checks pass; Apple simulator unit evidence is recorded above; physical runtime integration remains unverified. |
