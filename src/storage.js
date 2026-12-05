import {hasLegacyNativeHost,blockedLegacyNativeStorage} from './legacy/native-host-v1.js';
import { createCollectionStorage } from './preservation.js';
import {createNativeStorage} from './native-storage.js';
export const nativeStorage = !!globalThis.window?.webkit?.messageHandlers?.lumariStorage;
const legacyHost=!nativeStorage&&hasLegacyNativeHost(globalThis.window);
const storage = legacyHost?blockedLegacyNativeStorage():nativeStorage?createNativeStorage(window.webkit.messageHandlers.lumariStorage):createCollectionStorage();
export const readCollection = () => storage.read();
export const writeCollection = (value, options) => storage.write(value, options);
export const listRecovery = () => storage.list();
export const restoreRecovery = (id, options) => storage.restore(id, options);
export const storageSettings = (key, value) => storage.setting(key, value);
export const chartReceipt = (id) => storage.receipt(id);
export async function storageDetails() {
  if(legacyHost)return storage.read();
  if(nativeStorage)return {native:true,persistent:true,recovery:await storage.list()};
  const estimate = await navigator.storage?.estimate?.();
  const persistent = await navigator.storage?.persisted?.();
  return { ...estimate, persistent: persistent ?? null, recovery: await storage.list() };
}
export async function requestPersistentStorage() {
  if(nativeStorage)return true;
  return navigator.storage?.persist ? navigator.storage.persist() : null;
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
