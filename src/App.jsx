import SparkPrivacy,{BulkPrivacy} from './SparkPrivacy.jsx';
import {applyPrivacyChange} from './privacy.js';
import {applyRediscoveries} from './rediscovery-state.js';
import {prepareDiscoveryIntents,finishDiscoveryIntents,discoveryCause} from './discovery-intents.js';
import SparkContext from './SparkContext.jsx';
import {withContext,textInput} from './spark-text.js';
import {chartActivity,quietCollectionActivity,stellarActivityDescription,currentStellarActivity,acknowledgeStellarActivity} from './stellar-events.js';
import React, { useEffect, useMemo, useRef, useState } from "react";
import Atlas from "./Atlas";
import {createNativeBackups} from './native-backup.js';
import {createThreadCache} from "./thread-cache.js";
import {createDerivedThreadPersistence} from './derived-threads.js';
import {useChartDelivery} from "./chart-capture";
import Preservation, {RecoveryPanel,maintainExternalBackup} from './PreservationSettings.jsx';
import {backupBlob,readBackup} from './backup';
import {clearGardenTransitions} from './Garden';
import Garden from './garden/OrganicGarden.jsx';
import {gardenPreferences} from './garden/preferences.js';
import {createGardenReadingState} from './garden/reading-state.js';
import {atlasPreferences} from './atlas-preferences.js';
import {createGardenPlanCache} from './garden-presentation.js';
import { gardenWeights } from "./garden-composition";
import { optimizeImage } from "./images";
import { storageRoom } from "./image-policy";
import { needsEmbedding, stageEmbedding, finalizeEmbeddings } from "./embedding-state";
import {PRODUCTION_MODELS} from './model-registry';
import {
  emptyCollection,
  buildThreads,
  buildConstellations,
  pairKey,
  placeSpark,
  layoutFreshCollection,
  safeURL,
  validateCollection,
  deleteSpark,
} from "./engine";
import { readCollection, writeCollection, imageColors, requestPersistentStorage, storageSettings, derivedThreadStorage, nativeStorage } from "./storage";
import { exampleCollection,refreshExampleLayout,refreshExampleActivity } from "./examples";
import "./style.css";
const nativeBackups=nativeStorage?createNativeBackups(window.webkit.messageHandlers.lumariStorage):null;
const dims = [
  ["all", "All Threads"],
  ["temporal", "Time"],
  ["visual", "Visual"],
  ["textual", "Text"],
  ["behavioral", "Behavior"],
];
async function prepareExampleCollection(){
 const collection=exampleCollection();collection.sparks=await Promise.all(collection.sparks.map(async spark=>spark.image?{...spark,colors:await imageColors(spark.image)}:spark));const positions=layoutFreshCollection(collection.sparks,buildThreads(collection));collection.sparks=collection.sparks.map(spark=>({...spark,position:positions.get(spark.id)}));return collection;
}
const dateFormatter=new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",year:"numeric"});
const date=t=>dateFormatter.format(new Date(t));
function Icon({ name, size = 18, ...props }) {
  if(name==="ascendantArc"||name==='chart'||name==='charted'){
    const file=name==="ascendantArc"?'ascendant-arc-neutral.svg':name==='charted'?'chart-saved-neutral.svg':size<=20?'chart-compact-neutral.svg':'chart-neutral.svg';
    const image=`url("${import.meta.env.BASE_URL}branding/${file}")`;
    return <span aria-hidden="true" {...props} className="identity-mark" style={{width:size,height:size,display:'inline-block',flexShrink:0,verticalAlign:'middle',backgroundColor:'currentColor',maskImage:image,WebkitMaskImage:image,maskSize:'contain',WebkitMaskSize:'contain',maskRepeat:'no-repeat',WebkitMaskRepeat:'no-repeat'}} />;
  }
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
function Modal({ title, onClose, children, wide = false, hideTitle = false }) {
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
      aria-label={title}
      className={wide ? "modal wide" : "modal"}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className={hideTitle?"modal-heading titleless":"modal-heading"}>
        {!hideTitle&&<h2>{title}</h2>}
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
function ChartDialog({ onClose, onSave, keepOriginal = false, sparks = [] }) {
  const [type, setType] = useState("note"),
    [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [url, setURL] = useState(""),
    [file, setFile] = useState(),
    [image, setImage] = useState(""),
    [asset, setAsset] = useState(null),
    [imageBusy, setImageBusy] = useState(false),
    [imageStatus, setImageStatus] = useState(""),
    [sourceURL, setSourceURL] = useState(""),
    [metadataStatus, setMetadataStatus] = useState("");
  const imageTask = useRef(),
    metadataTask = useRef();
  useEffect(
    () => () => {
      imageTask.current?.abort();
      metadataTask.current?.abort();
    },
    [],
  );
  const [error, setError] = useState(""),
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
        spark = {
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
      if (type === "image") {
        Object.assign(spark, asset, { sourceURL: safeURL(sourceURL) });
        spark.source = sourceURL
          ? safeURL(sourceURL)
            ? new URL(sourceURL).hostname
            : file.name
          : file.name;
      }
      await onSave(spark);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function pageDetails() {
    const address = safeURL(url);
    if (!address) {
      setError("Enter a full website address first.");
      return;
    }
    metadataTask.current?.abort();
    const task = new AbortController();
    metadataTask.current = task;
    const timer = setTimeout(() => task.abort(), 8000);
    setMetadataStatus("Asking this website for page details…");
    const capturedTitle = title,
      capturedBody = body;
    try {
      const response = await fetch(address, {
        mode: "cors",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: task.signal,
      });
      if (
        !response.ok ||
        !response.headers.get("content-type")?.includes("text/html")
      )
        throw new Error();
      const reader = response.body.getReader();
      let total = 0;
      const chunks = [];
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > 2 * 1024 * 1024) throw new Error();
          chunks.push(value);
        }
      } finally {
        await reader.cancel();
      }
      const doc = new DOMParser().parseFromString(
        await new Blob(chunks).text(),
        "text/html",
      );
      if (task.signal.aborted) return;
      const pageTitle =
        doc.querySelector('meta[property="og:title"]')?.content ||
        doc.querySelector("title")?.textContent ||
        "";
      const description =
        doc.querySelector(
          'meta[name="description"],meta[property="og:description"]',
        )?.content || "";
      setTitle((current) =>
        current === capturedTitle && !current
          ? pageTitle.trim().slice(0, 300)
          : current,
      );
      setBody((current) =>
        current === capturedBody && !current
          ? description.trim().slice(0, 20000)
          : current,
      );
      setMetadataStatus(
        pageTitle || description
          ? "Available page details filled in."
          : "No page details available. Your own words are optional.",
      );
    } catch {
      setMetadataStatus(
        "This website does not provide readable page details here. You can save the address on its own.",
      );
    } finally {
      clearTimeout(timer);
    }
  }
  async function choose(file) {
    imageTask.current?.abort();
    const task = new AbortController();
    imageTask.current = task;
    setError("");
    setFile(undefined);
    setImage("");
    setAsset(null);
    setImageStatus("");
    if (!file) return;
    setImageBusy(true);
    try {
      const result = await optimizeImage(file, {
        keepOriginal,
        signal: task.signal,
        onProgress: setImageStatus,
      });
      if (task.signal.aborted) return;
      setFile(file);
      setAsset(result);
      setImage(result.thumbnail);
      setImageStatus(
        `${result.animated ? "Animation preserved" : "Optimized locally"} · ${(result.imageBytes / 1024 / 1024).toFixed(2)} MB stored${keepOriginal ? " · original kept" : ""}`,
      );
    } catch (e) {
      if (!task.signal.aborted)
        setError(e.message || "This image could not be opened.");
    } finally {
      if (!task.signal.aborted) setImageBusy(false);
    }
  }
  return (
    <Modal title="Chart" hideTitle onClose={onClose}>
      <p className="subtle modal-intro">
        <strong className="chart-feature-name">Chart</strong> a thought, an image, a corner of the internet.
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
              onChange={(e) => {
                metadataTask.current?.abort();
                setMetadataStatus("");
                setURL(e.target.value);
              }}
              onPaste={(e) => {
                const html = e.clipboardData.getData("text/html");
                if (html) {
                  const doc = new DOMParser().parseFromString(
                      html,
                      "text/html",
                    ),
                    a = doc.querySelector("a[href]");
                  if (a && safeURL(a.getAttribute("href"))) {
                    e.preventDefault();
                    setURL(safeURL(a.getAttribute("href")));
                    if (!title)
                      setTitle((a.textContent || "").trim().slice(0, 300));
                    return;
                  }
                }
                const value = e.clipboardData.getData("text/plain");
                const lines = value
                    .split(/\r?\n/)
                    .map((x) => x.trim())
                    .filter(Boolean),
                  address = lines.find((x) => safeURL(x));
                if (address && lines.length > 1) {
                  e.preventDefault();
                  setURL(address);
                  if (!title) setTitle(lines.find((x) => x !== address) || "");
                }
              }}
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
                <small>PNG, JPEG, WebP or GIF · optimized locally</small>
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
        {type === "image" && (
          <>
            {imageStatus && (
              <p className="fine" role="status">
                {imageStatus}
              </p>
            )}
            {imageBusy && (
              <p className="fine" role="status">
                Optimizing image…{" "}
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    imageTask.current?.abort();
                    setImageBusy(false);
                    setImageStatus("Processing cancelled.");
                  }}
                >
                  Cancel
                </button>
              </p>
            )}
            <label>
              Original website <span className="optional">optional</span>
              <input
                type="url"
                placeholder="https://…"
                value={sourceURL}
                maxLength={2000}
                onChange={(e) => setSourceURL(e.target.value)}
              />
            </label>
            {sparks.some((i) => i.type === "link") && (
              <label>
                Use a saved website
                <select
                  value={sourceURL}
                  onChange={(e) => setSourceURL(e.target.value)}
                >
                  <option value="">Choose a website…</option>
                  {sparks
                    .filter((i) => i.type === "link")
                    .map((i) => (
                      <option key={i.id} value={i.url}>
                        {i.title}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </>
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
          {type === "note" ? "Your thought" : "Description"}
          {type !== "note" && <span className="optional">optional</span>}
          <textarea
            rows={type === "note" ? 6 : 3}
            placeholder={
              type === "note"
                ? "What’s on your mind?"
                : "A description of the original content"
            }
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={20000}
          />
        </label>
        {type === "link" && (
          <p className="fine">
            Source is filled from the address. Paste a title and address
            together to keep both. You can also paste a link from a webpage to
            keep its label.
            <button type="button" className="text-button" onClick={pageDetails}>
              Try page details
            </button>{" "}
            contacts only this website, without cookies. If browser security
            prevents access, save the address on its own.
            {metadataStatus && (
              <span role="status" className="chart-status">
                {metadataStatus}
              </span>
            )}
          </p>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="primary full" disabled={busy || imageBusy}>
          {busy ? "Charting…" : type === "image" ? "Chart this image" : type === "link" ? "Chart this page" : "Chart"}
          <Icon name="chart" />
        </button>
      </form>
    </Modal>
  );
}
export default function App() {
  const [collection, setCollection] = useState(null),
    [fatal, setFatal] = useState(""),
    [view, setView] = useState("atlas"),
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
    [importError, setImportError] = useState(""),
    [exploring, setExploring] = useState(false),
    [relatedLimit, setRelatedLimit] = useState(8),
    [pageVisible,setPageVisible] = useState(()=>!document.hidden);
  const current = useRef(),
    queue = useRef(Promise.resolve()),
    graph = useRef(),
    importInput = useRef(),
    modelAbort = useRef(),
    modelLock = useRef(false),
    modelPaused = useRef(new Set()),
    collectionEpoch = useRef(0),
    gardenScroll = useRef(0),
    gardenHost = useRef(),
    gardenLayout = useRef(),
    transitionTimer = useRef(),
    toastTimer = useRef(),
    contextDrafts = useRef(new Map());
  const [systemMotion, setSystemMotion] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const reducedMotion = systemMotion || collection?.settings.reducedMotion;
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)"),
      change = () => setSystemMotion(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const saved = await readCollection();
        let data=saved?validateCollection(saved):await prepareExampleCollection();
        if(!saved)await writeCollection(data);
        const refreshed=refreshExampleActivity(refreshExampleLayout(data));
        if(refreshed!==data){data=refreshed;await writeCollection(data);}
        const migrated=finalizeEmbeddings(finalizeEmbeddings(data,'text',PRODUCTION_MODELS.text),'visual',PRODUCTION_MODELS.visual);
        if(migrated!==data){data=migrated;await writeCollection(data);}
        const restoredThreads=await derivedThreads.current.load(data);
        if (live) {
          if(restoredThreads)threadCache.current.restore(data,restoredThreads);
          current.current = data;
          setCollection(data);
          (async()=>{if(!await storageSettings('persistentStorageRequested')) {
            await storageSettings('persistentStorageRequested',true);
            await requestPersistentStorage();
          }})().catch(()=>{});
        }
      } catch (e) {
        if (live) setFatal(`Your collection could not be opened: ${e.message}`);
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
    document.documentElement.dataset.theme = collection?.settings.theme || "dark";
    document.documentElement.dataset.motion = reducedMotion
      ? "reduced"
      : "full";
  }, [collection?.settings.theme, reducedMotion]);
  function tell(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4500);
  }
  function commit(transform, options = {}) {
    const operation = queue.current.then(async () => {
      const before=current.current,changed=transform(before);
      if(changed===before&&!options.chart)return before;
      const now=Date.now();let cause=options.discovery||null;
      if(cause?.kind==='context'&&!cause.sparkIds.some(id=>{const prior=before.sparks.find(spark=>spark.id===id),next=changed.sparks.find(spark=>spark.id===id);return prior&&next&&textInput(prior)!==textInput(next);}))cause=null;
      const prepared=prepareDiscoveryIntents(changed,cause,now,before);
      let next=validateCollection(finalizeEmbeddings(finalizeEmbeddings(prepared,'text',PRODUCTION_MODELS.text),'visual',PRODUCTION_MODELS.visual));
      const finished=finishDiscoveryIntents(before,next,now);next=finished.collection;
      if(cause||finished.causes.length||before.rediscoveryLedger||next.rediscoveryLedger){
        const priorThreads=threadCache.current(before),nextThreads=threadCache.current(next);
        next=validateCollection(applyRediscoveries(before,next,priorThreads,nextThreads,[...(cause?[cause]:[]),...finished.causes],now));
      }
      await writeCollection(next,options);
      current.current = next;
      setCollection(next);
      return next;
    });
    queue.current = operation.catch(() => {});
    return operation.catch((e) => {
      if(e.name!=='DuplicateChart')tell(`Could not save: ${e.message}. Your previous collection is intact.`);
      throw e;
    });
  }
  useEffect(()=>{
    if(!collection)return;
    const timer=setTimeout(()=>maintainExternalBackup(collection).catch(e=>tell(`External backup needs attention: ${e.message}`)),5000);
    return()=>clearTimeout(timer);
  },[collection]);
  function openPrivacy(sparks,label){setModal({kind:'privacy',snapshot:{label,sparks:sparks.map(s=>({id:s.id,title:s.title,privacy:s.privacy}))}});}
  const savePrivacy=(id,patch)=>commit(g=>applyPrivacyChange(g,[id],patch));
  const saveBulkPrivacy=(ids,patch,options)=>commit(g=>applyPrivacyChange(g,ids,patch,options));
  async function acceptRecovery(data){
    collectionEpoch.current++;contextDrafts.current.clear();modelAbort.current?.abort();current.current=data;setCollection(data);setFatal('');resetScope();setModal(null);tell('Collection restored from the selected recovery point.');
  }
  const threadCache=useRef();if(!threadCache.current)threadCache.current=createThreadCache();
  const gardenPlans=useRef();if(!gardenPlans.current)gardenPlans.current=createGardenPlanCache();
  const derivedThreads=useRef();if(!derivedThreads.current)derivedThreads.current=createDerivedThreadPersistence((_key,value)=>derivedThreadStorage(value),{encoding:nativeStorage?'base64':'array-buffer'});
  useChartDelivery({ready:!!collection,current:()=>current.current,commit,onError:tell,threadsForCollection:g=>threadCache.current(g)});
  const threads = useMemo(() => threadCache.current(collection), [collection]);
  const gardenReading=useRef();if(!gardenReading.current)gardenReading.current=createGardenReadingState();
  const reading=gardenReading.current({collection,threads,view,dimension,scope,from,to,query});
  const gardenThreads=view==='garden'?reading.threads:threads;
  useEffect(()=>{
    if(!collection)return;const task=new AbortController();let timer,idle;
    const save=()=>derivedThreads.current.save(collection,threads,{signal:task.signal});
    const schedule=()=>{clearTimeout(timer);if(document.hidden)return;timer=setTimeout(()=>{if(globalThis.requestIdleCallback)idle=requestIdleCallback(save,{timeout:5000});else save();},1500);};
    const visibility=()=>{if(document.hidden){clearTimeout(timer);if(idle!==undefined)globalThis.cancelIdleCallback?.(idle);}else schedule();};
    document.addEventListener('visibilitychange',visibility);schedule();return()=>{task.abort();clearTimeout(timer);if(idle!==undefined)globalThis.cancelIdleCallback?.(idle);document.removeEventListener('visibilitychange',visibility);};
  },[collection,threads]);
  const constellations = useMemo(
    () => (collection ? buildConstellations(collection.sparks, threads) : []),
    [collection?.sparks, threads],
  );
  const spark = collection?.sparks.find((i) => i.id === selected);
  const related = useMemo(
    () =>
      selected
        ? threads.filter((e) => e.source === selected || e.target === selected)
        : [],
    [threads, selected],
  );
  const scopeIds = useMemo(() => {
    if (!scope) return null;
    if (scope.kind === "constellation") return scope.ids;
    return [
      scope.id,
      ...gardenThreads
        .filter(
          (e) =>
            (e.source === scope.id || e.target === scope.id) &&
            (dimension === "all" || e[dimension] > 0.18),
        )
        .map((e) => (e.source === scope.id ? e.target : e.source)),
    ];
  }, [scope, gardenThreads, dimension]);
  const visible = useMemo(() => {
    if (!collection) return [];
    let result = collection.sparks;
    if (scopeIds) result = result.filter((i) => scopeIds.includes(i.id));
    if (dimension !== "all" && scope?.kind !== "spark") {
      const candidates = gardenThreads.filter(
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
        `${i.title} ${i.body} ${i.context||''} ${i.source}`.toLowerCase().includes(q),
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
  }, [collection, scopeIds, dimension, query, from, to, gardenThreads, scope]);
  const focusIds = useMemo(
    () =>
      scope || query || from || to || dimension !== "all"
        ? visible.map((i) => i.id)
        : null,
    [scope, query, from, to, dimension, visible],
  );
  function dismissDetails() {
    setSelected(null);
    setConfirmDelete(false);
    setConnect("");
  }
  async function select(id) {
    setExploring(true);
    setRelatedLimit(8);
    graph.current?.centerOn(id);
    setSelected(id);
    setConfirmDelete(false);
    setConnect("");
    try {
      await commit((g) => ({
        ...g,
        sparks: g.sparks.map((i) =>
          i.id === id
            ? { ...acknowledgeStellarActivity(i), visits: [...(i.visits || []), Date.now()].slice(-500) }
            : i,
        ),
      }),{discovery:discoveryCause('visit',[id])});
    } catch {}
  }
  function selectConstellation(constellation) {
    setExploring(true);
    setSelected(null);
    setScope({ kind: "constellation", ids: constellation.ids, label: constellation.label });
    setDimension("all");
    graph.current?.focus(constellation.position,constellation.ids);
    tell(`${constellation.label} · ${constellation.ids.length} connected Sparks`);
  }
  function switchView(next) {
    if (view === "garden")
      gardenScroll.current = gardenHost.current?.scrollTop || 0;
    if (next === view) return;
    if(next==="atlas"&&!reducedMotion)gardenLayout.current?.collapse();
    if(next==="garden")clearGardenTransitions();
    if (next === "garden" && selected && !scope) {
      setScope({ kind: "spark", id: selected, label: spark?.title });
    }
    if (!reducedMotion) {
      setTransition(true);
      clearTimeout(transitionTimer.current);
      transitionTimer.current = setTimeout(() => setTransition(false), 650);
    }
    setView(next);
  }
  function clearAtlasSelection() {
    setScope(null);
    dismissDetails();
    setQuery("");
    setFrom("");
    setTo("");
    setDimension("all");
  }
  function resetScope() {
    setExploring(false);
    clearAtlasSelection();
    graph.current?.reset();
  }
  async function saveContext(id,value,epoch){
    if(epoch!==collectionEpoch.current)return;
    await commit(g=>{if(epoch!==collectionEpoch.current)return g;const previous=g.sparks.find(spark=>spark.id===id);if(!previous)return g;const changed=withContext(previous,value);return changed===previous?g:{...g,sparks:g.sparks.map(spark=>spark.id===id?changed:spark)};},{discovery:discoveryCause('context',[id])});
    if(epoch===collectionEpoch.current&&contextDrafts.current.get(id)===value)contextDrafts.current.delete(id);
  }
  async function saveSpark(saved) {
    saved={...saved,stellarActivity:chartActivity(saved)};
    if (current.current.sparks.length >= 1000)
      throw new Error(
        "This prototype supports up to 1,000 Sparks. Export or remove Sparks before adding more.",
      );
    await commit((g) => {
      const pending = { ...g, sparks: [...g.sparks, saved] };
      saved.position = placeSpark(saved, g.sparks, threadCache.current(pending));
      return { ...pending, example: g.example };
    },{discovery:discoveryCause('chart',[saved.id],'chart:'+saved.id)});
    tell("Charted.");
    setSelected(saved.id);
    setExploring(true);graph.current?.centerOn(saved.id,saved.position);
  }
  async function exportCollection() {
    try {
      const blob=backupBlob(current.current),name=`lumari-${new Date().toISOString().slice(0,10)}.json`;
      if(nativeBackups){const result=await nativeBackups.exportBlob(blob,name);tell(result.completed?'Collection exported.':'Export cancelled.');return;}
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      tell('Collection exported.');
    }catch(e){setImportError(e.message);tell(e.message);}
  }
  async function chooseImport(){
    if(!nativeBackups){importInput.current.click();return;}
    setImportError('');
    try{const file=await nativeBackups.pickImport();if(file)await importCollection(file);}catch(e){setImportError(`Could not import: ${e.message}`);}
  }
  async function importCollection(file) {
    if (!file) return;
    setImportError("");
    try {
      await storageRoom(file.size);
      const data=await readBackup(file);
      setModal({ kind: "import", data });
    } catch (e) {
      setImportError(`Could not import: ${e.message}`);
    } finally {
      if(importInput.current)importInput.current.value = "";
    }
  }
  async function runModels(kind, automatic = false) {
    if (modelLock.current) return;
    modelLock.current = true;
    setModelBusy(true);
    modelAbort.current = new AbortController();
    if (!automatic) modelPaused.current.delete(kind);
    const epoch = collectionEpoch.current;
    try {
      setModelStatus(
        automatic ? "Updating local Threads…" : "Preparing local model…",
      );
      if(!automatic && epoch===collectionEpoch.current)await commit(g=>({...g,settings:{...g.settings,[kind==='text'?'textModelEnabled':'visualModelEnabled']:true}}));
      const { enrich } = await import("./models");
      const vectors = await enrich(
        current.current.sparks,
        kind,
        setModelStatus,
        modelAbort.current.signal,
        {
          allowDownload: !automatic,
          onResult: async (id, key, vector, metadata, input) => {
            if (epoch === collectionEpoch.current)
              await commit((g) => finalizeEmbeddings(stageEmbedding(g,id,kind,key,vector,metadata,input),kind,PRODUCTION_MODELS[kind]));
          },
        },
      );
      if (!automatic && epoch === collectionEpoch.current)
        await commit((g) => ({
          ...g,
          settings: {
            ...g.settings,
            [kind === "text" ? "textModelEnabled" : "visualModelEnabled"]: true,
          },
        }));
      setModelStatus(
        `${kind === "text" ? "Text" : "Visual"} connections up to date · ${vectors.size} new Sparks. Automatic updates use the downloaded model.`,
      );
    } catch (e) {
      if(!document.hidden)modelPaused.current.add(kind);
      setModelStatus(
        modelAbort.current.signal.aborted
          ? (document.hidden?"Processing paused while this page is hidden. It resumes when you return.":"Processing paused. Completed Sparks are saved. Run the model to resume.")
          : `Local model unavailable: ${e.message}. Lightweight scoring is active. Use Download & run to restore missing files or retry.`,
      );
    } finally {
      modelLock.current = false;
      setModelBusy(false);
    }
  }
  useEffect(() => {
    if (!collection || modelBusy || !pageVisible) return;
    const kind = ["text", "visual"].find(
      (k) =>
        collection.settings[
          k === "text" ? "textModelEnabled" : "visualModelEnabled"
        ] &&
        !modelPaused.current.has(k) &&
        collection.sparks.some((i) => needsEmbedding(i, k,PRODUCTION_MODELS[k])),
    );
    if (!kind) return;
    const timer = setTimeout(() => runModels(kind, true), 900);
    return () => clearTimeout(timer);
  }, [collection, modelBusy, pageVisible]);
  useEffect(()=>{
    const hidden=()=>{setPageVisible(!document.hidden);if(document.hidden){modelAbort.current?.abort();import('./models').then(m=>m.releaseModels()).catch(()=>{});}};
    document.addEventListener('visibilitychange',hidden);return()=>document.removeEventListener('visibilitychange',hidden);
  },[]);
  useEffect(()=>{
    if(modelBusy)return;
    const timer=setTimeout(()=>import('./models').then(m=>m.releaseModels()).catch(()=>{}),30000);
    return()=>clearTimeout(timer);
  },[modelBusy]);
  useEffect(() => {
    if (view !== "garden") return;
    const frame = requestAnimationFrame(() => {
      if (gardenHost.current)
        gardenHost.current.scrollTop = gardenScroll.current;
    });
    return () => cancelAnimationFrame(frame);
  }, [view]);
  useEffect(() => {
    if (reducedMotion)
      document.getAnimations().forEach((animation) => animation.cancel());
  }, [reducedMotion]);
  // Freeze weights during background visit/model writes; deliberate filters,
  // collection edits and manual Thread decisions refresh them.
  const weights = useMemo(
    () =>
      gardenWeights(collection?.sparks || [], gardenThreads, {
        dimension,
        anchor: scope?.kind === "spark" ? scope.id : null,
        time: from
          ? new Date(`${from}T12:00:00`).getTime()
          : to
            ? new Date(`${to}T12:00:00`).getTime()
            : null,
      }),
    [reading.key],
  );
  if (fatal)
    return (
      <main className="loading">
        <h1>Let’s reopen Lumari.</h1>
        <p role="alert">{fatal}</p>
        <p>
          Check that browser storage is enabled, then reload. Existing data has
          not been replaced.
        </p>
        <button onClick={() => location.reload()}>Reload Lumari</button>
        <RecoveryPanel onRestore={acceptRecovery}/>
      </main>
    );
  if (!collection)
    return (
      <main className="loading">
        <Icon name="ascendantArc" size={42} />
        <p>Opening Lumari…</p>
      </main>
    );
  const gardenTitle =
    scope?.label || (query ? "A little closer." : "Everything you keep.");
  return (
    <div
      className={`app ${view} ${spark ? "has-detail" : ""} ${transition ? "transforming" : ""}`}
    >
      <header className="topbar">
        <button
          className="brand"
          aria-label="Lumari home"
          onClick={() => {
            resetScope();
            setView("atlas");
          }}
        >
          <Icon name="ascendantArc" size={29} />
          <span>
            Lumari
            <span className="brand-sub">A constellation of you.</span>
          </span>
        </button>
        <nav className="view-switch" aria-label="View">
          <button
            className={view === "atlas" ? "active" : ""}
            aria-pressed={view === "atlas"}
            onClick={() => switchView("atlas")}
          >
            <Icon name="ascendantArc" />
            Atlas
          </button>
          <button
            className={view === "garden" ? "active" : ""}
            aria-pressed={view === "garden"}
            onClick={() => switchView("garden")}
          >
            <Icon name="grid" />
            Garden
          </button>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button theme-toggle"
            aria-label={`Switch to ${collection.settings.theme === "dark" ? "Ink light" : "Night Sky dark"} theme`}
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
            <Icon name={collection.settings.theme === "dark" ? "sun" : "moon"} />
          </button>
          <button
            className="icon-button"
            aria-label="Lumari settings"
            onClick={() => {
              setModal("settings");
              setConfirmClear(false);
            }}
          >
            <Icon name="settings" />
          </button>
          <button
            className="primary chart-button"
            aria-label="Chart"
            onClick={() => setModal("capture")}
          >
            <Icon name="chart" />
          </button>
        </div>
      </header>
      <main>
        <Atlas
          ref={graph}
          sparks={collection.sparks}
          threads={threads}
          constellations={constellations}
          selected={selected}
          focusedIds={focusIds}
          theme={collection.settings.theme}
          settings={collection.settings}
          reducedMotion={reducedMotion}
          active={view === "atlas"}
          panMode={panMode}
          onExplore={() => setExploring(true)}
          onSelect={select}
          onDismiss={dismissDetails}
          onClearSelection={clearAtlasSelection}
          onConstellation={selectConstellation}
          onError={(message) => {
            tell(message);
            setView("garden");
          }}
        />
        {view === "atlas" && (
          <>
            <section
              className={`atlas-intro ${exploring ? "quiet" : ""}`}
              inert={exploring ? true : undefined}
              aria-hidden={exploring}
            >
              <p className="eyebrow">
                {scope ? "FOLLOW YOUR CURIOSITY" : "YOUR ATLAS"}
              </p>
              <h1>
                {scope ? (
                  <>
                    {scope.label}
                    <span className="intro-count">
                      {visible.length} connected Sparks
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
                  Show the whole Atlas
                </button>
              )}
            </section>
            <div className="atlas-search">
              <Icon name="search" />
              <input
                aria-label="Search your Sparks"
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
                <p className="fine">{visible.length} matching Sparks</p>
                {visible.slice(0, 6).map((i) => (
                  <button key={i.id} onClick={() => select(i.id)}>
                    <Icon name={i.type} />
                    {i.title}
                  </button>
                ))}
                {visible.length > 6 && (
                  <button onClick={() => switchView("garden")}>
                    See all matches in Garden
                  </button>
                )}
              </div>
            )}
            {scope?.kind==='constellation'&&<button className="text-button constellation-privacy-action" onClick={()=>openPrivacy(collection.sparks.filter(s=>scope.ids.includes(s.id)),`Constellation: ${scope.label}`)}>Manage Constellation visibility</button>}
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
                aria-label="Reset camera to full Atlas"
                title="Reset camera"
                onClick={resetScope}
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
            {collection.sparks.length === 0 && (
              <section className="empty-atlas">
                <Icon name="ascendantArc" size={54} />
                <h2>
                  Every Atlas begins
                  <br />
                  with a single thing.
                </h2>
                <p>Keep a thought. The connections come later.</p>
                <button className="primary" onClick={() => setModal("capture")}>
                  Chart
                  <Icon name="chart" />
                </button>
              </section>
            )}
          </>
        )}
        {view === "garden" && (
          <section
            className="garden-content"
            ref={(node) => {
              gardenHost.current = node;
              if (node && !node.dataset.restored) {
                node.dataset.restored = "true";
                node.scrollTop = gardenScroll.current;
              }
            }}
            onScroll={(e) => {
              gardenScroll.current = e.currentTarget.scrollTop;
            }}
            aria-label="Garden collection"
          >
            <div className="garden-heading">
              <p className="eyebrow">
                {scope ? "A THREAD FROM YOUR GARDEN" : "YOUR COLLECTED WORLD"}
              </p>
              <h1>{gardenTitle}</h1>
              <p className="subtle">
                {visible.length} {visible.length === 1 ? "Spark" : "Sparks"} to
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
            <div className="garden-controls">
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
                  aria-label="Search Garden"
                  placeholder="Find something…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
            </div>
            <button className="text-button garden-privacy-action" onClick={()=>openPrivacy(visible,scope?.kind==='constellation'?`Garden in ${scope.label}`:'Current filtered Garden')}>Manage visibility ({visible.length})</button>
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
            <Garden
              ref={gardenLayout}
              sparks={visible}
              threads={gardenThreads}
              dimension={dimension}
              compositionKey={JSON.stringify([dimension,scope?.kind,scope?.id,scope?.ids,from,to,query])}
              settings={collection.settings}
              initialScroll={gardenScroll.current}
              selectedId={selected}
              planCache={gardenPlans.current}
              weights={weights}
              transition={transition}
              reducedMotion={reducedMotion}
              project={(id) => graph.current?.project(id)}
              onOpen={select}
              onManageVisibility={(spark)=>openPrivacy([spark],spark.title||'Selected Spark')}
            />
            {!visible.length && (
              <div className="empty-state">
                <Icon name="ascendantArc" size={36} />
                <h2>
                  {collection.sparks.length
                    ? "Nothing here just yet."
                    : "A little space to begin."}
                </h2>
                <p>
                  {collection.sparks.length
                    ? "Try another thread or clear your filters."
                    : "Save your first thought, image, or website."}
                </p>
                <button
                  className="text-button"
                  onClick={
                    collection.sparks.length ? resetScope : () => setModal("capture")
                  }
                >
                  {collection.sparks.length ? "Clear all filters" : "Chart"}
                </button>
              </div>
            )}
          </section>
        )}
        {spark && (
          <aside className="detail-panel" aria-label="Selected Spark">
            <div className="detail-top">
              <span className="eyebrow">
                {spark.type === "note"
                  ? "A THOUGHT"
                  : spark.type === "image"
                    ? "AN IMAGE"
                    : "A DISCOVERY"}
              </span>
              <div className="detail-top-actions"><SparkPrivacy key={spark.id} spark={spark} onSave={savePrivacy} mode="visibility"/>
              <button
                className="icon-button"
                aria-label="Close Spark details"
                onClick={dismissDetails}
              >
                <Icon name="close" />
              </button></div>
            </div>
            <div className="detail-scroll">
              {spark.image && (
                <img
                  className="detail-image"
                  src={spark.image}
                  alt={spark.title}
                />
              )}
              <h2>{spark.title}</h2>
              <p className="detail-date">
                {date(spark.created)} · {(spark.visits || []).length} visits
              </p>
              {spark.body && <p className="detail-body">{spark.body}</p>}
              {spark.originalImage && (
                <a
                  className="source-link"
                  href={spark.originalImage}
                  download={spark.source || "original-image"}
                >
                  Download original image <Icon name="download" size={14} />
                </a>
              )}
              {spark.imageSourceURL && <a className="source-link" href={spark.imageSourceURL} target="_blank" rel="noopener noreferrer">Image source <Icon name="external" size={14}/></a>}
              {spark.sourceURL && (
                <a
                  className="source-link"
                  href={safeURL(spark.sourceURL)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Original website <Icon name="external" size={14} />
                </a>
              )}
              {spark.url && (
                <a
                  className="source-link"
                  href={safeURL(spark.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => select(spark.id)}
                >
                  Visit {new URL(spark.url).hostname}
                  <Icon name="external" size={14} />
                </a>
              )}
              <p className="fine">
                Source: {spark.source || "Personal collection"}
              </p>
              <SparkContext key={`${collectionEpoch.current}:${spark.id}`} spark={spark} epoch={collectionEpoch.current}
                initialDraft={contextDrafts.current.get(spark.id)} onDraft={(id,value)=>contextDrafts.current.set(id,value)} onSave={saveContext}/>
              <SparkPrivacy key={spark.id} spark={spark} onSave={savePrivacy}/>
              {stellarActivityDescription(spark)&&<p className="fine" data-stellar-description>{stellarActivityDescription(spark)}</p>}
              <div className="connections-heading">
                <h3>Threads to follow</h3>
                <span>{related.length}</span>
              </div>
              <p className="fine">
                Evidence of a Thread. The meaning is yours.
              </p>
              <div className="relationship-list">
                {related.slice(0, relatedLimit).map((e) => {
                  const other = collection.sparks.find(
                    (i) =>
                      i.id === (e.source === spark.id ? e.target : e.source),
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
                      {currentStellarActivity(spark,Date.now())?.type==='rediscovery'&&spark.stellarActivity.threadKey===e.key&&<p className="fine emerging-thread">An emerging connection.</p>}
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
                            dismissedThreads: [...g.dismissedThreads, e.key],
                            manualThreads: g.manualThreads.filter((k) => k !== e.key),
                          }))
                            .then(() => tell("Thread dismissed."))
                            .catch(() => {})
                        }
                      >
                        Dismiss Thread
                      </button>
                    </div>
                  );
                })}
                {related.length > relatedLimit && (
                  <button
                    className="text-button"
                    onClick={() => setRelatedLimit((n) => n + 8)}
                  >
                    Show more threads ({related.length - relatedLimit})
                  </button>
                )}
                {!related.length && (
                  <p className="subtle">
                    No Threads yet. Keep charting, or make a Thread of
                    your own.
                  </p>
                )}
              </div>
              <button
                className="secondary full"
                onClick={() => {
                  setScope({ kind: "spark", id: spark.id, label: spark.title });
                  setDimension("all");
                  switchView("garden");
                }}
              >
                Explore related content
                <Icon name="grid" />
              </button>
              <label className="manual-label">
                Make a Thread
                <select
                  aria-label="Choose a Spark to connect"
                  value={connect}
                  onChange={(e) => setConnect(e.target.value)}
                >
                  <option value="">Choose another Spark…</option>
                  {collection.sparks
                    .filter((i) => i.id !== spark.id)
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
                    const key = pairKey(spark.id, connect);
                    commit((g) => ({
                      ...g,
                      manualThreads: [...new Set([...g.manualThreads, key])],
                      dismissedThreads: g.dismissedThreads.filter((k) => k !== key),
                    }),{discovery:discoveryCause('manual',[spark.id,connect])})
                      .then(() => {
                        setConnect("");
                        tell("Connected by you.");
                      })
                      .catch(() => {});
                  }}
                >
                  Connect these Sparks
                </button>
              )}
              {confirmDelete ? (
                <div className="confirm-delete">
                  <p>Delete this Spark and its Threads?</p>
                  <button
                    className="danger"
                    onClick={() => {
                      commit((g) => deleteSpark(g, spark.id))
                        .then(() => {
                          setSelected(null);
                          setConfirmDelete(false);
                          tell("Spark deleted.");
                        })
                        .catch(() => {});
                    }}
                  >
                    Delete Spark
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
                  Delete Spark
                </button>
              )}
            </div>
          </aside>
        )}
      </main>
      {modelBusy && modal !== "settings" && (
        <div className="model-indicator" role="status">
          Updating local Threads…
          <button
            onClick={() => {
              modelPaused.current.add("text");
              modelPaused.current.add("visual");
              modelAbort.current?.abort();
            }}
          >
            Pause
          </button>
        </div>
      )}
      <footer className="footer">
        <div className="collection-meta">
          <span className="privacy-dot" />
          Local to this browser<span className="meta-separator">/</span>
          <span>{collection.sparks.length} Sparks</span>
          <span className="meta-separator">/</span>
          <span>{constellations.length} emerging Constellations</span>
        </div>
        {collection.example && (
          <button
            className="example-label"
            onClick={() => {
              setModal("settings");
              setConfirmClear(false);
            }}
          >
            Exploring example Sparks <span>Make it yours</span>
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
        <ChartDialog
          onClose={() => setModal(null)}
          onSave={saveSpark}
          keepOriginal={!!collection.settings.keepOriginal}
          sparks={collection.sparks}
        />
      )}
      {modal === "help" && (
        <Modal title="Follow your curiosity." onClose={() => setModal(null)}>
          <p className="subtle">
            Each point is a Spark you’ve charted. Each Thread is a relationship.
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
              Select a Spark or a Constellation label. Garden offers a
              keyboard-accessible view of every Spark.
            </dd>
            <dt>Find your way back</dt>
            <dd>
              Double-click empty space to clear Spark or Constellation selection. The circular reset control clears selection and restores the full Atlas. Switching views
              keeps your camera position.
            </dd>
            <dt>Understand a thread</dt>
            <dd>
              Open a Spark to see the evidence and each relationship dimension.
              Dismiss a thread or create one yourself.
            </dd>
          </dl>
          <button className="secondary full" onClick={() => setModal(null)}>
            Back to wandering
          </button>
        </Modal>
      )}
      {modal?.kind==='privacy'&&<Modal title="Manage visibility" onClose={()=>setModal(null)} wide><BulkPrivacy snapshot={modal.snapshot} onApply={saveBulkPrivacy} onClose={()=>setModal(null)}/></Modal>}
      {modal === "settings" && (
        <Modal title="Lumari settings" onClose={() => setModal(null)} wide>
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
                    className={collection.settings.theme === key ? "active" : ""}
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
            <h3>Atlas</h3>
            <div className="settings-row"><label htmlFor="atlas-chromatic-preference">Chromatic affinity</label><select id="atlas-chromatic-preference" className="garden-appearance-select" aria-label="Chromatic affinity" value={atlasPreferences(collection.settings).chromaticAffinity?'on':'off'} onChange={event=>{const chromaticAffinity=event.target.value==='on';commit(g=>({...g,settings:{...g.settings,chromaticAffinity}})).catch(()=>{});}}><option value="on">On</option><option value="off">Off</option></select></div>
            <div className="settings-row"><label htmlFor="atlas-label-preference">Label density</label><select id="atlas-label-preference" className="garden-appearance-select" aria-label="Label density" value={atlasPreferences(collection.settings).labelDensity} onChange={event=>{const labelDensity=event.target.value;commit(g=>({...g,settings:{...g.settings,labelDensity}})).catch(()=>{});}}><option value="minimal">Minimal</option><option value="adaptive">Adaptive</option><option value="expanded">Expanded</option></select></div>
            <div className="settings-row"><label htmlFor="atlas-stellar-preference">Stellar activity</label><select id="atlas-stellar-preference" className="garden-appearance-select" aria-label="Stellar activity" value={atlasPreferences(collection.settings).stellarActivity} onChange={event=>{const stellarActivity=event.target.value;commit(g=>({...g,settings:{...g.settings,stellarActivity}})).catch(()=>{});}}><option value="subtle">Subtle</option><option value="standard">Standard</option><option value="enhanced">Enhanced</option></select></div>
          </section>
          <section className="settings-section">
            <h3>Garden</h3>
            <div className="settings-row"><label htmlFor="garden-layout-preference">Layout</label><select id="garden-layout-preference" className="garden-appearance-select" aria-label="Garden layout" value={gardenPreferences(collection.settings).layout} onChange={event=>{const gardenLayout=event.target.value;commit(g=>({...g,settings:{...g.settings,gardenLayout}})).catch(()=>{});}}><option value="organic">Organic</option><option value="traditional">Traditional</option></select></div>
            <div className="settings-row"><label htmlFor="garden-header-preference">Image titles</label><select id="garden-header-preference" className="garden-appearance-select" aria-label="Garden image headers" value={gardenPreferences(collection.settings).appearance} onChange={event=>{const gardenAppearance=event.target.value;commit(g=>({...g,settings:{...g.settings,gardenAppearance}})).catch(()=>{});}}><option value="on-focus">On Focus</option><option value="always-visible">Always Visible</option><option value="image-only">Image Only</option></select></div>
            <p className="fine">Thoughts, poems and notes always show their text. Complete content is available when you open a Spark.</p>
          </section>
          <section className="settings-section">
            <h3>Privacy</h3>
            <p className="subtle">Every new Spark is Only me. Public is a local disclosure preference, not publication. All {collection.sparks.length} Sparks remain available to you.</p>
            <div className="privacy-selection-actions"><button className="text-button" onClick={()=>openPrivacy(collection.sparks,'Entire collection')}>Manage collection visibility</button><button className="text-button" onClick={()=>saveBulkPrivacy(collection.sparks.map(s=>s.id),{visibility:'private'}).then(()=>tell('Every Spark is Only me.')).catch(()=>{})}>Make every Spark private</button></div>
          </section>
          <section className="settings-section">
            <h3>Yours to keep</h3>
            <p className="subtle">
              Your content stays in this browser’s IndexedDB. No account,
              tracking, or background browsing collection. Changes preserve automatically.
              Clearing browser data removes both the collection and its local recovery points.
              External backups protect a separate copy. Other site addresses have separate collections.
            </p>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={!!collection.settings.keepOriginal}
                onChange={(e) => {
                  const value = e.target.checked;
                  commit((g) => ({
                    ...g,
                    settings: { ...g.settings, keepOriginal: value },
                  })).catch(() => {});
                }}
              />
              Keep original image
            </label>
            <p className="fine">
              Off by default. Display images and thumbnails are optimized
              locally. Animated images retain their animation. Originals use
              additional browser storage.
            </p>
            <div className="button-row">
              <button className="secondary" onClick={exportCollection}>
                <Icon name="download" />
                Export collection
              </button>
              <button
                className="secondary"
                onClick={chooseImport}
              >
                <Icon name="upload" />
                Import collection
              </button>
            </div>
            {importError && (
              <p className="error" role="alert">
                {importError}
              </p>
            )}
          </section>
          <Preservation collection={collection} onRestore={acceptRecovery}/>
          <section className="settings-section">
            <h3>
              A deeper kind of connection{" "}
              <span className="optional">optional</span>
            </h3>
            <p className="subtle">
              Lightweight scoring is already active. For richer similarity,
              download free AI models from Hugging Face. Text is about 24 MB;
              visual analysis about 25 MB. Downloads can take a few minutes. Inference
              runs on this device; your content is not uploaded. Models are
              cached by your browser when supported.
            </p>
            <div className="button-row">
              <button
                className="secondary"
                disabled={modelBusy || !collection.sparks.length}
                onClick={() => runModels("text")}
              >
                Download & run text model
              </button>
              <button
                className="secondary"
                disabled={modelBusy || !collection.sparks.some((i) => i.image)}
                onClick={() => runModels("visual")}
              >
                Download & run visual model
              </button>
            </div>
            {["text", "visual"].map((kind) => (
              <label className="checkbox" key={kind}>
                <input
                  type="checkbox"
                  checked={
                    !!collection.settings[
                      kind === "text"
                        ? "textModelEnabled"
                        : "visualModelEnabled"
                    ]
                  }
                  disabled={
                    modelBusy ||
                    !collection.settings[
                      kind === "text"
                        ? "textModelEnabled"
                        : "visualModelEnabled"
                    ]
                  }
                  onChange={(e) => {
                    const value = e.target.checked;
                    if (!value) modelAbort.current?.abort();
                    commit((g) => ({
                      ...g,
                      settings: {
                        ...g.settings,
                        [kind === "text"
                          ? "textModelEnabled"
                          : "visualModelEnabled"]: value,
                      },
                    })).catch(() => {});
                  }}
                />
                Automatic {kind} updates{" "}
                {collection.settings[
                  kind === "text" ? "textModelEnabled" : "visualModelEnabled"
                ]
                  ? "enabled"
                  : "— run the model to enable"}
              </label>
            ))}
            {modelStatus && (
              <p className="fine" role="status">
                {modelStatus}
              </p>
            )}
            {modelBusy && (
              <button
                className="text-button"
                onClick={() => {
                  modelPaused.current.add("text");
                  modelPaused.current.add("visual");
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
              {collection.example
                ? "The example collection is here to explore. Remove only its Sparks, or start with a completely empty collection."
                : "Remove all saved Sparks and Threads from this browser."}
            </p>
            {confirmClear ? (
              <div className="clear-confirm">
                <p>
                  {collection.example
                    ? "Remove the example Sparks? Your own Sparks will stay."
                    : "Delete everything? Export first if you want to keep a copy."}
                </p>
                <div className="button-row">
                  <button
                    className="danger"
                    onClick={() => {
                      collectionEpoch.current++;
                      modelAbort.current?.abort();
                      commit((g) =>
                        collection.example
                          ? {
                              ...g,
                              sparks: g.sparks.filter(
                                (i) => !i.id.startsWith("example-"),
                              ),
                              manualThreads: g.manualThreads.filter(
                                (k) =>
                                  !k
                                    .split("|")
                                    .some((id) => id.startsWith("example-")),
                              ),
                              dismissedThreads: g.dismissedThreads.filter(
                                (k) =>
                                  !k
                                    .split("|")
                                    .some((id) => id.startsWith("example-")),
                              ),
                              example: false,
                            }
                          : { ...emptyCollection(), settings: g.settings },
                      )
                        .then(() => {
                          resetScope();
                          setModal(null);
                          tell("A little space for something new.");
                        })
                        .catch(() => {});
                    }}
                  >
                    {collection.example
                      ? "Remove example Sparks"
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
                {collection.example
                  ? "Remove example collection"
                  : "Clear my collection"}
              </button>
            )}
            {!collection.sparks.length && (
              <button
                className="text-button"
                onClick={async()=>{try{const example=await prepareExampleCollection();await commit(g=>({...example,settings:{...g.settings,exampleLayoutVersion:example.settings.exampleLayoutVersion,exampleActivityVersion:example.settings.exampleActivityVersion}}));setModal(null);resetScope();}catch(e){tell(`Could not load the example collection: ${e.message}`);}}}
              >
                Load example Sparks
              </button>
            )}
          </section>
        </Modal>
      )}
      {modal?.kind === "import" && (
        <Modal
          title="Bring your Sparks home."
          onClose={() => setModal("settings")}
        >
          <p className="subtle">
            This export contains {modal.data.sparks.length} Sparks. Importing
            replaces the current collection, including its Threads and
            preferences.
          </p>
          <p>Export your current collection first if you want to keep it.</p>
          <div className="button-row">
            <button className="secondary" onClick={exportCollection}>
              Export current collection
            </button>
            <button
              className="primary"
              onClick={() => {
                collectionEpoch.current++;
                contextDrafts.current.clear();
                modelAbort.current?.abort();
                commit(() => quietCollectionActivity(modal.data))
                  .then(() => {
                    resetScope();
                    setModal(null);
                    tell("Your Sparks are home.");
                  })
                  .catch(() => {});
              }}
            >
              Replace with imported collection
            </button>
          </div>
        </Modal>
      )}
      <input
        ref={importInput}
        hidden
        type="file"
        accept=".json,application/json"
        aria-label="Import collection file"
        onChange={(e) => importCollection(e.target.files[0])}
      />
    </div>
  );
}
