import {COLLECTION_SCHEMA} from './domain.js';
import {privatePrivacy} from './privacy.js';
import { buildThreads,layoutFreshCollection } from "./engine.js";
import { activitySignal } from "./stellar-activity.js";
const collections = [
  {
    titles: [
      "Architecture at the edge of the sea",
      "A house that listens to the coast",
      "Coastal architecture / material study",
      "Salt on the concrete",
      "The quiet geometry of a courtyard",
      "Architecture with room for weather",
      "Coastal light and shadow",
      "Windows facing the sea",
      "Concrete, stone, horizon",
      "Coastal architecture / field notes",
    ],
    body: "Coastal architecture. Concrete walls, quiet courtyards, salt air and a wide horizon. Buildings shaped by the sea.",
    type: "architecture",
  },
  {
    titles: [
      "Poetry as a way of noticing",
      "A small poem for the morning",
      "Poetry / fragments from a walk",
      "The space between two lines",
      "Notes on writing poetry",
      "A poem about ordinary things",
      "Reading slowly, writing freely",
      "Poetry / a line to keep",
      "Words left on the windowsill",
      "The rhythm of a quiet sentence",
    ],
    body: "Poetry and writing. A poem begins in attention, in ordinary words and the rhythm of a sentence. Leave room for silence.",
    type: "poetry",
  },
  {
    titles: [
      "An interface that gets out of the way",
      "Interface design / fewer decisions",
      "The shape of a useful button",
      "Designing for calm attention",
      "Interface design as a conversation",
      "A study in restrained typography",
      "Design systems and small details",
      "An interface made of space",
      "Type, scale, and hierarchy",
      "What makes an interaction feel natural?",
    ],
    body: "Interface design, typography, interaction and attention. A design system should make space for the content and clarify each decision.",
    type: "design",
  },
  {
    titles: [
      "Botany / a fern unfurling",
      "The pattern inside a leaf",
      "Botany in the everyday garden",
      "Collecting botanical observations",
      "A study of fern silhouettes",
      "Botany / growing toward light",
      "A leaf pressed between pages",
      "The architecture of a fern",
      "Botanical drawings from memory",
      "A small garden after the rain",
    ],
    body: "Botany and botanical observations. A fern unfurls toward the light. Leaf patterns reveal the patient structure of a growing garden.",
    type: "botany",
  },
];
function art(kind, n) {
  const palettes = {
    architecture: ["#b3aaa0", "#e6dfd5", "#5e747d"],
    botany: ["#26392e", "#9aab83", "#c5cdb2"],
    design: ["#b75d42", "#e2bda3", "#272b2b"],
  };
  const [a, b, c] = palettes[kind] || palettes.design;
  let shape =
    kind === "architecture"
      ? `<rect x="0" y="210" width="640" height="230" fill="${c}"/><path d="M80 280V80L420 30V280Z" fill="${b}"/><path d="M420 30L550 120V280H420Z" fill="${a}"/><rect x="145" y="120" width="100" height="160" fill="${c}"/><path d="M0 345H640" stroke="${b}" stroke-width="2"/>`
      : kind === "botany"
        ? Array.from(
            { length: 13 },
            (_, i) =>
              `<path d="M320 ${390 - i * 25}Q${80 + i * 9} ${330 - i * 25} ${120 + i * 13} ${245 - i * 14}Q270 ${275 - i * 20} 320 ${365 - i * 25}Q${560 - i * 8} ${330 - i * 25} ${520 - i * 13} ${245 - i * 14}Q370 ${275 - i * 20} 320 ${365 - i * 25}" fill="${b}" opacity="${0.4 + i * 0.04}"/>`,
          ).join("") + `<path d="M320 420V40" stroke="${b}" stroke-width="3"/>`
        : `<circle cx="320" cy="220" r="145" fill="${b}"/><rect x="180" y="80" width="280" height="280" fill="none" stroke="${c}" stroke-width="2"/><path d="M80 220H560M320 30V410" stroke="${c}"/><circle cx="320" cy="220" r="55" fill="${c}"/>`;
  return (
    "data:image/svg+xml;base64," +
    btoa(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 440"><rect width="640" height="440" fill="${a}"/><g transform="translate(${(n % 3) * 4} 0)">${shape}</g></svg>`,
    )
  );
}
export function exampleCollection(at=Date.now()) {
  const now = at - 86400000;
  const sparks = collections.flatMap((group, g) =>
    group.titles.map((title, n) => {
      const id = `example-${g}-${n}`;
      const type =
        n % 4 === 0 && group.type !== "poetry"
          ? "image"
          : n === 5
            ? "link"
            : "note";
      return {
        id,
        privacy:privatePrivacy(),
        title,
        type,
        body:
          g === 1 && n === 1
            ? "The morning keeps its small promises.\nLight on the table.\nA cup still warm.\nNothing asking to be kept.\n\nA poem about ordinary things. Poetry as attention."
            : group.body,
        source:
          type === "image"
            ? "Example illustration"
            : type === "link"
              ? "Example reading link"
              : "Example note",
        url:
          type === "link"
            ? [
                "https://www.archdaily.com/",
                "https://poets.org/",
                "https://www.nngroup.com/",
                "https://www.kew.org/",
              ][g]
            : "",
        image: type === "image" ? art(group.type, n) : "",
        ...(type === "image" ? { imageWidth: 640, imageHeight: 440 } : {}),
        created: now - g * 86400000 * 4 - n * 1800000,
        visits: Array.from(
          { length: n === 2 || n === 7 ? 4 : n % 5 },
          (_, i) => now - i * 86400000 - (n === 2 || n === 7 ? 0 : g * 3600000),
        ),
        position: [0,0,0],
      };
    }),
  );
  const collection = {
    schema: COLLECTION_SCHEMA,
    sparks,
    manualThreads: [],
    dismissedThreads: [],
    settings: { theme: "dark", reducedMotion: false, exampleLayoutVersion: 3 },
    example: true,
  };
  const positions=layoutFreshCollection(sparks,buildThreads(collection));collection.sparks=sparks.map(spark=>({...spark,position:positions.get(spark.id)}));return seedExampleActivity(collection,at);
}

// Only the untouched bundled demonstration may receive this one-time visual
// refresh. Personal additions, edits and relationship changes opt out entirely.
export function refreshExampleLayout(collection){
 if(!collection.example||collection.settings.exampleLayoutVersion>=3||collection.sparks.length!==40||collection.manualThreads.length||collection.dismissedThreads.length)return collection;
 const reference=exampleCollection(),expected=new Map(reference.sparks.map(spark=>[spark.id,spark]));
 if(!collection.sparks.every(spark=>{const original=expected.get(spark.id);return original&&['title','body','type','image','url','source'].every(key=>(spark[key]||'')===(original[key]||''));}))return collection;
 const positions=layoutFreshCollection(collection.sparks,buildThreads(collection));
 return {...collection,sparks:collection.sparks.map(spark=>({...spark,position:positions.get(spark.id)})),settings:{...collection.settings,exampleLayoutVersion:3}};
}

// A few bundled Sparks illustrate stellar states. These are explicit sample
// events, not inferred history. Persist once; reopening never restarts them.
function seedExampleActivity(collection,now){
 const events=new Map();
 const sample=(id,type,delay)=>{
  const eventId=`example:${type}:${id}`;
  const first=activitySignal({id:eventId+':'+id,at:0,now:0}).nextAt;
  return {version:1,type,eventId,at:now-Math.max(0,first-delay),initial:1};
 };
 events.set('example-0-9',sample('example-0-9','chart',3000));
 events.set('example-1-9',{version:1,type:'chart',eventId:'example:chart:example-1-9',at:now-86400000,initial:1});
 const thread=buildThreads(collection).find(thread=>thread.source==='example-3-7'||thread.target==='example-3-7');
 if(thread)events.set('example-3-7',{...sample('example-3-7','rediscovery',9000),threadKey:thread.key,evidence:thread.evidence.slice(),cause:'chart'});
 return {...collection,sparks:collection.sparks.map(spark=>events.has(spark.id)&&!spark.stellarActivity?{...spark,stellarActivity:events.get(spark.id)}:spark),settings:{...collection.settings,exampleActivityVersion:1}};
}

// Existing untouched forty-Spark demos get the same one-time introduction.
// Personal content, Context and edited relationships are never demo material.
export function refreshExampleActivity(collection,now=Date.now()){
 if(!collection.example||collection.settings.exampleActivityVersion>=1||collection.sparks.length!==40||collection.manualThreads.length||collection.dismissedThreads.length)return collection;
 const expected=new Map(exampleCollection(now).sparks.map(spark=>[spark.id,spark]));
 if(!collection.sparks.every(spark=>{const original=expected.get(spark.id);return original&&!spark.context&&['title','body','type','image','url','source'].every(key=>(spark[key]||'')===(original[key]||''));}))return collection;
 return seedExampleActivity(collection,now);
}
