# Original objective traceability

Updated 2026-12-04. The original objective remains active. The user accepted the visual direction ("It looks fine, move on") and explicitly deferred human relevance review. Later user direction removes Standard/Weighted controls; one automatic editorial Gallery supersedes that part of section 24. Local source and evidence are not a published release.

| Section | Implementation / evidence | Acceptance status or remaining work |
|---|---|---|
| 1 Objective | Existing application extended, no mandatory service | Full completion pending external gates below |
| 2 Baseline | Existing data/schema, camera, themes and relationship dimensions retained | Browser regression verified; no deployment |
| 3 Automatic saving | IndexedDB atomic asset/checkpoint/head/receipt commit, stale revision protection | Deterministic and three-engine regression checks |
| 4 Automatic recovery | Six validated points; explicit older restore, no silent resurrection | Corruption/interruption/deletion coverage; browser eviction remains external risk |
| 5 External backups | Authorized folder A/B validated slots; portable 512 MiB export/import | Browser checks and native backup adapter source/mock-host checks; actual iOS Files/upgrade checks pending |
| 6 Preservation language | Quiet Settings storage/recovery controls; feedback after commit | Implemented |
| 7 Plant | Sprout action and context capture, restricted permissions | Real Chromium browser action dispatch tested; manual toolbar/menu placement and other installed browsers pending |
| 8 Processing | Attribution, local image optimization, type/size validation, chunk transfer | Browser image and transport coverage; physical camera images pending |
| 9 Durable queue | Extension-owned queue, committed receipts, restart/backoff alarms, duplicate prevention | Three installed Chromium extension tests; Safari native delivery pending |
| 10 Browsers | Separate Chromium/Firefox/Safari manifests, common transport | Three-engine app checks do not certify all installed extensions; Edge/Firefox/Safari extension matrix pending |
| 11 Compact models | Optional MiniLM + vision-only CLIP retained | 112,089,371 weight bytes exceeds preferred 75 MB; no smaller approved replacement |
| 12 Candidates | Pinned MiniLM/CLIP/DINO CPU/browser measurements; MobileCLIP2 source/license research | DINO experimental; MobileCLIP2 not converted or measured; no inferred quality |
| 13 Execution | Browser WASM, single resident model, worker proxy, idle release; WebGPU capability recorded | Desktop engines measured; native acceleration / physical Apple unknown |
| 14 Packaging/migration | Exact revision/hash cache, consent, full fingerprints, staged compatible-space migration | Real model/offline and stale-output tests; no bundled weights |
| 15 Corpus | Frozen 1.0.0, 100 images/60 texts, 20 scenarios, protected generator | Verified checksum; photographic diversity is limited |
| 16 Human truth | Review tool and strict reviewed-label validator | User deferred; draft labels never satisfy acceptance |
| 17 Retrieval | Signed model-only rankings, split candidates, category metrics and paired intervals | Human quality unavailable until review; no held-out tuning |
| 18 Engine | Deterministic evidence, dimension, anchor, manual/dismissed scenarios | Fast tests passed |
| 19 Quantization/runtime | q8/FP32/original PyTorch, browser/CPU, explicit pixel diagnostics | Visual original-reference top-five overlap below proposed gate; preprocessing differences disclosed |
| 20 Devices | Desktop Chromium/Firefox/WebKit measured | iPhone 17, older phone, Safari physical memory/thermal/energy pending |
| 21 Performance | Batches 1/10/50/100, 40/250/500/1000 collections, payload/cache/package observations | Worker improves inference frame gaps; exact incremental updates avoid full pair recomputation; first-entry 1000-item layout remains costly; heap is not total process memory |
| 22 Gates | Machine-readable proposed gates, strict missing-data handling | No replacement approved; human/mobile/size weaknesses remain |
| 23 Decision | MODEL_SELECTION.md retains baseline, separates experimental color blend | Final human and mobile decision pending |
| 24 Regression | 127 deterministic, 57 app browser, 12 model, 6 built-production and 3 extension checks | Final model and built-production reruns passed; native Swift tests prepared, unexecuted |
| 25 CI | Fast/browser, cached smoke, model-path/manual full evaluation, manual Apple workflow | Definitions prepared; no remote Actions success claimed |
| 26 Repository | Versioned corpus, judgments, runs, source snapshots and documentation | Implemented; private saved garden excluded |
| 27 Records | Unique JSON/CSV/Markdown, exact provenance, raw rankings, historical comparator | Local dirty source recorded; final committed release provenance pending |
| 28 iOS package | Bundled WKWebView, native file storage, App Group inbox, Safari handler/share preparation | Source/resource preparation only; Xcode unavailable on Windows |
| 29 iOS acceptance | Explicit physical checklist in IOS_READINESS.md | Not tested; no readiness claim |
| 30 Distribution | Signing/archive/TestFlight/store evidence checklist | Not executed; no distribution |
| 31 Priorities | Durability/capture first, model evidence retained, accepted design preserved | Continue unresolved performance and platform verification |
| 32 Documentation | README, acceptance, model/privacy/iOS/design records, this mapping | Keep exact run totals and limitations current |
| 33 Scope | Existing local-first app, no accounts/cloud/redesign beyond requested refinements | Accepted appearance preserved |
| 34 Done | Implementation and inspectable local evidence prepared | Full goal remains active: human relevance, performance limits, installed-browser and Apple gates remain open |

Commands and exact historical run directories are documented in MODEL_EVALUATION.md and ACCEPTANCE.md. Prepared tests and workflows are distinguished from executed checks. Emulated viewports are not physical-device evidence.
