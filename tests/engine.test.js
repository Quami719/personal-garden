import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyCollection,
  buildThreads,
  buildConstellations,
  pairKey,
  placeSpark,
  prominence,
  validateCollection,
  deleteSpark,
  safeURL,
} from "../src/engine.js";
const now = 1733000000000;
const make = (id, overrides = {}) => ({
  id,
  type: "note",
  title: id,
  body: "",
  source: "Personal note",
  created: now,
  visits: [],
  position: [1, 2, 3],
  ...overrides,
});
const collection = (sparks, rest = {}) => ({ ...emptyCollection(), sparks, ...rest });
test("temporal proximity forms a connection without tags, and decays with elapsed time", () => {
  const threads = buildThreads(
    collection([
      make("one"),
      make("two", { created: now + 1800000 }),
      make("distant", { created: now + 86400000 * 100 }),
    ]),
  );
  assert.equal(threads.length, 1);
  assert.equal(threads[0].key, pairKey("one", "two"));
  assert.ok(threads[0].temporal > 0.95);
  assert.match(threads[0].evidence[0], /same hour/);
});
test("dimensions remain independent, including temporal and visual evidence", () => {
  const threads = buildThreads(
    collection([
      make("one", { body: "fern leaf botanical drawing", colors: [1, 0, 1] }),
      make("two", {
        body: "fern leaf botanical study",
        colors: [1, 0, 1],
        created: now + 86400000 * 10,
      }),
    ]),
  );
  assert.equal(threads.length, 1);
  assert.ok(threads[0].textual > 0.5);
  assert.equal(threads[0].visual, 1);
  assert.ok(threads[0].temporal < 0.001);
  assert.equal(threads[0].behavioral, 0);
});
test("behavioral evidence counts shared periods once rather than inflating repeat clicks", () => {
  const visits = [now, now + 1, now + 2];
  const e = buildThreads(
    collection([make("one", { visits }), make("two", { visits })]),
  )[0];
  assert.equal(e.behavioral, 0.2);
  assert.match(e.evidence.join(" "), /1 occasion/);
});
test("manual connections survive distant dates; dismissed associations are removed", () => {
  const sparks = [make("one"), make("two", { created: now + 86400000 * 100 })],
    key = pairKey("one", "two");
  assert.equal(buildThreads(collection(sparks)).length, 0);
  assert.equal(buildThreads(collection(sparks, { manualThreads: [key] }))[0].strength, 1);
  assert.equal(
    buildThreads(collection(sparks, { manualThreads: [key], dismissedThreads: [key] })).length,
    0,
  );
});
test("interaction frequency increases prominence without moving a node", () => {
  const a = make("one"),
    b = { ...a, visits: [now, now + 86400000] };
  assert.ok(prominence(b, []) > prominence(a, []));
  assert.deepEqual(a.position, b.position);
});
test("new nodes are placed near their strongest relationship without rearranging existing nodes", () => {
  const a = make("one", { position: [50, 60, 70] }),
    b = make("two"),
    before = structuredClone(a.position),
    threads = buildThreads(collection([a, b]));
  const p = placeSpark(b, [a], threads);
  assert.deepEqual(a.position, before);
  assert.ok(Math.hypot(...p.map((v, k) => v - a.position[k])) < 35);
  assert.deepEqual(placeSpark(b, [a], threads), p);
});
test("clusters emerge from textual connections and do not require categories", () => {
  const sparks = [
    make("one", {
      title: "Coastal architecture",
      body: "stone courtyard coast",
    }),
    make("two", {
      title: "Coastal architecture study",
      body: "stone courtyard coast",
    }),
    make("three", { title: "Poetry notebook", created: now - 86400000 * 30 }),
  ];
  const groups = buildConstellations(sparks, buildThreads(collection(sparks)));
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].ids, ["one", "two"]);
  assert.match(groups[0].label, /Coastal/);
});
test("export/import roundtrip retains positions, interactions, images, corrections and preferences", () => {
  const source = collection(
    [
      make("one", {
        type: "image",
        image: "data:image/png;base64,AAAA",
        colors: [0, 1],
        visits: [now],
      }),
      make("two"),
    ],
    {
      manualThreads: ["one|two"],
      dismissedThreads: [],
      settings: { theme: "light", reducedMotion: true },
    },
  );
  const copy = validateCollection(JSON.parse(JSON.stringify(source)));
  assert.deepEqual(copy.sparks[0].position, source.sparks[0].position);
  assert.deepEqual(copy.sparks[0].visits, [now]);
  assert.equal(copy.sparks[0].image, source.sparks[0].image);
  assert.deepEqual(copy.manualThreads, ["one|two"]);
  assert.deepEqual(copy.settings, source.settings);
});
test("malformed imports cannot overwrite the garden with duplicate IDs, unsafe links, tracking images or invalid dates", () => {
  assert.throws(() => validateCollection(collection([make("one"), make("one")])));
  assert.throws(() =>
    validateCollection(
      collection([make("one", { type: "link", url: "javascript:alert(1)" })]),
    ),
  );
  assert.throws(() =>
    validateCollection(
      collection([make("one", { image: "https://example.com/tracking.png" })]),
    ),
  );
  assert.throws(() =>
    validateCollection(collection([make("one", { created: Infinity })])),
  );
  assert.throws(() => validateCollection({ schema: 99, sparks: [] }));
});
test("import removes dangling edges and sanitizes untrusted preferences and vectors", () => {
  const result = validateCollection(
    collection([make("one", { textVector: [1, NaN], position: [NaN, 0, 0] })], {
      manualThreads: ["one|missing"],
      settings: { theme: "injected", reducedMotion: 0 },
    }),
  );
  assert.deepEqual(result.manualThreads, []);
  assert.equal(result.sparks[0].textVector, undefined);
  assert.ok(result.sparks[0].position.every(Number.isFinite));
  assert.equal(result.settings.theme, "dark");
});
test("deletion removes the item and all manual and dismissed edges that reference it", () => {
  const result = deleteSpark(
    collection([make("one"), make("two"), make("three")], {
      manualThreads: ["one|two", "three|two"],
      dismissedThreads: ["one|three"],
    }),
    "one",
  );
  assert.equal(result.sparks.length, 2);
  assert.deepEqual(result.manualThreads, ["three|two"]);
  assert.deepEqual(result.dismissedThreads, []);
});
test("only explicit HTTP and HTTPS source links can be opened", () => {
  assert.equal(safeURL("data:text/html,unsafe"), "");
  assert.equal(safeURL("javascript:alert(1)"), "");
  assert.equal(safeURL("https://example.com"), "https://example.com/");
});
