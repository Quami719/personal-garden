import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Garden from "./Garden";
import {
  emptyGarden,
  relations,
  clusters,
  pairKey,
  placeItem,
  safeURL,
  validateGarden,
  deleteItem,
} from "./engine";
import { readGarden, writeGarden, readImage, imageColors } from "./storage";
import { exampleGarden } from "./examples";
import "./style.css";

const dims = [
  ["all", "All connections"],
  ["temporal", "Time"],
  ["visual", "Visual"],
  ["textual", "Text"],
  ["behavioral", "Behavior"],
];
const date = (t) =>
  new Date(t).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
function Icon({ name, size = 18, ...props }) {
  const paths = {
    pan: (
      <>
        <path d="M9 11V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 4-2 6-6 6h-2c-2 0-3-1-4-3l-4-6c-1-2 1-3 2-2l2 2Z" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4 4" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </>
    ),
    moon: <path d="M20 14A8 8 0 0 1 10 4a8.2 8.2 0 1 0 10 10Z" />,
    reset: (
      <>
        <path d="M4 10a8 8 0 1 1 1 8M4 4v6h6" />
      </>
    ),
    settings: (
      <>
        <circle cx="6" cy="6" r="1" />
        <circle cx="12" cy="6" r="1" />
        <circle cx="18" cy="6" r="1" />
        <circle cx="6" cy="12" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="18" cy="12" r="1" />
        <circle cx="6" cy="18" r="1" />
        <circle cx="12" cy="18" r="1" />
        <circle cx="18" cy="18" r="1" />
      </>
    ),
    grid: (
      <>
        <rect x="4" y="4" width="6" height="7" rx="1" />
        <rect x="14" y="4" width="6" height="5" rx="1" />
        <rect x="4" y="15" width="6" height="5" rx="1" />
        <rect x="14" y="13" width="6" height="7" rx="1" />
      </>
    ),
    garden: (
      <>
        <path d="m5 17 7-12 7 10-14 2 8 4 6-6M12 5l1 16" />
        <circle cx="5" cy="17" r="1.5" />
        <circle cx="12" cy="5" r="1.5" />
        <circle cx="19" cy="15" r="1.5" />
      </>
    ),
    note: (
      <>
        <path d="M7 3h10l3 3v15H4V3h3ZM8 10h8M8 14h8M8 18h4" />
      </>
    ),
    link: (
      <>
        <path
          d="m10 14 4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 1 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"
          transform="translate(1 -1)"
        />
      </>
    ),
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8" cy="8" r="1.5" />
        <path d="m3 17 6-5 4 4 3-3 5 5" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    external: (
      <>
        <path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9a3 3 0 1 1 4 3v2m0 3h.01" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name] || paths.note}
    </svg>
  );
}
function Modal({ title, onClose, children, wide = false }) {
  const ref = useRef(),
    previous = useRef(document.activeElement);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => {
      dialog.close();
      previous.current?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "modal wide" : "modal"}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-heading">
        <h2>{title}</h2>
        <button
          className="icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Capture({ onClose, onSave }) {
  const [type, setType] = useState("note"),
    [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [url, setURL] = useState(""),
    [file, setFile] = useState(),
    [image, setImage] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (type === "note" && !body.trim() && !title.trim())
        throw new Error("Write a thought to keep.");
      if (type === "link" && !safeURL(url))
        throw new Error("Enter a full http:// or https:// website address.");
      if (type === "image" && !file)
        throw new Error("Choose an image to keep.");
      const created = Date.now(),
        item = {
          id: crypto.randomUUID(),
          type,
          title:
            title.trim() ||
            (type === "link"
              ? new URL(url).hostname
              : type === "image"
                ? file.name
                : body.trim().split("\n")[0].slice(0, 80)),
          body: body.trim(),
          url: type === "link" ? safeURL(url) : "",
          image: type === "image" ? image : "",
          source:
            type === "link"
              ? new URL(url).hostname
              : type === "image"
                ? file.name
                : "Personal note",
          created,
          visits: [],
          position: [0, 0, 0],
        };
      if (type === "image") item.colors = await imageColors(image);
      await onSave(item);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function choose(file) {
    setError("");
    setFile(undefined);
    setImage("");
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(
        file.type,
      )
    ) {
      setError("Choose a PNG, JPEG, WebP, or GIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Choose an image smaller than 5 MB.");
      return;
    }
    try {
      const data = await readImage(file);
      await imageColors(data);
      setFile(file);
      setImage(data);
    } catch {
      setError("This image could not be opened.");
    }
  }
  return (
    <Modal title="Keep something." onClose={onClose}>
      <p className="subtle modal-intro">
        A thought, an image, a corner of the internet.
        <br />
        Connections will find their own way.
      </p>
      <form onSubmit={submit}>
        <div className="type-tabs" role="group" aria-label="Content type">
          {["note", "link", "image"].map((t) => (
            <button
              type="button"
              key={t}
              className={type === t ? "active" : ""}
              onClick={() => {
                setType(t);
                setError("");
              }}
            >
              <Icon name={t} />
              {t === "note" ? "Thought" : t === "link" ? "Website" : "Image"}
            </button>
          ))}
        </div>
        {type === "link" && (
          <label>
            Website address
            <input
              autoFocus
              type="url"
              required
              placeholder="https://…"
              value={url}
              onChange={(e) => setURL(e.target.value)}
              maxLength={2000}
            />
          </label>
        )}
        {type === "image" && (
          <label className="upload-zone">
            {image ? (
              <img src={image} alt="Selected image preview" />
            ) : (
              <>
                <Icon name="image" size={30} />
                <span>Choose an image</span>
                <small>PNG, JPEG, WebP or GIF · up to 5 MB</small>
              </>
            )}
            <input
              aria-label="Choose image"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => choose(e.target.files[0])}
            />
          </label>
        )}
        <label>
          Title <span className="optional">optional</span>
          <input
            autoFocus={type === "note"}
            placeholder="Give it a name, if you like"
            maxLength={300}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          {type === "note" ? "Your thought" : "A little context"}
          {type !== "note" && <span className="optional">optional</span>}
          <textarea
            rows={type === "note" ? 6 : 3}
            placeholder={
              type === "note"
                ? "What’s on your mind?"
                : "What caught your attention?"
            }
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={20000}
          />
        </label>
        {type === "link" && (
          <p className="fine">
            Only the address and your words are saved. The linked page is not
            downloaded.
          </p>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="primary full" disabled={busy}>
          {busy ? "Keeping…" : "Keep in my garden"}
          <Icon name="plus" />
        </button>
      </form>
    </Modal>
  );
}
function App() {
  const [garden, setGarden] = useState(null),
    [fatal, setFatal] = useState(""),
    [view, setView] = useState("garden"),
    [selected, setSelected] = useState(null),
    [scope, setScope] = useState(null),
    [dimension, setDimension] = useState("all"),
    [query, setQuery] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [modal, setModal] = useState(null),
    [toast, setToast] = useState(""),
    [transition, setTransition] = useState(false),
    [modelStatus, setModelStatus] = useState(""),
    [modelBusy, setModelBusy] = useState(false),
    [confirmClear, setConfirmClear] = useState(false),
    [confirmDelete, setConfirmDelete] = useState(false),
    [connect, setConnect] = useState(""),
    [panMode, setPanMode] = useState(false),
    [importError, setImportError] = useState("");
  const current = useRef(),
    queue = useRef(Promise.resolve()),
    graph = useRef(),
    importInput = useRef(),
    modelAbort = useRef(),
    transitionTimer = useRef(),
    toastTimer = useRef();
  const systemMotion = useMemo(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
      [],
    ),
    reducedMotion = systemMotion || garden?.settings.reducedMotion;
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const saved = await readGarden();
        let data = saved ? validateGarden(saved) : exampleGarden();
        if (!saved) {
          data.items = await Promise.all(
            data.items.map(async (i) =>
              i.image ? { ...i, colors: await imageColors(i.image) } : i,
            ),
          );
          await writeGarden(data);
        }
        if (live) {
          current.current = data;
          setGarden(data);
        }
      } catch (e) {
        if (live) setFatal(`Your garden could not be opened: ${e.message}`);
      }
    })();
    return () => {
      live = false;
      clearTimeout(transitionTimer.current);
      clearTimeout(toastTimer.current);
    };
  }, []);
  useEffect(() => {
    if ("serviceWorker" in navigator && !import.meta.env.DEV)
      navigator.serviceWorker
        .register(`${import.meta.env.BASE_URL}sw.js`)
        .catch(() => {});
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = garden?.settings.theme || "dark";
    document.documentElement.dataset.motion = reducedMotion
      ? "reduced"
      : "full";
  }, [garden?.settings.theme, reducedMotion]);
  function tell(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4500);
  }
  function commit(transform) {
    const operation = queue.current.then(async () => {
      const next = transform(current.current);
      await writeGarden(next);
      current.current = next;
      setGarden(next);
      return next;
    });
    queue.current = operation.catch(() => {});
    return operation.catch((e) => {
      tell(`Could not save: ${e.message}. Your previous garden is intact.`);
      throw e;
    });
  }
  const edges = useMemo(() => (garden ? relations(garden) : []), [garden]);
  const groups = useMemo(
    () => (garden ? clusters(garden.items, edges) : []),
    [garden?.items, edges],
  );
  const item = garden?.items.find((i) => i.id === selected);
  const related = useMemo(
    () =>
      selected
        ? edges.filter((e) => e.source === selected || e.target === selected)
        : [],
    [edges, selected],
  );
  const scopeIds = useMemo(() => {
    if (!scope) return null;
    if (scope.kind === "cluster") return scope.ids;
    return [
      scope.id,
      ...edges
        .filter(
          (e) =>
            (e.source === scope.id || e.target === scope.id) &&
            (dimension === "all" || e[dimension] > 0.18),
        )
        .map((e) => (e.source === scope.id ? e.target : e.source)),
    ];
  }, [scope, edges, dimension]);
  const visible = useMemo(() => {
    if (!garden) return [];
    let result = garden.items;
    if (scopeIds) result = result.filter((i) => scopeIds.includes(i.id));
    if (dimension !== "all" && scope?.kind !== "node") {
      const candidates = edges.filter(
        (e) =>
          e[dimension] > 0.18 &&
          (!scopeIds ||
            (scopeIds.includes(e.source) && scopeIds.includes(e.target))),
      );
      const ids = new Set(candidates.flatMap((e) => [e.source, e.target]));
      result = result.filter((i) => ids.has(i.id));
    }
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      result = result.filter((i) =>
        `${i.title} ${i.body} ${i.source}`.toLowerCase().includes(q),
      );
    }
    if (from)
      result = result.filter(
        (i) => i.created >= new Date(`${from}T00:00:00`).getTime(),
      );
    if (to)
      result = result.filter(
        (i) => i.created <= new Date(`${to}T23:59:59.999`).getTime(),
      );
    return [...result].sort((a, b) => b.created - a.created);
  }, [garden, scopeIds, dimension, query, from, to, edges, scope]);
  const focusIds = useMemo(
    () =>
      scope || query || from || to || dimension !== "all"
        ? visible.map((i) => i.id)
        : null,
    [scope, query, from, to, dimension, visible],
  );
  async function select(id) {
    setSelected(id);
    setConfirmDelete(false);
    setConnect("");
    try {
      await commit((g) => ({
        ...g,
        items: g.items.map((i) =>
          i.id === id
            ? { ...i, visits: [...(i.visits || []), Date.now()].slice(-500) }
            : i,
        ),
      }));
    } catch {}
  }
  function selectCluster(group) {
    setSelected(null);
    setScope({ kind: "cluster", ids: group.ids, label: group.label });
    setDimension("all");
    graph.current?.focus(group.position);
    tell(`${group.label} · ${group.ids.length} connected items`);
  }
  function switchView(next) {
    if (next === view) return;
    if (next === "gallery" && selected && !scope) {
      setScope({ kind: "node", id: selected, label: item?.title });
    }
    if (!reducedMotion) {
      setTransition(true);
      clearTimeout(transitionTimer.current);
      transitionTimer.current = setTimeout(() => setTransition(false), 650);
    }
    setView(next);
  }
  function resetScope() {
    setScope(null);
    setSelected(null);
    setQuery("");
    setFrom("");
    setTo("");
    setDimension("all");
    graph.current?.reset();
  }
  async function saveItem(saved) {
    if (current.current.items.length >= 1000)
      throw new Error(
        "This prototype supports up to 1,000 items. Export or remove items before adding more.",
      );
    await commit((g) => {
      const pending = { ...g, items: [...g.items, saved] };
      saved.position = placeItem(saved, g.items, relations(pending));
      return { ...pending, example: g.example };
    });
    tell("Kept. A new point in your garden.");
    setSelected(saved.id);
  }
  function exportGarden() {
    const blob = new Blob([JSON.stringify(current.current, null, 2)], {
        type: "application/json",
      }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `personal-garden-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    tell("Garden exported, including images and connections.");
  }
  async function importGarden(file) {
    if (!file) return;
    setImportError("");
    try {
      if (file.size > 100 * 1024 * 1024)
        throw new Error("Choose an export smaller than 100 MB.");
      const data = validateGarden(JSON.parse(await file.text()));
      setModal({ kind: "import", data });
    } catch (e) {
      setImportError(`Could not import: ${e.message}`);
    } finally {
      importInput.current.value = "";
    }
  }
  async function runModels(kind) {
    setModelBusy(true);
    modelAbort.current = new AbortController();
    try {
      setModelStatus("Preparing local model download…");
      const { enrich } = await import("./models");
      const vectors = await enrich(
        current.current.items,
        kind,
        setModelStatus,
        modelAbort.current.signal,
      );
      await commit((g) => ({
        ...g,
        items: g.items.map((i) =>
          vectors.has(i.id)
            ? {
                ...i,
                [kind === "text" ? "textVector" : "imageVector"]: vectors.get(
                  i.id,
                ),
              }
            : i,
        ),
      }));
      setModelStatus(
        `${kind === "text" ? "Text" : "Visual"} model complete · ${vectors.size} items. New saves use lightweight scoring until you run it again.`,
      );
    } catch (e) {
      setModelStatus(
        `Model unavailable: ${e.message}. Lightweight relationships remain active.`,
      );
    } finally {
      setModelBusy(false);
    }
  }
  if (fatal)
    return (
      <main className="loading">
        <h1>Let’s reopen your garden.</h1>
        <p role="alert">{fatal}</p>
        <p>
          Check that browser storage is enabled, then reload. Existing data has
          not been replaced.
        </p>
        <button onClick={() => location.reload()}>Reload garden</button>
      </main>
    );
  if (!garden)
    return (
      <main className="loading">
        <Icon name="garden" size={42} />
        <p>Opening your garden…</p>
      </main>
    );
  const galleryTitle =
    scope?.label || (query ? "A little closer." : "Everything you keep.");
  return (
    <div
      className={`app ${view} ${item ? "has-detail" : ""} ${transition ? "transforming" : ""}`}
    >
      <header className="topbar">
        <button
          className="brand"
          aria-label="Personal Garden home"
          onClick={() => {
            resetScope();
            setView("garden");
          }}
        >
          <Icon name="garden" size={29} />
          <span>
            personal garden
            <span className="brand-sub">a constellation of you</span>
          </span>
        </button>
        <nav className="view-switch" aria-label="View">
          <button
            className={view === "garden" ? "active" : ""}
            aria-pressed={view === "garden"}
            onClick={() => switchView("garden")}
          >
            <Icon name="garden" />
            Garden
          </button>
          <button
            className={view === "gallery" ? "active" : ""}
            aria-pressed={view === "gallery"}
            onClick={() => switchView("gallery")}
          >
            <Icon name="grid" />
            Gallery
          </button>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button theme-toggle"
            aria-label={`Switch to ${garden.settings.theme === "dark" ? "Ink light" : "Night Sky dark"} theme`}
            onClick={() =>
              commit((g) => ({
                ...g,
                settings: {
                  ...g.settings,
                  theme: g.settings.theme === "dark" ? "light" : "dark",
                },
              })).catch(() => {})
            }
          >
            <Icon name={garden.settings.theme === "dark" ? "sun" : "moon"} />
          </button>
          <button
            className="icon-button"
            aria-label="Garden settings"
            onClick={() => {
              setModal("settings");
              setConfirmClear(false);
            }}
          >
            <Icon name="settings" />
          </button>
          <button
            className="primary keep-button"
            aria-label="Keep something"
            onClick={() => setModal("capture")}
          >
            <Icon name="plus" />
            <span>Keep something</span>
          </button>
        </div>
      </header>
      <main>
        <Garden
          ref={graph}
          items={garden.items}
          edges={edges}
          clusters={groups}
          selected={selected}
          focusedIds={focusIds}
          theme={garden.settings.theme}
          reducedMotion={reducedMotion}
          active={view === "garden"}
          panMode={panMode}
          onSelect={select}
          onCluster={selectCluster}
          onError={(message) => {
            tell(message);
            setView("gallery");
          }}
        />
        {view === "garden" && (
          <>
            <section className="garden-intro">
              <p className="eyebrow">
                {scope ? "FOLLOW YOUR CURIOSITY" : "YOUR PERSONAL GARDEN"}
              </p>
              <h1>
                {scope ? (
                  <>
                    {scope.label}
                    <span className="intro-count">
                      {visible.length} connected things
                    </span>
                  </>
                ) : (
                  <>
                    A place for
                    <br />
                    everything you keep.
                  </>
                )}
              </h1>
              <p className="intro-caption">
                {scope
                  ? "An emerging connection. An invitation to explore."
                  : "Thoughts, discoveries, and the threads between them."}
              </p>
              {scope && (
                <button className="text-button" onClick={resetScope}>
                  Show the whole garden
                </button>
              )}
            </section>
            <div className="garden-search">
              <Icon name="search" />
              <input
                aria-label="Search your garden"
                placeholder="Find a thought, follow a thread…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  className="icon-button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <Icon name="close" size={15} />
                </button>
              )}
            </div>
            {query && (
              <div className="search-results">
                <p className="fine">{visible.length} matching items</p>
                {visible.slice(0, 6).map((i) => (
                  <button key={i.id} onClick={() => select(i.id)}>
                    <Icon name={i.type} />
                    {i.title}
                  </button>
                ))}
                {visible.length > 6 && (
                  <button onClick={() => switchView("gallery")}>
                    See all matches in gallery
                  </button>
                )}
              </div>
            )}
            <div className="graph-tools">
              <button
                className={`icon-button ${panMode ? "on" : ""}`}
                aria-label="Pan mode"
                aria-pressed={panMode}
                title="Toggle drag to pan"
                onClick={() => setPanMode((p) => !p)}
              >
                <Icon name="pan" />
              </button>
              <button
                className="icon-button"
                aria-label="Reset camera to full garden"
                title="Reset camera"
                onClick={() => graph.current?.reset()}
              >
                <Icon name="reset" />
              </button>
              <button
                className="icon-button"
                aria-label="Navigation help"
                onClick={() => setModal("help")}
              >
                <Icon name="help" />
              </button>
            </div>
            {garden.items.length === 0 && (
              <section className="empty-garden">
                <Icon name="garden" size={54} />
                <h2>
                  Every garden begins
                  <br />
                  with a single thing.
                </h2>
                <p>Keep a thought. The connections come later.</p>
                <button className="primary" onClick={() => setModal("capture")}>
                  Plant the first thought
                  <Icon name="plus" />
                </button>
              </section>
            )}
          </>
        )}
        {view === "gallery" && (
          <section
            className="gallery-content"
            aria-label="Saved content gallery"
          >
            <div className="gallery-heading">
              <p className="eyebrow">
                {scope ? "A THREAD FROM YOUR GARDEN" : "YOUR COLLECTED WORLD"}
              </p>
              <h1>{galleryTitle}</h1>
              <p className="subtle">
                {visible.length} {visible.length === 1 ? "thing" : "things"} to
                come back to.
                {scope && (
                  <button
                    className="text-button"
                    onClick={() => {
                      setScope(null);
                      setDimension("all");
                    }}
                  >
                    Show everything
                  </button>
                )}
              </p>
            </div>
            <div className="gallery-controls">
              <div className="filter-tabs" aria-label="Relationship filters">
                {dims.map(([key, label]) => (
                  <button
                    aria-pressed={dimension === key}
                    key={key}
                    className={dimension === key ? "active" : ""}
                    onClick={() => setDimension(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="search-field">
                <Icon name="search" />
                <input
                  aria-label="Search gallery"
                  placeholder="Find something…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
            </div>
            <div className="date-filter">
              <span>Saved between</span>
              <input
                aria-label="Saved from date"
                type="date"
                value={from}
                onInput={(e) => setFrom(e.currentTarget.value)}
                onChange={(e) => setFrom(e.target.value)}
              />
              <span>and</span>
              <input
                aria-label="Saved to date"
                type="date"
                value={to}
                min={from}
                onInput={(e) => setTo(e.currentTarget.value)}
                onChange={(e) => setTo(e.target.value)}
              />
              {(from || to) && (
                <button
                  className="text-button"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                  }}
                >
                  Clear dates
                </button>
              )}
            </div>
            {dimension !== "all" && (
              <p className="filter-explainer">
                {
                  {
                    temporal: "Items saved near each other in time.",
                    textual:
                      "Items with shared words or similar local text embeddings.",
                    visual:
                      "Images with similar sampled colors or local visual embeddings.",
                    behavioral:
                      "Items you revisited during the same 30-minute periods.",
                  }[dimension]
                }
              </p>
            )}
            <div className="masonry">
              {visible.map((i, n) => (
                <button
                  key={i.id}
                  className={`content-card ${i.type} ${selected === i.id ? "selected" : ""}`}
                  ref={(node) => {
                    if (
                      node &&
                      transition &&
                      !reducedMotion &&
                      !node.dataset.animated
                    ) {
                      node.dataset.animated = "true";
                      const point = graph.current?.project(i.id);
                      if (point) {
                        const rect = node.getBoundingClientRect();
                        node.animate(
                          [
                            {
                              transform: `translate(${point.x - rect.left - rect.width / 2}px,${point.y - rect.top - rect.height / 2}px) scale(.025)`,
                              opacity: 0,
                            },
                            {
                              transform: "translate(0,0) scale(1)",
                              opacity: 1,
                            },
                          ],
                          {
                            duration: 580,
                            delay: Math.min(n * 9, 65),
                            easing: "cubic-bezier(.22,.7,.2,1)",
                          },
                        );
                      }
                    }
                  }}
                  style={{
                    "--delay": `${Math.min(n * 14, 160)}ms`,
                    "--origin-x": `${graph.current?.project(i.id)?.x || innerWidth / 2}px`,
                    "--origin-y": `${graph.current?.project(i.id)?.y || innerHeight / 2}px`,
                  }}
                  onClick={() => select(i.id)}
                >
                  {i.image && (
                    <img src={i.image} alt={i.title} loading="lazy" />
                  )}
                  <div className="card-copy">
                    <span className="card-kind">
                      <Icon name={i.type} size={13} />
                      {i.type === "link"
                        ? i.source
                        : i.type === "note"
                          ? "A thought"
                          : "An image"}
                    </span>
                    <h2>{i.title}</h2>
                    {i.body && <p>{i.body}</p>}
                    <span className="card-date">{date(i.created)}</span>
                  </div>
                </button>
              ))}
            </div>
            {!visible.length && (
              <div className="empty-state">
                <Icon name="garden" size={36} />
                <h2>
                  {garden.items.length
                    ? "Nothing here just yet."
                    : "A little space to begin."}
                </h2>
                <p>
                  {garden.items.length
                    ? "Try another thread or clear your filters."
                    : "Save your first thought, image, or website."}
                </p>
                <button
                  className="text-button"
                  onClick={
                    garden.items.length ? resetScope : () => setModal("capture")
                  }
                >
                  {garden.items.length ? "Clear all filters" : "Keep something"}
                </button>
              </div>
            )}
          </section>
        )}
        {item && (
          <aside className="detail-panel" aria-label="Selected item">
            <div className="detail-top">
              <span className="eyebrow">
                {item.type === "note"
                  ? "A THOUGHT"
                  : item.type === "image"
                    ? "AN IMAGE"
                    : "A DISCOVERY"}
              </span>
              <button
                className="icon-button"
                aria-label="Close item details"
                onClick={() => {
                  setSelected(null);
                  setConfirmDelete(false);
                }}
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="detail-scroll">
              {item.image && (
                <img
                  className="detail-image"
                  src={item.image}
                  alt={item.title}
                />
              )}
              <h2>{item.title}</h2>
              <p className="detail-date">
                {date(item.created)} · {(item.visits || []).length} visits
              </p>
              {item.body && <p className="detail-body">{item.body}</p>}
              {item.url && (
                <a
                  className="source-link"
                  href={safeURL(item.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => select(item.id)}
                >
                  Visit {new URL(item.url).hostname}
                  <Icon name="external" size={14} />
                </a>
              )}
              <p className="fine">
                Source: {item.source || "Personal collection"}
              </p>
              <div className="connections-heading">
                <h3>Threads to follow</h3>
                <span>{related.length}</span>
              </div>
              <p className="fine">
                Evidence of a connection. The meaning is yours.
              </p>
              <div className="relationship-list">
                {related.slice(0, 8).map((e) => {
                  const other = garden.items.find(
                    (i) =>
                      i.id === (e.source === item.id ? e.target : e.source),
                  );
                  return (
                    <div className="relationship" key={e.key}>
                      <button
                        className="related-title"
                        onClick={() => select(other.id)}
                      >
                        <Icon name={other.type} size={15} />
                        <span>{other.title}</span>
                      </button>
                      <div className="dimensions">
                        {dims
                          .slice(1)
                          .filter(([key]) => e[key] > 0.05)
                          .map(([key, label]) => (
                            <span
                              title={`${label}: ${Math.round(e[key] * 100)}%`}
                              key={key}
                            >
                              {label}
                              <i>
                                <b style={{ width: `${e[key] * 100}%` }} />
                              </i>
                            </span>
                          ))}
                      </div>
                      <p>
                        {e.evidence.join(" · ") ||
                          "A faint association in your collection."}
                      </p>
                      <button
                        className="dismiss-button"
                        onClick={() =>
                          commit((g) => ({
                            ...g,
                            dismissed: [...g.dismissed, e.key],
                            manual: g.manual.filter((k) => k !== e.key),
                          }))
                            .then(() => tell("Connection dismissed."))
                            .catch(() => {})
                        }
                      >
                        Dismiss connection
                      </button>
                    </div>
                  );
                })}
                {!related.length && (
                  <p className="subtle">
                    No threads yet. Keep collecting, or make a connection of
                    your own.
                  </p>
                )}
              </div>
              <button
                className="secondary full"
                onClick={() => {
                  setScope({ kind: "node", id: item.id, label: item.title });
                  setDimension("all");
                  switchView("gallery");
                }}
              >
                Explore related content
                <Icon name="grid" />
              </button>
              <label className="manual-label">
                Make a connection
                <select
                  aria-label="Choose item to connect"
                  value={connect}
                  onChange={(e) => setConnect(e.target.value)}
                >
                  <option value="">Choose another item…</option>
                  {garden.items
                    .filter((i) => i.id !== item.id)
                    .map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.title}
                      </option>
                    ))}
                </select>
              </label>
              {connect && (
                <button
                  className="secondary full"
                  onClick={() => {
                    const key = pairKey(item.id, connect);
                    commit((g) => ({
                      ...g,
                      manual: [...new Set([...g.manual, key])],
                      dismissed: g.dismissed.filter((k) => k !== key),
                    }))
                      .then(() => {
                        setConnect("");
                        tell("Connected by you.");
                      })
                      .catch(() => {});
                  }}
                >
                  Connect these items
                </button>
              )}
              {confirmDelete ? (
                <div className="confirm-delete">
                  <p>Delete this item and its connections?</p>
                  <button
                    className="danger"
                    onClick={() => {
                      commit((g) => deleteItem(g, item.id))
                        .then(() => {
                          setSelected(null);
                          setConfirmDelete(false);
                          tell("Item deleted.");
                        })
                        .catch(() => {});
                    }}
                  >
                    Delete item
                  </button>
                  <button onClick={() => setConfirmDelete(false)}>
                    Keep it
                  </button>
                </div>
              ) : (
                <button
                  className="delete-button"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Icon name="trash" size={14} />
                  Delete item
                </button>
              )}
            </div>
          </aside>
        )}
      </main>
      <footer className="footer">
        <div className="garden-meta">
          <span className="privacy-dot" />
          Local to this browser<span className="meta-separator">/</span>
          <span>{garden.items.length} things</span>
          <span className="meta-separator">/</span>
          <span>{groups.length} emerging clusters</span>
        </div>
        {garden.example && (
          <button
            className="example-label"
            onClick={() => {
              setModal("settings");
              setConfirmClear(false);
            }}
          >
            Exploring an example garden <span>Make it yours</span>
          </button>
        )}
        <span className="navigation-hint">
          Drag to wander <i>·</i> Scroll to move closer
        </span>
      </footer>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {modal === "capture" && (
        <Capture onClose={() => setModal(null)} onSave={saveItem} />
      )}
      {modal === "help" && (
        <Modal title="Follow your curiosity." onClose={() => setModal(null)}>
          <p className="subtle">
            The points are things you’ve kept. The threads are relationships.
            Neither asks you to organize anything.
          </p>
          <dl className="help-list">
            <dt>Wander</dt>
            <dd>
              Drag to rotate. Scroll to zoom. Right-drag or Shift-drag to pan.
            </dd>
            <dt>On a touch screen</dt>
            <dd>One finger rotates. Pinch to zoom. Move two fingers to pan.</dd>
            <dt>Look closer</dt>
            <dd>
              Select a point or a cluster label. The gallery offers a
              keyboard-accessible view of every saved item.
            </dd>
            <dt>Find your way back</dt>
            <dd>
              The circular reset control restores the overview. Switching views
              keeps your camera position.
            </dd>
            <dt>Understand a thread</dt>
            <dd>
              Open an item to see the evidence and each relationship dimension.
              Dismiss a thread or create one yourself.
            </dd>
          </dl>
          <button className="secondary full" onClick={() => setModal(null)}>
            Back to wandering
          </button>
        </Modal>
      )}
      {modal === "settings" && (
        <Modal title="Tend to your garden." onClose={() => setModal(null)} wide>
          <section className="settings-section">
            <h3>A little atmosphere</h3>
            <div className="settings-row">
              <span>Appearance</span>
              <div className="type-tabs compact">
                {[
                  ["dark", "Night Sky"],
                  ["light", "Ink"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    className={garden.settings.theme === key ? "active" : ""}
                    onClick={() =>
                      commit((g) => ({
                        ...g,
                        settings: { ...g.settings, theme: key },
                      })).catch(() => {})
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={!!reducedMotion}
                disabled={systemMotion}
                onChange={(e) => {
                  const value = e.target.checked;
                  commit((g) => ({
                    ...g,
                    settings: { ...g.settings, reducedMotion: value },
                  })).catch(() => {});
                }}
              />
              Reduce motion{" "}
              {systemMotion && <small>Enabled by your device</small>}
            </label>
          </section>
          <section className="settings-section">
            <h3>Yours to keep</h3>
            <p className="subtle">
              Your content stays in this browser’s IndexedDB. No account,
              tracking, or background browsing collection. Export regularly:
              clearing browser data removes your garden. Other devices and site
              addresses have separate gardens.
            </p>
            <div className="button-row">
              <button className="secondary" onClick={exportGarden}>
                <Icon name="download" />
                Export garden
              </button>
              <button
                className="secondary"
                onClick={() => importInput.current.click()}
              >
                <Icon name="upload" />
                Import garden
              </button>
            </div>
            {importError && (
              <p className="error" role="alert">
                {importError}
              </p>
            )}
          </section>
          <section className="settings-section">
            <h3>
              A deeper kind of connection{" "}
              <span className="optional">optional</span>
            </h3>
            <p className="subtle">
              Lightweight scoring is already active. For richer similarity,
              download free AI models from Hugging Face. Text is roughly 25 MB;
              visual analysis can take 100–200 MB and a few minutes. Inference
              runs on this device; your content is not uploaded. Models are
              cached by your browser when supported.
            </p>
            <div className="button-row">
              <button
                className="secondary"
                disabled={modelBusy || !garden.items.length}
                onClick={() => runModels("text")}
              >
                Download & run text model
              </button>
              <button
                className="secondary"
                disabled={modelBusy || !garden.items.some((i) => i.image)}
                onClick={() => runModels("visual")}
              >
                Download & run visual model
              </button>
            </div>
            {modelStatus && (
              <p className="fine" role="status">
                {modelStatus}
              </p>
            )}
            {modelBusy && (
              <button
                className="text-button"
                onClick={() => {
                  modelAbort.current?.abort();
                  setModelStatus(
                    "Stopping after the current download or item finishes…",
                  );
                }}
              >
                Stop processing
              </button>
            )}
          </section>
          <section className="settings-section">
            <h3>A fresh beginning</h3>
            <p className="subtle">
              {garden.example
                ? "The example collection is here to explore. Remove only its items, or start with a completely empty garden."
                : "Remove all saved content and connections from this browser."}
            </p>
            {confirmClear ? (
              <div className="clear-confirm">
                <p>
                  {garden.example
                    ? "Remove the example items? Your own saved items will stay."
                    : "Delete everything? Export first if you want to keep a copy."}
                </p>
                <div className="button-row">
                  <button
                    className="danger"
                    onClick={() => {
                      commit((g) =>
                        garden.example
                          ? {
                              ...g,
                              items: g.items.filter(
                                (i) => !i.id.startsWith("example-"),
                              ),
                              manual: g.manual.filter(
                                (k) =>
                                  !k
                                    .split("|")
                                    .some((id) => id.startsWith("example-")),
                              ),
                              dismissed: g.dismissed.filter(
                                (k) =>
                                  !k
                                    .split("|")
                                    .some((id) => id.startsWith("example-")),
                              ),
                              example: false,
                            }
                          : { ...emptyGarden(), settings: g.settings },
                      )
                        .then(() => {
                          resetScope();
                          setModal(null);
                          tell("A little space for something new.");
                        })
                        .catch(() => {});
                    }}
                  >
                    {garden.example
                      ? "Remove example items"
                      : "Delete everything"}
                  </button>
                  <button onClick={() => setConfirmClear(false)}>Cancel</button>
                </div>
              </div>
            ) : (
              <button
                className="text-button"
                onClick={() => setConfirmClear(true)}
              >
                {garden.example
                  ? "Remove example collection"
                  : "Clear my garden"}
              </button>
            )}
            {!garden.items.length && (
              <button
                className="text-button"
                onClick={() =>
                  commit((g) => ({ ...exampleGarden(), settings: g.settings }))
                    .then(() => {
                      setModal(null);
                      resetScope();
                    })
                    .catch(() => {})
                }
              >
                Load the example garden
              </button>
            )}
          </section>
        </Modal>
      )}
      {modal?.kind === "import" && (
        <Modal
          title="Bring your garden home."
          onClose={() => setModal("settings")}
        >
          <p className="subtle">
            This export contains {modal.data.items.length} items. Importing
            replaces the current garden, including its connections and
            preferences.
          </p>
          <p>Export your current garden first if you want to keep it.</p>
          <div className="button-row">
            <button className="secondary" onClick={exportGarden}>
              Export current garden
            </button>
            <button
              className="primary"
              onClick={() => {
                commit(() => modal.data)
                  .then(() => {
                    resetScope();
                    setModal(null);
                    tell("Your garden is home.");
                  })
                  .catch(() => {});
              }}
            >
              Replace with imported garden
            </button>
          </div>
        </Modal>
      )}
      <input
        ref={importInput}
        hidden
        type="file"
        accept=".json,application/json"
        aria-label="Import garden file"
        onChange={(e) => importGarden(e.target.files[0])}
      />
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
