import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyGarden,
  relations,
  clusters,
  pairKey,
  placeItem,
  prominence,
  validateGarden,
  deleteItem,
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
const garden = (items, rest = {}) => ({ ...emptyGarden(), items, ...rest });
test("temporal proximity forms a connection without tags, and decays with elapsed time", () => {
  const edges = relations(
    garden([
      make("one"),
      make("two", { created: now + 1800000 }),
      make("distant", { created: now + 86400000 * 100 }),
    ]),
  );
  assert.equal(edges.length, 1);
  assert.equal(edges[0].key, pairKey("one", "two"));
  assert.ok(edges[0].temporal > 0.95);
  assert.match(edges[0].evidence[0], /same hour/);
});
test("dimensions remain independent, including temporal and visual evidence", () => {
  const edges = relations(
    garden([
      make("one", { body: "fern leaf botanical drawing", colors: [1, 0, 1] }),
      make("two", {
        body: "fern leaf botanical study",
        colors: [1, 0, 1],
        created: now + 86400000 * 10,
      }),
    ]),
  );
  assert.equal(edges.length, 1);
  assert.ok(edges[0].textual > 0.5);
  assert.equal(edges[0].visual, 1);
  assert.ok(edges[0].temporal < 0.001);
  assert.equal(edges[0].behavioral, 0);
});
test("behavioral evidence counts shared periods once rather than inflating repeat clicks", () => {
  const visits = [now, now + 1, now + 2];
  const e = relations(
    garden([make("one", { visits }), make("two", { visits })]),
  )[0];
  assert.equal(e.behavioral, 0.2);
  assert.match(e.evidence.join(" "), /1 occasion/);
});
test("manual connections survive distant dates; dismissed associations are removed", () => {
  const items = [make("one"), make("two", { created: now + 86400000 * 100 })],
    key = pairKey("one", "two");
  assert.equal(relations(garden(items)).length, 0);
  assert.equal(relations(garden(items, { manual: [key] }))[0].strength, 1);
  assert.equal(
    relations(garden(items, { manual: [key], dismissed: [key] })).length,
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
    edges = relations(garden([a, b]));
  const p = placeItem(b, [a], edges);
  assert.deepEqual(a.position, before);
  assert.ok(Math.hypot(...p.map((v, k) => v - a.position[k])) < 35);
  assert.deepEqual(placeItem(b, [a], edges), p);
});
test("clusters emerge from textual connections and do not require categories", () => {
  const items = [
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
  const groups = clusters(items, relations(garden(items)));
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].ids, ["one", "two"]);
  assert.match(groups[0].label, /Coastal/);
});
test("export/import roundtrip retains positions, interactions, images, corrections and preferences", () => {
  const source = garden(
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
      manual: ["one|two"],
      dismissed: [],
      settings: { theme: "light", reducedMotion: true },
    },
  );
  const copy = validateGarden(JSON.parse(JSON.stringify(source)));
  assert.deepEqual(copy.items[0].position, source.items[0].position);
  assert.deepEqual(copy.items[0].visits, [now]);
  assert.equal(copy.items[0].image, source.items[0].image);
  assert.deepEqual(copy.manual, ["one|two"]);
  assert.deepEqual(copy.settings, source.settings);
});
test("malformed imports cannot overwrite the garden with duplicate IDs, unsafe links, tracking images or invalid dates", () => {
  assert.throws(() => validateGarden(garden([make("one"), make("one")])));
  assert.throws(() =>
    validateGarden(
      garden([make("one", { type: "link", url: "javascript:alert(1)" })]),
    ),
  );
  assert.throws(() =>
    validateGarden(
      garden([make("one", { image: "https://example.com/tracking.png" })]),
    ),
  );
  assert.throws(() =>
    validateGarden(garden([make("one", { created: Infinity })])),
  );
  assert.throws(() => validateGarden({ schema: 2, items: [] }));
});
test("import removes dangling edges and sanitizes untrusted preferences and vectors", () => {
  const result = validateGarden(
    garden([make("one", { textVector: [1, NaN], position: [NaN, 0, 0] })], {
      manual: ["one|missing"],
      settings: { theme: "injected", reducedMotion: 0 },
    }),
  );
  assert.deepEqual(result.manual, []);
  assert.equal(result.items[0].textVector, undefined);
  assert.ok(result.items[0].position.every(Number.isFinite));
  assert.equal(result.settings.theme, "dark");
});
test("deletion removes the item and all manual and dismissed edges that reference it", () => {
  const result = deleteItem(
    garden([make("one"), make("two"), make("three")], {
      manual: ["one|two", "three|two"],
      dismissed: ["one|three"],
    }),
    "one",
  );
  assert.equal(result.items.length, 2);
  assert.deepEqual(result.manual, ["three|two"]);
  assert.deepEqual(result.dismissed, []);
});
test("only explicit HTTP and HTTPS source links can be opened", () => {
  assert.equal(safeURL("data:text/html,unsafe"), "");
  assert.equal(safeURL("javascript:alert(1)"), "");
  assert.equal(safeURL("https://example.com"), "https://example.com/");
});
