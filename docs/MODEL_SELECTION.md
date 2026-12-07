# Model selection decision â€” 2026-12-03

Decision: **MiniLM q8 + DINOv2 Small q8 are the approved optional production models**, following the owner’s explicit replacement-model approval on 2026-12-06. DINOv2 replaces CLIP for visual similarity. This is an owner-approved selection, not a claim that the earlier quantization or human-labeled retrieval gates passed. No reviewed-label export was supplied; human relevance measurements remain unavailable. MobileCLIP2 remains excluded.

The combined pinned weight payload is 47,424,313 bytes (about 47.4 MB), down from 112,089,371 bytes for MiniLM + CLIP. This is an artifact-byte comparison, not a RAM or latency measurement. Downloads remain optional and explicit. Existing CLIP vectors remain active while DINO results are staged; complete visual collections promote atomically, and interrupted migrations resume from preserved results. Missing new weights never download silently. Model recalculation does not create Chart or Rediscovery activity.

Production DINO inputs use the DOM canvas adapter, RGB conversion, pinned 256-short-edge/224-center-crop processor, CLS token and L2 normalization. The production preprocessing identity is `dinov2-dom-canvas-cls224-l2-v2`, separate from historical benchmark identities. Patch tokens and incompatible embedding spaces are never compared.

## Frozen gates

`benchmarks/gates.json` records targets frozen before held-out evaluation: preferred combined weights <=75,000,000 bytes; relative nDCG@10 >=0.95 and Precision@5 >=0.90 against baseline; hard-negative FPR increase <=0.05; quantized top-five overlap >=0.90; mobile p95 target <=2,000 ms. Human-reviewed truth and physical mobile validation are required. These are project targets, not App Store criteria.

| Candidate | Verified q8 weight bytes | Evidence | Decision |
|---|---:|---|---|
| MiniLM | 22,972,370 | 384D; q8/FP32 full-corpus top-five overlap 0.927 | Keep baseline |
| CLIP vision only | 89,117,001 | 512D; q8/FP32 overlap 0.844 | Historical comparison; existing vectors retained until migration completes |
| DINOv2 Small | 24,451,943 | 384D CLS; q8/FP32 overlap 0.888 | Owner-approved production replacement; historical agreement gate remains below target |
| MobileCLIP2 S0/S2 | Not downloaded | Official artifacts researched; research-only terms exclude product development; no official ONNX export found at pinned revisions | Exclude from app packaging; runtime/quality NOT TESTED |
| Color histogram | No neural weights | Existing 64-bin browser fallback and independent benchmark baseline | Keep fallback |

MiniLM + CLIP weights total 112,089,371 bytes, exceeding the preferred compact target. MiniLM + DINOv2 would total 47,424,313 bytes, and the owner has now approved that replacement. The proposed 85% model / 15% histogram blend is evaluated separately and is not promoted into production.

## Evidence and limits

Historical runs live under `benchmarks/results/runs/`. The first combined CPU run includes a failed DINO pooling attempt; its failure is retained. A subsequent DINO run uses the CLS token explicitly. Original PyTorch comparisons use a fixed subset of 12 texts / 20 images. Quantized versus original top-five overlaps were MiniLM 0.933, CLIP 0.770, DINOv2 0.850. FP32 overlaps were 1.000, 0.840, 0.910 respectively. These measure agreement, not human quality.

The three-image preprocessing diagnostic found that feeding identical JavaScript-processed pixels into original PyTorch made CLIP FP32 cosine agreement approximately 1.0 and DINOv2 approximately 0.999. Original PIL versus JavaScript processor tensors differ materially. This is evidence of a preprocessing contribution, not proof of an exact interpolation cause or full-corpus equivalence. Quantization loss remains separate. Investigate before accepting new exports or altering thresholds.

The corpus contains 100 images, 60 texts, 50 visual queries, 30 text queries and 20 deterministic scenarios. Only 16 images are derivatives of eight CC0 photographic sources; 84 are original procedural fixtures. Its domain diversity and small source count limit external validity. All near-duplicate source variants and procedural category templates share a split. Category coverage differs by split and must be reported. Do not treat fixture labels or model agreement as independent human truth.

Relevance metrics, confidence intervals on human relevance, threshold recalibration, physical-mobile memory/thermal/energy/offline acceptance: **PENDING / NOT TESTED**, never passed by proxy. Baseline thresholds are recorded; no threshold was tuned to held-out draft judgments.

## Provenance

Pinned IDs, revisions, per-component SHA-256, quantization, preprocessing, dimensionality and reference artifacts: `src/model-registry.js`. Repository inventory: `benchmarks/model-inventory.json`. Locally measured runs independently verify downloaded weights. Full-content fingerprints and embedding schema accompany production vectors. Different spaces are never compared; legacy vectors retain their explicit legacy status.

Primary sources: [MiniLM export](https://huggingface.co/Xenova/all-MiniLM-L6-v2), [CLIP export](https://huggingface.co/Xenova/clip-vit-base-patch32), [DINOv2 export](https://huggingface.co/Xenova/dinov2-small), [DINOv2 upstream license](https://github.com/facebookresearch/dinov2/blob/main/LICENSE), [MobileCLIP2 S0](https://huggingface.co/apple/MobileCLIP2-S0), [S2 license](https://huggingface.co/apple/MobileCLIP2-S2/blob/main/LICENSE).

DINOv2 upstream is Apache-2.0. The export repository has no license field in the checked metadata; retain upstream notices and finish provenance/distribution review before packaging a replacement. MobileCLIP2 revisions and inventory are recorded; a conversion would not remove upstream restrictions.

## Collection performance changes do not change model selection

The exact incremental relationship cache and visible-card animation culling preserve the scoring formula, embedding spaces, evidence, tie order and accepted card geometry. They reduce repeated computation around local inference/capture; they are not new model-quality evidence. DINO selection is separately approved above; no conversion is introduced. Human-reviewed retrieval and physical-device gates remain open. Node and browser operation measurements are documented in MODEL_EVALUATION.md; they are not mobile inference p95.
