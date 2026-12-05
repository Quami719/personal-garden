# Spatial and editorial review — 2026-12-03

The user added `SPATIAL_OBJECTIVE.md` to the active `OBJECTIVE.md`, with these four refinements first. The full durability/intelligence/platform goal remains active. No publication, model replacement approval or Apple-device acceptance is implied.

## Latest direction — one automatic Gallery

The user chose Behavior as the common visual language for all five relationship views and explicitly removed Standard/Weighted as user-facing choices. The Gallery now always composes the same editorial mosaic. Legacy saved `galleryMode: standard` values are accepted for compatibility but cannot change presentation. All connections now uses the same raw-score tier mapping as Behavior, without a separate contrast expansion. Each dimension still supplies its own actual scores; filtering, scope, scroll and reading order are retained. Prior instructions to preserve a selectable Standard view are superseded by this explicit user direction.

## User correction — Gallery treatment superseded

The user rejected the first Gallery redesign as overcomplicated and requested the simple mosaic in their screenshot. The earlier compact/balanced candidate decision below is historical, not accepted design. The correction uses jointly evaluated, complete rectangular spreads with shared edges: one- and two-column cards, one- and two-row heights, restrained 18–22 px headings, 14.4 px body text, compact captions and no new layout controls. The extra presentation hint was removed. Standard/Weighted and the existing relationship filters remain the original controls. Actual scores, scope, reading order, stable background layout, full detail content and reciprocal transitions remain supported.

Current correction evidence: `outputs/gallery-correction/review.html` and `outputs/spatial-review/editorial/2026-12-04T04-38-39-491Z` in the current review workspace. Synthetic mixed/nearly-equal collections were recorded in both themes at 1440/820/390 px across all dimensions. 107 deterministic tests, 21 focused browser regressions across Chromium/Firefox/desktop WebKit, and the production build passed after the correction. This is ready for user visual review; earlier screenshots must not be presented as the accepted Gallery design.

## Diagnosis and decisions

The old selection/hover effect cleared and rebuilt scene children; canvas resizing also cleared the drawing buffer ahead of the next animation frame. Persistent reconciliation now updates existing objects/materials and a reusable edge buffer. Renderer, camera, node labels and spatial coordinates survive selection and panel changes. Resizing/reconciliation paint immediately. Shared geometry gets disposed only on deletion/unmount. World-space node radius formulas, edge selection/density rules and orbit sensitivity remain unchanged. New mesh matrices are available before an immediate pointer click.

Camera and orbit target translate together to a new center, retaining angle/distance. Interrupted selections interpolate from the current state. Pan cancels centering. Overview fits actual outliers only when entering/resetting overview; adding content never continuously zooms or rearranges the collection.

Typography uses projected world depth and smooth opacity ranges, including approach/pass/retreat and screen-edge fading. Behind-camera anchors produce zero visibility. Actual font size replaces transformed text to keep rasterized glyphs clearer. Stable overlap priority fades text in place, without pills or detached tooltips. Inactive Garden labels are hidden and inert behind the Gallery.

Placement uses weighted neighbor geometry, covariance axes, deterministic candidate search, relationship stress and collision avoidance. Stronger links draw new items closer; weaker links remain peripheral. Sparse continuation uses real adjacency. Fresh-only framing never changes stored/imported positions. A force simulation is unnecessary and would undermine permanence. Four-angle synthetic comparisons cover uneven groups, overlap, sparse interests and isolates in both themes. Relationship hashes and displayed-edge counts match before/after.

Three editorial candidates were compared on identical synthetic content and scores: modular rows, balanced lookahead and compact content-led lookahead. The chosen compact candidate preserves image proportions, coherent aligned groups and content-specific height. The final mixed-fixture study measured content stretching of 21.3%, 9.0% and 7.7% respectively; all had zero overlapping cards. Same-type score/area agreement was 29/36, 34/36 and 31/36. Compact therefore has a measurable fidelity tradeoff against balanced; content and width also affect area. The decision uses the full visual composition, not packing alone. Nearly equal scores intentionally converge to the same tier and arrangements. These are design-fixture observations, not retrieval metrics or universal packing guarantees.

The actual relationship scores/direct-anchor semantics remain unchanged. Four internal tiers control bounded dimensions, heading size, excerpt length and image allowance. Contain-fit images retain portrait/square/landscape composition. Whole-line excerpt clipping preserves full text in details. Standard remains chronological. DOM order and keyboard order stay aligned. Weighted layout freezes after deliberate composition; actual background inference/visit updates do not rearrange the reading surface. Initial scroll restores before measuring animation destinations. No decorative fillers, duplicated content or numerical importance badges were added.

## Reproducible evidence

The current review workspace contains `outputs/spatial-review/review.html`, with relative links to videos, screenshots, JSON and CSV. The page is an engineering review artifact; it is not published or part of the app.

- Authoritative frozen before sequence: `before-v3`, source snapshot `9bbb907b84ceca167222de5e4fd2a98a11511c3520ad3d20fda373117b866928`. Earlier before/scene recordings lacked corrected example image histograms and are exploratory only.
- Comparable after sequence: `after-final`, source snapshot `3d1a3f387b94799f5837a32ed05dd92cf909522f4372b2a3eaebd5c9b43c9b60`. Both themes include overview/close/interrupted/cross-cluster selections, panel changes, label approach/pass/retreat, rotation, capture with unchanged existing coordinates, all five Gallery dimensions, return and 820/390 px layouts. This recording precedes the small scroll-measurement correction; later mixed-content recordings and the browser suite exercise that correction.
- Full sequence geometry disposals changed from 1,942/1,622 (Night Sky/Ink) to zero/zero. The selection regression independently observes the same canvas and labels, zero disposal and zero empty WebGL frames in all three browser engines. Recording rAF intervals include screenshot/video overhead and are not isolated rendering benchmarks.
- Internal unused area in comparable default-gallery All/Text/Behavior views fell from approximately 6.0%/6.0%/9.7% to zero after gutter expansion. Largest pockets fell from 232,700/238,225/100,830 square pixels to zero. The metric explicitly excludes intentional gutters, subpixel slivers and terminal incomplete-row whitespace; it does not pretend all whitespace or card padding is wasted.
- `placement/2026-12-04T04-13-53-431Z`: 12 synthetic before/after videos, three distributions, both themes and four camera angles. Existing user gardens are not repositioned by this comparison.
- `candidates/2026-12-04T04-20-13-433Z`: final three-candidate comparison, mixed and nearly-equal fixtures, desktop/tablet/mobile screenshots. Fixtures are checksum-recorded and synthetic.
- `editorial/2026-12-04T04-21-22-938Z`: four videos for mixed and nearly-equal fixtures in both themes, all five dimensions at 1440/820/390 px, reading scroll, interrupted reciprocal transitions and return. Zero overlap/overflow assertions passed.
- Three-engine real MiniLM test: 40 embedding commits leave exact card rectangles, tiers and 700 px reading scroll unchanged. This is actual inference and preservation, not simulated completion callbacks.

Scripts: `prepare-spatial-baseline.mjs`, `capture-spatial-review.mjs`, `review-organic-placement.mjs`, `review-editorial-candidates.mjs`, `capture-editorial-review.mjs`, `summarize-design-review.mjs`. They write timestamped evidence under the current review workspace; review their output paths when running elsewhere. Source snapshots now include the design fixtures/tools explicitly.

## Verification and limits

105 deterministic tests and 39 app regressions passed (Chromium, Firefox, desktop WebKit). Production build passed. Separate model smoke and extension transport results are recorded in ACCEPTANCE. Desktop WebKit is not signed iOS Safari. Viewport recordings do not verify native touch, device memory, thermal/energy or sustained physical-device frame rate. Dense labels necessarily compete for space; in-place fading preserves anchors rather than guaranteeing every title is legible simultaneously. Large-collection performance remains part of the original goal.

Human relevance review stays deferred by user instruction. Apple compilation/signing and physical iPhone/older-device checks remain pending. These design refinements are implemented and reviewable; full product acceptance remains open.

## User acceptance — 2026-12-04

The user accepted the current appearance with "It looks fine, move on." This supersedes earlier pending-visual-review statements. Preserve the automatic compact Gallery, original luminous node rendering, exact-zero overview titles with proximity reveal, and version-3 whole-graph example composition. Their actual saved example already had that layout; legacy vectors and visit history explain differences from a freshly generated demo. No private export or history is included in benchmark fixtures. The subsequent work is durability, capture, inference responsiveness and cross-platform verification; no new presentation options or further layout experiment was promoted.
