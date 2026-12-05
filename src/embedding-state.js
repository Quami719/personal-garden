import {textInput,hasSparkText} from './spark-text.js';
import {sameEmbeddingSpace,descriptorMetadata} from './embedding-metadata.js';
import { hash } from "./engine.js";
export function embeddingKey(spark, kind) {
  const value =
    kind === "text" ? textInput(spark) : spark.image || "";
  return `${value.length}:${hash(value)}`;
}
export function needsEmbedding(spark, kind, model) {
  if (kind === "text" ? !hasSparkText(spark) : !spark.image) return false;
  const vector = kind === "text" ? spark.textVector : spark.imageVector,
    key = kind === "text" ? spark.textEmbeddingKey : spark.imageEmbeddingKey;
  const currentKey=embeddingKey(spark,kind),metaField=kind==='text'?'textEmbedding':'imageEmbedding',pendingField=kind==='text'?'pendingTextEmbedding':'pendingImageEmbedding';
  if(model){const pending=spark[pendingField],wanted=descriptorMetadata(model,'');
    if(pending && pending.key===currentKey && sameEmbeddingSpace(pending.metadata,wanted))return false;
    return !vector?.length || key!==currentKey || !sameEmbeddingSpace(spark[metaField],wanted);
  }
  return !vector?.length || (!!key && key !== currentKey);
}
export function applyEmbedding(collection, id, kind, key, vector) {
  return {
    ...collection,
    sparks: collection.sparks.map((i) =>
      i.id === id && embeddingKey(i, kind) === key
        ? {
            ...i,
            [kind === "text" ? "textVector" : "imageVector"]: vector,
            [kind === "text" ? "textEmbeddingKey" : "imageEmbeddingKey"]: key,
          }
        : i,
    ),
  };
}

export function stageEmbedding(collection,id,kind,key,vector,metadata,input){
  const pendingField=kind==='text'?'pendingTextEmbedding':'pendingImageEmbedding';
  return {...collection,sparks:collection.sparks.map(i=>i.id===id && embeddingKey(i,kind)===key &&
    (input===undefined || (kind==='text'?textInput(i):i.image||'')===input)?{...i,[pendingField]:{key,vector,metadata}}:i)};
}
export function finalizeEmbeddings(collection,kind,model){
  const targets=collection.sparks.filter(i=>kind==='text'?hasSparkText(i):!!i.image);
  if(targets.some(i=>needsEmbedding(i,kind,model)))return collection;
  const pendingField=kind==='text'?'pendingTextEmbedding':'pendingImageEmbedding',vectorField=kind==='text'?'textVector':'imageVector',metaField=kind==='text'?'textEmbedding':'imageEmbedding',keyField=kind==='text'?'textEmbeddingKey':'imageEmbeddingKey';
  let changed=false;const wanted=descriptorMetadata(model,'');
  const sparks=collection.sparks.map(i=>{const pending=i[pendingField];if(!pending||pending.key!==embeddingKey(i,kind)||!sameEmbeddingSpace(pending.metadata,wanted))return i;changed=true;const next={...i,[vectorField]:pending.vector,[metaField]:pending.metadata,[keyField]:pending.key};delete next[pendingField];return next;});
  return changed?{...collection,sparks}:collection;
}
