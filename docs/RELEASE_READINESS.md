# Lumari release readiness — 2026-12-06

## Decisions

The owner approved the compact replacement models and final stellar appearance on 2026-12-06. MiniLM q8 and DINOv2 Small q8 are the optional production pair. The approved stellar configuration is 8 seconds / 20 starts per minute / two simultaneous prominent events, with the current halo and nova appearance. No further artistic redesign is required for this release.

Model selection approval does not manufacture human relevance labels or change historical failed agreement measurements. See MODEL_SELECTION.md for the approved choice and evidence limits.

## Verified published checkpoint

- Published merge: `574d259f29b32006ec7359ea5b01da5f101ee5ee`.
- [Public build, tests and deployment](https://github.com/Quami719/personal-garden/actions/runs/47579202182): PASS.
- [Apple simulator build and native storage/file-transfer unit checks](https://github.com/Quami719/personal-garden/actions/runs/47579178861): PASS on `609b8a6`, included unchanged in the published merge. Unsigned simulator tests do not prove installed Safari integration.
- [Full hosted browser run](https://github.com/Quami719/personal-garden/actions/runs/47579202169): 125 PASS, 30 Firefox failures. The trace shows Firefox refused WebGL 2 (`AllowWebgl2:false`), triggering the intended Garden fallback. The corrected hosted setup uses Xvfb and headed Firefox with a real WebGL 2 context. [Run 47748502415](https://github.com/Quami719/personal-garden/actions/runs/47748502415), head `c56ddaf`, passes all three browser projects, public-site tests, extension tests and unit/build checks. A startup rendering-capability attachment now exposes this host problem directly.

## Implemented and verified

Compact-model promotion and hosted Firefox/extension corrections are implemented. The full [browser/public/extension/unit build run on b552b6d](https://github.com/Quami719/personal-garden/actions/runs/47750692475) passes. The inference-runtime refinement passes [21 model and six complete built-offline browser cases](https://github.com/Quami719/personal-garden/actions/runs/47750010382). The native build and [14 simulator units](https://github.com/Quami719/personal-garden/actions/runs/47750692372) pass. These remain separate from installed device/extension gestures.

Inference now owns a disposable document/worker runtime, removed after 30 idle seconds or backgrounding; the parent owns the pinned cache, so complete offline reuse survives disposal. Cancellation, failed-persistence teardown and clean retry are covered. Native storage and public representation boundaries are unchanged.

A later rendering refinement avoids rewriting settled label styles during stationary lighting updates. Its 18 cross-engine navigation, reveal, demand-drawing and actual-GPU/DOM checks pass, as do all 222 units. Camera/layout/focus changes still update labels. No stellar parameters, node positions, relationship scores, cores or halos were redesigned. The immediate-click fixture observes the actual rendered camera and meshes before its no-hover-delay assertion, avoiding a second synthetic camera that could disagree with responsive layout. Fifteen repeated immediate-click cases pass across Chromium, Firefox and WebKit. The development and test servers use isolated dependency caches to avoid reload interference.

## Resource acceptance — still open at dense scale

**Human review of the performance reports is required and remains PENDING.** Complete the [performance review record](PERFORMANCE_REVIEW.md) with reviewer, date, evidence, decision and accepted scope. Automated checks and the owner's model/appearance approvals do not waive this gate.

Final observation `2026-12-07T04-49-55-732Z-resources-4c76174b` used a fresh synthetic collection, a 402 x 874 desktop Chromium viewport at DPR 3, and explicitly verified D3D11 hardware rendering. No sampling errors occurred. Detailed hardware, process samples, raw files and mobile assumptions remain in the local performance-review package.

- Forty-Spark Atlas: p95 animation-frame gap 16.8 ms, mean sampled CPU about 1.0% of the workstation's total logical capacity.
- Chart: busy-state DOM feedback 14.6 ms / following-frame proxy 30.1 ms; durable confirmation 77.5 ms / following-frame proxy 83.1 ms. Do not confuse immediate response with a completed durable commit. WebKit's durable commit was slower; durability was retained.
- After optional processing, the observed resident browser-process sum fell from about 990 to 694 MiB after runtime release. This is a sampled process sum, may double-count shared pages and is not a minimum RAM requirement. The runtime can be released; browser allocation pools are not claimed to return to blank-browser size.
- Dense, overlapping 1,000-Spark case: p95 frame gap 50 ms at rest with ambient activity and 116.7 ms with fresh activity on all Sparks. Garden entry remained above half a second. This misses the proposed 20 ms frame budget and is **not accepted as low-resource/responsive at that scale**.
- Removing stationary label writes is functionally verified but did not materially improve this stress case's frame timing. Further rendering/batching and large-Garden work remains. The approved visual appearance is not a performance approval.

Earlier default headless Chromium used SwiftShader software graphics; Windows WebKit reports a synthetic Apple GPU string. Those runs are retained as diagnostics and are not hardware-GPU or phone measurements. Mobile throughput/memory ranges are disclosed planning assumptions, not calibrated device results. No battery/thermal conclusion or validated minimum phone specification is claimed.

## Checks requiring physical Apple hardware or a signing identity

Native distribution is not complete: there are no published Windows installers, macOS application packages or signed iOS downloads. The currently usable delivery is the hosted web app, configured for browser installation with a standalone manifest and cached shell. Users do not need Node.js or other developer tools for hosted use. Optional models download in-app; browser-wide Chart capture uses a separate extension. Actual installed-app behavior on each platform remains a validation gate, separate from browser-engine tests.

1. iPhone/iPad Safari and installed PWA: touch pan/pinch/select, blank-space deselection, reset, keyboard/VoiceOver, safe areas, rotation and offline reopening.
2. Signed native app and Safari extension: activation, toolbar/context capture, App Group delivery, app termination/retry, backup import/export and share cancellation with real Files providers.
3. Older installed identities: preserve/export first; verify migration and pending-capture recovery without losing the old archive.
4. Device resource acceptance: named device/OS, cold/warm inference, memory pressure, background/resume, sustained thermal and battery behavior.

Use DEVICE_TEST_RECORD.md to record evidence. Simulator tests and Windows WebKit are useful coverage but do not close these checks. Signing, TestFlight/App Store submission and public sharing/synchronization are not claimed.
