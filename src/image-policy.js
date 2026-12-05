// Resource limits protect decoding memory, rather than penalizing camera file sizes.
export const MAX_IMAGE_BYTES = 128 * 1024 * 1024;
export function imagePlan(width, height, memory = 4) {
  const limit = memory <= 2 ? 40e6 : 80e6;
  if (
    !width ||
    !height ||
    width * height > limit ||
    Math.max(width, height) > 32768
  )
    throw new Error(
      `This image exceeds this device's safe decoding capacity (${limit / 1e6} megapixels).`,
    );
  const fit = (thread) => {
    const s = Math.min(1, thread / Math.max(width, height));
    return {
      width: Math.max(1, Math.round(width * s)),
      height: Math.max(1, Math.round(height * s)),
    };
  };
  return { display: fit(memory <= 2 ? 1920 : 2560), thumbnail: fit(640) };
}
export function inspectImage(bytes) {
  if (bytes.length < 32)
    throw new Error("This image is incomplete or unsupported.");
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ascii = (a, b) => String.fromCharCode(...bytes.slice(a, b));
  if (ascii(0, 3) === "GIF")
    return {
      width: v.getUint16(6, true),
      height: v.getUint16(8, true),
      animated: true,
    };
  if (v.getUint32(0) === 0x89504e47)
    return {
      width: v.getUint32(16),
      height: v.getUint32(20),
      animated: new TextDecoder("latin1").decode(bytes).includes("acTL"),
    };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") {
    if (ascii(12, 16) === "VP8X")
      return {
        width: 1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16),
        height: 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16),
        animated: !!(bytes[20] & 2),
      };
    if (ascii(12, 16) === "VP8 ")
      return {
        width: v.getUint16(26, true) & 16383,
        height: v.getUint16(28, true) & 16383,
        animated: false,
      };
    if (ascii(12, 16) === "VP8L") {
      const n = v.getUint32(21, true);
      return {
        width: 1 + (n & 16383),
        height: 1 + ((n >>> 14) & 16383),
        animated: false,
      };
    }
  }
  if (v.getUint16(0) === 0xffd8) {
    let n = 2;
    while (n + 8 < bytes.length) {
      if (bytes[n] !== 255) break;
      const m = bytes[n + 1];
      if (m === 0xd9 || m === 0xda) break;
      const size = v.getUint16(n + 2);
      if (
        [
          0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd,
          0xce, 0xcf,
        ].includes(m)
      )
        return {
          height: v.getUint16(n + 5),
          width: v.getUint16(n + 7),
          animated: false,
        };
      if (size < 2) break;
      n += 2 + size;
    }
  }
  throw new Error(
    "This image format or header could not be read. Choose a PNG, JPEG, WebP, or GIF.",
  );
}
export async function storageRoom(
  bytes,
  storage = globalThis.navigator?.storage,
) {
  const estimate = await storage?.estimate?.().catch(() => null);
  if (estimate?.quota && bytes > (estimate.quota - (estimate.usage || 0)) * 0.8)
    throw new Error(
      "There is not enough browser storage for this image. Free space or turn off Keep original image.",
    );
}
