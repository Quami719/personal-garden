import {prominence,prominenceIndex,MAX_PROMINENCE} from './engine.js';
import {nodeAppearance} from './atlas-significance.js';
import {spatialFingerprint,refineAtlasPositionsAsync} from './atlas-spatial.js';
export function spatialInputs(sparks,threads){const degrees=prominenceIndex(threads),nodes=sparks.map(s=>({id:s.id,anchor:s.position,radius:Number(nodeAppearance(prominence(s,threads,degrees),false,false,true).radius.toFixed(2))})).sort((a,b)=>a.id.localeCompare(b.id)),links=threads.filter(e=>e.strength>=.24).map(e=>({source:e.source,target:e.target,strength:Math.round(e.strength*50)/50}));return {nodes,links,referenceRadius:nodeAppearance(MAX_PROMINENCE,false,false,true).radius,key:spatialFingerprint(nodes,links)};}
// One owned worker per changed construction; no source text, images, Context,
// embedding vectors, per-frame jobs, or persistent coordinate writes.
export function createSpatialRefinement({worker=()=>new Worker(new URL('./atlas-spatial-worker.js',import.meta.url),{type:'module'})}={}){
 let active,sequence=0;const plans=new Map();
 return {async solve(input,{signal}={}){
  active?.abort();const controller=new AbortController(),job=++sequence;active=controller;const abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)controller.abort();
  try{
   if(controller.signal.aborted)throw new DOMException('Spatial refinement cancelled','AbortError');if(plans.has(input.key))return plans.get(input.key);
   let engine,result;
   try{engine=worker();result=await new Promise((resolve,reject)=>{const cancelled=()=>{engine.terminate();reject(new DOMException('Spatial refinement cancelled','AbortError'));};const finish=()=>{controller.signal.removeEventListener('abort',cancelled);engine.terminate();};controller.signal.addEventListener('abort',cancelled,{once:true});engine.onmessage=({data})=>{if(data.job!==job)return;finish();data.error?reject(Error(data.error)):resolve({positions:new Map(data.positions),diagnostic:data.diagnostic});};engine.onerror=()=>{finish();reject(Error('Spatial worker unavailable'));};if(controller.signal.aborted)return cancelled();engine.postMessage({nodes:input.nodes,links:input.links,referenceRadius:input.referenceRadius,job});});}
   catch(e){engine?.terminate();if(controller.signal.aborted||e.name==='AbortError')throw e;result=await refineAtlasPositionsAsync(input.nodes,input.links,{referenceRadius:input.referenceRadius,signal:controller.signal});}
   if(controller.signal.aborted||job!==sequence)throw new DOMException('Spatial refinement cancelled','AbortError');plans.set(input.key,result);while(plans.size>3)plans.delete(plans.keys().next().value);return result;
  }finally{signal?.removeEventListener('abort',abort);if(active===controller)active=null;}
 },dispose(){sequence++;active?.abort();active=null;plans.clear();}};
}
