# Personal Garden / Personal Observatory
## Ascendant Arc + Chart — implementation design template

**Status:** Approved concept direction; vector reconstruction and implementation defaults proposed here. The product name is not changed by this template.

**Brand promise:** A constellation of you.

### 1. Symbol system

| Role | Symbol | Meaning |
|---|---|---|
| Application identity | Ascendant Arc | A four-point nova rising above a curved, tapered horizon. A personal universe emerging over time. |
| Capture action | Chart | A four-point nova centered within a segmented circular lens, combining Lens Star, Eyepiece and Marked Star. |
| Confirmed capture | Charted | The same nova inside a closed lens ring, a proposed restrained state change. |

The application mark and capture mark are distinct but share the same nova geometry. Do not use the app mark as the browser bookmark action, or replace the Chart lens with crosshair lines. No telescope tripod, extra stars or decorative orbit lines are needed. The app icon alone retains the approved warm, soft luminosity; toolbar and standalone brand glyphs remain flat.

### 2. Geometry and usage

- Master brand and toolbar glyphs use a 64 x 64 SVG viewBox, transparent background and scalable geometry. The luminous application icon has a separate 1024 px raster master.
- Ascendant Arc: centered nova, tapered upward-curving horizon, clear space between star and arc.
- Chart: centered nova, four circular arcs with cardinal gaps, no radial crosshair strokes. The small-size variant uses slightly wider gaps and a heavier stroke.
- At 16–20 px use the compact Chart variant. At 24 px and above use the standard master. Test against real browser chrome at 1x and 2x pixel density.
- Use the supplied `neutral.svg` variants for CSS-controlled color (inline SVG or mask); the explicit `dark.svg` and `light.svg` variants work as standalone image assets. Dark means on a dark surface, light means on a light surface.
- Use the opaque 1024 px square app icon for iOS icon source; do not bake a rounded mask into the image. Platform tooling may require additional generated sizes or asset catalog configuration.

### 3. Color and visual tone

| Token | Value | Use |
|---|---|---|
| Night background | `#101114` | App icon base / concept preview |
| Warm ivory | `#F1DFC4` | Brand and capture marks on dark surfaces |
| Ink | `#252321` | Marks on light surfaces |
| Paper | `#FAF9F6` | Light preview surface |

The warm ivory is a proposed branding accent derived from the approved mockup, not a mandate to recolor the existing Night Sky / Ink application. Retain the existing monochrome graph, typography, spacing and content-driven color. Use neutral currentColor where better suited to browser chrome. No permanent glow, pill or background is part of the toolbar glyph. The app icon is the deliberate exception: preserve the reference's subtle warm horizon glow, softly illuminated ivory nova, dark surface and restrained contrast. Do not amplify bloom, add rays, or apply this effect to toolbar glyphs.

### 4. Capture interaction

| State | Appearance | Accessible label / tooltip |
|---|---|---|
| Ready | Segmented ring + nova | Chart this page |
| Processing | Same mark, optional brief restrained opacity change | Charting… |
| Persisted | Closed ring + nova | Charted |
| Failed | Return to ready; show actionable text | Could not chart. Try again. |

On click, capture the current page with no mandatory form. Context menus can expose **Chart this image**, **Chart selected text**, and **Open your constellation**. A successful capture may use a 220 ms ring closure or a short opacity transition if the host UI supports it; disable motion when reduced motion is requested. Only show Charted after durable capture persistence or an acknowledged delivery; if merely queued, use **Chart queued** rather than claiming final garden persistence. Do not rely on color, motion or icon shape alone for status. Provide accessible names and announce status in a supported UI surface. Native browser toolbar buttons may support icon swaps but not animated transitions; use static states there.

The ready icon is not a five-point browser Favorites star. Keep the familiar native Favorites control separate. Browser chrome, placement, tooltip behavior, and Safari extension availability are platform-controlled; do not promise a specific placement beside Favorites.

### 5. Placement and typography

- App header / favicon / home screen: Ascendant Arc.
- Browser extension toolbar and capture action: Chart.
- Gallery, Search, Settings, Import and Export remain familiar labels.
- Preserve the app's existing editorial serif headings and restrained sans-serif controls. Avoid adding an astronomy-themed typeface or rewriting all labels.
- Product naming remains open. **Ascendant Arc is the symbol name**, not an approved application rename. The mockup's wordmark is illustrative.

### 6. Asset map

- `icons/ascendant-arc-*.svg`: brand glyph, three color variants.
- `icons/chart-*.svg`: capture glyph, compact glyph and proposed saved state, three color variants each.
- `icons/chart-{dark,light}-{16,20,24,32,48,128}.png`: ready toolbar assets.
- `icons/chart-saved-{dark,light}-{16,20,24,32,48,128}.png`: saved toolbar assets.
- `icons/app-icon-1024.png`: canonical opaque luminous app icon, derived directly from the approved close-up with only the surrounding preview frame removed. The 512, 192 and 180 px PNGs are resized from this master.
- `icons/app-icon.svg`: self-contained raster-backed SVG of the canonical artwork; `icons/app-icon-editable.svg`: editable vector approximation, not the canonical production icon.
- `app-icon-approved-reference.jpeg`: unmodified user-approved close-up, including the illustrative rounded frame.
- `design-tokens.json`: editable geometry, colors and motion defaults.
- `preview.html`: offline light/dark reference and actual CSS-pixel size samples.
- `approved-concept.png`: original visual reference, not a production icon asset.

### 7. Codex implementation brief

```text
/goal
Implement the approved Ascendant Arc application identity and Chart capture symbol using the supplied design kit. Preserve all existing Personal Garden behavior, typography, themes, privacy, and navigation. Replace the sprout only in capture-related locations and use Ascendant Arc for application identity. Do not rename the application without explicit approval. Use the provided SVG and PNG assets rather than substituting stock icons or redrawing the marks. Adapt toolbar assets to the supported platform and theme, using the compact glyph at 16–20 px. Implement accessible ready, queued, saved and failed capture states; never indicate final success before durable persistence. Keep routine feedback monochromatic and quiet. Verify both themes, reduced motion, browser toolbar legibility, existing capture flow and app icon previews. Document unsupported platform behavior and physical-device checks. For the app icon specifically, use the supplied luminous PNG master and derivatives; preserve its reference glow exactly rather than flattening or intensifying it. Use the system mask, not a baked rounded border. Do not add unrelated scope or new visual effects.
```

### 8. Acceptance checklist

- Brand icon and capture icon remain visually distinct at all intended sizes.
- Chart remains distinguishable beside native Favorites and extension icons.
- No clipped arcs, lost gaps or illegible stars at 16 and 20 px on light and dark surfaces.
- Ready, queued, saved and failed states have truthful accessible labels.
- The iOS icon is square, opaque and legible under a system-applied mask; its soft warm luminosity matches the approved close-up.
- Existing graph and gallery aesthetics are unchanged; reduced-motion preferences are honored.
- Physical Safari/iOS and desktop toolbar validation is recorded separately from static previews.

**Revision:** Luminous app icon only. All Chart and Charted glyphs and standalone brand marks are unchanged.

**Verification status:** vector and raster assets generated from the approved concept; browser extension integration and physical iOS icon/toolbar testing are not performed by this template. The exact geometry, palette and closed-ring confirmation state are proposed implementation choices.
