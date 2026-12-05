import {takeLegacyModelComponent} from './legacy/model-cache-v1.js';
import {sha256} from './preservation.js';
export const MODEL_CACHE='lumari-models-v1';
export async function verifiedModelCache(model,{allowDownload=false,signal,onProgress=()=>{}}={}){
  if(typeof caches==='undefined')throw new Error('Model caching is unavailable. Lightweight scoring remains active.');
  const cache=await caches.open(MODEL_CACHE),base=`https://huggingface.co/${model.id}/resolve/${model.revision}/`;
  const required={[model.artifact]:model.artifactChecksum,...model.componentChecksums};
  for(const [file,expected] of Object.entries(required)){
    const url=base+file;let response=await cache.match(url);
    if(response){const bytes=await response.clone().arrayBuffer();if(await sha256(bytes)!==expected){await cache.delete(url);response=null;if(!allowDownload)throw new Error('Cached model component failed its checksum. Choose Download & run to restore it.');}}
    if(!response)response=await takeLegacyModelComponent({storage:caches,destination:cache,url,checksum:expected,digest:sha256,allowDownload});
    if(!response){
      if(!allowDownload)throw new Error('This exact model revision is not installed. Choose Download & run once.');
      onProgress('Downloading pinned local model components…');const fetched=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!fetched.ok)throw new Error('Model download failed: '+fetched.status);
      const bytes=await fetched.arrayBuffer();if(await sha256(bytes)!==expected)throw new Error('Downloaded model component failed its checksum. No model was activated.');
      await cache.put(url,new Response(bytes,{headers:{'Content-Type':file.endsWith('.json')?'application/json':'application/octet-stream','Content-Length':String(bytes.byteLength)}}));
    }
  }
  // All inference components were pinned and verified before the runtime is invoked.
  // The runtime cannot download a different graph or an unnecessary text encoder.
  return {match:request=>cache.match(request),put:async()=>{throw new Error('Runtime downloads are disabled; model installation is explicit.');}};
}
