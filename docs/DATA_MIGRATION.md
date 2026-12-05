# Lumari terminology and data migration

The interface and implementation share one model: Lumari is the application; Atlas and Garden are its 3D/2D views; a Collection contains Sparks; Threads connect Sparks; Constellations group related Sparks; Chart is collection; Context and Rediscovery are implemented, and privacy preferences are part of the canonical Spark.

## Canonical interfaces

- `src/domain.js`: Collection schema 3 and documented Spark / Thread / Constellation types.
- `src/Atlas.jsx` / `src/atlas-scene.js`: the 3D view and its persistent renderer.
- `src/Garden.jsx` / `src/garden-composition.js`: automatic weighted editorial collection.
- `emptyCollection`, `validateCollection`, `buildThreads`, `buildConstellations`, `placeSpark`, `deleteSpark`, `createCollectionStorage`, `readCollection` and `writeCollection` are the current interfaces.
- JSON uses `sparks`, `manualThreads`, `dismissedThreads` and `chartId`; committed Chart receipts use `chartId` / `sparkId`. Ordinary read/write calls reject mixed or legacy fields. Backup import is an explicit versioned conversion boundary.
- IndexedDB is `lumari` version 3; the extension queue is `lumari-chart-queue`; verified model cache is `lumari-models-v1`; shell caches begin `lumari:`. Folder backups alternate `lumari-A.json` and `lumari-B.json`.
- Chart protocol 2 uses `lumari.chart`, `chart-*` / `lumari-*` messages and canonical fields. Native web messages use `lumariStorage`, protocol 3, Collection schema 3 and canonical receipt keys. Nested Chart inbox messages remain protocol 2.
- Prepared native source is Lumari / LumariApp / LumariBridge / CollectionFiles / ChartInbox, with the `local.lumari` application identity and `group.local.lumari` App Group. Apple compilation/execution remains pending.

## Existing browser collections

The one-way migration is isolated in `src/legacy/`. It seals older database writers with a version upgrade, stages canonical snapshots/preferences/media/receipts, marks the source consumed, then serves the destination. A blocked older tab must close. Images copy one at a time. Original checkpoints and source bytes remain in the sealed archive for explicit recovery.

Corrupt heads/media remain recovery failures; migration never chooses an older checkpoint automatically. Interrupted staging resumes. Clearing the new database cannot silently replay the consumed archive. Deleted-Spark receipts survive conversion and prevent replay. Individual identities, coordinates, original media/source attribution and compatible embeddings do not change. Migration does not create stellar activity or Rediscovery events.

## Backups and model cache

Schema 1 and 2 portable backups import through versioned adapters and become schema 3 before the existing replacement review. Export always writes schema 3. Missing/invalid privacy metadata and all older-schema Sparks become Only me, without inferred disclosure consent. Content, Context, timestamps and compatible embeddings are preserved. The same 512 MiB safeguards apply; phone memory limits are not certified. Existing external backup files are retained; subsequent writes use the new Lumari filenames.

Verified pinned public model components move into the new cache namespace without network downloads. Corrupt canonical cache entries cannot silently fall back to old cached bytes. Only exact revision/component checksums are accepted; consent and model selection do not change.

## Chart extension updates

Reload the updated unpacked extension after updating the app. The new receiver intentionally uses protocol 2, not permanent old aliases. Chrome's unchanged unpacked extension path preserves its origin/queue; the migration seals its prior queue, preserves retry deadlines and attribution, and reports malformed archived rows rather than dropping them silently. Acknowledged/cleared queues do not replay old archives. The installed browser upgrade test passes with a synthetic source page/profile: the actual 0.1 action queues content, the browser closes, the same extension path is updated and explicitly reloaded, then protocol 2 preserves the original content and acknowledges the queue. The fixture manifest adds the same local test endpoint before installation; added-host permission consent is outside this test. The three current-version installed Chromium delivery checks also pass.

The new Firefox development identifier and native application identity are new platform identities. Their sandboxes cannot automatically read another installed identity's private storage. Before replacing an older manually installed prototype, preserve/export its collection and pending queue with that installation available. Do not uninstall or clear it first. Portable collection import is supported; actual Firefox/native identity-upgrade and queue recovery require platform-specific review and remain pending. No browser/store publication, Apple build/signing or physical migration pass is claimed here.

A mismatched older native bridge is rejected explicitly; the web app never substitutes an empty browser collection for it. Native source is prepared for the canonical identifiers; it is not an executed upgrade or distribution approval.

## Evidence

Deterministic tests cover conversion, receipts, blocked stale writers, corrupt head/media, interrupted staging (including interruption after source consumption), concurrent opens, namespace clearing, queued Charts and model cache integrity. Three-engine browser checks cover actual IndexedDB migration. A read-only check against the user's existing 40-Spark export verifies all Spark content/media/attribution/coordinates/vectors/identities and element-identical Thread results after field conversion. That private fixture/report stays outside source and public benchmark data. Test results and remaining limitations are recorded in ACCEPTANCE.md.

## Privacy upgrade from canonical schema 2

The same Lumari database upgrades to IndexedDB version 3, closing older version-2 connections and rejecting their reopen/write attempts. Checksummed recovery records retain their original bytes and checksums; each record is verified and its images hydrated before the explicit v2 adapter supplies private defaults in memory. Reading an old record does not rewrite it. Subsequent commits use canonical schema 3 and preserve valid privacy preferences. Older portable importers reject schema 3 instead of silently dropping personal fields. No namespace or application identity changes in this privacy revision.

Native source uses storage protocol 3 and reads schema-2 snapshots into schema 3 with private defaults after file integrity checks. It normalizes canonical privacy metadata on read/write/recovery. New web bundles reject mismatched hosts instead of falling back to an empty browser collection; new hosts reject older storage requests. Chart wire/queue protocol 2 is independent and unchanged. Apple source execution remains unverified on Windows.
