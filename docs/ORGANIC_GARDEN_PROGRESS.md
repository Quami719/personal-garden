# Organic Garden — implementation and review status

Updated 9 December 2026. The [complete objective and owner refinements](ORGANIC_GARDEN_OBJECTIVE.md) remain the scope. Implementation and automated validation are ready for owner review. Visual approval, production-performance acceptance and physical-device verification remain pending.

## Current review package

Open [the updated local review](http://127.0.0.1:5202/outputs/organic-garden/review.html) while Lumari is running on port 5202. Files live in `outputs/organic-garden/`, excluded from public source artifacts. The package includes:

- 92 actual-app screenshots and three interaction recordings at desktop, tablet and phone sizes in Night Sky and Ink.
- 42 long-title/focus-size images, including complete-title beginning/end at 100% and 200% text.
- Refreshed mixed/text-heavy interactive studies, authorized photographs, owner-supplied before examples and revised compositions.
- A sixteen-section requirement audit, validation logs, source/evidence integrity information and an owner review record.
- A scoped built-app rendering report with hardware, timings, CPU, memory, callback cadence and explicit limits. Its human acceptance remains pending.

Phone/tablet evidence uses desktop browsers and emulated touch. It is not physical iPhone, Android or tablet testing. The test collection is isolated from the owner's saved browser profile. Original source photographs remain local to the review package.

## Final corrections

Image headers remain over their own cards at a usable edge/corner. A long title uses a bounded reading strip on the same Spark, with complete text available by scrolling or keyboard reading. A narrow fallback remains attached to the visible source instead of searching for unrelated space at the top of the screen. The obsolete viewport-placement code was removed. When only a few pixels of a card remain visible, its title leaves with it; native keyboard focus is retained without moving the Garden.

The final enlarged-text defect exposed a fallback-height placement error. The fallback now uses complete reading rows bounded by the source's visible height and a correctly clamped bottom edge. A regression verifies visible → clipped sliver → visible behavior. On Focus, Always Visible and Image Only retain the specified input behavior; text-centric Sparks stay written. Body excerpts end with `…` rather than stopping at a clipped edge.

Two regressions from the earlier full app run were also corrected. Traditional layout can finish its measurement state after theme/size changes even when its input signature matches cached metadata. Atlas-to-Garden entry retains transition intent while a large final composition is still being computed, rather than expiring after the initial animation timer. The corrected affected checks include Traditional exact geometry/pixel equivalence and 999-to-1,000-Spark capture with unchanged established coordinates.

## Implementation decisions

The complete Organic composition uses weighted power allocation followed by content-aware rectilinear refinement, shared complementary curves/steps and actual visible-area correction. Content influences useful shape/orientation; the exact relationship weights are inputs, never modified to ease packing. Bounded groups support extended collections without substituting a finite layout-template catalogue. A worker computes geometry, with a bounded asynchronous equivalent fallback and a three-plan cache. Focus performs no geometry solve.

Natural Fill is preferred when a conservative crop preserves meaningful content. Refracted Edges retain a proportional primary picture and generate source-derived color only: no mirrored or duplicated recognizable image forms. Shared local analysis uses bounded saliency/detail/subject heuristics, not a new semantic model. Original available content and embedding inputs remain intact. The 192px/96px color-field variants cover the same inherited shape; a source-color CSS fallback preserves the same treatment if export fails.

Images share analysis/preparation jobs with independent consumer cancellation and atomic retained leases. Mounted/nearby content is prepared selectively, while unused fields and URLs are released on leaving the Garden. The 12 MiB field budget is a soft eviction target for unpinned derived fields, not a total-RAM or decoded-image guarantee. Displayed fields remain pinned. Cards are windowed, with active input/menu/keyboard sources retained.

One input controller handles pointer, touch, keyboard and native assistive activation. Mouse hover reveals and one click opens; a valid touch first tap reveals and an arbitrarily delayed second tap opens. Scroll, movement, cancellation, long press and multi-touch cannot masquerade as a tap. A synthetic click cannot accidentally activate a newly revealed control. Native accessible names retain the complete title. Keyboard reading does not scroll the Garden, and focus indication follows the actual shape.

A presentation reading snapshot retains scope, eligibility and exact weights during background visit/embedding work. Deliberate content, Context, manual/dismissed Thread, dimension, scope or navigation decisions refresh it. The selected-Spark weighting check now uses the canonical `spark` scope term. This fixes a UI weighting mismatch without changing the relationship engine's scores, models or discovery rules.

Traditional remains the existing measured composition, painted through the shared content surface. Layout and image-header preferences live only in Settings and survive canonical preservation/export/import. The public introduction uses the shared renderer in an in-memory sample and never opens personal collection storage.

## Validation

| Check | Latest result | Log |
|---|---|---|
| Complete unit suite | 292 passed, zero failures | `.test-data/organic-garden-units.log` |
| Final on-card/long-title/clipping/pointer/touch checks, three engines | 36 passed | `.test-data/organic-header-final.log` |
| Compiled public preview and collection isolation, three engines | 12 passed | `.test-data/organic-garden-public-final.log` |
| Installed Chromium capture transport/action/alarm/upgrade | 4 passed | `.test-data/organic-garden-extension-final.log` |
| Built app offline shell and both approved models, three engines | 6 passed | `.test-data/organic-garden-production-final.log` |
| Production and public builds | Passed | `.test-data/organic-garden-build.log`, `.test-data/organic-garden-pages-build.log` |

The earlier full application run had 263 passes, four intentional recording skips and six failures. The subsequent affected 69-case run passed 66, closing the Traditional/large-entry regressions; its remaining three failures were the phone Always Visible attachment at enlarged text. The final 36-case header run closes those three in Chromium, Firefox and WebKit and adds the clipped-source regression. This is explicit incremental failure closure, not a claim that one fresh full-suite run was entirely green. Historical logs are copied into the review package; the pre-final progress history is archived locally.

Further affected coverage includes all relationship dimensions and scopes, frozen background enrichment, worker fallback/rapid resize, stored preferences/portable import, complete body/header fit, image cleanup/error/original preservation, keyboard traversal, reduced motion and Atlas transition continuity. Existing approved Atlas rendering, stellar appearance, exact scoring and capture/recovery mechanisms were preserved. Two unrelated pre-existing modified performance-report scripts were left untouched.

## Measured rendering checkpoint

The built-app run completed with 129 owned-process samples and no recorded errors on an i7-11800H/approximately 32 GiB Windows workstation; Chromium reported the Intel UHD D3D11 renderer. Desktop first-card entry was 419 ms at 40 Sparks and 1,133 ms at 1,000; geometry-worker times were 66 and 533 ms. Short scroll/focus trials produced no new geometry plans and mounted 30/28 cards on desktop and 12/12 in the phone viewport. Their callback-gap p95 was 16.7–16.8 ms; desktop had an isolated 116.6 ms scrolling gap and a 266.6 ms first-entry gap. These are callback/automation proxies, not GPU frame duration or physical input latency.

Across the sequential browser run, sampled private commit reached 1,471 MiB and summed resident working set 1,454 MiB. These totals include retained browser/fixture allocations and cannot be attributed solely to Garden rendering or used as minimum hardware requirements. The phone viewport reused the workstation/browser and is not a mobile-hardware prediction. Leaving Garden released all tracked derived image URLs, while the returned Atlas remained active; that does not imply total browser memory was returned. Low total resource demand is not established. Entry hitches and memory remain review concerns, alongside the full scope/limits in `outputs/organic-garden/performance/`. No comparative speedup or production-performance approval is claimed.

## Remaining acceptance

The owner must review the composition, quiet on-card titles/reading strips, image protection and input behavior. A human must review the rendering measurements and the broader [performance acceptance record](PERFORMANCE_REVIEW.md). Physical phone/tablet, screen-reader and trackpad usability, safe-area behavior, installed native hosts, mobile battery/thermal behavior and GPU utilization have not been verified. Browser measurements cannot establish minimum mobile hardware requirements. No publication or commit was performed by this review-preparation task.
