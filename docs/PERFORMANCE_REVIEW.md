# Required human performance review

Status: **PENDING — human review required**. Automated tests, model selection approval and stellar appearance approval do not constitute performance acceptance.

## Atlas refinement review

The separate 9 December Atlas refinement checkpoint lives under `outputs/atlas-refinement/`; its [implementation record](ATLAS_REFINEMENT.md) identifies the frozen baseline and current validation status. New spatial/chromatic/activity/label appearance is not covered by earlier appearance approval. Final comparative measurements and the owner-facing review package are being assembled. Renderer-only workloads at 5,000/10,000 Sparks do not establish full-app support above the existing 1,000-Spark limit. Human visual and production-performance acceptance remain pending.

The 9 December Organic Garden rendering checkpoint is an additional review scope: [local report](http://127.0.0.1:5202/outputs/organic-garden/performance/), raw results under `outputs/organic-garden/performance/`, and its pending `outputs/organic-garden/HUMAN_REVIEW.md`. Review entry hitches, memory attribution and the sequential-browser/fixture limitations explicitly. It measures Garden rendering on one Windows workstation; it does not replace the earlier dense-Atlas/model baseline or establish physical mobile performance. The source provenance is recorded with the results. Acceptance of either package does not automatically accept the other.

Use this as a template. Keep the completed record with the local performance-review package; do not publish personal device details or reviewer information without authorization. The report generator preserves an existing `HUMAN_REVIEW.md` rather than overwriting it.

## Review identity and evidence

- Reviewer:
- Review date:
- Application checkpoint: `852348771121a43247970211f9898535ac9f9ce6`
- Primary hardware-backed observation: `2026-12-07T04-49-55-732Z-resources-4c76174b`
- Matched rendering comparison: `2026-12-07T04-43-52-089Z-resources-71072f75`
- WebKit comparison: `2026-12-07T04-38-10-491Z-resources-23280ba8`
- Package files: `index.html`, `data.json`, `measurements.csv`, `process-samples.jsonl`, `README.md`; alternate report under `webkit/`.

## Required review

- [ ] Confirm source checkpoint, measured hardware, selected rendering backend and workload.
- [ ] Inspect timing definitions: immediate feedback, durable confirmation, workflow duration and frame-gap proxy.
- [ ] Inspect CPU normalization, sampling coverage, resident sums and private commit; these are not minimum RAM requirements.
- [ ] Compare the ordinary forty-Spark workload with the dense overlapping 1,000-Spark workload.
- [ ] Inspect retained memory after optional processing and runtime release.
- [ ] Distinguish observed desktop results from assumed mobile ranges and untested physical-device behavior.
- [ ] Record failures, conditions and any additional evidence needed.

## Decision

- Decision: **PENDING** (accept a stated scope / require changes / defer)
- Accepted workload/platform scope, if any:
- Findings and conditions:
- Required follow-up:
- Reviewer sign-off and date:

The current dense 1,000-Spark observation misses the proposed 20 ms frame-gap budget: 116.7 ms p95 during activity, with Garden entry above half a second. A reviewer may accept a narrower prototype scope with explicit conditions; this does not close the dense-scale performance gate. Physical phone, signing and installed Safari integration remain separate checks.
