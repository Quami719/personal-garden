import {hasSparkText} from './spark-text.js';
import {embeddingKey,needsEmbedding} from './embedding-state.js';
import {PRODUCTION_MODELS} from './model-registry.js';
import {embeddingSpace,embeddingMetadataSpace,descriptorMetadata} from './embedding-metadata.js';
import {STELLAR} from './stellar-activity.js';
const fields=kind=>kind==='text'?['textVector','textEmbeddingKey']:['imageVector','imageEmbeddingKey'];
const spaceFor=kind=>embeddingMetadataSpace(descriptorMetadata(PRODUCTION_MODELS[kind],''));
function usable(intent,spark,kind,now){return intent&&intent.at<=now&&now-intent.at<=STELLAR.discoveryIntentLifetimeMs&&intent.key===embeddingKey(spark,kind)&&intent.space===spaceFor(kind);}
export function prepareDiscoveryIntents(collection,cause,now,before=collection){
 if(!cause||!['chart','context'].includes(cause.kind))return collection;
 const targets=new Set(cause.sparkIds),sparks=collection.sparks.map(spark=>{
  if(!targets.has(spark.id))return spark;const intents={...spark.discoveryIntents};
  for(const kind of cause.kind==='context'?['text']:['text','visual']){
   const enabled=collection.settings[kind==='text'?'textModelEnabled':'visualModelEnabled'];
   const stable=collection.sparks.every(other=>targets.has(other.id)||!needsEmbedding(other,kind,PRODUCTION_MODELS[kind])||usable(other.discoveryIntents?.[kind],other,kind,now));
   const prior=before.sparks.find(value=>value.id===spark.id),previousSpace=prior?embeddingSpace(prior,kind):null,hadVector=!!prior?.[fields(kind)[0]]?.length;
   const noMigration=!hadVector||previousSpace===spaceFor(kind),knownContext=cause.kind!=='context'||!hasSparkText(prior||{})||previousSpace===spaceFor(kind)||usable(prior?.discoveryIntents?.[kind],prior,kind,now);
   if(enabled&&stable&&noMigration&&knownContext&&needsEmbedding(spark,kind,PRODUCTION_MODELS[kind]))intents[kind]={id:cause.id,kind:cause.kind,at:cause.at,key:embeddingKey(spark,kind),space:spaceFor(kind)};
   else delete intents[kind];
  }
  const next={...spark};if(Object.keys(intents).length)next.discoveryIntents=intents;else delete next.discoveryIntents;return next;
 });return {...collection,sparks};
}
export function finishDiscoveryIntents(before,after,now){
 const prior=new Map(before.sparks.map(spark=>[spark.id,spark])),causes=new Map();let changed=false;
 const sparks=after.sparks.map(spark=>{
  if(!spark.discoveryIntents)return spark;const intents={...spark.discoveryIntents};
  for(const [kind,intent] of Object.entries(intents)){
   const [vector,key]=fields(kind),old=prior.get(spark.id),ready=spark[key]===intent.key&&embeddingSpace(spark,kind)===intent.space;
   if(!usable(intent,spark,kind,now)||ready){delete intents[kind];changed=true;}
   if(usable(intent,spark,kind,now)&&ready&&!(old?.[key]===intent.key&&embeddingSpace(old,kind)===intent.space)){const cause=causes.get(intent.id)||{id:intent.id,kind:intent.kind,at:intent.at,sparkIds:[],dimensions:[]};if(!cause.dimensions.includes(kind))cause.dimensions.push(kind);if(!cause.sparkIds.includes(spark.id))cause.sparkIds.push(spark.id);causes.set(intent.id,cause);}
  }
  if(Object.keys(intents).length===Object.keys(spark.discoveryIntents).length)return spark;
  const next={...spark};if(Object.keys(intents).length)next.discoveryIntents=intents;else delete next.discoveryIntents;return next;
 });return {collection:changed?{...after,sparks}:after,causes:[...causes.values()]};
}

export const discoveryCause=(kind,sparkIds,id=kind+':'+crypto.randomUUID())=>({id,kind,sparkIds,at:Date.now()});
