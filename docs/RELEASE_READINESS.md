# Lumari release readiness — 2026-12-06

## Decisions

The owner approved the compact replacement models and final stellar appearance on 2026-12-06. MiniLM q8 and DINOv2 Small q8 are the optional production pair. The approved stellar configuration is 8 seconds / 20 starts per minute / two simultaneous prominent events, with the current halo and nova appearance. No further artistic redesign is required for this release.

Model selection approval does not manufacture human relevance labels or change historical failed agreement measurements. See MODEL_SELECTION.md for the approved choice and evidence limits.

## Verified published checkpoint

- Published merge: `574d259f29b32006ec7359ea5b01da5f101ee5ee`.
- [Public build, tests and deployment](https://github.com/Quami719/personal-garden/actions/runs/47579202182): PASS.
- [Apple simulator build and native storage/file-transfer unit checks](https://github.com/Quami719/personal-garden/actions/runs/47579178861): PASS on `609b8a6`, included unchanged in the published merge. Unsigned simulator tests do not prove installed Safari integration.
- [Full hosted browser run](https://github.com/Quami719/personal-garden/actions/runs/47579202169): 125 PASS, 30 Firefox failures. The trace shows Firefox refused WebGL 2 (`AllowWebgl2:false`), triggering the intended Garden fallback. The corrected hosted setup uses Xvfb and headed Firefox with a real WebGL 2 context. [Run 47748502415](https://github.com/Quami719/personal-garden/actions/runs/47748502415), head `c56ddaf`, passes all three browser projects, public-site tests, extension tests and unit/build checks. A startup rendering-capability attachment now exposes this host problem directly.

## Current follow-through

Compact-model promotion and hosted Firefox/extension corrections are implemented. All 222 unit cases, 18 model browser cases and the full hosted browser/public/extension checks pass at the pre-memory-improvement checkpoint. The first resource run confirms lingering model memory and distinguishes durable-save feedback from immediate button feedback. A disposable inference runtime with top-level verified cache ownership is undergoing final model/offline and resource verification. New observations will be appended with their exact scope and source revision. No physical-device result will be inferred from desktop emulation.

## Checks requiring physical Apple hardware or a signing identity

1. iPhone/iPad Safari and installed PWA: touch pan/pinch/select, blank-space deselection, reset, keyboard/VoiceOver, safe areas, rotation and offline reopening.
2. Signed native app and Safari extension: activation, toolbar/context capture, App Group delivery, app termination/retry, backup import/export and share cancellation with real Files providers.
3. Older installed identities: preserve/export first; verify migration and pending-capture recovery without losing the old archive.
4. Device resource acceptance: named device/OS, cold/warm inference, memory pressure, background/resume, sustained thermal and battery behavior.

Use DEVICE_TEST_RECORD.md to record evidence. Simulator tests and Windows WebKit are useful coverage but do not close these checks. Signing, TestFlight/App Store submission and public sharing/synchronization are not claimed.
