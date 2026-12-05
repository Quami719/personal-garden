(() => {
  // extension/src/options.js
  var api = globalThis.browser || globalThis.chrome;
  var list = document.querySelector("#pending");
  async function refresh() {
    const rows = await api.runtime.sendMessage({ kind: "plant-list" });
    list.replaceChildren();
    for (const row of rows) {
      const article = document.createElement("article"), title = document.createElement("h2"), detail = document.createElement("p"), button = document.createElement("button");
      title.textContent = row.title || new URL(row.url).hostname;
      detail.textContent = row.error || "Waiting for Personal Garden to open.";
      button.textContent = "Retry delivery";
      button.onclick = async () => {
        await api.runtime.sendMessage({ kind: "plant-retry", id: row.id });
        await refresh();
      };
      article.append(title, detail, button);
      list.append(article);
    }
    if (!rows.length) list.textContent = "No pending plants.";
  }
  refresh();
  document.querySelector("#refresh").onclick = refresh;
})();
