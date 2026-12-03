# Personal Garden

A quiet, local-first place for collected thoughts, images, and websites. Explore automatic relationships as a three-dimensional constellation or a responsive masonry gallery.

Capture effortlessly. Organize automatically. Explore freely.

[Open Personal Garden](https://quami719.github.io/personal-garden/) · [Source on GitHub](https://github.com/Quami719/personal-garden)

## Use it

The first visit opens a clearly labeled example collection of 40 items. Its notes, illustrations, and reading links are demonstration content. Open **Settings → Remove example collection** to make space for your own collection. Removing examples preserves anything you added.

- **Keep something** saves a note, website address, or local image. Titles and descriptions are optional. Images support PNG, JPEG, WebP, and GIF, up to 5 MB each.
- Drag to rotate, scroll to zoom, and right-drag or Shift-drag to pan. The hand control toggles left-drag panning. The circular control restores the overview.
- On touch screens, drag with one finger to rotate; use two fingers to pan and pinch to zoom. Pan mode changes one-finger dragging to panning.
- Select a point or cluster label to explore. Selecting a node smoothly makes it the rotation center while preserving viewing angle and zoom. Close its info panel, or click empty garden space, to keep exploring around that node; its highlight and label remain. With the panel already closed, double-click empty space to deselect the node and return to the garden center without changing zoom or viewing angle. A double-click that starts with the panel open only closes it. Dragging rotates or pans without dismissing details. Reset restores the full-garden overview. A selected item shows content, separate relationship scores, and the evidence behind each thread. You can dismiss a connection or connect two items manually.
- Switch to **Gallery** to browse the same collection, cluster, or selected item's neighborhood. Filter by relationship dimension, text search, or save dates. Return to **Garden** to restore the camera context.
- Choose **Night Sky** or **Ink**, or enable reduced motion in Settings. The device's reduced-motion preference is always respected.
- **Export garden** creates a JSON backup with content, embedded images, positions, visits, relationship corrections, preferences, and any computed embeddings. **Import garden** validates an export and asks before replacing the current garden.

## Run locally

Requires Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

Open the Local URL printed by Vite, normally `http://127.0.0.1:5173/`.

```sh
npm test
npm run build
npm run preview
```

The build uses relative asset paths so it works at a domain root or a GitHub Pages repository path. `.github/workflows/deploy.yml` tests, builds, and publishes the `main` branch through GitHub Actions. In repository Settings → Pages, choose GitHub Actions as the build source.

## How relationships work

The app requires no tags, folders, categories, or manual weights. `src/engine.js` retains four distinct scores for every computed relationship:

| Dimension  | Initial scoring                                                                                    | Optional model         |
| ---------- | -------------------------------------------------------------------------------------------------- | ---------------------- |
| Temporal   | Exponential decay with an 18-hour scale between save timestamps                                    | Not needed             |
| Textual    | Normalized overlap of meaningful words in titles and descriptions                                  | MiniLM text embeddings |
| Visual     | Cosine similarity of a locally sampled 64-bin image-color histogram                                | CLIP image embeddings  |
| Behavioral | Shared 30-minute revisit periods, counting each period once; five shared periods reach full weight | Not needed             |

A bounded combination controls edge prominence. Manual links have full prominence. Dismissed links stay hidden. The app only states observable evidence; it does not infer personal motives or psychological causes.

Clusters are connected components of sufficiently strong text, visual, or manual relationships. Otherwise isolated items can form a temporal cluster. Labels use recurring title words or a save period and are approximate. Thresholds differ between lightweight similarity and model embeddings. Existing positions persist. A new item is placed near its strongest relationship without rearranging the whole garden. Revisit frequency and connection strength influence prominence; the graph displays a limited number of strongest edges to keep it readable.

## Optional local AI

Settings offers separate **Download & run text model** and **Download & run visual model** controls. Nothing downloads automatically from Hugging Face. Model files are fetched on request; your content stays in the browser, where Transformers.js runs inference using WebAssembly.

- Text: `Xenova/all-MiniLM-L6-v2`, quantized, 384-dimensional mean-pooled normalized embeddings.
- Visual: `Xenova/clip-vit-base-patch32`, quantized, 512-dimensional image embeddings. Images are rasterized on a local canvas first to support the example SVG illustrations and normalize input formats.
- Computed vectors persist and are included in exports. Run the appropriate model again to include new items. Model processing is optional; download, decoding, or inference failures leave lightweight scoring available. Stop processing takes effect after the current download/item completes.

## Privacy and durability

All garden data lives in **IndexedDB in the browser profile and origin you are using**. There is no server database, account, analytics, passive browsing collection, or required paid AI service. External saved pages are opened only when you choose to visit them. Website capture stores the address and your own text; it does not scrape or archive a remote page.

The published application/source may be public, but your saved collection is never included in the deployed files or uploaded by the app. Optional model downloads contact Hugging Face/CDN providers for model files. The app itself cannot control browser/host-level logging or extensions.

Export backups regularly. Clearing browser/site data, private browsing, storage eviction, or changing devices/profiles/origins can make a local garden unavailable. The local preview and the published app have separate stores. Import transfers your collection between them. Exports are unencrypted and contain the saved content. Treat them as personal files.

The production build includes a PWA manifest and a service worker that caches the app shell. Optional model runtime files are cached only when requested. Offline availability depends on a successful first load and browser cache/storage support. Installing to a home screen and physical-device offline behavior have not been verified in this sprint.

## Prototype limits

- Designed for a small personal garden; imports and capture are limited to 1,000 items. Pairwise relationship scoring is quadratic and runs on the main thread. Large collections or image-heavy exports can be slow or reach device storage limits.
- No cross-device synchronization or multi-tab conflict resolution. Use one editing tab at a time.
- Local storage is not encryption and does not protect against someone with access to the browser profile.
- Link previews are text cards with source attribution, rather than fetched website screenshots. There is no extension or passive capture.
- Model thresholds, cluster labels, and the initial scoring formula are heuristics. There is no custom model training or advanced behavioral prediction.
- The 3D-to-gallery transition expands points toward card locations over approximately 580–645 ms. Returning uses a brief reveal and keeps the camera; a full geometric reversal is deferred.
- Responsive mobile layout was tested in a browser viewport. Physical iOS/Android gestures and home-screen installation need device testing.

See [ACCEPTANCE.md](./ACCEPTANCE.md) for verification evidence and remaining device checks.

## Source map

| File                   | Responsibility                                                                 |
| ---------------------- | ------------------------------------------------------------------------------ |
| `src/App.jsx`         | Capture, gallery, settings, item details, import/export, state orchestration   |
| `src/main.jsx` | React bootstrap; kept separate for reliable development hot reload |
| `src/Garden.jsx`       | Three.js scene, camera controls, picking, projections, progressive labels      |
| `src/engine.js`        | Relationship dimensions, clusters, stable placement, import validation         |
| `src/storage.js`       | IndexedDB transactions and local image sampling                                |
| `src/models.js`        | Optional local text and visual embedding pipelines                             |
| `src/examples.js`      | Clearly labeled example collection and original SVG illustrations              |
| `src/style.css`        | Night Sky / Ink themes, responsive layout, reduced-motion treatment            |
| `tests/engine.test.js` | Relationship, persistence-format, placement, correction, and validation checks |

Implementation references: [Three.js OrbitControls](https://threejs.org/docs/pages/OrbitControls.html), [Vite GitHub Pages deployment](https://vite.dev/guide/static-deploy.html), and [Transformers.js pipelines](https://huggingface.co/docs/transformers.js/main/en/api/pipelines).
