(() => {
  // <define:GARDEN_URLS>
  var define_GARDEN_URLS_default = ["https://quami719.github.io/personal-garden/"];

  // shared/capture-protocol.js
  var PLANT_VERSION = 1;
  var MAX_CAPTURE_BYTES = 128 * 1024 * 1024;
  var CHUNK_BYTES = 64 * 1024;
  var text = (value, max) => typeof value === "string" ? value.slice(0, max) : "";
  var http = (value) => {
    try {
      const u = new URL(value);
      return ["http:", "https:"].includes(u.protocol) ? u.href : "";
    } catch {
      return "";
    }
  };
  function validateCapture(input, { allowUnresolvedImage = false } = {}) {
    if (!input || input.version !== PLANT_VERSION || !["website", "text", "image"].includes(input.kind) || typeof input.id !== "string" || !/^[a-zA-Z0-9-]{16,100}$/.test(input.id)) throw new Error("Unsupported Plant capture.");
    const url = http(input.url);
    if (!url || url.length > 4e3) throw new Error("This page cannot be planted. Open an HTTP or HTTPS page.");
    if (!Number.isFinite(input.created) || Math.abs(input.created) > 864e13) throw new Error("Invalid capture timestamp.");
    const capture = { version: 1, id: input.id, kind: input.kind, url, title: text(input.title, 300), description: text(input.description, 2e4), selection: text(input.selection, 2e4), created: input.created, imageSourceURL: http(input.imageSourceURL) };
    if (input.kind === "text" && !capture.selection.trim()) throw new Error("Select some text before planting it.");
    if (input.kind === "image") {
      const asset = input.asset;
      if (!asset && allowUnresolvedImage && capture.imageSourceURL) return capture;
      if (!asset || !Number.isSafeInteger(asset.bytes) || asset.bytes < 1 || asset.bytes > MAX_CAPTURE_BYTES || !/^image\/(png|jpeg|webp|gif)$/.test(asset.mime) || !/^[a-f0-9]{64}$/.test(asset.checksum)) throw new Error("Invalid or unsupported Plant image.");
      capture.asset = { bytes: asset.bytes, mime: asset.mime, checksum: asset.checksum };
    }
    return capture;
  }
  function validReceipt(receipt, id) {
    return receipt?.version === 1 && receipt.kind === "preserved" && receipt.captureId === id && typeof receipt.itemId === "string" && receipt.itemId.length > 0 && receipt.itemId.length <= 100;
  }
  function allowedGardenURL(value, allowed2) {
    try {
      const target = new URL(value);
      return allowed2.some((base) => {
        const app = new URL(base);
        return target.origin === app.origin && target.pathname === app.pathname;
      });
    } catch {
      return false;
    }
  }

  // extension/src/queue.js
  var request = (r) => new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  var done = (tx) => new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error || new Error("Capture queue write interrupted."));
    tx.onerror = () => {
    };
  });
  function createCaptureQueue({ factory = globalThis.indexedDB, name = "plant-capture-queue" } = {}) {
    let connection;
    const open = () => connection ??= new Promise((resolve, reject) => {
      const r = factory.open(name, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("pending");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => {
        connection = null;
        reject(r.error);
      };
    });
    async function list() {
      const db = await open(), tx = db.transaction("pending"), completion = done(tx), rows = await request(tx.objectStore("pending").getAll());
      await completion;
      return rows.sort((a, b) => a.capture.created - b.capture.created || a.capture.id.localeCompare(b.capture.id));
    }
    async function enqueue(input, blob) {
      const capture = validateCapture(input, { allowUnresolvedImage: true });
      if (capture.asset && !blob) throw new Error("Image queue bytes are missing.");
      if (blob && (blob.size > MAX_CAPTURE_BYTES || blob.size !== capture.asset?.bytes)) throw new Error("Image queue data does not match its metadata.");
      const db = await open(), tx = db.transaction("pending", "readwrite"), completion = done(tx), store = tx.objectStore("pending");
      try {
        const [existing, count] = await Promise.all([request(store.get(capture.id)), request(store.count())]);
        if (existing) {
          if (JSON.stringify(existing.capture) !== JSON.stringify(capture)) throw new Error("Capture identifier reused for different content.");
        } else {
          if (count >= 200) throw new Error("Plant queue is full. Open the garden to deliver pending captures.");
          store.add({ capture, blob: blob || null, attempts: 0, error: "", nextAttempt: 0 }, capture.id);
        }
        await completion;
        return capture;
      } catch (e) {
        try {
          tx.abort();
        } catch {
        }
        await completion.catch(() => {
        });
        throw e;
      }
    }
    async function update(id, transform) {
      const db = await open(), tx = db.transaction("pending", "readwrite"), completion = done(tx), store = tx.objectStore("pending");
      try {
        const row = await request(store.get(id));
        if (row) {
          const next = transform(row);
          if (next) store.put(next, id);
          else store.delete(id);
        }
        await completion;
      } catch (e) {
        try {
          tx.abort();
        } catch {
        }
        await completion.catch(() => {
        });
        throw e;
      }
    }
    async function attach(id, asset, blob) {
      await update(id, (row) => {
        const capture = validateCapture({ ...row.capture, asset });
        if (blob.size !== asset.bytes) throw new Error("Image queue length mismatch.");
        return { ...row, capture, blob, error: "", nextAttempt: 0 };
      });
    }
    async function fail(id, error, { retry: retry2 = true } = {}) {
      await update(id, (row) => ({ ...row, attempts: row.attempts + 1, error: String(error).slice(0, 500), nextAttempt: retry2 ? Date.now() + Math.min(36e5, 3e4 * 2 ** Math.min(7, row.attempts)) : null }));
    }
    async function retry(id) {
      await update(id, (row) => ({ ...row, error: "", nextAttempt: 0 }));
    }
    async function acknowledge(id, receipt) {
      if (!validReceipt(receipt, id)) throw new Error("Garden persistence acknowledgement is invalid. Capture remains queued.");
      await update(id, () => null);
    }
    return { list, enqueue, attach, fail, retry, acknowledge, close: async () => {
      (await connection)?.close();
      connection = null;
    } };
  }

  // extension/src/retry.js
  var RETRY_ALARM = "plant-retry";
  function nextRetryAt(rows, now = Date.now()) {
    const deadlines = rows.filter((row) => Number.isFinite(row.nextAttempt) && row.nextAttempt !== null).map((row) => row.nextAttempt);
    return deadlines.length ? Math.max(now + 6e4, Math.min(...deadlines)) : null;
  }
  async function scheduleRetry(queue2, alarms, now = Date.now()) {
    if (!alarms?.create || !alarms?.clear) return null;
    const when = nextRetryAt(await queue2.list(), now);
    if (when === null) await alarms.clear(RETRY_ALARM);
    else await alarms.create(RETRY_ALARM, { when });
    return when;
  }

  // extension/src/background.js
  var api = globalThis.browser || globalThis.chrome;
  var allowed = define_GARDEN_URLS_default;
  var queue = createCaptureQueue();
  var draining = false;
  var drainAgain = false;
  var readyAgain = false;
  var captureTabs = /* @__PURE__ */ new Map();
  var noticeVersions = /* @__PURE__ */ new Map();
  var hash = async (bytes) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((n) => n.toString(16).padStart(2, "0")).join("");
  async function notice(tab, text2, state = "chart") {
    const version = (noticeVersions.get(tab.id) || 0) + 1;
    noticeVersions.set(tab.id, version);
    let dark = false;
    try {
      const result = await api.scripting.executeScript({ target: { tabId: tab.id }, func: () => matchMedia("(prefers-color-scheme: dark)").matches });
      dark = !!result[0]?.result;
    } catch {
    }
    const theme = dark ? "dark" : "light";
    await api.action.setIcon({ tabId: tab.id, path: { 16: `${state}-${theme}-16.png`, 32: `${state}-${theme}-32.png` } }).catch(() => {
    });
    await api.action.setTitle({ tabId: tab.id, title: text2 }).catch(() => {
    });
    setTimeout(() => {
      if (noticeVersions.get(tab.id) !== version) return;
      noticeVersions.delete(tab.id);
      void api.action.setTitle({ tabId: tab.id, title: "Chart this page" }).catch(() => {
      });
      void api.action.setIcon({ tabId: tab.id, path: { 16: `chart-${theme}-16.png`, 32: `chart-${theme}-32.png` } }).catch(() => {
      });
    }, 4e3);
    await api.scripting.executeScript({ target: { tabId: tab.id }, func: (message) => {
      document.getElementById("__personal_garden_chart_status__")?.remove();
      const el = document.createElement("div");
      el.id = "__personal_garden_chart_status__";
      el.textContent = message;
      el.setAttribute("role", "status");
      const dark2 = matchMedia("(prefers-color-scheme: dark)").matches, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      Object.assign(el.style, { position: "fixed", bottom: "24px", right: "24px", zIndex: "2147483647", font: "14px Georgia, serif", color: dark2 ? "#eee" : "#222", textShadow: dark2 ? "0 0 4px #111" : "0 0 4px white", opacity: "0", transition: reduced ? "none" : "opacity .3s", pointerEvents: "none" });
      document.documentElement.append(el);
      requestAnimationFrame(() => el.style.opacity = "1");
      setTimeout(() => {
        el.style.opacity = "0";
        setTimeout(() => el.remove(), 400);
      }, 2600);
    }, args: [text2] }).catch(() => {
    });
  }
  async function charted(row) {
    const tab = captureTabs.get(row.capture.id);
    captureTabs.delete(row.capture.id);
    if (!tab) return;
    try {
      const current = await api.tabs.get(tab.id);
      if (current.url === tab.url) await notice(current, "Charted.", "chart-saved");
    } catch {
    }
  }
  async function imageBlob(url) {
    if (!/^https?:|^data:image\/(png|jpeg|webp|gif);base64,/i.test(url)) throw new Error("This image cannot be accessed. Chart supports PNG, JPEG, WebP and GIF.");
    const response = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) {
      const error = new Error("The image is inaccessible (" + response.status + ").");
      error.retryable = response.status >= 500 || [408, 425, 429].includes(response.status);
      throw error;
    }
    const reader = response.body.getReader(), chunks = [];
    let size = 0;
    try {
      while (true) {
        const { done: done2, value } = await reader.read();
        if (done2) break;
        size += value.byteLength;
        if (size > MAX_CAPTURE_BYTES) {
          const error = new Error("This image exceeds the 128 MB processing safeguard.");
          error.retryable = false;
          throw error;
        }
        chunks.push(value);
      }
    } finally {
      await reader.cancel();
    }
    const mime = response.headers.get("content-type")?.split(";")[0].toLowerCase(), blob = new Blob(chunks, { type: mime });
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(mime)) {
      const error = new Error("This image format is not supported. It remains queued for review.");
      error.retryable = false;
      throw error;
    }
    return { blob, asset: { bytes: blob.size, mime, checksum: await hash(await blob.arrayBuffer()) } };
  }
  async function captureTab(tab, kind = "website", info = {}) {
    if (!tab?.id || !/^https?:/.test(tab.url || "")) throw new Error("Open a normal webpage before charting.");
    let metadata = { title: tab.title || "", description: "", selection: info.selectionText || "" };
    try {
      const result = await api.scripting.executeScript({ target: { tabId: tab.id }, func: () => ({ title: document.title, description: document.querySelector('meta[name="description"],meta[property="og:description"]')?.content || "", selection: getSelection()?.toString() || "" }) });
      metadata = { ...metadata, ...result[0]?.result };
    } catch {
    }
    await notice(tab, "Charting\u2026");
    const base = { version: PLANT_VERSION, id: crypto.randomUUID(), kind, url: tab.url, title: metadata.title, description: metadata.description, selection: info.selectionText || metadata.selection, created: Date.now(), imageSourceURL: info.srcUrl || "" };
    if (captureTabs.size >= 200) captureTabs.delete(captureTabs.keys().next().value);
    captureTabs.set(base.id, { id: tab.id, url: tab.url });
    if (kind !== "image") {
      await queue.enqueue(validateCapture(base));
      await notice(tab, "Chart queued.");
      void drain();
      return base.id;
    }
    if (/^https?:/.test(base.imageSourceURL)) {
      await queue.enqueue(validateCapture(base, { allowUnresolvedImage: true }));
      try {
        const { blob, asset } = await imageBlob(base.imageSourceURL);
        await queue.attach(base.id, asset, blob);
        await notice(tab, "Chart queued.");
      } catch (e) {
        await queue.fail(base.id, e.message, { retry: e.retryable !== false });
        await notice(tab, "Chart queued. " + e.message);
      }
    } else {
      const { blob, asset } = await imageBlob(base.imageSourceURL);
      await queue.enqueue(validateCapture({ ...base, imageSourceURL: "", asset }), blob);
      await notice(tab, "Chart queued.");
    }
    void drain();
    return base.id;
  }
  function base64(bytes) {
    let value = "";
    for (let i = 0; i < bytes.length; i += 8192) value += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(value);
  }
  async function send(tab, message) {
    const response = await api.tabs.sendMessage(tab.id, { kind: "plant-deliver", ...message });
    if (response?.kind === "error") throw new Error(response.error);
    return response;
  }
  async function deliver(tab, row) {
    const ready = await api.tabs.sendMessage(tab.id, { kind: "plant-ping" });
    if (!ready?.nonce) throw new Error("Garden is not ready.");
    const common = { nonce: ready.nonce };
    if (row.capture.kind !== "image") return send(tab, { ...common, action: "capture", capture: row.capture });
    if (!row.blob || !row.capture.asset) throw new Error("Image asset is still pending.");
    const transferId = crypto.randomUUID(), start = await send(tab, { ...common, action: "image-start", capture: row.capture, transferId });
    if (validReceipt(start, row.capture.id)) return start;
    if (start?.kind !== "ready") throw new Error("Garden did not validate the image transfer.");
    for (let offset = 0, index = 0; offset < row.blob.size; offset += CHUNK_BYTES, index++) {
      const bytes = new Uint8Array(await row.blob.slice(offset, offset + CHUNK_BYTES).arrayBuffer()), reply = await send(tab, { ...common, action: "image-chunk", transferId, index, data: base64(bytes) });
      if (reply?.kind !== "chunk" || reply.index !== index) throw new Error("Image transfer was interrupted.");
    }
    return send(tab, { ...common, action: "image-finish", transferId });
  }
  async function drain(gardenReady = false) {
    if (draining) {
      drainAgain = true;
      readyAgain = readyAgain || gardenReady;
      return;
    }
    draining = true;
    try {
      let tabs = [];
      try {
        tabs = (await api.tabs.query({ url: allowed.map((value) => new URL(value).origin + "/*") })).filter((t) => allowedGardenURL(t.url, allowed));
      } catch (e) {
        if (true) throw e;
      }
      for (let row of await queue.list()) {
        if (row.nextAttempt === null || row.nextAttempt > Date.now() && !(gardenReady && (row.capture.kind !== "image" || row.blob))) continue;
        if (!tabs.length && true) {
          await queue.fail(row.capture.id, "Open Lumari to preserve queued captures.");
          continue;
        }
        if (row.capture.kind === "image" && !row.blob) {
          try {
            const { blob, asset } = await imageBlob(row.capture.imageSourceURL);
            await queue.attach(row.capture.id, asset, blob);
            row = { ...row, blob, capture: validateCapture({ ...row.capture, asset }) };
          } catch (e) {
            await queue.fail(row.capture.id, e.message, { retry: e.retryable !== false });
            continue;
          }
        }
        let delivered = false, error = "Open Lumari to preserve queued captures.";
        if (false) {
          try {
            const receipt = await nativeDeliver(row);
            if (validReceipt(receipt, row.capture.id)) {
              await queue.acknowledge(row.capture.id, receipt);
              delivered = true;
            }
          } catch (e) {
            error = e.message;
          }
        }
        if (!delivered) for (const tab of tabs) {
          try {
            const receipt = await deliver(tab, row);
            await queue.acknowledge(row.capture.id, receipt);
            delivered = true;
            break;
          } catch (e) {
            error = e.message;
          }
        }
        if (delivered) await charted(row);
        else await queue.fail(row.capture.id, error);
      }
    } finally {
      draining = false;
      if (drainAgain) {
        const ready = readyAgain;
        drainAgain = false;
        readyAgain = false;
        void drain(ready);
      } else await scheduleRetry(queue, api.alarms);
    }
  }
  api.action.onClicked.addListener((tab) => captureTab(tab).catch((e) => notice(tab, e.message)));
  api.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "open-garden") {
      void api.tabs.create({ url: allowed[0] });
      return;
    }
    const kind = info.menuItemId === "plant-image" ? "image" : info.menuItemId === "plant-text" ? "text" : "website";
    void captureTab(tab, kind, info).catch((e) => notice(tab, e.message));
  });
  api.runtime.onInstalled.addListener(() => {
    void api.contextMenus.removeAll().then(() => {
      api.contextMenus.create({ id: "plant-page", title: "Chart this page", contexts: ["page"] });
      api.contextMenus.create({ id: "plant-image", title: "Chart this image", contexts: ["image"] });
      api.contextMenus.create({ id: "plant-text", title: "Chart selected text", contexts: ["selection"] });
      api.contextMenus.create({ id: "open-garden", title: "Open your Atlas", contexts: ["all"] });
    });
  });
  api.runtime.onStartup.addListener(() => void drain());
  api.alarms?.onAlarm?.addListener((alarm) => {
    if (alarm.name === RETRY_ALARM) void drain();
  });
  api.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== api.runtime.id) return;
    if (message?.kind === "plant-ready" && allowedGardenURL(sender.tab?.url, allowed)) {
      void drain(true);
      respond({ ok: true });
      return;
    }
    const optionsURL = api.runtime.getURL("options.html");
    if (sender.url !== optionsURL) return;
    if (message.kind === "plant-list") {
      queue.list().then((rows) => respond(rows.map((r) => ({ id: r.capture.id, title: r.capture.title, url: r.capture.url, created: r.capture.created, error: r.error, attempts: r.attempts, ready: r.capture.kind !== "image" || !!r.blob }))));
      return true;
    }
    if (message.kind === "plant-retry") {
      queue.retry(message.id).then(() => {
        void drain();
        respond({ ok: true });
      });
      return true;
    }
  });
  void drain();
})();
