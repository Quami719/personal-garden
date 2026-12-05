import { imagePlan } from "./image-policy.js";
self.onmessage = async ({ data }) => {
  let bitmap;
  try {
    bitmap = await createImageBitmap(data.file, {
      imageOrientation: "from-image",
    });
    const plan = imagePlan(bitmap.width, bitmap.height, data.memory);
    async function encode(size, quality) {
      const canvas = new OffscreenCanvas(size.width, size.height);
      canvas.getContext("2d").drawImage(bitmap, 0, 0, size.width, size.height);
      return canvas.convertToBlob({ type: "image/webp", quality });
    }
    let display = await encode(plan.display, 0.86);
    if (display.size > 2 * 1024 * 1024)
      display = await encode(plan.display, 0.74);
    self.postMessage({
      display,
      thumbnail: await encode(plan.thumbnail, 0.78),
      width: plan.display.width,
      height: plan.display.height,
    });
  } catch (e) {
    self.postMessage({ error: e.message });
  } finally {
    bitmap?.close();
  }
};
