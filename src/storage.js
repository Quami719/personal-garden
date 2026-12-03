let connection;
function db() {
  if (!connection)
    connection = new Promise((resolve, reject) => {
      const request = indexedDB.open("personal-garden", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("garden");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        connection = null;
        reject(request.error);
      };
      request.onblocked = () => {
        connection = null;
        reject(new Error("Close other Garden tabs to finish opening storage."));
      };
    });
  return connection;
}
export async function readGarden() {
  const store = await db();
  return new Promise((resolve, reject) => {
    const r = store.transaction("garden").objectStore("garden").get("current");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export async function writeGarden(value) {
  const store = await db();
  return new Promise((resolve, reject) => {
    const tx = store.transaction("garden", "readwrite");
    tx.objectStore("garden").put(value, "current");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () =>
      reject(tx.error || new Error("Storage transaction was interrupted."));
  });
}
export function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.readAsDataURL(file);
  });
}
export async function imageColors(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, 32, 32);
  const pixels = ctx.getImageData(0, 0, 32, 32).data,
    bins = new Array(64).fill(0);
  for (let i = 0; i < pixels.length; i += 4)
    if (pixels[i + 3] > 128)
      bins[
        Math.min(3, pixels[i] >> 6) * 16 +
          Math.min(3, pixels[i + 1] >> 6) * 4 +
          Math.min(3, pixels[i + 2] >> 6)
      ]++;
  return bins;
}
