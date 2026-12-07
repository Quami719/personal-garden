# Lumari release readiness — 2026-12-06

## Decisions

The owner approved the compact replacement models and final stellar appearance on 2026-12-06. MiniLM q8 and DINOv2 Small q8 are the optional production pair. The approved stellar configuration is 8 seconds / 20 starts per minute / two simultaneous prominent events, with the current halo and nova appearance. No further artistic redesign is required for this release.

Model selection approval does not manufacture human relevance labels or change historical failed agreement measurements. See MODEL_SELECTION.md for the approved choice and evidence limits.

## Verified published checkpoint

- Published merge: `574d259f29b32006ec7359ea5b01da5f101ee5ee`.
- [Public build, tests and deployment](https://github.com/Quami719/personal-garden/actions/runs/47579202182): PASS.
- [Apple simulator build and native storage/file-transfer unit checks](https://github.com/Quami719/personal-garden/actions/runs/47579178861): PASS on `609b8a6`, included unchanged in the published merge. Unsigned simulator tests do not prove installed Safari integration.
- [Full hosted browser run](https://github.com/Quami719/personal-garden/actions/runs/47579202169): 125 PASS, 30 Firefox failures. Investigation and verification of corrections are in progress. Earlier composite local runs do not override this failure.

## Current follow-through

Compact-model promotion, Firefox host investigation, current-code browser/model/offline/extension checks and final focused responsiveness/resource observation are in progress. New observations will be appended with their exact scope and source revision. No physical-device result will be inferred from desktop emulation.

## Checks requiring physical Apple hardware or a signing identity

1. iPhone/iPad Safari and installed PWA: touch pan/pinch/select, blank-space deselection, reset, keyboard/VoiceOver, safe areas, rotation and offline reopening.
2. Signed native app and Safari extension: activation, toolbar/context capture, App Group delivery, app termination/retry, backup import/export and share cancellation with real Files providers.
3. Older installed identities: preserve/export first; verify migration and pending-capture recovery without losing the old archive.
4. Device resource acceptance: named device/OS, cold/warm inference, memory pressure, background/resume, sustained thermal and battery behavior.

Use DEVICE_TEST_RECORD.md to record evidence. Simulator tests and Windows WebKit are useful coverage but do not close these checks. Signing, TestFlight/App Store submission and public sharing/synchronization are not claimed.
