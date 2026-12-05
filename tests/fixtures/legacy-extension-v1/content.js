(() => {
  // <define:GARDEN_URLS>
  var define_GARDEN_URLS_default = ["https://quami719.github.io/personal-garden/"];

  // shared/capture-protocol.js
  var PLANT_CHANNEL = "personal-garden.plant";
  var MAX_CAPTURE_BYTES = 128 * 1024 * 1024;
  var CHUNK_BYTES = 64 * 1024;
  function allowedGardenURL(value, allowed) {
    try {
      const target = new URL(value);
      return allowed.some((base) => {
        const app = new URL(base);
        return target.origin === app.origin && target.pathname === app.pathname;
      });
    } catch {
      return false;
    }
  }

  // extension/src/content.js
  var api = globalThis.browser || globalThis.chrome;
  if (window.top === window && allowedGardenURL(location.href, define_GARDEN_URLS_default)) {
    const nonce = crypto.randomUUID(), pending = /* @__PURE__ */ new Map();
    let ready = false, ping = [];
    const hello = () => window.postMessage({ channel: PLANT_CHANNEL, version: 1, kind: "plant-hello", nonce }, location.origin);
    window.addEventListener("message", (event) => {
      if (event.source !== window || event.origin !== location.origin) return;
      const message = event.data;
      if (message?.channel !== PLANT_CHANNEL || message.version !== 1) return;
      if (message.kind === "garden-ready") {
        if (message.nonce !== nonce) {
          hello();
          return;
        }
        ready = true;
        for (const respond of ping) respond({ nonce });
        ping = [];
        void api.runtime.sendMessage({ kind: "plant-ready" }).catch(() => {
        });
        return;
      }
      if (message.kind === "garden-response" && message.nonce === nonce && pending.has(message.requestId)) {
        const { respond, timer } = pending.get(message.requestId);
        clearTimeout(timer);
        pending.delete(message.requestId);
        respond(message.result);
      }
    });
    api.runtime.onMessage.addListener((message, sender, respond) => {
      if (sender.id !== api.runtime.id) return;
      if (message?.kind === "plant-ping") {
        if (ready) {
          respond({ nonce });
          return;
        }
        ping.push(respond);
        hello();
        setTimeout(() => {
          if (ping.includes(respond)) {
            ping = ping.filter((x) => x !== respond);
            respond({ kind: "error", error: "Garden is still opening." });
          }
        }, 5e3);
        return true;
      }
      if (message?.kind !== "plant-deliver" || message.nonce !== nonce) return;
      const requestId = crypto.randomUUID(), timer = setTimeout(() => {
        pending.delete(requestId);
        respond({ kind: "error", error: "Garden did not acknowledge preservation; capture remains queued." });
      }, 6e4);
      pending.set(requestId, { respond, timer });
      window.postMessage({ ...message, channel: PLANT_CHANNEL, version: 1, kind: "plant-request", requestId }, location.origin);
      return true;
    });
    hello();
    setInterval(() => {
      if (document.visibilityState === "visible") void api.runtime.sendMessage({ kind: "plant-ready" }).catch(() => {
      });
    }, 3e4);
  }
})();
