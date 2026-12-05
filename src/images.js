import { readImage, imageColors } from "./storage.js";
import {
  MAX_IMAGE_BYTES,
  imagePlan,
  inspectImage,
  storageRoom,
} from "./image-policy.js";
async function fallback(file, memory) {
  const url = URL.createObjectURL(file),
    image = new Image();
  try {
    image.src = url;
    await image.decode();
    const plan = imagePlan(image.naturalWidth, image.naturalHeight, memory);
    async function encode(size, quality) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      const c = document.createElement("canvas");
      c.width = size.width;
      c.height = size.height;
      c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
      const blob = await new Promise((resolve) =>
        c.toBlob(resolve, "image/webp", quality),
      );
      c.width = c.height = 1;
      if (!blob) throw new Error("This browser could not optimize the image.");
      return blob;
    }
    let display = await encode(plan.display, 0.86);
    if (display.size > 2 * 1024 * 1024)
      display = await encode(plan.display, 0.74);
    return {
      display,
      thumbnail: await encode(plan.thumbnail, 0.78),
      width: plan.display.width,
      height: plan.display.height,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function optimizeImage(
  file,
  { keepOriginal = false, signal, onProgress = () => {} } = {},
) {
  if (file.size > MAX_IMAGE_BYTES)
    throw new Error(
      "This file exceeds the 128 MB processing safeguard. Choose a smaller original.",
    );
  const header = inspectImage(
    new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer()),
  );
  const memory = navigator.deviceMemory || 4;
  imagePlan(header.width, header.height, memory);
  const check = () => {
    if (signal?.aborted)
      throw new DOMException("Image processing cancelled.", "AbortError");
  };
  check();
  onProgress("Optimizing on this device…");
  let result;
  if (
    typeof Worker !== "undefined" &&
    typeof OffscreenCanvas !== "undefined" &&
    typeof createImageBitmap === "function"
  ) {
    result = await new Promise((resolve, reject) => {
      const w = new Worker(new URL("./image-worker.js", import.meta.url), {
        type: "module",
      });
      const stop = () => {
        w.terminate();
        reject(new DOMException("Image processing cancelled.", "AbortError"));
      };
      const done = (fn, value) => {
        signal?.removeEventListener("abort", stop);
        w.terminate();
        fn(value);
      };
      signal?.addEventListener("abort", stop, { once: true });
      w.onmessage = ({ data }) =>
        data.error ? done(reject, new Error(data.error)) : done(resolve, data);
      w.onerror = () =>
        done(
          reject,
          new Error("Image optimization could not finish on this device."),
        );
      w.postMessage({ file, memory });
    });
  } else result = await fallback(file, memory);
  check();
  // Animation is the display asset; never silently flatten a GIF/APNG/animated WebP.
  const display = header.animated ? file : result.display;
  const original = keepOriginal && !header.animated ? file : null;
  await storageRoom(
    (display.size + result.thumbnail.size + (original?.size || 0)) * 1.4,
  );
  const [image, thumbnail, originalImage] = await Promise.all([
    readImage(display),
    readImage(result.thumbnail),
    original ? readImage(original) : "",
  ]);
  check();
  return {
    image,
    thumbnail,
    originalImage,
    animated: header.animated,
    imageWidth: result.width,
    imageHeight: result.height,
    colors: await imageColors(thumbnail),
    imageBytes: display.size + result.thumbnail.size + (original?.size || 0),
    originalBytes: file.size,
  };
}
