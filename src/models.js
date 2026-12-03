let textModel, visualModel;
async function rasterImage(source) {
  // The browser can display SVG/GIF inputs that the model's image decoder cannot.
  // A local canvas gives the model a consistent PNG without an external request.
  const image = new Image();
  image.src = source;
  await image.decode();
  const scale = Math.min(
    1,
    768 / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}
export async function enrich(items, kind, onProgress, signal) {
  const { pipeline, env } = await import("@huggingface/transformers");
  env.allowLocalModels = false;
  // All inference happens in this browser. Only public model files are downloaded.
  const progress_callback = (p) => {
    if (p.status === "progress")
      onProgress(`Downloading ${kind} model · ${Math.round(p.progress || 0)}%`);
  };
  if (kind === "text" && !textModel)
    textModel = await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2",
      { dtype: "q8", device: "wasm", progress_callback },
    );
  if (kind === "visual" && !visualModel)
    visualModel = await pipeline(
      "image-feature-extraction",
      "Xenova/clip-vit-base-patch32",
      { dtype: "q8", device: "wasm", progress_callback },
    );
  const results = new Map();
  const targets = items.filter((i) =>
    kind === "text" ? !!(i.title || i.body) : !!i.image,
  );
  for (let n = 0; n < targets.length; n++) {
    if (signal?.aborted) throw new Error("Model processing stopped.");
    const item = targets[n];
    onProgress(
      `Reading ${kind === "text" ? "text" : "images"} · ${n + 1} of ${targets.length}`,
    );
    const output =
      kind === "text"
        ? await textModel(`${item.title}\n${item.body}`, {
            pooling: "mean",
            normalize: true,
          })
        : await visualModel(await rasterImage(item.image));
    results.set(item.id, Array.from(output.data));
  }
  return results;
}
