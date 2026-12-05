# Reproducible model evaluation

## Commands

```sh
npm test
npm run test:browser
npm run test:extension
node scripts/prepare-model-fixtures.mjs
npm run test:models
node benchmarks/run.mjs --reference
node benchmarks/browser-run.mjs
node benchmarks/browser-run.mjs --collections-only
node benchmarks/browser-run.mjs --browser=firefox
node benchmarks/browser-run.mjs --browser=webkit
node benchmarks/browser-run.mjs --webgpu
```

The full matrix downloads substantial pinned weights and is explicit, separate from fast verification. Browser smoke fixtures stream already verified immutable files locally; they validate real browser inference/cache behavior but do not measure public-network download speed. Browser performance records backend, browser, device, source hash, corpus, samples, batches 1/10/50/100 and collection sizes 40/250/500/1000. Browser JS-heap observations exclude WASM, native and GPU allocations and are not peak process memory. A missing WebGPU adapter is unavailable, never a GPU pass.

Original-reference environment: Python 3.12, torch 2.5.1+cpu, transformers 4.48.1, huggingface-hub 0.36.2, Pillow, numpy, safetensors. Use an isolated environment (the local `.test-data/python-env` has these overrides); do not alter global packages. Run `python benchmarks/python-reference.py`, then `node benchmarks/compare-references.mjs`. Original CLIP's pinned pickle artifact is SHA-verified and loaded with `weights_only=True`; only its vision/projection state is instantiated. The old non-learned position_ids buffer is checked before exclusion. Image preprocessing diagnostics: `node benchmarks/extract-pixels.mjs`, then `python benchmarks/python-reference.py --compare-js-pixels`.

## Ground truth

Open `/benchmarks/review.html` on the local dev server. Enter a reviewer name, inspect query/candidate content, revise grades/rationales/hard negatives and confirm each query. Export reviewed visual/text JSON, then replace the matching files in `benchmarks/ground-truth/`. Keep the corpus checksum unchanged for that review. Drafts saved by the tool are local to that browser profile; exported files are the durable review artifact. Model approval remains pending until all labels are reviewed. The user elected to review later.

Graded relevance uses 0–3, binary relevance >=2. Precision@5 uses denominator five; Recall@5, nDCG@10, MRR, hard-negative FPR and threshold precision/recall remain independent of temporal/behavioral scores. Undefined denominators are unavailable. Paired bootstrap intervals require >=20 judged pairs. Calibration and held-out retrieval candidates stay in their fixed splits; source/template variants cannot cross splits. The small photographic source count is a material limitation.

Do not tune on held-out judgments. Freeze a decision/configuration first, calibrate thresholds on reviewed calibration data, then evaluate held-out once. Keep results by category and color/semantic hard negatives visible. Agreement against FP32 or original weights does not replace human relevance.

## Run history

Every run creates a unique timestamp/UUID directory with JSON, CSV and Markdown. Failed attempts are retained. Raw vectors support comparisons without rerunning inference. The source tree was dirty during local development runs; git HEAD alone does not reproduce those local modifications. New CPU/browser runs additionally retain a checksum-addressed source snapshot of allowlisted engineering files and manifests. Release evidence still requires a committed full source version and regenerated final runs. Historical records must not be edited to improve results. Formatting-only repairs to early CSV/Markdown newline escapes did not change raw measurements.

CPU verified warm median/p95 ms (single local Windows desktop, ONNX Runtime CPU): MiniLM q8 2.0/3.3; CLIP q8 36.6/42.3; DINOv2 q8 45.2/51.4. Chromium 159 WASM single-thread warm p95: MiniLM 15.8; CLIP 154.7; DINOv2 285.1. These came from recorded runs and are not mobile latency, cold-network time, thermal or memory acceptance.

CI tiers: `verify.yml` fast/build and three-engine app browser checks plus Chromium extension transport; `model-smoke.yml` manually/weekly downloads cached checksum-pinned baseline files and checks browser inference/offline behavior; `benchmark.yml` runs the larger matrix manually or on model-related pull-request paths. Workflow definitions are prepared locally, not evidence that remote Actions passed. Physical-device observations require separate signed records, not emulated viewports.

## 2026-12-04 desktop matrix and worker continuation

The complete main-thread WASM runs are `2026-12-04T16-04-24-168Z-browser-5ebb0401` (Chromium), `2026-12-04T16-10-33-919Z-browser-b60daa79` (Firefox), and `2026-12-04T16-17-11-400Z-browser-0fb66752` (desktop WebKit). Each records all three models, sustained batches and eight collection workloads. Their slower timings supersede earlier numbers as latest observations, not a statistically controlled regression claim.

CLIP inference on the main thread caused p95 rAF gaps of 566.6 / 636.4 / 1147 ms. Built-in ONNX WASM proxy runs `2026-12-04T16-26-31-789Z-browser-df67aed0`, `2026-12-04T16-29-20-922Z-browser-55294320`, and `2026-12-04T16-32-17-880Z-browser-ceb3c18e` reduced these to 33.4 / 12.14 / 46 ms respectively. These are headless desktop frame gaps during install/initialization/inference, not physical FPS or thermal acceptance. All 100 CLIP corpus vectors were element-for-element identical to their corresponding main-thread browser outputs; Chromium MiniLM's 60 vectors were also identical (`2026-12-04T16-24-46-414Z-browser-ffe6e8cd`). Production `models.js` now enables this built-in proxy, preserving artifacts, preprocessing and embedding metadata. It adds a worker boundary, not a new model space. [ONNX Runtime documentation](https://onnxruntime.ai/docs/tutorials/web/env-flags-and-session-options.html) describes the proxy's WebGPU and CSP limitations; native WKWebView file-origin worker/WASM support remains unverified.

Runtime-versus-CPU comparison `2026-12-04T16-36-32-787Z-runtime-comparison-08ab128d` retains signed raw rankings, per-item cosine/norms, exact model input runs and pending human-label status. Different input transforms are explicitly not equivalent-pixel kernel parity. Run `node benchmarks/compare-runtimes.mjs` after new matrix results. Historical comparison now separates worker configuration, thread count and collection benchmark version.

Chromium WebGPU run `2026-12-04T16-23-47-192Z-browser-197ee176` found no adapter; all three models are NOT_AVAILABLE. This is the observed host/browser capability, not universal WebGPU support. Main-thread Chromium 1000-item full-vector workloads still took about 1994 ms for relationships and 5093 ms for Gallery entry. Worker inference does not fix these separate collection-scale costs.

The full evaluation workflow now runs on explicit invocation or model-related pull-request paths, installs all three engines, records a separate GPU capability run, and emits runtime/history comparisons. Workflow artifacts expire after 90 days; reviewed evidence must be retained in repository history. This is prepared CI source, not an observed remote run.

Permanent main/worker numerical comparison: `2026-12-04T16-40-31-026Z-execution-comparison-2ba664d7`; rerun with `node benchmarks/compare-execution.mjs` after matched execution records exist.

Production offline correction: the built app now explicitly resolves the locked ONNX asyncify factory/WASM from local build assets, disables Transformers' separate WASM cache, and caches the small JS chunks with the application shell. The former exact-version CDN mjs/WASM bytes match the installed files (SHA-256 0966b6105cd936744498aa60df7a22cbd47af3374dbc64a9ab561c08a71e3611 and 49871f5a4409519797e127440868a6d1923339d9185907f301a5b2a1d90af082). Build-asset cache matching tolerates Vary: Origin only for the explicit immutable shell allowlist. `npm run build && npm run test:production` verifies built worker installation and complete offline page relaunch, separately from same-page cache reuse. The native bundle now includes the 53 KB runtime factory alongside the WASM; file-origin execution still needs Apple verification.

## Collection update measurements

`node benchmarks/relation-cache-run.mjs` measures the full engine against the exact incremental selector in Node, with operation/size rows and strict equality checks. `node benchmarks/profile-gallery.mjs --label=diagnostic` records a Chromium CPU profile plus final card geometry. Profile runs are diagnostic, not physical FPS or controlled statistical comparisons. `node benchmarks/browser-run.mjs --collections-only --proxy --browser=chromium` (and firefox/webkit) records collection version 4: separate raw full-computation timing, incremental settings/visit/content/deletion/capture timings, exact edge equality, Gallery entry and rAF gaps. The added warm workload changes execution/GC history; history comparisons conservatively separate version 4 from older collection runs. Content edits also perturb one vector where present; performance-only vectors are not retrieval truth. Single observations per warm operation do not establish p95 or universal latency.
