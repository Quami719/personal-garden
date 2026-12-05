/goal

# Personal Garden — Durability, Intelligence and Cross-Platform Readiness

## 1. Objective

Advance the existing Personal Garden application into a dependable, lightweight, local-first personal knowledge environment capable of operating across desktop browsers, mobile browsers, and eventually a packaged iOS application.

Preserve the existing design philosophy:

**Capture effortlessly. Organize automatically. Explore freely.**

**Significance has a physical presence.**

The user should only need to decide what to collect and what to explore. Preservation, processing, organization, and relationship discovery should occur automatically.

Review the current README.md, ACCEPTANCE.md, source code, and existing tests before beginning implementation.

## 2. Existing implementation baseline

The December 3 refinements documented in README.md establish the current baseline.

Preserve the following functionality:

- Interactive 3D Garden with Night Sky and Ink themes.
- Standard and weighted masonry galleries.
- Animated dimensional transitions.
- Persistent spatial placement.
- Independent temporal, textual, visual, and behavioral relationship scores.
- Organic clustering and cross-cluster relationship bridges.
- Local image optimization, thumbnails, and optional original retention.
- Automatic embedding maintenance following initial model authorization.
- IndexedDB persistence and JSON import/export.
- Optional website metadata retrieval.
- Reduced-motion support.
- Local-first architecture without accounts, analytics, or cloud infrastructure.

Do not recreate completed functionality. Verify that subsequent changes do not introduce regressions.

# Workstream A — Automatic Preservation

## 3. Automatic saving

The existing IndexedDB persistence is a foundation, but manual exports should not be the primary mechanism for preserving the garden.

Implement reliable automatic persistence for:

- Newly collected content.
- Images and associated assets.
- Embeddings.
- Visit history.
- Relationship corrections.
- Spatial positions.
- User preferences.
- Deletions and collection changes.

Use transactional writes and appropriate asynchronous processing to prevent corruption, partial saves, and stale results.

Where appropriate, request persistent browser storage and report whether the request succeeds.

No explicit Save button should be necessary.

## 4. Automatic recovery

Introduce a bounded, rotating recovery system.

Requirements:

- Create recovery checkpoints automatically.
- Retain multiple recent recovery points.
- Validate checkpoints before replacing or removing previous recovery points.
- Avoid duplicating large image assets unnecessarily.
- Detect incomplete or invalid writes.
- Support recovery after unexpected closure, interrupted processing, or application failure.
- Prevent deleted content from reappearing during ordinary recovery.
- Require explicit confirmation before restoring an older collection.

Internal recovery checkpoints must not be represented as protection against complete browser storage deletion.

## 5. Durable external backups

Investigate platform-appropriate automatic external backups.

### Desktop

Where supported, allow the user to authorize a backup destination once. Subsequent backups should update automatically without requiring repeated export interactions, subject to browser permissions and application availability.

### Mobile and iOS

Evaluate available browser capabilities and native application storage options.

For a packaged iOS application, investigate app-managed durable storage, platform backup participation, and user-authorized external backup mechanisms.

Do not claim that browser applications can reliably perform unattended filesystem writes or background backups where platform restrictions prevent them.

Maintain manual export/import as a fallback and portability mechanism.

Review the existing 512 MB import safeguard. Prevent the application from silently producing backups that it cannot subsequently restore.

Document any remaining limitations.

## 6. Preservation design language

Do not introduce conventional dashboard status indicators.

Avoid:

- Green success icons.
- Checkmarks.
- Spinning save indicators.
- Persistent notification bars.
- Decorative status badges.
- Unnecessary confirmation dialogs.

Routine persistence should remain effectively invisible.

If confirmation is useful, display restrained monochromatic typography that briefly appears and fades:

*Garden preserved.*

Detailed information about storage, backups, recovery points, and failures belongs in Settings.

Only meaningful failures or risks of data loss should interrupt exploration.

# Workstream B — Effortless Content Capture

## 7. Plant browser integration

Introduce a minimal browser extension named **Plant**.

The extension represents the primary capture action outside the garden.

### Visual identity

Create a distinctive monochromatic sprout icon using thin, delicate linework consistent with the application's visual language.

The icon should work against light and dark browser interfaces.

Avoid heavy outlines, colored backgrounds, and conventional productivity application aesthetics.

### Interaction

The primary action should capture the current webpage with a single click or tap.

Additional supported actions:

- Plant an individual image.
- Plant selected text.
- Open Personal Garden.

Use browser context menus or similarly appropriate native interactions for secondary capture actions.

Do not require users to enter titles, tags, descriptions, folders, or relationship weights.

A brief, understated confirmation may be displayed following successful capture.

## 8. Capture processing

Collect available information from the user-authorized page or selection:

- URL.
- Page title.
- Available description.
- Selected text.
- Selected image.
- Image source URL.
- Capture timestamp.
- Source attribution.

Automatically invoke the existing image optimization, embedding, relationship scoring, spatial placement, and persistence pipelines.

An independently collected image must remain independent of its parent website entry.

Website content must be treated as untrusted data.

Do not introduce passive browsing surveillance, broad browsing-history access, or unnecessary website permissions.

## 9. Reliable capture queue

Captures must survive situations where Personal Garden is not currently open.

Implement a durable extension-side capture queue with:

- Unique capture identifiers.
- Persistent pending items.
- Validated delivery.
- Acknowledgment following successful garden persistence.
- Safe retry behavior.
- Duplicate-delivery prevention.
- Recovery following browser or application restart.
- Clear handling of unsupported or inaccessible content.

Do not assume browser extension storage and web application IndexedDB are shared.

Validate the transfer mechanism independently for each supported platform. Restrict communication to authorized application origins and validated message formats.

Never discard a queued capture before confirming successful persistence.

## 10. Browser compatibility

Target a shared WebExtensions implementation wherever practical.

| Platform | Target capture mechanism |
|---|---|
| Chrome | Toolbar sprout and context menu |
| Edge | Toolbar sprout and context menu |
| Firefox | Toolbar sprout and context menu |
| Safari for macOS | Safari Web Extension |
| Safari for iOS | Safari Web Extension within containing application |
| Other iOS applications | Future native share extension |

Respect browser-controlled extension placement. Do not attempt to inject controls into protected browser interfaces or guarantee placement beside Favorites.

Prioritize shared code and minimal permissions.

# Workstream C — Compact Local Intelligence

## 11. Model selection objectives

Personal Garden requires compact, capable embedding models rather than general-purpose generative models.

Models should:

- Execute entirely on the user's device.
- Produce meaningful associations between collected items.
- Require modest storage and memory.
- Operate without a dedicated GPU.
- Support mobile and desktop environments.
- Preserve offline functionality following installation.
- Avoid unnecessary battery consumption.
- Have licenses compatible with the intended distribution.

Prefer a combined quantized model-weight footprint below 75 MB, excluding runtime and application assets.

This is a target rather than a mandatory limit if evidence demonstrates that a slightly larger model provides substantially greater value.

## 12. Candidate models

### Textual relationships

Retain the existing quantized `all-MiniLM-L6-v2` as the initial production candidate and regression baseline.

Validate its suitability for:

- Notes and personal thoughts.
- Poetry and creative writing.
- Website descriptions.
- Related concepts expressed using different vocabulary.
- Similar language and recurring themes.

Avoid replacing the text model without supporting evidence.

### Visual relationships

Upgrade the MobileCLIP candidate family to MobileCLIP2.

Evaluate the following:

| Candidate | Role |
|---|---|
| Existing color histogram | Lightweight baseline |
| Existing CLIP ViT-B/32 | Current production-model baseline |
| MobileCLIP2-S0 | Minimum-footprint candidate |
| MobileCLIP2-S2 | Higher-capability mobile candidate |
| DINOv2 Small INT8 | Dedicated visual feature candidate |

Retain color-histogram analysis as a complementary visual signal.

Verify actual downloadable artifacts, model licenses, quantization support, preprocessing requirements, export compatibility, and runtime support.

Where a usable MobileCLIP2 quantized ONNX artifact does not exist, investigate reproducible conversion from official weights. Validate converted output against the original implementation.

Do not substitute estimated model sizes or theoretical compatibility for measured results.

Only package the necessary inference components. A vision-only inference pipeline should not load an unnecessary text encoder.

## 13. Cross-platform execution

Prefer the existing Transformers.js architecture wherever technically practical.

Support:

- WebAssembly as the compatibility baseline.
- WebGPU where supported and validated.
- Optional native inference, such as Core ML, only if a packaged iOS application demonstrably benefits from it.

Avoid maintaining unrelated model families for different devices.

If different inference runtimes or quantization formats are necessary, validate their embedding consistency and retrieval quality.

Process content asynchronously and sequentially where appropriate. Avoid blocking capture or navigation.

Models should load on demand and release resources when no longer required, particularly on mobile devices.

Model processing must remain resumable after application suspension or closure.

## 14. Model packaging and migration

Maintain explicit authorization before optional model downloads.

After installation, automatically process new or changed content without repeated manual initiation.

Record the following with every generated embedding:

- Model identifier.
- Exact model revision.
- Artifact checksum.
- Quantization format.
- Preprocessing version.
- Embedding dimension.
- Content fingerprint.
- Embedding schema version.

Never compare embeddings from incompatible models as though they occupy the same vector space.

When changing models:

- Preserve existing working relationships during migration.
- Queue affected items for reprocessing.
- Prevent incompatible vectors from being compared.
- Commit completed results safely.
- Support interrupted migration and recovery.
- Retain lightweight scoring as a fallback.

Verify redistribution rights before bundling model weights into browser extensions or a native application.

# Workstream D — Reproducible Model Validation

## 15. Establish a permanent evaluation corpus

Create a dedicated, version-controlled benchmark collection independent of the demonstration garden.

Suggested initial size:

| Content | Target |
|---|---:|
| Images | 100 |
| Text samples | 60 |
| Visual retrieval queries | 40–50 |
| Text retrieval queries | 30–40 |
| Synthetic behavioral and temporal scenarios | 20 |

Use original, public-domain, appropriately licensed, or explicitly authorized material.

Do not place personal garden content in a public repository without authorization.

The benchmark should be expandable without invalidating historical results.

### Visual categories

Include diverse material representative of actual Personal Garden usage:

- Architectural photography.
- Interior design.
- Automotive dashboards.
- Application interfaces.
- Typography.
- Natural landscapes.
- Paintings and illustrations.
- Cinematic compositions.
- Abstract designs.
- Photographic variations of the same subject.

Create cases testing relationships based on:

- Subject identity.
- Visual composition.
- Color palette.
- Aesthetic style.
- Geometry and structural similarity.
- Different representations of the same concept.

Include deliberately difficult negative examples, such as images sharing a dominant color but having unrelated structures or subjects.

### Textual categories

Include:

- Notes.
- Poetry.
- Creative writing.
- Technical descriptions.
- Website descriptions.
- Related concepts with dissimilar wording.
- Unrelated concepts sharing similar vocabulary.
- Negation and conflicting meanings.
- Recurring themes across different writing styles.

## 16. Establish human-reviewed ground truth

Define expected relationships before evaluating model output.

Use graded relevance labels:

| Grade | Interpretation |
|---|---|
| 0 | Unrelated |
| 1 | Weak or incidental relationship |
| 2 | Meaningful relationship |
| 3 | Strong relationship |

Record the applicable relationship type independently of its relevance grade.

For each evaluation query, identify expected positive relationships, difficult negatives, and the justification for those labels.

Clearly distinguish semantic similarity from composition, palette, style, and personal association.

Use fixed, separate calibration and held-out evaluation subsets. Tune thresholds and scoring combinations using the calibration subset only.

Prevent near-duplicate items from leaking across those subsets.

Human judgment is necessary when establishing relevance. Once reviewed, the same labels should be reusable by automated tests.

Do not use another AI model's judgment as the sole source of ground truth.

## 17. Automated retrieval evaluation

Implement a repeatable evaluation harness that runs each candidate against the same corpus.

Use equivalent input content, model-appropriate preprocessing, and documented scoring configurations.

Measure:

| Metric | Purpose |
|---|---|
| Precision@5 | Proportion of the top five results judged meaningfully relevant |
| Recall@5 | Proportion of known relevant items retrieved within the top five |
| nDCG@10 | Ranking quality using graded relevance |
| Mean Reciprocal Rank | Position of the first meaningfully relevant result |
| Hard-negative false-positive rate | Frequency of misleading strong associations |
| Threshold precision and recall | Quality of relationships actually exposed by the application |

Treat grades 2 and 3 as meaningfully relevant for binary metrics.

Report both overall results and results by content category and relationship type.

Evaluate:

- Individual model embeddings.
- Color histogram alone.
- Model embeddings combined with color histogram.
- Existing production scoring.
- Proposed production scoring.

Do not allow temporal or behavioral weights to inflate visual or textual retrieval results.

Test those dimensions independently, then validate their combined behavior separately.

## 18. Deterministic relationship-engine tests

Create automated fixtures for temporal and behavioral relationships.

Include scenarios covering:

- Items saved during the same browsing session.
- Items saved several months apart.
- Semantically unrelated items repeatedly revisited together.
- A single incidental shared visit period.
- Strong recurring associations across thematic clusters.
- Items sharing visual characteristics but no temporal relationship.
- Manual connections and dismissed connections.
- Missing embeddings and fallback scoring.
- Correct dimension-specific gallery weighting.
- Relationship stability following reload and import.

Confirm that recurring temporal or behavioral associations can become visible without being misrepresented as thematic similarity.

The application must report observable evidence rather than infer personal motives.

## 19. Quantization and runtime validation

Compare quantized artifacts against their reference implementations using a fixed evaluation subset.

Record:

- Embedding validity and dimensions.
- Normalization behavior.
- Nonfinite values.
- Cosine similarity agreement.
- Top-five retrieval agreement.
- Differences in held-out retrieval metrics.
- Cold-start latency.
- Warm inference latency.

Investigate material discrepancies before approving a converted or quantized model.

Validate WebAssembly and WebGPU separately where supported.

If native iOS inference is introduced, perform equivalent comparisons against the browser reference.

# Workstream E — Device Performance and iOS Readiness

## 20. Device test matrix

Establish separate test records for:

| Environment | Purpose |
|---|---|
| Windows workstation | Development and reference performance |
| CPU-only desktop or ordinary laptop | General compatibility |
| Chromium browsers | Desktop browser support |
| Firefox | Alternative browser compatibility |
| Safari/WebKit | Safari compatibility |
| iPhone 17, physical device | Primary mobile target |
| Older supported iPhone, if available | Resource-constrained compatibility |
| iOS packaged application | Native distribution readiness |

Browser viewport emulation and desktop WebKit testing are preliminary evidence only.

Do not represent simulator results as physical-device performance.

Mark unavailable environments as NOT TESTED.

## 21. Performance benchmarks

Measure each candidate model and the selected application configuration.

Record:

- Actual model download size.
- Total installed or cached model size.
- Application bundle size.
- Cold model initialization time.
- Median and 95th-percentile inference latency.
- Sustained batch-processing throughput.
- Peak memory consumption, where measurable.
- UI responsiveness during inference.
- Storage growth.
- Offline functionality.
- Processing interruption and recovery.
- Battery and thermal behavior on physical mobile hardware.

Test individual capture and batches of 10, 50, and 100 items.

Measure application responsiveness with collections of approximately 40, 250, 500, and 1,000 items.

Record unavailable platform metrics as unavailable rather than estimating them.

Use available native instrumentation for physical iOS memory, energy, and thermal measurements.

## 22. Proposed model acceptance gates

Establish the following initial engineering targets before examining held-out results.

| Criterion | Proposed target |
|---|---|
| Combined model weights | Preferably 75 MB or less |
| Held-out nDCG@10 | At least 95% of current baseline |
| Precision@5 | At least 90% of current baseline |
| Hard-negative false-positive rate | No increase greater than 5 percentage points |
| Quantized retrieval agreement | At least 90% top-five set overlap with reference |
| Warm mobile inference | Preferably under 2 seconds per item at the 95th percentile |
| Offline operation | Fully functional after model installation |
| Mobile stability | No crashes or memory-related termination during defined tests |
| Data integrity | No lost or duplicated captures |

Report absolute scores alongside relative improvements.

Where the evaluation sample is sufficiently large, provide paired confidence intervals for candidate-versus-baseline differences.

These are proposed project acceptance targets, not existing measured results or Apple App Store requirements.

A candidate must not be approved solely because it meets size or speed targets while providing poor association quality.

Review material weaknesses by category before making the final selection.

If no candidate meets the targets, retain the working baseline and document the trade-offs.

## 23. Model selection decision record

Produce a defensible recommendation explaining:

- Which model was selected.
- Which alternatives were tested.
- Where each candidate performed well or poorly.
- Whether MobileCLIP2 or DINOv2 produces more useful visual relationships.
- Whether combining model similarity with color analysis improves results.
- How much quality is lost through quantization.
- Whether mobile performance justifies a more compact model.
- Whether native acceleration is necessary.
- Whether the selected model is appropriate for iOS distribution.

Do not automatically select MobileCLIP2 based on its published classification benchmarks.

The production decision must reflect Personal Garden's actual use cases.

# Workstream F — Automated Application Testing

## 24. Functional regression suite

Expand the existing automated tests to cover:

### Persistence and recovery

- Interrupted database writes.
- Unexpected application closure.
- Automatic checkpoint creation.
- Recovery from invalid snapshots.
- Backup validation.
- Export/import round trips.
- Storage quota failure.
- Model migration interruption.
- Deleted-item persistence.
- Existing schema compatibility.

### Capture

- Website capture.
- Image capture.
- Selected-text capture.
- Browser restart with pending captures.
- Duplicate message delivery.
- Interrupted queue transfer.
- Permission denial.
- Malformed capture messages.
- Large-image processing.
- Offline capture where supported.

### Intelligence

- Model download and authorization.
- Cached-model reuse.
- Embedding generation.
- Content fingerprinting.
- Model-version compatibility.
- Automatic processing of new items.
- Cancellation and resumption.
- Missing model fallback.
- Invalid or corrupted model handling.

### Interface

- Both monochromatic themes.
- Camera navigation and reset.
- Cluster and node selection.
- Standard and weighted galleries.
- Dimension-specific gallery prominence.
- Animated transitions.
- Reduced-motion behavior.
- Mobile layout and touch navigation.
- Preservation of browsing context.

Automate browser tests using an appropriate framework such as Playwright.

Use platform-specific tests where browser automation cannot validate native behavior.

## 25. Continuous integration

Integrate automated checks into the existing GitHub Actions workflow.

Separate tests into:

1. Fast deterministic tests on every relevant code change.
2. Browser regression tests before release.
3. Model compatibility smoke tests.
4. Full model benchmarks on explicit invocation or when model-related code changes.
5. Physical-device acceptance checks before approving iOS distribution.

Cache pinned model artifacts where appropriate.

Do not repeatedly download every candidate model during unrelated code changes.

Do not silently skip required tests. Report skipped tests and their reasons.

# Workstream G — Permanent Evidence Records

## 26. Evaluation repository structure

Establish a small, maintainable evidence structure.

Suggested organization:

    benchmarks/
      corpus/
        manifest.json
        visual/
        text/
        scenarios/
      ground-truth/
        visual-relevance.json
        text-relevance.json
      results/
        baseline/
        runs/
      README.md

    tests/
      engine/
      persistence/
      capture/
      models/
      browser/

    docs/
      MODEL_EVALUATION.md
      MODEL_SELECTION.md
      IOS_READINESS.md
      PRIVACY_AND_STORAGE.md

Adapt this structure to existing repository conventions where appropriate.

## 27. Benchmark run records

Each benchmark run should generate machine-readable JSON and CSV results and a concise human-readable Markdown summary.

Record:

- Unique run identifier.
- UTC timestamp.
- Git commit.
- Application version.
- Benchmark corpus version and checksum.
- Ground-truth version.
- Model identifier and exact revision.
- Model artifact checksum.
- Quantization format.
- Runtime and runtime version.
- Device and operating system.
- Browser and browser version.
- Acceleration backend.
- Test configuration.
- Raw per-query results and rankings.
- Aggregate and category-level metrics.
- Performance measurements.
- Pass/fail status.
- Errors, skipped tests, and limitations.

Store historical runs without overwriting previous baselines.

Allow new results to be compared against prior results automatically.

Example comparison record:

| Model | Precision@5 | nDCG@10 | Mobile p95 | Weights | Decision |
|---|---:|---:|---:|---:|---|
| CLIP ViT-B/32 | Pending | Pending | Pending | Pending | Baseline |
| MobileCLIP2-S0 | Pending | Pending | Pending | Pending | Evaluate |
| MobileCLIP2-S2 | Pending | Pending | Pending | Pending | Evaluate |
| DINOv2 Small | Pending | Pending | Pending | Pending | Evaluate |

Populate these records only with measured results.

Never fabricate benchmark outcomes, device measurements, or completed acceptance checks.

# Workstream H — iOS Application Inclusion

## 28. Evaluate iOS packaging

Investigate the smallest practical native application architecture that preserves the existing Personal Garden experience.

Prefer reusing the existing web interface and relationship engine rather than creating an unrelated Swift implementation.

Evaluate:

- A lightweight native application shell hosting locally bundled application assets.
- Native application storage for durable garden preservation.
- Safari Web Extension integration.
- Shared App Group storage for extension capture delivery.
- Native share-sheet integration as a secondary capture mechanism.
- Local browser-compatible or native model execution.
- Offline functionality.

Ensure the packaged application provides meaningful standalone functionality rather than merely redirecting the user to the hosted website.

Do not introduce mandatory accounts, remote processing, or cloud infrastructure.

## 29. iOS-specific acceptance checks

Validate on physical hardware before declaring iOS readiness:

- Installation and first launch.
- Safari extension activation.
- Single-action Plant capture.
- Capture while the main application is closed.
- Reliable transfer from extension to application.
- Permission denial and recovery.
- Large camera-image capture.
- Local embedding generation.
- Background suspension and subsequent resumption.
- Automatic persistence.
- Application restart and recovery.
- Offline exploration.
- Touch navigation.
- Memory pressure.
- Sustained model processing.
- Light and dark interface presentation.
- Backup and restoration.
- Application upgrade without collection loss.

Do not depend on unrestricted iOS background execution.

Persist unfinished work and resume when execution becomes available.

## 30. iOS distribution evidence

Prepare an iOS readiness record containing:

- Supported operating system and device targets.
- Physical-device test results.
- Model selection justification.
- Model licenses and redistribution notices.
- Privacy and permission declarations.
- Application and model storage requirements.
- Known limitations.
- TestFlight readiness checklist.
- Relevant App Store Review Guideline considerations.
- Release-blocking defects.
- Outstanding manual verification requirements.

Model benchmark evidence should support the engineering decision to include the selected intelligence package in the iOS application.

Do not imply that passing internal benchmarks guarantees App Store approval.

Where Xcode, signing credentials, Apple Developer Program access, or physical hardware are unavailable, prepare the necessary source and verification instructions, but mark the relevant steps as pending.

# 31. Implementation priorities

Proceed in the following order:

**Phase 1 — Foundation**
- Verify the existing implementation.
- Strengthen automatic persistence and recovery.
- Establish the benchmark corpus, ground-truth format, and test harness.

**Phase 2 — Intelligence**
- Measure the existing model baseline.
- Evaluate MobileCLIP2 and DINOv2.
- Validate quantization and runtime compatibility.
- Select and integrate the supported production model based on measured evidence.

**Phase 3 — Effortless capture**
- Implement the Plant extension.
- Establish reliable capture delivery.
- Validate desktop browser compatibility.

**Phase 4 — iOS readiness**
- Evaluate and prepare native packaging.
- Integrate Safari capture and durable storage.
- Complete available device testing.
- Document remaining release requirements.

Each phase should leave the existing application functional and releasable.

# 32. Documentation requirements

Update README.md and ACCEPTANCE.md to distinguish:

- Implemented functionality.
- Automated verification results.
- Measured model performance.
- Verified platform compatibility.
- Physical-device testing.
- Experimental functionality.
- Outstanding limitations.

Maintain historical benchmark results and model selection decisions.

Never document planned functionality as completed.

# 33. Scope discipline

Personal Garden remains a small, independent, personal project.

Do not introduce:

- Mandatory cloud services.
- User accounts.
- Analytics.
- Passive browsing surveillance.
- Social functionality.
- Custom model training.
- Monetization.
- Unnecessary dependencies.
- Cross-device synchronization infrastructure.

Prefer simple, reusable implementations.

If advanced functionality materially increases maintenance requirements, document the limitation and preserve the working application.

# 34. Definition of done

Personal Garden reliably preserves its collection, supports effortless user-authorized capture, automatically processes new information, and uses compact local intelligence selected through reproducible evidence.

The application remains visually immersive, private, and responsive.

A permanent automated testing and benchmarking system supports future model upgrades and cross-platform releases.

iOS inclusion is justified through measured association quality, resource efficiency, functional testing, privacy compliance, and physical-device validation.

The garden should grow without becoming another responsibility.

**Capture effortlessly. Organize automatically. Explore freely.**