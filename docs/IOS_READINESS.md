# iOS inclusion — prepared source, not release ready



Status: **Xcode compilation and native simulator unit tests PASS** in [Apple run 47579178861](https://github.com/Quami719/personal-garden/actions/runs/47579178861), head `609b8a6`, included unchanged in published merge `574d259`. Signing, Safari activation, Files UI and physical iPhone/iPad tests remain NOT TESTED. Internal browser tests and model benchmarks do not guarantee TestFlight or App Store acceptance. No Core ML conversion or custom model training is introduced.



## Packaging decision



A bundled WKWebView is the smallest shared-code path for this independent app. The host loads the app's built HTML/JS/CSS from its own bundle, rather than redirecting to a hosted website. The app supports capture, relationships, 3D/gallery exploration and local preservation. External HTTP(S) links go to the system browser. The host exposes a main-frame local-file storage bridge; it does not navigate arbitrary websites with that bridge.



`native/ios/Sources` contains SwiftUI/WKWebView hosting, serialized native storage, six checksummed checkpoints with shared content-addressed images and an App Group inbox. `SafariExtension` contains a native Safari web-extension request handler. The web app selects native storage when this host bridge exists and fails closed on native errors. The native inbox is consumed on launch/foreground, with chunk checks and the same browser capture receiver. An extension `queued` response never deletes its durable copy: only a receipt from the containing app's committed ledger does. Safari receipt cleanup resumes when its background next runs. An optional Share Extension is deferred; Safari Chart is the prepared capture path.



Application Support is the authoritative native collection. WKWebsiteDataStore remains for web/model caches only. The file backend uses atomic replacement as its commit point, revision conflict checks, data protection until first unlock and explicit recovery. Safari and app share only the entitled inbox, not the entire collection. Cross-process inbox updates use a lock. Source-level Swift tests cover receipt/deletion/restore, corrupt head, stale revision, snapshot rotation and image sharing; they passed in the linked Apple simulator run.



## Prepare on Windows or macOS



```sh

npm ci

npm run prepare:ios

```



This builds production web assets and a production-origin Chart package and copies them to ignored `native/ios/Web` and `native/ios/SafariResources`. It does not build an IPA. Refresh both directories from clean source before release; never ship development-origin extension builds. Model weights are not included by default.



## Build on a Mac



1. Install current Xcode and its iOS simulator SDK. The source deployment target is iOS 16; verify all API availability against the selected SDK.

2. Generate a project from `native/ios/project.yml` using [XcodeGen](https://github.com/yonaskolb/XcodeGen): run `xcodegen generate --spec native/ios/project.yml --project native/ios`. Review generated app/extension resource membership, embedded extension and target settings in Xcode.

3. Replace `local.personal-garden` bundle identifiers and `group.local.personal-garden` App Group identifier in the project spec, `CaptureInbox.swift`, entitlements and native messaging application identifier. Use your Apple Developer team, enable the same App Group for both targets and regenerate/sign. No credentials are stored here.

4. Run the Lumari scheme and native unit tests in a simulator. Fix all compiler/test failures before claiming native functionality. Verify local ES module loading, file-origin fetch, WebAssembly asset loading, crypto, canvas/Three.js and model Cache API behavior specifically in WKWebView. These are release blockers until observed; desktop WebKit is insufficient.

5. Archive a signed device build. Enable Chart in Safari's extension settings, grant only the requested Lumari origin access and exercise explicit toolbar/context capture. Safari's iOS UI/permissions differ from desktop; do not claim parity from a shared manifest alone.



Portable backup export/import now has a dedicated native adapter instead of relying on blob navigation. The web app produces the shared validated backup, sends at most 256 KiB per base64 chunk with a checksum, and waits for the native share service's completed/cancelled result. Swift stages files separately from the collection, checks offsets/limits/checksums and read-back integrity, then presents UIActivityViewController in this web view's scene with an iPad popover anchor. Import opens a JSON document in place with temporary security-scoped access, checks the 512 MiB maximum before making its own bounded staged copy, returns checked chunks, and still requires shared schema validation plus the existing explicit replacement review before a collection write. Cancel/error removes owned temporary transfers; a terminated web process cancels transfers and reloads the current authoritative native head. No older recovery point is selected automatically.



These are source preparations. The 9 desktop browser native-adapter cases use a deterministic mock host; 4 JavaScript unit cases verify chunk boundaries/cancellation/errors. The four Swift file-transfer tests compiled and passed in the linked Apple simulator run. Real Files providers, share completion/cancellation, interruption/low-storage behavior, iPad popovers, crypto/file origins and full iOS roundtrips remain NOT TESTED. The shared 512 MiB cap is not a promise that an iPhone can safely materialize that much JSON: JS still assembles/parses the chosen backup, so whole-process peak memory requires physical measurement. Original-media downloads retain a separate WKDownload route requiring its own Apple verification.



## Acceptance matrix



| Area | Current evidence | Release requirement |

|---|---|---|

| Desktop browser app | Automated Chromium, Firefox, desktop WebKit | Keep separate from physical Safari |

| Bundled native host / durable files | Xcode build and simulator unit checks PASS; JS bridge tests | Physical device termination/quota/corruption tests and native UI integration |

| Safari iOS/macOS Chart | Prepared manifest, native messaging and App Group source | Independently signed/installed/activated captures and restart tests |

| Touch/layout | Automated 390 px browser viewport | Physical iPhone pan/pinch/select/gallery/keyboard/safe areas/rotation/VoiceOver |

| Local models | CPU and desktop WASM evidence; approved MiniLM + DINOv2 | Download/reopen/airplane mode/memory pressure/suspension tests in WKWebView |

| Mobile latency / memory | NOT TESTED | Cold/warm batches 1/10/50/100; 40/250/500/1000 collections; whole-process peak memory |

| Energy / thermal | NOT TESTED | Sustained batch, background/resume, battery/thermal observations on named device/OS |

| Model quality | Owner approved replacement; human retrieval metrics unmeasured; historical quantization gate unmet | Reviewed fixed splits, held-out metrics, reference/preprocessing resolution |

| Signing / distribution | NOT TESTED | App Group provisioning, archive validation, TestFlight internal testing |



Record physical device model, iOS version, build/commit, backend, corpus/checksums, free storage, low-power mode, latency distribution, memory tool/scope, thermal/battery state, app termination/relaunch, full offline operation and failures. Do not fill missing cells with desktop estimates. Use `docs/DEVICE_TEST_RECORD.md` as the observation template.



## Distribution blockers



No App Store submission is ready. Blocking items include local-bundle module/WASM/model-cache behavior; Safari signing/permissions/App Group integration; native export/import execution and memory verification; physical offline/recovery/low-memory/gesture/accessibility checks; human-labeled relevance measurements; quantization/preprocessing and licensing/provenance resolution before any replacement; privacy policy URL and App Store Connect disclosures; app icons/screenshots/version/team metadata; required-reason API/privacy-manifest audit of the final binary and dependencies; and a signed archive/TestFlight review.



Review Apple's current [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), especially 2.1 completeness, 4.2 minimum functionality, 5.1 privacy and 5.2 intellectual property. Supply useful standalone functionality, accurate privacy answers, a support/privacy link and review instructions explaining local data, optional model downloads and Safari activation. This is an engineering checklist, not a guarantee of approval.



Primary implementation references: [WKWebView local loading](https://developer.apple.com/documentation/webkit/wkwebview), [reply-capable script messaging](https://developer.apple.com/documentation/webkit/wkscriptmessagehandlerwithreply), [Safari native messaging](https://developer.apple.com/documentation/safariservices/messaging-between-the-app-and-javascript-in-a-safari-web-extension), [App Groups](https://developer.apple.com/documentation/xcode/configuring-app-groups).



## Prepared receipt recovery correction (2026-12-04)



Native storage now preserves an independently checksummed committed receipt ledger after publishing the collection head and before acknowledging capture. Explicit older restoration inherits only that ledger plus a validated published head, never receipts collected from unpublished checkpoint files. A subsequent validated read repairs an interrupted post-head ledger write. Corrupt retained checkpoint digests stop cleanup, and a missing head cannot be silently overwritten by a normal write. Four new Swift tests prepare orphan-checkpoint, corrupt-head receipt retention, conservative cleanup and missing-head overwrite scenarios. These tests have not compiled or run on this Windows host; they are Apple verification requirements. WKWebView must additionally verify the production ONNX WASM worker proxy with local file resources, Cache API and offline relaunch.



## Native simulator workflow scope



The explicit native-ios workflow now selects and records an actually available iPhone simulator (preferring the exact iPhone 17 name), fails if no runtime exists, and runs `xcodebuild test` rather than only building the test bundle. It retains `.xcresult`, toolchain and selected-simulator metadata. This workflow has not been dispatched/observed here; no test pass is claimed. A simulator result would still not verify physical iPhone performance, signed Safari/App Group integration, native document-provider UI or App Store readiness.



Backup API references: [document picker opening/copy options](https://developer.apple.com/documentation/uikit/uidocumentpickerviewcontroller/init(foropeningcontenttypes:ascopy:)), [share service completion/cancellation](https://developer.apple.com/documentation/uikit/uiactivityviewcontroller/completionwithitemshandler-swift.typealias), [bounded file reads](https://developer.apple.com/documentation/foundation/filehandle/read(uptocount:)), [web-process termination callback](https://developer.apple.com/documentation/webkit/wknavigationdelegate/webviewwebcontentprocessdidterminate(_:)).



Project configuration uses Swift 5 language mode (`SWIFT_VERSION: 5.0`), replacing the invalid compiler-release number 5.9. Compiler releases and supported language modes are distinct; see the [Swift migration guide](https://www.swift.org/migration/). This source correction is not a successful Xcode build.



## Ascendant Arc icon source preparation



The supplied opaque luminous 1024px master is retained byte for byte in Assets.xcassets/AppIcon.appiconset, with an iOS universal asset entry. XcodeGen source includes the catalog and selects AppIcon. Safari's display name becomes Chart; existing bundle/transport identifiers remain stable. This is source preparation, not an asset-compiler, simulator, installation, system-mask or physical home-screen pass. The canonical art is not replaced by the editable vector approximation.



The user requires matching terminology throughout the code. The target, scheme, sources, bundle identifiers, native storage folder and App Group now use Lumari / Chart / Collection. These new platform identities cannot automatically access an older identity’s sandbox. Preserve/export from the old installation before replacing it; see DATA_MIGRATION.md. Native compilation and simulator unit execution passed in the linked Apple run. Identity upgrade and physical-device queue recovery remain unverified.


## Privacy source revision

Collection schema 3 and native storage/backup bridge protocol 3 protect privacy preferences and Context from older writers. Existing schema-2 files hydrate privately after integrity checks; canonical permissions normalize on read/write/recovery. Nested Chart capture/inbox protocol 2 remains unchanged. The native XCTest source now checks private defaults, malformed-permission rejection, independent Context permissions and restore preservation. Bundled web/Safari resources are regenerated. This is prepared source and JavaScript adapter evidence; it is not Xcode compilation or Apple execution.


## Current private-cache validation

[Apple run 47957003357](https://github.com/Quami719/personal-garden/actions/runs/47957003357) builds source `d553502` using Xcode 26.6 and an iPhone 17 simulator on iOS 26.2. All 15 storage/file-transfer tests pass, including privacy defaults/recovery and the new private derived-cache separation test. Later visual-test/documentation edits do not alter native/bundled application inputs. Artifact `native-simulator-evidence` contains the result bundle and selected toolchain/simulator record. This does not validate signed installation, native UI, Safari activation, Files providers, physical memory, battery or thermals.
