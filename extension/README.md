# Chart for Lumari

Chart collects Sparks into Lumari. The current integration uses Chart protocol 2, `lumari.chart` and canonical `chartId` / `sparkId` fields. The queue is `lumari-chart-queue`; default browser action and context menus use Chart and Open your Atlas. Confirmation follows committed preservation, with queued and Charted states kept distinct.

Build with `npm run build:chart` or `node scripts/build-chart.mjs --development` for the existing local review origins. Load the generated platform directory. Reload the unpacked extension after changing protocol versions. Permissions remain limited to activeTab, scripting, context menus, storage, alarms and the configured app origins; Safari additionally uses its existing native messaging integration. No store publication is claimed.

The versioned queue adapter preserves older queued requests, retry deadlines, source attribution and blobs, seals older writers, and prevents acknowledged archives replaying. Migration issues are shown in the existing pending-Charts page while the original archive remains preserved. Older Firefox development IDs and native identities require their own export/recovery review before replacement; do not remove an older installation before preserving its pending data. See [data migration](../docs/DATA_MIGRATION.md).

Chrome transport has isolated installed automated evidence for restart/lost acknowledgments, real browser-dispatched activeTab action, browser-alarm retry and version upgrade. Manual toolbar/context placement, installed Firefox/Edge/Safari gestures, Apple compilation/signing and native device delivery remain pending. Source preparation and browser emulation do not prove those platforms.
