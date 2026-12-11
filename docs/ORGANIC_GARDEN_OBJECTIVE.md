/goal

# Lumari — Organic Garden, Adaptive Imagery and Geometry-Aware Focus

## 1. Primary design objective

Refine Lumari's Garden into a continuous, organically composed landscape of Sparks, combining weighted Voronoi-derived spatial allocation, complementary organic geometry, full-bleed imagery, chromatic edge refraction, and adaptive typography.

The Garden should resemble a deliberately composed visual publication whose individual elements fit together as parts of a larger composition.

It should not resemble a conventional card gallery, masonry feed, dashboard, or unrefined mathematical visualization.

Design quality is the primary objective. Engineering decisions must serve the intended visual experience.

**Images adapt to geometry, typography adapts to available space, and neither compromises the original content.**

Preserve the established Atlas, Night Sky and Ink themes, Ascendant Arc branding, relationship engine, local-first architecture, privacy controls, and existing functionality.

# 2. Organic weighted geometry

## 2.1 Mandatory visual direction

Implement the previously established Option B: Interlocking Organic Modules, supported by weighted Voronoi area allocation.

The intended result consists of complementary, predominantly rectilinear forms interrupted by carefully controlled curves, stepped boundaries, recesses, and extensions.

Individual Sparks should appear as though their shapes were designed in consideration of their neighbors.

The composition should feel artificially organic: deliberately designed, yet naturally interconnected.

### Required geometric vocabulary

Use a controlled combination of:

- Rectangular regions.

- Selectively rounded corners.

- Broad, smooth curves.

- Complementary concave and convex boundaries.

- Stepped extensions.

- Recessed corners.

- Interlocking horizontal and vertical forms.

- Occasional uninterrupted rectangular regions that provide visual balance.

Curves should primarily occur where neighboring boundaries accommodate one another.

Do not simply apply independent border radii to rectangular cards.

Do not make every Spark irregular. The contrast between ordinary rectangular regions and complementary organic forms is essential to the composition.

## 2.2 Explicitly prohibited interpretations

The following are not acceptable implementations of the requested design:

- Raw Voronoi polygons.

- Conventional cellular tessellations.

- Stained-glass-like angular fragmentation.

- Arbitrary diagonal polygonal boundaries.

- Uniformly rounded rectangular cards.

- Independently generated blob shapes.

- Puzzle-piece novelty shapes.

- Conventional masonry arrangements with decorative clipping.

- Bento grids presented as organic geometry.

- Repetitive modular templates.

- Randomly applied curvature.

- Decorative cutouts that create unusable empty space.

- Disconnected shapes that do not accommodate neighboring Sparks.

A technically valid Voronoi diagram is not sufficient.

The approved direction is a composition of complementary architectural forms with restrained organic curvature.

## 2.3 Weighted Voronoi allocation

Use weighted Voronoi partitioning, an appropriate weighted power-diagram implementation, or a weighted Voronoi treemap to establish initial spatial allocations.

The existing relationship engine determines the target area of each Spark.

The mathematical partition provides:

- Approximate weighted surface areas.

- Initial spatial relationships.

- Neighboring regions.

- Relative prominence.

- A non-overlapping partition of the available composition surface.

The raw output must subsequently undergo geometric refinement.

Do not render the initial polygonal partition directly as the final Gallery.

## 2.4 Complementary boundary construction

Implement a shared-boundary geometry system.

Adjacent Sparks must derive their boundaries from the same underlying geometric interface.

When one Spark extends into a neighboring region, the neighboring Spark must accommodate that extension through its complementary boundary.

For example:

- A convex curved extension must correspond to a complementary concave recess.

- A stepped extension must correspond to an appropriate neighboring step.

- A broad horizontal region may extend into an adjacent vertical composition where the neighboring region accommodates it.

Do not calculate each Spark's outer shape independently.

Represent neighboring interfaces as shared geometric definitions that can subsequently be offset to create consistent gutters.

The completed geometry must:

- Remain non-overlapping.

- Maintain intentional spacing.

- Preserve the overall composition boundary.

- Avoid unintended holes.

- Avoid self-intersecting paths.

- Avoid narrow, unusable fragments.

- Maintain approximate weighted-area fidelity.

Where geometric refinement would produce an impractical or aesthetically poor region, simplify the shared boundary rather than introducing arbitrary irregularity.

## 2.5 Compositional hierarchy

Relationship weight determines approximate occupied area, while content characteristics help determine the most appropriate shape.

| Property | Governing factor |

|---|---|

| Surface area | Existing relationship weight |

| Geometry | Content characteristics and neighboring regions |

| Orientation | Image aspect ratio and available space |

| Adjacency | Meaningful relationships between Sparks |

| Curvature | Complementary shared boundaries |

| Gutters | Consistent compositional spacing |

| Typography | Available usable interior area |

| Color | Original content |

More heavily weighted Sparks should generally possess greater visual presence.

Do not manipulate relationship scores to make geometric packing easier.

Weight fidelity should be assessed using the actual visible area of each final shape, not its rectangular bounding box.

## 2.6 Continuous scrollable composition

The Garden must support real collections of varying sizes, not merely a carefully curated handful of demonstration items.

Use bounded composition groups or another suitable strategy to support extended vertical scrolling without compromising the continuous visual identity.

Transitions between composition groups should feel intentional and visually coherent.

Avoid:

- Obvious repetitive page templates.

- Large accidental spaces between groups.

- Unnecessary fixed-height sections.

- Abrupt changes in visual density.

- Unusable final rows or leftover fragments.

Retain the existing traditional gallery option within Settings for users who prefer conventional browsing.

Do not introduce additional prominent layout controls into the Garden.

# 3. Image presentation — exactly two permitted rendering treatments

Image-based Sparks must occupy their complete inherited geometry.

Only the following two image presentation treatments are permitted:

1. Natural Fill.

2. Refracted Edges.

No third image presentation mode should be introduced.

## 3.1 Natural Fill

Natural Fill is the preferred treatment whenever an image can occupy its inherited shape without compromising meaningful visual content.

Requirements:

- Render the image across the entire visible Spark region.

- Clip the presentation to its actual inherited geometry.

- Preserve the original image's aspect ratio.

- Avoid stretching or distorting the primary image.

- Use appropriate image positioning.

- Preserve important photographic subjects.

- Permit reasonable cropping only where meaningful content is not lost.

- Avoid rectangular image containers inside irregular shapes.

The image should appear to inhabit the Spark itself.

There should be no visible distinction between an image card and the geometric region containing it.

## 3.2 Refracted Edges

When Natural Fill would require excessive cropping or would remove important visual information, use Refracted Edges.

The primary image remains proportionally intact, while otherwise uncovered portions of the inherited geometry are occupied by image-derived optical extensions.

The intended aesthetic resembles a subtle distorted lens effect, with colors and forms from the photograph refracting into peripheral spaces.

### Required appearance

- Full coverage of the inherited geometry.

- Image-derived peripheral color.

- Localized optical distortion.

- Smooth transitions between the primary image and refracted regions.

- Restrained chromatic variation.

- A recognizable, undistorted primary image.

- No visible rectangular container around the original image.

The effect should feel optical rather than decorative.

It should resemble light and color passing through the edge of a lens, not a generic blurred wallpaper background.

### Image-derived color

The refracted regions must originate from the actual image.

Do not apply predetermined rainbow gradients or arbitrary colors.

A monochromatic image should remain predominantly monochromatic.

A photograph containing warm coastal tones may produce subtle warm refractions. An image containing cool architectural tones may produce correspondingly cool refractions.

Color should emerge from the collected content itself.

### Refracted image construction

Investigate appropriate combinations of:

- Edge-pixel sampling.

- Mirrored or extended peripheral imagery.

- Localized image displacement.

- Restrained optical warping.

- Channel separation where visually appropriate.

- Controlled blending.

- Subtle localized blur.

These techniques should be combined only as necessary to achieve the intended lens-like appearance.

A uniformly blurred duplicate of the image is not, by itself, an acceptable implementation of Refracted Edges.

Preserve clear visual separation between the undistorted primary image and its peripheral optical treatment without introducing a hard rectangular boundary.

## 3.3 Automatic treatment selection

Automatically determine whether Natural Fill or Refracted Edges is more appropriate based on:

- Original image dimensions.

- Image aspect ratio.

- Inherited Spark geometry.

- Required crop percentage.

- Important subject positioning where practical.

- Available visible interior area.

The user should not be required to choose a treatment for every image.

Prefer Natural Fill when meaningful image content can be preserved.

Otherwise, use Refracted Edges to occupy the remaining geometry.

## 3.4 Prohibited image presentation behavior

Do not introduce:

- Letterboxing.

- Pillarboxing.

- Neutral-colored surrounding surfaces.

- Black or white padding around contained images.

- Conventional rectangular image previews.

- Empty regions around an image.

- Arbitrary background gradients.

- Destructive image stretching.

- Excessive image cropping.

- Decorative borders separating the image from its inherited shape.

If a lower-performance rendering treatment is necessary on mobile, simplify Refracted Edges while maintaining full geometric coverage.

Do not fall back to a third image presentation mode.

## 3.5 Original image protection

Natural Fill and Refracted Edges are non-destructive presentation treatments.

Never modify the stored image to produce the effect.

When a Spark is opened, the original available image must remain accessible in its intended aspect ratio without geometric clipping or peripheral distortion.

Presentation effects must not influence visual embeddings, image similarity scores, or the original stored content.

# 4. Garden appearance settings

Provide three simple presentation preferences within the existing Settings interface.

## On Focus — default and preferred

Image-based Sparks display their complete inherited imagery without persistent headers.

The header and relevant contextual information appear only when the user deliberately focuses the Spark.

This is the primary Lumari Garden experience and should receive the greatest attention during design and usability testing.

## Always Visible

Display headers persistently using geometry-aware placement.

The underlying image and geometry must remain unchanged.

Headers should feel integrated into the editorial composition rather than resemble conventional card headers.

## Image Only

Image-based Sparks remain visually uninterrupted by headers during ordinary browsing and focus.

Titles and contextual information remain available when opening Spark details and through accessibility mechanisms.

Text-centric Sparks, including poems, thoughts, and notes, must remain exempt from image-only behavior.

Their written content constitutes the Spark itself and must not be hidden.

Switching appearance preferences must not change:

- Spark geometry.

- Relationship weights.

- Occupied area.

- Neighboring boundaries.

- Image treatment.

- Garden composition.

- Scroll position.

# 5. Consistent behavior across devices

Implement the following interaction contract for On Focus.

| Interaction | Desktop | Mobile |

|---|---|---|

| Reveal header | Hover | First tap |

| Open Spark | Click | Second tap |

| Contextual actions | Right-click | Long press |

| Dismiss focus | Move cursor away | Tap elsewhere or scroll |

| Accessibility | Keyboard focus | Screen reader activation |

These behaviors are explicit requirements rather than suggestions.

## 5.1 Desktop interaction

### Hover

Moving the pointer over a Spark reveals its complete header and relevant contextual information.

The focused presentation remains associated with the Spark until the pointer moves away.

Use restrained opacity transitions to reveal and dismiss the information.

Do not resize or reposition the Spark.

### Click

A deliberate click opens the Spark immediately.

Do not require an additional click on desktop.

### Right-click

A right-click opens the existing contextual actions or an appropriately integrated contextual menu.

Do not open the Spark unintentionally while invoking contextual actions.

### Pointer exit

Moving the pointer away dismisses pointer-based focus.

When a floating header or contextual overlay is interactive, moving into that associated overlay should not prematurely dismiss it.

Preserve keyboard focus independently of pointer movement.

## 5.2 Mobile interaction

Implement a deliberate two-stage interaction.

### First tap

The first intentional tap on an unfocused Spark:

- Establishes focus.

- Reveals its complete header.

- Reveals appropriate contextual information.

- Applies a restrained visual indication of focus.

- Does not open its content.

### Second tap

A subsequent deliberate tap on the same focused Spark opens its content.

The first and second taps must not be restricted to a rapid double-tap interval.

The user should be able to focus a Spark, read its header, consider the content, and open it afterward.

### Tapping another Spark

Tapping a different Spark transfers focus directly to that Spark.

It must not open the newly focused Spark on its first tap.

### Long press

Long-pressing a Spark invokes contextual actions.

Long press must not unintentionally trigger the normal tap-to-focus or tap-to-open behavior.

Handle native browser gesture conflicts appropriately.

### Tapping elsewhere

Tapping outside the focused Spark and its associated contextual presentation dismisses focus.

### Scrolling

Beginning a deliberate scroll dismisses transient touch-based focus.

Scrolling must never accidentally trigger focus, open a Spark, or invoke contextual actions.

Distinguish genuine taps from:

- Vertical scrolling.

- Horizontal gestures.

- Touch movement.

- Long presses.

- Cancelled gestures.

- Multi-touch interactions.

Do not activate focus on the initial touch-down event.

Determine whether the interaction was a valid tap only after sufficient gesture discrimination.

Do not disable native scrolling to simplify Spark selection.

## 5.3 Hybrid devices

Determine the interaction behavior from the actual input method rather than assuming every wide viewport is a desktop and every narrow viewport is a mobile device.

Support:

- Touchscreen laptops.

- Tablets with trackpads.

- Tablets with mice.

- Devices that switch between touch and pointer input.

- Keyboard navigation.

A mouse interaction should follow desktop behavior. A touch interaction should follow mobile behavior.

Prevent synthesized pointer or click events from accidentally opening a Spark after its first touch-based focus.

## 5.4 Accessibility

### Desktop keyboard access

Keyboard focus must reveal the complete header and associated information.

Enter or the appropriate native activation command opens the Spark.

Escape dismisses transient presentation where appropriate.

Provide keyboard-accessible contextual actions.

Do not remove keyboard focus merely because a mouse pointer moves away.

### Mobile screen reader access

Every Spark must have an accessible name containing its complete title.

Screen reader users must be able to:

- Locate a Spark.

- Hear or inspect its complete title.

- Activate and open its content.

- Access contextual actions.

- Navigate the Garden in a meaningful order.

Do not require screen reader users to reproduce the sighted two-stage touch interaction.

Respect native assistive-technology activation conventions.

Do not make essential functionality dependent exclusively on hover, long press, visual overlays, or precise geometric hit testing.

# 6. Geometry-aware typography

Header placement must be derived from the actual visible geometry of the Spark.

A rectangular bounding box is not a sufficient representation of an irregular Spark's usable interior.

## 6.1 Safe interior calculation

Calculate practical interior regions within the inherited shape.

Account for:

- Actual curved boundaries.

- Concave recesses.

- Stepped extensions.

- Internal padding.

- Available width at different vertical positions.

- Local image contrast.

- Important photographic content.

- Viewport clipping.

- Text measurement.

- Minimum readable font sizes.

Evaluate multiple candidate placement regions rather than assuming that every header belongs in the lower-left corner.

The selected region should accommodate the complete header while preserving the image's visual integrity.

Cache safe-region results for stable geometry to avoid unnecessary recalculation.

## 6.2 Header layout priorities

Apply the following sequence:

1. Identify the best available interior placement.

2. Measure the complete header using the existing typography.

3. Allow natural multiline wrapping.

4. Adjust alignment and positioning.

5. Make bounded typography adjustments while maintaining comfortable readability.

6. Use an appropriate external focus presentation when the complete title cannot fit.

Do not prioritize fitting a title inside the Spark at any cost.

A complete title displayed externally is preferable to a clipped or unreadably small internal title.

## 6.3 Mandatory readability requirements

Headers must never:

- Cross an irregular Spark boundary.

- Be clipped by a shared geometric edge.

- Disappear beneath another Spark.

- Extend beyond the visible viewport without an accessible means of reading them.

- Become illegibly small.

- Be partially hidden by overlays or mobile safe areas.

Do not use ellipses as the default solution.

The complete title must remain readable.

Very long titles should wrap naturally. If necessary, use a bounded scrollable contextual presentation rather than discarding text.

## 6.4 Visual contrast

Use restrained local contrast adjustments where required to maintain legibility.

Appropriate techniques include subtle localized shading or a carefully controlled text backing.

The treatment must not obscure excessive portions of the image.

Avoid:

- Large opaque rectangular header boxes.

- Heavy shadows.

- Prominent background pills.

- Decorative borders.

- Conventional dashboard tooltips.

- Unnecessary icons.

Preserve Lumari's existing editorial typography and restrained monochromatic interface.

# 7. Adaptive focus presentation

Select the focus presentation according to actual usable interior space.

Do not determine the presentation solely from relationship weight, total Spark area, or its bounding-box dimensions.

A large but deeply concave Spark may have less usable text area than a smaller rectangular Spark.

## 7.1 Large Sparks — integrated header

When sufficient interior space exists:

- Reveal the complete title within the Spark.

- Use geometry-aware placement.

- Preserve comfortable margins.

- Maintain appropriate contrast.

- Permit natural multiline wrapping.

- Preserve the visibility of important image content.

The title should feel like part of the existing composition.

## 7.2 Medium Sparks — anchored floating header

When the inherited geometry cannot comfortably accommodate the complete title:

- Reveal an anchored floating header.

- Maintain a clear visual association with the focused Spark.

- Position it within the available viewport.

- Allow natural multiline wrapping.

- Avoid covering important interface controls.

- Preserve the Spark's geometry and position.

The overlay should use restrained styling consistent with Lumari.

It should not resemble a conventional notification or oversized tooltip.

## 7.3 Small Sparks — compact contextual information panel

When neither an integrated nor anchored presentation can provide reliable readability, use a compact contextual information panel.

On mobile, this may appear toward the bottom of the viewport.

The panel must:

- Display the complete header.

- Accommodate relevant contextual information.

- Respect mobile safe areas.

- Remain readable with accessibility text scaling.

- Avoid obstructing unnecessary portions of the Garden.

- Dismiss according to the established interaction rules.

- Permit opening the focused Spark through an accessible interaction.

Do not introduce a permanently visible information panel.

It should appear only while appropriate focus exists.

# 8. Focus is a presentation state, not a layout state

This requirement is non-negotiable.

Focusing a Spark must never:

- Resize the Spark.

- Change its inherited geometry.

- Change its image framing.

- Recalculate its relationship weight.

- Move neighboring Sparks.

- Recalculate the weighted Voronoi partition.

- Alter shared boundaries.

- Reflow the Garden.

- Change scroll position unexpectedly.

- Rebuild the composition.

Treat focus as an independent presentation layer associated with stable Spark geometry.

Use internal text layers, anchored overlays, and contextual information panels as appropriate.

The Garden should remain completely stationary while the user moves between focused Sparks.

# 9. Relationship-dependent geometry

Preserve the existing relationship dimensions:

- All connections.

- Temporal.

- Visual.

- Textual.

- Behavioral.

The active dimension determines the approximate prominence and occupied area of Sparks.

Maintain the distinction between global collection weighting and relationships to a selected Spark.

When viewing the neighborhood of a selected Spark, geometry must reflect the relevant relationship weights rather than unrelated global popularity.

Deliberately changing the relationship dimension may produce a new composition.

Shared boundaries may animate coherently between the old and new geometry where practical.

However:

- Background embedding updates must not continuously reconstruct the composition.

- Ordinary focus changes must not trigger reallocation.

- Reading and scrolling must not cause unexpected rearrangement.

- Existing browsing context should remain stable wherever practical.

# 10. Motion and dimensional continuity

Preserve the existing Atlas-to-Garden transition.

Sparks should transition from their projected Atlas positions into their final inherited Garden geometry.

Determine the final Garden composition before completing the transition.

Avoid:

- Temporary rectangular layouts that subsequently transform into irregular forms.

- Secondary visible repacking.

- Abrupt image treatment changes.

- Disappearing content.

- Unnecessary cascading animations.

Focus transitions should remain brief and restrained.

Typography may emerge through subtle opacity and positional interpolation, but the underlying composition must remain unchanged.

Respect the existing reduced-motion preference.

# 11. Responsive composition

The Garden must preserve its design identity across desktop, tablet, and mobile environments.

Do not simply shrink a desktop composition to fit a smaller viewport.

## Desktop

Use the available width to support meaningful interlocking forms and complementary editorial arrangements.

## Tablet

Adapt composition density and geometry to the available width while preserving readability.

## Mobile

Use simpler complementary forms where additional complexity would produce impractical geometry.

Preserve:

- Full-bleed imagery.

- Refracted Edges where necessary.

- Meaningful weighted-area variation.

- Comfortable touch interaction.

- Complete header readability.

- Consistent gutters.

- Stable scrolling.

- Accessible contextual presentations.

- Appropriate safe-area handling.

Mobile simplification must not become an excuse to substitute a conventional card grid for the approved organic Garden.

The same geometric design principles should remain recognizable across devices.

# 12. Performance requirements

Inspect the current implementation and existing performance evidence before making changes.

Preserve previous performance improvements.

Keep the new presentation computationally efficient:

- Cache stable geometry.

- Cache shared boundary definitions.

- Cache usable interior regions.

- Avoid geometry calculations during pointer movement.

- Avoid layout recalculation during focus.

- Reuse optimized image assets.

- Avoid redundant image decoding.

- Generate optical edge treatments only when necessary.

- Cache reusable refracted representations where appropriate.

- Limit rendering work to relevant visible content.

- Release unused rendering resources.

Provide a lightweight implementation of Refracted Edges for resource-constrained devices.

The lightweight treatment must still cover the entire inherited region.

Do not introduce letterboxing or neutral padding as a performance fallback.

Measure the impact of the new rendering treatment on desktop and mobile environments.

Avoid degrading Atlas performance, background model processing, battery behavior, or scrolling responsiveness.

# 13. Design-led validation

Before committing to the final implementation, produce several representative compositions following the approved Option B direction.

These prototypes must demonstrate complementary geometry rather than merely describe an algorithm.

Validate compositions containing:

- Large and small Sparks.

- Portrait photographs.

- Landscape photographs.

- Panoramic images.

- Square images.

- Monochromatic photographs.

- Colorful photographs.

- Illustrations.

- Websites.

- Short notes.

- Long poems.

- Exceptionally long titles.

- Nearly identical relationship weights.

- Strongly differentiated relationship weights.

Evaluate both Natural Fill and Refracted Edges within the same composition.

Inspect whether neighboring geometry genuinely appears complementary.

Reject prototypes that resemble:

- Raw mathematical tessellation.

- Conventional masonry.

- Decorative irregular card clipping.

- Randomly fragmented shapes.

- Repetitive templated layouts.

- Poorly planned packing.

Visual verification must evaluate actual rendered compositions, not just abstract geometric diagrams.

# 14. Automated regression testing

Extend the existing test suite without replacing established verification infrastructure.

## Geometry

Test:

- Deterministic geometry generation.

- Non-overlapping Spark regions.

- Shared-boundary consistency.

- Complementary concave and convex boundaries.

- Absence of invalid or self-intersecting paths.

- Absence of unintended internal gaps.

- Consistent gutter widths.

- Approximate weighted-area fidelity.

- Responsive composition.

- Stable geometry during focus.

- Stable geometry during background processing.

## Image presentation

Test:

- Natural Fill selection.

- Refracted Edges selection.

- Complete inherited-region coverage.

- Preservation of original image aspect ratio.

- Preservation of original image assets.

- Absence of neutral padding or letterboxing.

- Consistent clipping to actual inherited geometry.

- Appropriate handling of transparent source images.

- Lightweight refracted rendering on constrained devices.

- Independence of image presentation from embedding generation.

## Typography

Test:

- Geometry-aware interior calculations.

- Complete header rendering.

- Multiline wrapping.

- Minimum readable font sizes.

- Headers with unusually long words.

- Headers containing different languages and scripts.

- Irregular concave geometry.

- Anchored overlays.

- Small-Spark contextual panels.

- Viewport containment.

- Safe-area compliance.

- Accessibility text scaling.

- No clipped headers.

## Desktop interaction

Test:

- Hover reveals the header.

- Pointer exit dismisses pointer focus.

- Click opens the Spark immediately.

- Right-click opens contextual actions.

- Keyboard focus reveals information.

- Keyboard activation opens the Spark.

- Pointer movement does not incorrectly dismiss keyboard focus.

## Mobile interaction

Test:

- First tap reveals the header without opening content.

- Second tap on the focused Spark opens content.

- A delayed second tap still opens content.

- Tapping another Spark transfers focus without opening it.

- Long press invokes contextual actions.

- Tapping elsewhere dismisses focus.

- Scrolling dismisses transient focus.

- Scrolling never activates focus.

- Scrolling never opens content.

- Cancelled gestures never activate a Spark.

- Synthesized click events do not cause duplicate activation.

- Screen reader activation provides direct, accessible functionality.

## Presentation-state integrity

Verify that focusing a Spark does not change:

- Its geometry.

- Its occupied area.

- Its image treatment or framing.

- Neighboring positions.

- Relationship scores.

- The overall composition.

- Scroll position.

Compare geometry and layout state immediately before and after focus interactions.

# 15. Visual and performance evidence

Record representative before-and-after screenshots and interaction sequences.

At minimum, demonstrate:

1. Organic Garden composition without focused Sparks.

2. Natural Fill imagery.

3. Refracted Edges imagery.

4. Desktop hover revealing a complete header.

5. Desktop click opening a Spark.

6. Mobile first tap revealing information.

7. Mobile second tap opening content.

8. Mobile scrolling without accidental activation.

9. Large, medium, and small Spark focus presentations.

10. Very long headers.

11. Switching between appearance preferences.

12. Switching relationship dimensions.

13. Atlas-to-Garden transitions.

14. Both Night Sky and Ink themes.

Evaluate desktop, tablet, and mobile viewport sizes.

Perform physical-device checks where available.

Do not represent mobile browser emulation as physical iPhone or Android verification.

Update README.md and ACCEPTANCE.md with implemented behavior, architectural decisions, measured performance, visual evidence, known limitations, and outstanding device checks.

# 16. Protected functionality and scope

This refinement concerns the Garden's organic composition, image presentation, geometry-aware typography, and focus behavior.

Do not modify unrelated:

- Atlas node rendering.

- Perspective-based Spark enlargement.

- Camera sensitivity or navigation.

- Connection density.

- Relationship scoring.

- Model architecture.

- Privacy settings.

- Sharing permissions.

- Capture mechanisms.

- Persistence and recovery.

- Ascendant Arc branding.

- Existing approved visual symbols.

Preserve existing user collections and application preferences.

Do not introduce additional features or visual conventions that conflict with Lumari's established identity.

# Definition of done

The Garden presents a continuous landscape of complementary organic forms whose occupied areas communicate meaningful relationship weights.

The composition resembles Option B: Interlocking Organic Modules, not a raw Voronoi diagram or decorative masonry layout.

Every image fills its inherited geometry using exactly one of two treatments: Natural Fill or Refracted Edges.

Headers remain absent during ordinary browsing in On Focus mode, emerging naturally when the user deliberately focuses a Spark.

Desktop and mobile interactions follow the specified interaction contract.

Complete headers remain readable regardless of Spark size, geometry, language, or device.

Focus never disturbs the underlying composition.

The Garden feels immersive, coherent, expressive, and deliberately designed.

**Images adapt to geometry. Typography adapts to available space. Neither compromises the original content.**

**Significance has a physical presence.**

## Owner refinement during development — 8 December 2026

Refracted Edges must show image-derived color only, without reflected or duplicated imagery or recognizable source-image forms. Natural Fill is always preferable when meaningful content can be retained. Color-only refraction remains the fallback for excessive or subject-damaging cropping; it is not an additional rendering mode. This refinement supersedes the earlier suggestions to mirror or extend recognizable imagery.

Body-text refinement: when body text cannot fit its usable interior, end its excerpt with an ellipsis. Full stored body content stays available in Spark details. This does not authorize truncating headers; complete headers must still wrap or use the external focus presentation.

Focus and reading-shape refinement: focused image titles should occupy a corner or an edge selected from the usable space, obscuring little of the image. Avoid large central text blocks. Tall, narrow text regions that fragment normal words are unacceptable; establish a useful reading shape while retaining weighted area. This refines placement and initial composition, without allowing focus itself to alter geometry or image framing.

Mobile placement correction: headers must remain visually over their own gallery thumbnails/cards. Do not detach a title to free space at the top of the screen. Use an edge overlay, a bounded on-card reading strip, or a fallback anchored over that same visible Spark when its shape cannot support the complete title. The underlying Spark, image and scroll position remain unchanged.
