export const SCHEMA = 1;
export const emptyGarden = () => ({
  schema: SCHEMA,
  items: [],
  manual: [],
  dismissed: [],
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
export function relations(garden) {
  const { items, manual, dismissed } = garden,
    hidden = new Set(dismissed),
    pinned = new Set(manual),
    edges = [];
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i],
        b = items[j],
        key = pairKey(a.id, b.id);
      if (hidden.has(key)) continue;
      const hours = Math.abs(a.created - b.created) / 3600000;
      const temporal = Math.exp(-hours / 18);
      const embedded =
        a.textVector?.length && a.textVector.length === b.textVector?.length;
      const textual = embedded
        ? cosine(a.textVector, b.textVector)
        : lexical(`${a.title} ${a.body}`, `${b.title} ${b.body}`);
      const visualEmbedded =
        a.imageVector?.length && a.imageVector.length === b.imageVector?.length;
      const visual = visualEmbedded
        ? cosine(a.imageVector, b.imageVector)
        : cosine(a.colors, b.colors);
      const periods = (x) =>
        new Set((x.visits || []).map((t) => Math.floor(t / 1800000)));
      const av = periods(a),
        bv = periods(b),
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
            : "Shared words in titles or notes",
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
      edges.push({
        key,
        source: a.id,
        target: b.id,
        temporal,
        textual,
        visual,
        behavioral,
        strength,
        manual: isManual,
        textualEmbedded: !!embedded,
        visualEmbedded: !!visualEmbedded,
        evidence,
      });
    }
  return edges.sort((a, b) => b.strength - a.strength);
}
export function clusters(items, edges) {
  const parent = new Map(items.map((i) => [i.id, i.id]));
  const root = (id) => {
    while (parent.get(id) !== id) id = parent.get(id);
    return id;
  };
  const semantic = edges.filter(
    (e) =>
      e.textual > (e.textualEmbedded ? 0.65 : 0.23) ||
      e.visual > (e.visualEmbedded ? 0.87 : 0.78) ||
      e.manual,
  );
  for (const e of semantic) {
    const a = root(e.source),
      b = root(e.target);
    if (a !== b) parent.set(b, a);
  }
  // Unconnected items can still form a time-based cluster.
  const connected = new Set(semantic.flatMap((e) => [e.source, e.target]));
  for (const e of edges.filter(
    (e) =>
      e.temporal > 0.93 && !connected.has(e.source) && !connected.has(e.target),
  )) {
    const a = root(e.source),
      b = root(e.target);
    if (a !== b) parent.set(b, a);
  }
  const groups = new Map();
  for (const item of items) {
    const id = root(item.id);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(item);
  }
  return [...groups.values()]
    .filter((g) => g.length > 1)
    .map((group) => {
      const freq = new Map();
      for (const item of group)
        for (const word of new Set(tokens(item.title)))
          freq.set(word, (freq.get(word) || 0) + 1);
      const words = [...freq]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .filter((x) => x[1] > 1)
        .slice(0, 2)
        .map((x) => x[0]);
      const label = words.length
        ? words.map((w) => w[0].toUpperCase() + w.slice(1)).join(" / ")
        : new Date(group[0].created).toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          });
      return {
        id: group.map((i) => i.id).sort()[0],
        label,
        ids: group.map((i) => i.id),
        position: [0, 1, 2].map(
          (k) => group.reduce((s, i) => s + i.position[k], 0) / group.length,
        ),
      };
    });
}
export function hash(text) {
  let n = 2166136261;
  for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0;
}
export function placeItem(item, items, edges) {
  const strongest = edges.find(
    (e) => e.source === item.id || e.target === item.id,
  );
  const near =
    strongest &&
    items.find(
      (i) =>
        i.id ===
        (strongest.source === item.id ? strongest.target : strongest.source),
    );
  const n = hash(item.id),
    angle = (n % 6283) / 1000;
  const center = near?.position || [
    Math.cos(angle) * 65,
    Math.sin(angle) * 45,
    (n % 80) - 40,
  ];
  return center.map((v, k) => v + Math.sin(angle + k * 2.1) * 19);
}
export function prominence(item, edges) {
  const degree = edges
    .filter((e) => e.source === item.id || e.target === item.id)
    .reduce((sum, e) => sum + e.strength, 0);
  return Math.min(
    2.6,
    1 +
      Math.log1p((item.visits || []).length) * 0.22 +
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
export function validateGarden(data) {
  if (
    data?.schema !== SCHEMA ||
    !Array.isArray(data.items) ||
    data.items.length > 1000
  )
    throw new Error(
      "This is not a supported garden export (up to 1,000 items).",
    );
  const ids = new Set();
  const items = data.items.map((i) => {
    if (
      !i ||
      typeof i.id !== "string" ||
      !i.id ||
      i.id.length > 100 ||
      i.id.includes("|") ||
      ids.has(i.id) ||
      !["note", "link", "image"].includes(i.type)
    )
      throw new Error("Invalid or duplicate item in garden.");
    ids.add(i.id);
    if (
      typeof i.created !== "number" ||
      !Number.isFinite(i.created) ||
      Math.abs(i.created) > 8.64e15
    )
      throw new Error("Invalid item date.");
    const text = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
    const image = text(i.image, 8_000_000);
    if (
      image &&
      !/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,/.test(image)
    )
      throw new Error(
        "Images must be embedded image data, not external tracking URLs.",
      );
    if (i.type === "link" && !safeURL(i.url))
      throw new Error("A saved link has an invalid URL.");
    return {
      id: i.id,
      type: i.type,
      title: text(i.title, 300),
      body: text(i.body, 20000),
      url: safeURL(i.url),
      image,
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
    schema: SCHEMA,
    items,
    manual: pairs(data.manual),
    dismissed: pairs(data.dismissed),
    settings: {
      theme: data.settings?.theme === "light" ? "light" : "dark",
      reducedMotion: !!data.settings?.reducedMotion,
    },
    example: !!data.example,
  };
}
export function deleteItem(garden, id) {
  return {
    ...garden,
    items: garden.items.filter((i) => i.id !== id),
    manual: garden.manual.filter((p) => !p.split("|").includes(id)),
    dismissed: garden.dismissed.filter((p) => !p.split("|").includes(id)),
  };
}
