export function validEmbeddingMetadata(meta,dimension){
  return !!meta && meta.embeddingSchema===1 && typeof meta.modelIdentifier==='string' && meta.modelIdentifier.length<=200 &&
    /^[a-f0-9]{40}$/.test(meta.modelRevision) && /^[a-f0-9]{64}$/.test(meta.artifactChecksum) &&
    typeof meta.quantization==='string' && meta.quantization.length<=20 && typeof meta.preprocessingVersion==='string' && meta.preprocessingVersion.length<=100 &&
    Number.isInteger(meta.dimension) && meta.dimension>0 && meta.dimension<=2048 && meta.dimension===dimension && /^[a-f0-9]{64}$/.test(meta.contentFingerprint);
}
export function sameEmbeddingSpace(a,b){
  return !!a&&!!b&&['modelIdentifier','modelRevision','artifactChecksum','quantization','preprocessingVersion','dimension','embeddingSchema'].every(k=>a[k]===b[k]);
}
export function descriptorMetadata(model,contentFingerprint){return {modelIdentifier:model.id,modelRevision:model.revision,artifactChecksum:model.artifactChecksum,
  quantization:model.quantization,preprocessingVersion:model.preprocessingVersion,dimension:model.dimension,contentFingerprint,embeddingSchema:1};}
export function compatibleItems(a,b,kind){
  const vector=kind==='text'?'textVector':'imageVector',field=kind==='text'?'textEmbedding':'imageEmbedding';
  if(!a[vector]?.length||a[vector].length!==b[vector]?.length)return false;
  // Unversioned baseline vectors remain comparable only to other legacy vectors.
  if(!a[field]&&!b[field])return true;
  return validEmbeddingMetadata(a[field],a[vector].length)&&validEmbeddingMetadata(b[field],b[vector].length)&&sameEmbeddingSpace(a[field],b[field]);
}

export function embeddingSpace(spark,kind){
 const vector=kind==='text'?'textVector':'imageVector',field=kind==='text'?'textEmbedding':'imageEmbedding',values=spark[vector],meta=spark[field];
 if(!values?.length)return null;
 if(!meta)return 'legacy:'+values.length;
 if(!validEmbeddingMetadata(meta,values.length))return null;
 return JSON.stringify(['modelIdentifier','modelRevision','artifactChecksum','quantization','preprocessingVersion','dimension','embeddingSchema'].map(key=>meta[key]));
}

export function embeddingMetadataSpace(meta){return JSON.stringify(['modelIdentifier','modelRevision','artifactChecksum','quantization','preprocessingVersion','dimension','embeddingSchema'].map(key=>meta[key]));}
