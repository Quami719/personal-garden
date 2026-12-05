import test from "node:test";
import assert from "node:assert/strict";
import {
  imagePlan,
  inspectImage,
  storageRoom,
  MAX_IMAGE_BYTES,
} from "../src/image-policy.js";
import { gardenWeights, packCards } from "../src/garden-composition.js";
import {
  emptyCollection,
  buildThreads,
  buildConstellations,
  displayThreads,
  validateCollection,
  placeSpark,
} from "../src/engine.js";
import {
  embeddingKey,
  needsEmbedding,
  applyEmbedding,
} from "../src/embedding-state.js";
const spark = (id, rest = {}) => ({
  id,
  type: "note",
  title: id,
  body: "",
  created: 0,
  position: [0, 0, 0],
  visits: [],
  ...rest,
});
const thread = (a, b, rest = {}) => ({
  key: `${a}|${b}`,
  source: a,
  target: b,
  temporal: 0,
  textual: 0,
  visual: 0,
  behavioral: 0,
  strength: 0,
  ...rest,
});
test("48 MP photographs fit a 2560px display and 640px thumbnail; low-memory and hostile dimensions fail safely", () => {
  const plan = imagePlan(8000, 6000, 4);
  assert.deepEqual(plan.display, { width: 2560, height: 1920 });
  assert.deepEqual(plan.thumbnail, { width: 640, height: 480 });
  assert.throws(() => imagePlan(8000, 6000, 2), /decoding capacity/);
  assert.throws(() => imagePlan(100000, 100000));
  assert.ok(MAX_IMAGE_BYTES > 20 * 1024 * 1024);
});
test("header checks identify animation and image bounds before decoding", () => {
  const png = new Uint8Array(64),
    v = new DataView(png.buffer);
  v.setUint32(0, 0x89504e47);
  v.setUint32(16, 6000);
  v.setUint32(20, 4000);
  png.set(new TextEncoder().encode("acTL"), 40);
  assert.deepEqual(inspectImage(png), {
    width: 6000,
    height: 4000,
    animated: true,
  });
  const gif = new Uint8Array(32);
  gif.set(new TextEncoder().encode("GIF89a"));
  new DataView(gif.buffer).setUint16(6, 400, true);
  new DataView(gif.buffer).setUint16(8, 200, true);
  assert.equal(inspectImage(gif).animated, true);
  assert.throws(() => inspectImage(new Uint8Array(32)), /format/);
});
test("available browser quota protects optional original retention", async () => {
  await assert.rejects(
    storageRoom(900, { estimate: async () => ({ quota: 1000, usage: 100 }) }),
    /storage/,
  );
  await storageRoom(100, {
    estimate: async () => ({ quota: 1000, usage: 100 }),
  });
  await storageRoom(100, {});
});
test("weighted neighborhoods use direct dimensions rather than unrelated global popularity", () => {
  const sparks = [
    spark("anchor"),
    spark("text"),
    spark("visual"),
    spark("popular", {
      visits: Array.from({ length: 30 }, (_, i) => i * 1800000),
    }),
  ];
  const threads = [
    thread("anchor", "text", { textual: 0.9, visual: 0.1, strength: 0.9 }),
    thread("anchor", "visual", { textual: 0.1, visual: 0.9, strength: 0.9 }),
    thread("text", "popular", { textual: 1, strength: 1 }),
  ];
  const text = gardenWeights(sparks, threads, {
      anchor: "anchor",
      dimension: "textual",
    }),
    visual = gardenWeights(sparks, threads, {
      anchor: "anchor",
      dimension: "visual",
    });
  assert.ok(text.get("text").tier > text.get("visual").tier);
  assert.ok(visual.get("visual").tier > visual.get("text").tier);
  assert.equal(text.get("popular").score, 0);
  assert.equal(text.get("anchor").score, 1);
});
test("time and behavioral galleries respond to period, shared sessions and distinct visit history", () => {
  const sparks = [
    spark("past"),
    spark("recent", { created: 86400000 * 30 }),
    spark("visited", { visits: [0, 1800000, 3600000] }),
  ];
  assert.equal(
    gardenWeights(sparks, [], { dimension: "temporal", time: 0 }).get("past")
      .score,
    1,
  );
  assert.equal(
    gardenWeights(sparks, [], { dimension: "temporal" }).get("recent").score,
    1,
  );
  const weights = gardenWeights(sparks, [], { dimension: "behavioral" });
  assert.ok(weights.get("visited").score > weights.get("past").score);
});
test("variable-width masonry is deterministic, bounded and never overlaps", () => {
  const cards = [
    { span: 4, height: 300 },
    { span: 2, height: 180 },
    { span: 3, height: 220 },
    { span: 2, height: 100 },
    { span: 3, height: 260 },
  ];
  const result = packCards(cards, 6, 100, 20);
  assert.deepEqual(result, packCards(cards, 6, 100, 20));
  const rects = result.positions.map((p, i) => ({
    ...p,
    width: cards[i].span * 120 - 20,
    height: cards[i].height,
  }));
  for (let i = 0; i < rects.length; i++) {
    const a = rects[i];
    assert.ok(a.x + a.width <= 700);
    for (let j = i + 1; j < rects.length; j++) {
      const b = rects[j];
      assert.ok(
        a.x + a.width <= b.x ||
          b.x + b.width <= a.x ||
          a.y + a.height <= b.y ||
          b.y + b.height <= a.y,
      );
    }
  }
});
test("repeated behavior bridges thematic clusters even when strong internal edges consume the display budget", () => {
  const sparks = [
    "a1",
    "a2",
    "a3",
    "a4",
    "a5",
    "a6",
    "a7",
    "a8",
    "b1",
    "b2",
  ].map((id) => spark(id));
  const threads = [];
  for (let i = 0; i < 8; i++)
    for (let j = i + 1; j < 8; j++)
      threads.push(thread(sparks[i].id, sparks[j].id, { textual: 1, strength: 1 }));
  threads.push(
    thread("b1", "b2", { textual: 1, strength: 1 }),
    thread("a1", "b1", { behavioral: 0.6, strength: 0.54 }),
  );
  const groups = buildConstellations(sparks, threads);
  assert.equal(groups.length, 2);
  assert.ok(displayThreads(sparks, threads, groups).some((e) => e.key === "a1|b1"));
});
test("one shared period remains weaker than repeated associations and does not merge themes", () => {
  const a = spark("poetry", { created: 0, visits: [0] }),
    b = spark("architecture", { created: 86400000 * 30, visits: [0] });
  let g = { ...emptyCollection(), sparks: [a, b] };
  const once = buildThreads(g)[0];
  assert.equal(once.behavioral, 0.2);
  assert.ok(once.strength < 0.2);
  g.sparks = g.sparks.map((i) => ({ ...i, visits: [0, 86400000, 172800000] }));
  assert.ok(buildThreads(g)[0].strength > once.strength);
  assert.equal(buildConstellations(g.sparks, buildThreads(g)).length, 0);
});
test("optimized assets, original, attribution, model consent and fingerprints roundtrip; legacy images remain valid", () => {
  const image = "data:image/webp;base64,AAAA",
    originalImage = "data:image/jpeg;base64,BBBB";
  const g = {
    ...emptyCollection(),
    sparks: [
      spark("photo", {
        type: "image",
        image,
        thumbnail: image,
        originalImage,
        sourceURL: "https://example.com/photo",
        imageWidth: 1200,
        imageHeight: 900,
        textEmbeddingKey: "1:2",
      }),
    ],
    settings: {
      theme: "dark",
      reducedMotion: false,
      keepOriginal: true,
      textModelEnabled: true,
    },
  };
  assert.deepEqual(validateCollection(JSON.parse(JSON.stringify(g))), {
    ...g,
    sparks: [
      {
        ...g.sparks[0],
        privacy:{version:1,visibility:'private',content:true,personalContext:false},
        url: "",
        source: "",
        colors: undefined,
        textVector: undefined,
        imageVector: undefined,
      },
    ],
  });
  assert.equal(
    validateCollection({
      ...emptyCollection(),
      sparks: [
        spark("legacy", { type: "image", image: "data:image/png;base64,AAAA" }),
      ],
    }).sparks[0].image,
    "data:image/png;base64,AAAA",
  );
  assert.throws(() =>
    validateCollection({
      ...g,
      sparks: [{ ...g.sparks[0], thumbnail: "https://tracker.invalid/x" }],
    }),
  );
});
test("embedding maintenance skips unchanged and legacy vectors, refreshes edits, and ignores stale output", () => {
  const a = spark("a"),
    key = embeddingKey(a, "text"),
    g = { ...emptyCollection(), sparks: [a] };
  assert.ok(needsEmbedding(a, "text"));
  const enriched = applyEmbedding(g, "a", "text", key, [1, 0]);
  assert.equal(needsEmbedding(enriched.sparks[0], "text"), false);
  const edited = { ...enriched.sparks[0], body: "new text" };
  assert.ok(needsEmbedding(edited, "text"));
  assert.equal(
    applyEmbedding({ ...g, sparks: [edited] }, "a", "text", key, [0, 1])
      .sparks[0],
    edited,
  );
  assert.equal(needsEmbedding({ ...a, textVector: [1, 0] }, "text"), false);
  assert.deepEqual(
    applyEmbedding({ ...g, sparks: [] }, "a", "text", key, [1, 0]).sparks,
    [],
  );
});
test("new-item placement is stable and respects existing positions across multiple neighbors", () => {
  const old = [
      spark("a", { position: [5, 10, 20] }),
      spark("b", { position: [30, 10, 20] }),
    ],
    before = structuredClone(old),
    fresh = spark("new");
  const threads = [
    thread("a", "new", { strength: 0.9 }),
    thread("b", "new", { strength: 0.8 }),
  ];
  assert.deepEqual(placeSpark(fresh, old, threads), placeSpark(fresh, old, threads));
  assert.deepEqual(old, before);
});
