# Personal Garden evaluation corpus

This collection is independent of the demonstration garden and contains no personal garden content. Version 1.0.0 has 100 images (16 licensed photographs and 84 original procedural illustrations), 60 original text samples, 50 visual queries, 30 text queries, and 20 deterministic relationship scenarios. Each asset has a SHA-256 digest and provenance in `corpus/manifest.json`. Photographic sources were verified as CC0 on their Wikimedia description records. They are resized/cropped and lightly color-adjusted derivatives; source authors and URLs remain recorded. Original fixture code and text are dedicated under CC0-1.0.

The initial corpus is deliberately modest and illustration-heavy. It does not justify broad photographic or cinematic performance claims by itself. Expand it with separately grouped photographic subjects before approving a broad mobile model replacement. Existing corpus versions/results are immutable evidence; expansions require a new version/checksum and fresh review where labels change.

## Human relevance review

Open `http://127.0.0.1:5173/benchmarks/review.html` while `npm run dev` is running. Labels in `ground-truth/` are explicitly AI-assisted drafts, not human ground truth. Enter a reviewer name, inspect each query and all its candidates, correct grades/types/rationales and mark the query reviewed. Export the reviewed labels and replace the corresponding JSON file only with the human-reviewed export. No model rankings are shown during review. A partially reviewed file cannot authorize held-out acceptance results. The evaluation harness refuses draft labels rather than silently treating them as validated evidence.

All variants of a visual subject and all images generated from the same procedural template stay in one split. Some categories consequently lack calibration or held-out samples; reports must expose sample counts rather than imply full category coverage. All related texts in a topic stay in one split. Calibration and held-out splits are fixed before model output; thresholds may be tuned only with calibration data. Grades 2 and 3 count as meaningfully relevant. Types remain independent of grades. Proposed targets and baseline thresholds are frozen in `gates.json` before held-out evaluation.

## Reproduction

The committed fixture assets are sufficient to run evaluations offline. The generator in `tools/generate-corpus.py` uses Python and Pillow, retrieves only explicitly enumerated public source images and records checksums. Regenerating is a corpus-maintenance operation and must not overwrite an approved corpus/result baseline casually. Local source caches and browser artifacts belong in `.test-data/` and `test-results/`, not the published corpus.

Results must include JSON, CSV, Markdown, exact model/revision/artifact digests, corpus/ground-truth versions and checksums, runtime/browser/device/backend, raw rankings, performance data, errors, skipped checks and gate decisions. Missing hardware, unreviewed labels and unsupported candidates must be explicit. No acceptance claim may be based only on model size, speed, published classification accuracy or AI-generated relevance labels.

## Safe corpus generation

The checked-in 1.0.0 corpus is frozen. The generator refuses a nonempty output directory and refuses reuse of version 1.0.0 before downloading or writing anything. Generate a new version into a fresh directory, for example:

```sh
python benchmarks/tools/generate-corpus.py --output-root .test-data/corpus-1.1.0 --version 1.1.0 --sans-font /path/to/sans.ttf --serif-font /path/to/serif.ttf
```

Pillow is required. Windows defaults remain Arial/Georgia; other platforms must supply available font files. The new manifest records font filenames and SHA-256 values because font changes alter image pixels. Generation produces draft relevance proposals only. A new corpus checksum requires a separate human review and explicit adoption; it never silently replaces existing reviewed labels or historical evidence. Existing 1.0.0 bytes were not regenerated for this guard change.

## Local evidence and GitHub checkpoints

Raw run history and content-addressed source snapshots are retained locally, unchanged, under results/ and source-snapshots/. They can contain device inventory and owner workspace locations and are excluded from public GitHub checkpoints. The synthetic/public corpus and evaluation code remain versioned. Model evaluation workflows are manual only; resource profiling remains deferred until explicitly requested. Local review tools that depend on owner-specific absolute paths are also excluded from public checkpoints.
