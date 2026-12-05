/goal

# Personal Garden — Spatial Continuity and Editorial Composition

## 1. Primary design objective

Elevate the existing Personal Garden application from a functional knowledge visualization tool into a polished, immersive environment for exploring personal memories, interests, and relationships.

The existing artistic direction is successful. Preserve its identity while addressing four specific areas of design refinement:

1. Seamless node selection and spatial continuity.
2. Spatially responsive typography.
3. Organic constellation formation.
4. Weighted editorial gallery composition.

These refinements must be approached as design problems first and engineering problems second.

Do not prioritize implementation convenience over the quality of the resulting experience.

The Garden should feel like a constellation that exists independently of the observer. The Gallery should feel like a beautifully composed editorial publication that assembles itself from the user's interests.

Neither should feel like a conventional software dashboard.

**Core design principles:**

- Capture effortlessly. Organize automatically. Explore freely.
- Significance has a physical presence.
- The garden exists. The user moves through it.
- Variation should feel intentional rather than arbitrary.
- Visual complexity should emerge from meaningful relationships.
- Transitions should preserve the user's sense of place.

Review the existing source code, README.md, ACCEPTANCE.md, and previous design requirements before implementing changes.

# Refinement 1 — Seamless Node Selection

## Design problem

Selecting an individual node currently introduces a disruptive visual transition. The garden momentarily disappears or appears to reconstruct itself before settling into the selected-node state.

This breaks immersion and undermines the perception that the constellation occupies a persistent three-dimensional space.

## Intended experience

Selecting a memory should feel like directing one's attention toward an object that already exists within the surrounding environment.

The constellation remains present. The observer's perspective changes naturally. The selected memory becomes the center of exploration without interrupting spatial continuity.

## Requirements

### Persistent environment

- Maintain uninterrupted rendering throughout node selection.
- Preserve existing node and cluster positions.
- Maintain continuous visibility of the surrounding constellation.
- Eliminate blank frames, sudden geometry disappearance, and unnecessary scene reconstruction.
- Do not mask rendering defects with loading animations, screen-wide fades, or decorative transitions.

### Camera continuity

Preserve the established camera behavior.

- Retain the current viewing angle and intended zoom level.
- Smoothly interpolate the camera and orbit target when selecting a node.
- Maintain the selected node as the center of subsequent exploration.
- Prevent competing camera animations and abrupt changes in perspective.
- Support interrupted transitions without introducing inconsistent camera states.

Do not redesign existing rotation mechanics, navigation sensitivity, zoom behavior, or perspective scaling.

### Information panel

The information panel must complement the Garden without disrupting it.

- Preserve the renderer, camera, and scene when opening or closing the panel.
- Prevent layout changes from producing visual interruptions.
- Handle canvas resizing and projection updates continuously.
- Maintain the existing information panel's design and functionality.

Apply these principles when selecting nodes, changing selections, selecting clusters, closing panels, deselecting items, and returning to the garden overview.

### Implementation investigation

Identify the actual cause of the visual interruption before making changes.

Investigate renderer lifecycle, React component remounting, selection-dependent geometry reconstruction, canvas resizing, camera updates, and temporary visibility changes.

These are investigative possibilities, not predetermined diagnoses.

Correct the underlying issue.

# Refinement 2 — Spatially Responsive Typography

## Design problem

Individual node titles and cluster labels currently appear and disappear too abruptly during navigation.

Their behavior feels disconnected from the physical space represented by the Garden.

## Intended experience

Typography should appear to inhabit the same three-dimensional environment as the nodes and clusters it describes.

Labels should communicate distance, proximity, and movement.

Imagine approaching an object in physical space. Its accompanying text gradually becomes larger and clearer. As the observer passes the object, the text naturally moves beyond their attention. As the observer moves farther away, the text recedes into the environment.

## Requirements

### Continuous perspective scaling

- Increase apparent label size as the camera approaches its spatial anchor.
- Decrease apparent label size as the camera moves away.
- Preserve the spatial relationship between labels and their associated nodes or clusters.
- Allow typography to respond naturally to changes in camera depth.
- Avoid fixed screen-space font sizes that undermine the perception of three-dimensionality.

The existing perspective-based enlargement of nodes is intentional. Typography should complement this behavior.

### Continuous visibility

Labels must emerge and recede naturally.

- Gradually increase opacity when approaching.
- Gradually decrease opacity when moving away.
- Fade labels as the observer passes their spatial positions.
- Prevent abrupt visibility changes at arbitrary distance thresholds.
- Use smooth transitional ranges wherever visibility thresholds are necessary.
- Prevent flickering caused by small movements around threshold boundaries.

Labels behind the camera must not be incorrectly projected into visible screen space.

### Spatial anchoring

- Labels must remain attached to their corresponding spatial positions.
- They must move naturally with the Garden as the observer rotates, pans, and zooms.
- Do not artificially pin labels to the screen.
- Do not replace spatial labels with conventional floating tooltips.
- Prevent detached or incorrectly positioned typography.

### Visual language

Preserve the existing restrained monochromatic typography.

Do not introduce:

- Background pills.
- Heavy outlines.
- Decorative text containers.
- Unnecessary icons.
- Prominent annotation backgrounds.
- Conventional dashboard-style labeling.

Individual titles and cluster labels should retain their existing hierarchy while adopting continuous spatial behavior.

### Theme behavior

**Night Sky**

Labels should gradually emerge from and recede into darkness.

**Ink**

Labels should gradually become more defined or recede into lighter opacity against the white environment.

Both themes should communicate the same spatial information through their respective visual languages.

Respect existing reduced-motion preferences.

# Refinement 3 — Organic Constellation Formation

## Design problem

Existing clusters can resemble deliberately constructed geometric cages or isolated islands.

Their shape, distribution, and internal density appear overly uniform, undermining the impression of a naturally accumulated collection of personal memories.

## Intended experience

The Garden should resemble a constellation that has developed organically over time.

Some interests may form dense regions. Others may appear elongated, dispersed, peripheral, or loosely connected.

The resulting environment should feel asymmetric, expansive, and genuinely three-dimensional.

## Requirements

### Meaningful spatial variation

Introduce natural variation in:

- Cluster shape.
- Cluster density.
- Cluster dimensions.
- Internal spacing.
- Three-dimensional depth.
- Relative cluster separation.
- Peripheral node placement.
- Transitional regions between interests.

Avoid consistently uniform cluster volumes, predictable spacing, rigid geometric patterns, and predetermined visual symmetry.

### Relationship-driven composition

The spatial arrangement should emerge primarily from the existing relationship data.

- Strongly related items may occupy closer positions.
- Dense groups of relationships may form concentrated regions.
- Weakly related items may remain peripheral.
- Items related to multiple interests may occupy transitional spaces.
- Isolated items should remain isolated where appropriate.
- Meaningful cross-cluster relationships should remain visible.

Do not fabricate relationships or invent behavioral history to improve visual appearance.

Do not rely exclusively on arbitrary random offsets to disguise an otherwise rigid placement algorithm.

Small deterministic variations are acceptable where necessary to prevent overlap or unwanted symmetry.

### Spatial permanence

Users should gradually develop familiarity with the locations of their memories.

- Preserve existing coordinates wherever practical.
- Integrate newly captured items into the existing environment.
- Avoid continuously rearranging established collections.
- Avoid unstable force simulations that cause the entire Garden to drift or reorganize.
- Require deliberate user authorization before substantially repositioning an established garden.

The Garden should grow naturally rather than continually reconstruct itself.

### Genuine three-dimensionality

Evaluate the resulting formations from multiple camera angles.

An arrangement that appears organic from one viewpoint but reveals uniform, flattened, or repetitive structures when rotated is insufficient.

The user must be able to navigate around, between, and through these formations.

### Preserve relationship visualization

Connection density and the existing visualization of selected-node relationships are intentional.

Do not reduce connection counts, simplify the network, or impose arbitrary relationship limits as a substitute for improved spatial placement.

Preserve existing relationship strength visualization and connection opacity behavior.

### Demonstration collections

Assess whether the existing demonstration collection contributes to overly distinct cluster formations.

Create additional clearly identified synthetic test collections where necessary, including:

- Unequally sized clusters.
- Sparse and dense regions.
- Overlapping interests.
- Meaningful cross-cluster relationships.
- Temporally associated but semantically unrelated items.
- Isolated memories.
- Gradually accumulated collections.

Do not design the spatial algorithm exclusively around the current 40-item demonstration garden.

# Refinement 4 — Weighted Editorial Gallery

## Design problem

The existing weighted gallery correctly varies card dimensions according to relationship weight, but its composition can appear disorganized.

Multi-column cards introduce awkward empty pockets. Text-heavy cards consume disproportionate vertical space. Cards of different significance sometimes occupy visually similar amounts of space, while neighboring cards align poorly.

The result is neither the intentional uniformity of a traditional gallery nor the deliberate composition of an editorial layout.

## Intended experience

The weighted Gallery should resemble a carefully composed magazine spread or architectural mood board that has assembled itself automatically.

It should communicate the relative significance of collected information while maintaining visual rhythm, balance, readability, and efficient use of space.

The objective is to achieve a deliberate middle ground between uniformity and irregularity.

**Not every item should look equal, but every item should look intentionally placed.**

## 4.1 Replace weighted masonry with an editorial mosaic

Preserve the existing Standard Gallery for conventional chronological browsing.

Refine the Weighted Gallery into a responsive editorial mosaic.

Unlike traditional masonry packing, the layout must consider card dimensions, content characteristics, relationship weight, and neighboring elements together.

Do not independently assign card widths and then accept whatever negative space results from placing them.

The composition itself is a first-class design requirement.

### Desired characteristics

- Consistent gutters.
- Meaningful variation in card dimensions.
- Deliberate placement of prominent items.
- Balanced concentrations of large and small cards.
- Complementary relationships between adjacent elements.
- Minimal unintended internal gaps.
- Strong alignment where appropriate.
- Natural asymmetry.
- Readable typography.
- Efficient use of available viewport space.

Avoid both a rigid uniform grid and a chaotic collection of independently sized rectangles.

## 4.2 Internal significance tiers

Maintain approximately four internal visual significance tiers.

| Tier | Intended presentation |
|---|---|
| Anchor | The most significant items, occupying substantial visual space. |
| Featured | Strongly related items with clearly noticeable prominence. |
| Standard | Moderately related items with balanced presentation. |
| Supporting | Less strongly related items presented compactly. |

These tiers are internal layout classifications.

Do not expose tier names, importance badges, rankings, or additional categorization controls to the user.

### Expressing significance

Relationship weight should influence multiple aspects of presentation:

- Card width.
- Card height.
- Total occupied area.
- Image prominence.
- Typography scale.
- Preview length.
- Internal spacing.

Do not rely exclusively on column width to represent significance.

Higher-weight items should generally receive greater visual emphasis than lower-weight items within comparable content and layout constraints.

Use bounded, predictable sizing behavior to prevent extreme scores from producing disproportionately disruptive cards.

Do not artificially assign extreme differences in prominence when the underlying relationship scores are nearly identical.

## 4.3 Content-aware composition

Recognize that images, text, and websites have different presentation requirements.

### Images

- Preserve natural aspect ratios wherever practical.
- Allow highly weighted images to occupy substantial visual space.
- Avoid aggressive cropping that removes meaningful content.
- Avoid distortion.
- Allow lower-weight images to receive more compact presentations.
- Keep source attribution available.

### Notes and thoughts

Use the existing editorial typography.

Higher-weight notes may receive:

- Larger headings.
- More generous spacing.
- Longer excerpts.
- Greater occupied area.

Lower-weight notes may receive:

- More compact headings.
- Shorter excerpts.
- Reduced internal padding.
- Less prominent secondary metadata.

All original content must remain accessible when the user selects an item.

Do not shrink typography below comfortable reading sizes merely to satisfy a geometric layout.

### Websites

Use available preview information efficiently.

Where website content is primarily textual, present it according to the same editorial hierarchy as notes rather than forcing it into an image-oriented card structure.

Avoid large empty preview regions when an image is unavailable.

### Secondary metadata

Review whether numerical relationship percentages, timestamps, item-type labels, and other secondary details need to appear on every card.

Keep meaningful relationship evidence available through item details.

Reduce repetitive metadata where appropriate to improve visual rhythm, particularly for compact cards.

Do not remove access to the underlying relationship explanations.

## 4.4 Compositional layout engine

Investigate a deterministic, composition-aware layout algorithm that evaluates several possible arrangements rather than relying solely on shortest-column placement.

Potential approaches include:

- Modular editorial grid compositions.
- Bounded multi-column card arrangements.
- Small-window lookahead packing.
- Content-aware layout scoring.
- Responsive combinations of anchor, featured, standard, and supporting cards.

Evaluate candidate arrangements using the following priorities:

| Constraint | Objective |
|---|---|
| Weight fidelity | Preserve meaningful differences in visual prominence. |
| Spatial efficiency | Avoid awkward empty pockets between adjacent cards. |
| Visual rhythm | Balance prominent and supporting elements. |
| Content fidelity | Preserve meaningful image proportions and readable text. |
| Alignment | Maintain coherent edges, gutters, and compositional structure. |
| Stability | Prevent unnecessary rearrangement during browsing. |
| Accessibility | Maintain logical navigation and readable content. |

Use these constraints collectively.

The layout must not optimize empty-space reduction so aggressively that it loses the intended differences in significance.

Likewise, it must not preserve nominal card sizes so rigidly that the result resembles the current poorly composed masonry arrangement.

Allow bounded adjustments within significance tiers when necessary to improve composition.

Do not silently alter the underlying relationship scores to make the layout easier to arrange.

### Layout ordering

Preserve a coherent reading and keyboard-navigation order.

If limited visual rearrangement is necessary to improve composition, prevent it from creating confusing relationships between visual order, keyboard focus, and screen-reader navigation.

Preserve meaningful chronological ordering in the Standard Gallery.

### Negative space

Distinguish deliberate editorial whitespace from accidental packing gaps.

Intentional spacing may establish visual hierarchy or separate meaningful groups of content.

Unintended empty pockets beneath short cards or beside oversized cards should be minimized.

Do not fill gaps using decorative placeholders, fabricated content, duplicated items, or excessive blank card padding.

## 4.5 Dimension-specific composition

The active relationship dimension must continue to determine the relative prominence of items.

| View | Basis of significance |
|---|---|
| All connections | Combined relationship strength. |
| Time | Temporal proximity to the relevant date or item. |
| Visual | Visual relationship strength. |
| Text | Thematic and linguistic relationship strength. |
| Behavior | Recurring behavioral associations and engagement. |

When exploring the neighborhood of a selected node, card prominence must reflect relationships to that node rather than unrelated global popularity.

When viewing the entire collection, preserve the existing appropriate aggregate scoring behavior.

The same collection should be capable of producing meaningfully different editorial compositions when the user switches between relationship dimensions.

A photograph that is highly significant visually may occupy substantial space in Visual mode while receiving a compact representation in Behavior mode.

This is a fundamental aspect of the application.

The Gallery is not simply displaying the same content through different filters. It is expressing different interpretations of the relationships within that content.

## 4.6 Responsive behavior

The editorial mosaic must remain visually coherent across desktop, tablet, and mobile environments.

### Desktop

Take advantage of available width to create multi-column editorial compositions with meaningful variation in card dimensions.

Avoid repetitive, predictable arrangements across the entire collection.

### Tablet

Adapt column counts and card combinations to available space without sacrificing readable typography or compositional intent.

### Mobile

Do not simply compress a desktop mosaic into an unusably narrow layout.

At smaller viewport widths:

- Preserve appropriate content readability.
- Use full-width prominent cards where useful.
- Introduce compact supporting arrangements only where sufficient space exists.
- Express significance through image dimensions, typography, excerpt length, and vertical presence when width variation is limited.
- Maintain comfortable touch targets.
- Prevent horizontal overflow.

The underlying significance should remain visible even when the available screen width requires a simpler composition.

## 4.7 Gallery motion and dimensional transitions

Preserve the existing transition between the three-dimensional Garden and the two-dimensional Gallery.

Selected nodes should converge toward the final positions of their editorial cards.

### Requirements

- Determine the final mosaic composition before completing the dimensional transition.
- Animate each relevant node toward its corresponding card.
- Expand nodes into their final card dimensions.
- Preserve continuity between the spatial origin and gallery destination.
- Prevent visible secondary repacking after the transition has completed.

When the user deliberately changes the active relationship dimension, allow cards to smoothly resize and reposition themselves into the new composition.

The motion should feel like the Gallery reorganizing its interpretation of the same collection.

Avoid excessive animation, cascading delays, or theatrical effects that interfere with browsing.

Respect reduced-motion preferences.

### Layout stability

Once the user begins reading or browsing:

- Keep card positions stable.
- Preserve scroll position wherever practical.
- Avoid continuous rearrangement caused by background embedding updates or visit-history changes.
- Recompute the composition when the user deliberately changes dimensions, selection, scope, presentation mode, or collection content.

The Gallery should feel alive without becoming restless.

# 5. Unified design language

The four refinements should reinforce a single visual philosophy.

| Representation | Expression of significance |
|---|---|
| Night Sky Garden | Luminosity, scale, and spatial presence. |
| Ink Garden | Node size, opacity, and spatial presence. |
| Relationships | Connection opacity. |
| Spatial typography | Proximity, depth, scale, and visibility. |
| Weighted Gallery | Occupied area, editorial hierarchy, and content prominence. |

The application should communicate related concepts through complementary visual representations.

Preserve the distinction between relationship strength, similarity, and personal significance.

Do not introduce unexplained popularity scores or imply that a heuristic relationship weight definitively measures an item's emotional importance to the user.

# 6. Protected existing behaviors

The following aspects of Personal Garden are intentional and must remain intact.

- Dramatic perspective-based node enlargement.
- Existing node weight representation.
- Existing camera navigation mechanics and sensitivity.
- Existing connection density.
- Existing selected-node relationship visualization.
- Independent temporal, textual, visual, and behavioral weighting.
- Night Sky and Ink themes.
- Existing restrained editorial typography.
- Local-first architecture.
- Standard chronological Gallery.
- Automatic persistence and processing behavior.
- Existing user garden compatibility.
- Reduced-motion support.

Do not introduce fixed screen-space limits on node size.

Do not reduce connection density as a substitute for improving composition.

Do not impose conventional graph-visualization or dashboard-design practices that conflict with the established artistic direction.

# 7. Design-led implementation process

Before implementation, capture a reproducible visual baseline of the existing application.

Develop multiple small candidate arrangements or prototypes where appropriate, particularly for the editorial mosaic.

Evaluate the alternatives against the intended artistic experience rather than immediately committing to the simplest implementation.

The chosen approach should demonstrate:

- Better spatial continuity.
- Natural typography behavior.
- More convincing organic formations.
- More intentional gallery composition.
- Preservation of meaningful visual weighting.
- Compatibility with existing functionality.

Avoid adding unnecessary dependencies or replacing working architectural components without justification.

# 8. Visual verification

Static screenshots alone are insufficient to validate these refinements.

Record comparable before-and-after interaction sequences.

## Garden verification

Demonstrate:

1. Selecting a node from the overview.
2. Selecting a node while zoomed into a cluster.
3. Moving between multiple selected nodes.
4. Opening and closing the information panel.
5. Approaching individual labels.
6. Passing labels and moving away from them.
7. Rotating around clusters from multiple perspectives.
8. Exploring meaningful cross-cluster connections.
9. Adding new content without disrupting established positions.
10. Returning to the complete garden overview.

## Gallery verification

Demonstrate:

1. Standard chronological browsing.
2. Weighted editorial composition.
3. Mixed image, note, and website content.
4. Collections containing short and long notes.
5. Collections containing portrait, landscape, and square images.
6. Collections with highly variable relationship weights.
7. Collections with nearly identical relationship weights.
8. Switching between all five relationship views.
9. Transitioning from Garden to Gallery.
10. Returning to the Garden.
11. Browsing while background processing occurs.
12. Responsive layout changes.

Perform visual verification in both Night Sky and Ink themes.

Test representative desktop, tablet, and mobile viewport sizes.

Evaluate multiple collection sizes and distributions rather than optimizing exclusively for the demonstration garden.

# 9. Automated regression testing

Extend the existing test suite to verify relevant behavior.

### Garden

- Scene and renderer continuity during selection.
- Preservation of existing node coordinates.
- Camera and orbit-target interpolation.
- Interrupted selection transitions.
- Continuous label scaling.
- Continuous label opacity.
- Correct visibility handling behind the camera.
- Deterministic organic placement.
- Preservation of existing node perspective scaling.
- Preservation of connection density and relationship data.

### Gallery

- Dimension-specific significance calculation.
- Consistent internal tier assignment.
- Correct node-specific relationship weighting.
- Deterministic layout generation.
- Absence of overlapping cards.
- Absence of horizontal overflow.
- Consistent gutters.
- Meaningful differences in visual prominence.
- Preservation of readable content.
- Layout stability during background updates.
- Correct handling of incomplete final rows or composition groups.
- Responsive behavior.
- Accessibility and keyboard navigation.
- Reduced-motion functionality.

Where practical, record layout measurements such as:

- Internal unused space.
- Largest unintended empty pocket.
- Card overlap count.
- Gutter consistency.
- Relationship-weight versus occupied-area agreement within comparable content types.
- Layout stability across equivalent renders.

Use these measurements to compare candidate gallery implementations.

Do not treat mathematical packing efficiency as the sole measure of design quality.

A technically valid layout can still look poorly composed.

# 10. Acceptance criteria

The refinement is complete when:

- Selecting a memory no longer interrupts the surrounding environment.
- Typography naturally grows, shrinks, emerges, and recedes according to spatial proximity.
- Labels fade naturally as the observer passes them.
- Clusters exhibit meaningful variation in shape, density, and depth.
- Existing intentional node enlargement remains intact.
- Existing connection visibility remains intact.
- The Weighted Gallery presents a coherent editorial mosaic.
- Larger and smaller cards feel deliberately composed.
- Awkward internal spacing is materially reduced.
- Relationship weight remains visibly meaningful.
- Switching dimensions produces appropriate changes in visual hierarchy.
- Different content types receive suitable presentations.
- Mobile layouts remain readable and visually coherent.
- Dimensional transitions preserve continuity.
- Existing collections and application functionality remain compatible.
- Automated regression tests pass.
- Before-and-after visual evidence demonstrates substantive improvement.

Update README.md and ACCEPTANCE.md with implementation decisions, verification evidence, remaining limitations, and any outstanding physical-device testing.

# 11. Scope discipline

This goal consists exclusively of four design refinements.

Do not introduce new social functionality, accounts, cloud services, model architectures, unrelated capture features, or additional settings unless strictly necessary to support the requested behavior.

Do not unnecessarily redesign the existing interface.

Do not sacrifice established artistic decisions for implementation simplicity.

# Definition of done

Personal Garden feels like a mature, deliberately designed environment rather than a collection of independently implemented features.

The three-dimensional Garden behaves like a persistent constellation through which the user travels.

Typography feels embedded within that space.

Clusters emerge organically from meaningful relationships.

The two-dimensional Gallery feels like a self-composing editorial publication, expressing significance through intentional variation rather than arbitrary sizing.

The relationship between these two environments feels natural, coherent, and continuous.

**The Garden exists. The user moves through it.**

**The Gallery assembles. The user explores it.**

**Significance has a physical presence.**