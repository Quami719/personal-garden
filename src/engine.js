import {preservedGardenPreferences} from './garden/preferences.js';
import {preservedAtlasPreferences} from './atlas-preferences.js';
import {normalizePrivacy} from './privacy.js';
import {validateDiscoveryIntents,validateRediscoveryLedger} from './rediscovery-state.js';
import {textInput,validateContext} from './spark-text.js';
import {validateStellarActivity} from './stellar-events.js';
import {placeSpatialSpark,freshSpatialLayout} from './spatial-layout.js';
import {embeddingSpace,validEmbeddingMetadata} from './embedding-metadata.js';
import {COLLECTION_SCHEMA} from './domain.js';
import {assertCanonicalCollectionFields} from './legacy/personal-garden-v1.js';
export {COLLECTION_SCHEMA} from './domain.js';
export const emptyCollection = () => ({
  schema: COLLECTION_SCHEMA,
  sparks: [],
  manualThreads: [],
  dismissedThreads: [],
  settings: { theme: "dark", reducedMotion: false },
  example: false,
});
const stops = new Set(
  "a an the and or for from to of on in at is it its this that with as by my me i we our into through how what about your you be are was were not just can but has have had all more some one when where".split(
    " ",
  ),
);
export function tokens(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter(
    (t) => !stops.has(t),
  );
}
export function cosine(a, b) {
  if (!a?.length || a.length !== b?.length) return 0;
  let dot = 0,
    aa = 0,
    bb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    aa += a[i] ** 2;
    bb += b[i] ** 2;
  }
  return aa && bb ? Math.max(0, Math.min(1, dot / Math.sqrt(aa * bb))) : 0;
}
export function lexical(a, b) {
  const aa = new Set(tokens(a)),
    bb = new Set(tokens(b));
  if (!aa.size || !bb.size) return 0;
  return [...aa].filter((t) => bb.has(t)).length / Math.sqrt(aa.size * bb.size);
}
export const pairKey = (a, b) => [a, b].sort().join("|");
export function buildThreads(collection, {affectedIds}={}) {
  const { sparks, manualThreads, dismissedThreads } = collection,
    hidden = new Set(dismissedThreads),
    pinned = new Set(manualThreads),
    threads = [];
  const features=sparks.map(spark=>({words:new Set(tokens(textInput(spark))),periods:new Set((spark.visits||[]).map(t=>Math.floor(t/1800000))),textSpace:embeddingSpace(spark,'text'),visualSpace:embeddingSpace(spark,'visual')}));
  const affected=affectedIds?new Set(affectedIds):null;
  const affectedIndices=affected?sparks.flatMap((spark,index)=>affected.has(spark.id)?[index]:[]):null;
  for (let i = 0; i < sparks.length; i++) {
    const targets=affected&&!affected.has(sparks[i].id)?affectedIndices:null;
    for (let next=targets?0:i+1;next<(targets?targets.length:sparks.length);next++) {
      const j=targets?targets[next]:next;if(j<=i)continue;
      const a = sparks[i],
        b = sparks[j],
        key = pairKey(a.id, b.id);
      if (hidden.has(key)) continue;
      const hours = Math.abs(a.created - b.created) / 3600000;
      const temporal = Math.exp(-hours / 18);
      const embedded =
        !!features[i].textSpace&&features[i].textSpace===features[j].textSpace;
      const textual = embedded
        ? cosine(a.textVector, b.textVector)
        : (features[i].words.size&&features[j].words.size?[...features[i].words].filter(t=>features[j].words.has(t)).length/Math.sqrt(features[i].words.size*features[j].words.size):0);
      const visualEmbedded =
        !!features[i].visualSpace&&features[i].visualSpace===features[j].visualSpace;
      const visual = visualEmbedded
        ? cosine(a.imageVector, b.imageVector)
        : cosine(a.colors, b.colors);
      const av=features[i].periods,bv=features[j].periods,
        shared = [...av].filter((p) => bv.has(p)).length;
      const behavioral = Math.min(1, shared / 5),
        isManual = pinned.has(key);
      const strength = isManual
        ? 1
        : Math.min(
            1,
            Math.max(
              temporal * 0.56,
              textual * 0.95,
              visual * 0.8,
              behavioral * 0.9,
            ) +
              Math.min(temporal, textual) * 0.12,
          );
      if (strength < 0.13) continue;
      const evidence = [];
      if (hours < 1) evidence.push("Saved within the same hour");
      else if (hours < 48)
        evidence.push(`Saved ${Math.round(hours)} hours apart`);
      if (textual > 0.13)
        evidence.push(
          embedded
            ? "Similar text embeddings (local model)"
            : (a.context?.trim()||b.context?.trim()?"Shared words in saved text or Context":"Shared words in titles or notes"),
        );
      if (visual > 0.25)
        evidence.push(
          visualEmbedded
            ? "Similar visual embeddings (local model)"
            : "Similar image colors (local sample)",
        );
      if (shared)
        evidence.push(
          `Revisited in the same 30-minute period on ${shared} occasion${shared === 1 ? "" : "s"}`,
        );
      if (isManual) evidence.push("Connected by you");
      threads.push({
        key,
        source: a.id,
        target: b.id,
        temporal,
        textual,
        visual,
        behavioral,
        strength,
        isManual,
        textualEmbedded: !!embedded,
        visualEmbedded: !!visualEmbedded,
        evidence,
      });
    }
  }
  return threads.sort((a, b) => b.strength - a.strength);
}
export function buildConstellations(sparks, threads) {
  const parent = new Map(sparks.map((i) => [i.id, i.id]));
  const root = (id) => {
    while (parent.get(id) !== id) id = parent.get(id);
    return id;
  };
  const semantic = threads.filter(
    (e) =>
      e.textual > (e.textualEmbedded ? 0.65 : 0.23) ||
      e.visual > (e.visualEmbedded ? 0.87 : 0.78) ||
      e.isManual,
  );
  for (const e of semantic) {
    const a = root(e.source),
      b = root(e.target);
    if (a !== b) parent.set(b, a);
  }
  // Unconnected Sparks can still form a time-based Constellation.
  const connected = new Set(semantic.flatMap((e) => [e.source, e.target]));
  for (const e of threads.filter(
    (e) =>
      e.temporal > 0.93 && !connected.has(e.source) && !connected.has(e.target),
  )) {
    const a = root(e.source),
      b = root(e.target);
    if (a !== b) parent.set(b, a);
  }
  const constellations = new Map();
  for (const spark of sparks) {
    const id = root(spark.id);
    if (!constellations.has(id)) constellations.set(id, []);
    constellations.get(id).push(spark);
  }
  return [...constellations.values()]
    .filter((g) => g.length > 1)
    .map((constellation) => {
      const freq = new Map();
      for (const spark of constellation)
        for (const word of new Set(tokens(spark.title)))
          freq.set(word, (freq.get(word) || 0) + 1);
      const words = [...freq]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .filter((x) => x[1] > 1)
        .slice(0, 2)
        .map((x) => x[0]);
      const label = words.length
        ? words.map((w) => w[0].toUpperCase() + w.slice(1)).join(" / ")
        : new Date(constellation[0].created).toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          });
      return {
        id: constellation.map((i) => i.id).sort()[0],
        label,
        ids: constellation.map((i) => i.id),
        position: [0, 1, 2].map(
          (k) => constellation.reduce((s, i) => s + i.position[k], 0) / constellation.length,
        ),
      };
    });
}
export function hash(text) {
  let n = 2166136261;
  for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0;
}
export function placeSpark(spark,sparks,threads){return placeSpatialSpark(spark,sparks,threads,hash(spark.id));}
export function layoutFreshCollection(sparks,threads){return freshSpatialLayout(sparks,threads,hash);}
export function prominenceIndex(threads) {
 const degrees=new Map();for(const thread of threads){degrees.set(thread.source,(degrees.get(thread.source)||0)+thread.strength);degrees.set(thread.target,(degrees.get(thread.target)||0)+thread.strength);}return degrees;
}
export const MAX_PROMINENCE=2.6;
export function prominence(spark, threads, degrees) {
  const degree = degrees ? degrees.get(spark.id)||0 : threads
    .filter((e) => e.source === spark.id || e.target === spark.id)
    .reduce((sum, e) => sum + e.strength, 0);
  return Math.min(
    MAX_PROMINENCE,
    1 +
      Math.log1p((spark.visits || []).length) * 0.22 +
      Math.log1p(degree) * 0.23,
  );
}
export function safeURL(value) {
  try {
    const u = new URL(value);
    return ["http:", "https:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}
const vector = (v) =>
  Array.isArray(v) &&
  v.length <= 2048 &&
  v.every(
    (n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 1e6,
  )
    ? v
    : undefined;
export function validateCollection(data) {
  if (
    data?.schema !== COLLECTION_SCHEMA ||
    !Array.isArray(data.sparks) ||
    data.sparks.length > 1000
  )
    throw new Error(
      "This is not a supported Lumari collection (up to 1,000 Sparks).",
    );
  assertCanonicalCollectionFields(data);
  const ids = new Set();
  const sparks = data.sparks.map((i) => {
    if (
      !i ||
      typeof i.id !== "string" ||
      !i.id ||
      i.id.length > 100 ||
      i.id.includes("|") ||
      ids.has(i.id) ||
      !["note", "link", "image"].includes(i.type)
    )
      throw new Error("Invalid or duplicate Spark in collection.");
    ids.add(i.id);
    if (
      typeof i.created !== "number" ||
      !Number.isFinite(i.created) ||
      Math.abs(i.created) > 8.64e15
    )
      throw new Error("Invalid Spark date.");
    const text = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
    const embeddedImage = (value, limit) => {
      if (!value) return "";
      if (
        typeof value !== "string" ||
        value.length > limit ||
        !/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,/.test(value)
      )
        throw new Error("Invalid or oversized embedded image.");
      return value;
    };
    const image = embeddedImage(i.image, 180_000_000);
    if (
      image &&
      !/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,/.test(image)
    )
      throw new Error(
        "Images must be embedded image data, not external tracking URLs.",
      );
    if (i.type === "link" && !safeURL(i.url))
      throw new Error("A saved link has an invalid URL.");
    const versioned={};
    for(const [metaKey,vectorKey,pendingKey] of [['textEmbedding','textVector','pendingTextEmbedding'],['imageEmbedding','imageVector','pendingImageEmbedding']]){
      if(i[metaKey]!==undefined){const v=vector(i[vectorKey]);if(!validEmbeddingMetadata(i[metaKey],v?.length))throw new Error('Invalid embedding provenance.');versioned[metaKey]={...i[metaKey]};}
      if(i[pendingKey]!==undefined){const pending=i[pendingKey],v=vector(pending?.vector);if(typeof pending?.key!=='string'||pending.key.length>100||!validEmbeddingMetadata(pending.metadata,v?.length))throw new Error('Invalid pending model migration.');versioned[pendingKey]={key:pending.key,vector:v,metadata:{...pending.metadata}};}
    }
    return {
      ...versioned,
      ...(i.discoveryIntents!==undefined?{discoveryIntents:validateDiscoveryIntents(i.discoveryIntents)}:{}),
      ...(i.stellarActivity!==undefined?{stellarActivity:validateStellarActivity(i.stellarActivity)}:{}),
      privacy:normalizePrivacy(i.privacy),
      id: i.id,
      type: i.type,
      title: text(i.title, 300),
      body: text(i.body, 20000),
      ...(i.context!==undefined?{context:validateContext(i.context)}:{}),
      url: safeURL(i.url),
      image,
      ...(i.thumbnail
        ? { thumbnail: embeddedImage(i.thumbnail, 4_000_000) }
        : {}),
      ...(i.originalImage
        ? { originalImage: embeddedImage(i.originalImage, 180_000_000) }
        : {}),
      ...(i.sourceURL ? { sourceURL: safeURL(i.sourceURL) } : {}),
      ...(i.imageSourceURL ? {imageSourceURL:safeURL(i.imageSourceURL)} : {}),
      ...(typeof i.chartId==='string'&&/^[a-zA-Z0-9-]{16,100}$/.test(i.chartId)?{chartId:i.chartId}:{}),
      ...Object.fromEntries(
        ["imageWidth", "imageHeight", "imageBytes", "originalBytes"]
          .filter((k) => Number.isFinite(i[k]) && i[k] > 0 && i[k] <= 1e10)
          .map((k) => [k, i[k]]),
      ),
      ...(i.animated ? { animated: true } : {}),
      ...(typeof i.textEmbeddingKey === "string"
        ? { textEmbeddingKey: i.textEmbeddingKey.slice(0, 100) }
        : {}),
      ...(typeof i.imageEmbeddingKey === "string"
        ? { imageEmbeddingKey: i.imageEmbeddingKey.slice(0, 100) }
        : {}),
      source: text(i.source, 500),
      created: i.created,
      visits: Array.isArray(i.visits)
        ? i.visits
            .filter((t) => typeof t === "number" && Number.isFinite(t))
            .slice(-500)
        : [],
      position:
        Array.isArray(i.position) &&
        i.position.length === 3 &&
        i.position.every((n) => Number.isFinite(n) && Math.abs(n) <= 10000)
          ? i.position
          : [
              (hash(i.id) % 100) - 50,
              (hash(i.id + "y") % 80) - 40,
              (hash(i.id + "z") % 70) - 35,
            ],
      colors: vector(i.colors),
      textVector: vector(i.textVector),
      imageVector: vector(i.imageVector),
    };
  });
  const pairs = (list) =>
    Array.isArray(list)
      ? [
          ...new Set(
            list
              .filter(
                (k) =>
                  typeof k === "string" &&
                  k.split("|").length === 2 &&
                  k.split("|").every((id) => ids.has(id)) &&
                  k.split("|")[0] !== k.split("|")[1],
              )
              .map((k) => pairKey(...k.split("|"))),
          ),
        ]
      : [];
  return {
    schema: COLLECTION_SCHEMA,
    sparks,
    ...(data.rediscoveryLedger!==undefined?{rediscoveryLedger:validateRediscoveryLedger(data.rediscoveryLedger,ids)}:{}),
    manualThreads: pairs(data.manualThreads),
    dismissedThreads: pairs(data.dismissedThreads),
    settings: {
      ...preservedGardenPreferences(data.settings),
      ...preservedAtlasPreferences(data.settings),
      theme: data.settings?.theme === "light" ? "light" : "dark",
      reducedMotion: !!data.settings?.reducedMotion,
      ...Object.fromEntries(
        ["keepOriginal", "textModelEnabled", "visualModelEnabled"]
          .filter((k) => typeof data.settings?.[k] === "boolean")
          .map((k) => [k, data.settings[k]]),
      ),
      ...(Number.isInteger(data.settings?.exampleLayoutVersion)&&data.settings.exampleLayoutVersion>=1&&data.settings.exampleLayoutVersion<=100?{exampleLayoutVersion:data.settings.exampleLayoutVersion}:{}),
      ...(data.settings?.exampleActivityVersion===1?{exampleActivityVersion:1}:{}),
    },
    example: !!data.example,
  };
}
export function deleteSpark(collection, id) {
  return {
    ...collection,
    sparks: collection.sparks.filter((i) => i.id !== id),
    manualThreads: collection.manualThreads.filter((p) => !p.split("|").includes(id)),
    dismissedThreads: collection.dismissedThreads.filter((p) => !p.split("|").includes(id)),
  };
}
export function displayThreads(sparks, threads, constellations, selected) {
  const membership = new Map(
    constellations.flatMap((g) => g.ids.map((id) => [id, g.id])),
  );
  const counts = new Map(),
    chosen = new Map(),
    bridges = new Map();
  const add = (e) => {
    if (chosen.has(e.key)) return;
    chosen.set(e.key, e);
    for (const id of [e.source, e.target])
      counts.set(id, (counts.get(id) || 0) + 1);
  };
  for (const e of threads) {
    const a = membership.get(e.source),
      b = membership.get(e.target);
    if (
      a &&
      b &&
      a !== b &&
      (e.behavioral >= 0.4 || e.temporal >= 0.7 || e.isManual)
    ) {
      const key = pairKey(a, b),
        score = Math.max(
          e.behavioral * 0.9,
          e.temporal * 0.56,
          e.isManual ? 1 : 0,
        );
      if (!bridges.has(key) || bridges.get(key).score < score)
        bridges.set(key, { thread: e, score });
    }
  }
  for (const { thread } of [...bridges.values()].sort(
    (a, b) => b.score - a.score,
  ))
    if (
      (counts.get(thread.source) || 0) < 3 &&
      (counts.get(thread.target) || 0) < 3
    )
      add(thread);
  for (const e of threads)
    if (
      e.source === selected ||
      e.target === selected ||
      ((counts.get(e.source) || 0) < 6 && (counts.get(e.target) || 0) < 6)
    )
      add(e);
  return [...chosen.values()];
}
