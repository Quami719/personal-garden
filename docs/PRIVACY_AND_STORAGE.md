For visibility permissions, scoped management and the sanitized-content boundary, see [PRIVACY.md](./PRIVACY.md). This document covers owner storage and platform limits.

# Privacy and storage

Lumari content stays on the device. There are no accounts, analytics, cloud database, passive history collection or cross-device synchronization. Source URLs are opened only through user actions. Optional model installation contacts Hugging Face/CDNs for immutable public files; collection content is not uploaded. The inference runtime is bundled with the app and runs in a local worker; it does not require a runtime CDN. Installed models support offline relaunch while browser caches remain available. The optional page-details action contacts the explicitly entered website without credentials or referrer and is constrained by CORS.

## Browser preservation

Every accepted mutation is validated and committed before success feedback. IndexedDB v3 stores the head, six revisioned recovery points, shared content-addressed images and independent capture receipts. Checksums validate checkpoints and image assets. A corrupt latest head or image fails closed; older content is never restored automatically. Reviewing and confirming an older point can bring deleted content back. Assets are collected only when no retained point references them. An interrupted transaction leaves the previous collection authoritative. Revision checks reject stale editing tabs; they do not merge simultaneous edits.

Persistent storage is requested when available; denial does not stop local capture. Browser storage is still vulnerable to clearing site data, profile loss, private mode and eviction. Recovery points in that same storage cannot survive its deletion. Profiles/origins have separate collections.

A supported desktop browser can retain a user-authorized backup-folder handle. While Lumari is running and permission remains granted, changes debounce into two alternating JSON files. Each write closes and reads back for validation before the slot is advanced. Permission revocation is surfaced, and reconnect requires a user action. No unattended operating-system backup service is claimed. Folder APIs are unavailable in many browsers and on iOS. Portable JSON export/import remains the fallback with one shared 512 MiB UTF-8 policy; oversize export is rejected before download. Exports contain personal data and are unencrypted.

## Chart

A toolbar click captures the active HTTP(S) page; context actions explicitly capture image/selection or open Lumari. No browsing-history or broad all-sites permission is requested. `activeTab`, scripting and context menus implement gestures; host access is limited to the configured Lumari origins. Development builds explicitly add localhost origins and must not be distributed as production builds.

The extension preserves up to 200 pending captures in its own IndexedDB. Images are transferred in bounded chunks, checked against declared bytes/MIME/SHA-256, optimized locally and attributed to their page/image URLs. Inaccessible images retain their request with an actionable error; no success acknowledgement is fabricated. Source-site image downloads omit cookies and referrers and may fail because cross-origin host permissions are deliberately narrow. A temporarily queued result does not claim the image bytes are preserved.

Delivery requires an exact configured origin/path, isolated content script, nonce handshake and same-window/origin checks. Only a committed persistence receipt removes a capture from the queue. Lost acknowledgements/retries/restarts are idempotent. Receipts survive deletion and restore so retries do not resurrect a removed item. Removing the extension/browser profile clears its local queue. No extension can protect a collection from a compromised script executing inside that collection's own origin.

## Native iOS storage and validation

The source under `native/ios` selects a native bridge rather than silently falling back to browser storage. App-managed Application Support files hold checksummed snapshots, shared image files and receipts. An atomic head replacement is the commit point; recent checkpoints rotate after commit. The Safari extension uses an entitled App Group queue with cross-process locking. Native `queued` is distinct from `preserved`; only the containing app can issue the final receipt. Source preparation is not compilation/device validation. See IOS_READINESS.md for blockers.

App-managed files use iOS data protection until first device unlock. This is operating-system file protection, not an application encryption feature. App deletion, device loss and operating-system backup exclusions still need deliberate recovery planning. Model Cache API/native WKWebView behavior, export/share completion, file import and termination during writes require physical validation. No model weights or private collection are bundled in the prepared package by default.

Prepared native backup transfers use an app-owned temporary UUID directory separate from authoritative preservation files. Export reaches a user-chosen system share destination only after complete transfer/read-back validation; cancellation is reported separately. Import holds temporary security-scoped access while making a bounded private copy, never changes the chosen source file, and validates the resulting JSON before explicit collection replacement. Temporary cleanup is attempted on finish/abort, and owned leftovers are retried at the next app start. Native storage and file-transfer unit suites have Apple simulator evidence recorded in PRIVACY.md. Signed Files/share UI, permission behavior and physical-device integration remain unverified. The 512 MiB format ceiling does not certify device memory capacity; the web app still assembles and parses the JSON file. Backup exports are plaintext, and the selected Files/share destination governs any subsequent external storage or transmission.


## Private derived results

Exact Thread results may be retained in a disposable, versioned private cache. It is separate from collection checkpoints, capture receipts, user settings returned by the native host, personal backup serialization and authorized-content representations. Browsers retain a binary settings record; native source uses a separate atomic protected file and utility queue. Corrupt, stale or oversized caches fall back to exact calculation. Cache eviction cannot authorize disclosure, remove authoritative content or truncate the owner’s understood relationships. Browser authoritative quota recovery may evict this optional record before retrying an aborted write once. Native preservation is not blindly retried after a multi-file failure.
