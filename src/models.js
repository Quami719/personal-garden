import {needsEmbedding} from './embedding-state.js';
import {PRODUCTION_MODELS} from './model-registry.js';
import {verifiedModelCache} from './model-cache.js';

// An inference session's WASM heap cannot shrink after dispose(). Keeping the
// DOM image pipeline in an owned document preserves browser canvas processing,
// while removing that document releases its workers and linear-memory heap.
let runtime,starting,active;
const stopped=()=>new Error('Model processing stopped.');
function removeRuntime(){
  const previous=runtime;runtime=null;starting=null;
  previous?.cancel?.();previous?.port.close();previous?.frame.remove();
}
function prepareRuntime(){
  if(runtime?.ready)return Promise.resolve(runtime);
  if(starting)return starting;
  starting=new Promise((resolve,reject)=>{
    const frame=document.createElement('iframe');frame.hidden=true;frame.tabIndex=-1;
    frame.title='Local model processing';frame.setAttribute('aria-hidden','true');
    const {port1,port2}=new MessageChannel();
    const state={frame,port:port1,ready:false};runtime=state;
    const cleanup=()=>{clearTimeout(timeout);removeEventListener('message',connect);state.cancel=null;};
    const fail=()=>{cleanup();removeRuntime();reject(new Error('Local model processing could not start.'));};
    const connect=event=>{
      if(event.source!==frame.contentWindow||event.origin!==location.origin||event.data!=='lumari-model-ready')return;
      frame.contentWindow.postMessage('lumari-model-connect',location.protocol==='file:'?'*':location.origin,[port2]);
    };
    const timeout=setTimeout(fail,30000);
    state.cancel=()=>{cleanup();reject(stopped());};
    addEventListener('message',connect);frame.addEventListener('error',fail,{once:true});
    port1.onmessage=({data})=>{if(data.type==='ready'){cleanup();state.ready=true;resolve(state);}};
    port1.start();frame.src=new URL('model-runtime.html',document.baseURI).href;document.body.append(frame);
  });
  return starting;
}
export async function enrich(sparks,kind,onProgress,signal,{allowDownload=false,onResult=async()=>{}}={}){
  if(active)throw new Error('Local model processing is already running.');
  if(signal?.aborted)throw stopped();
  const targets=sparks.filter(spark=>needsEmbedding(spark,kind,PRODUCTION_MODELS[kind]));
  if(!targets.length)return new Map();
  return new Promise((resolve,reject)=>{
    const results=new Map(),task=new AbortController();let settled=false;
    const finish=(error)=>{
      if(settled)return;settled=true;signal?.removeEventListener('abort',abort);active=null;
      if(error){task.abort();removeRuntime();reject(error);}else resolve(results);
    };
    const abort=()=>finish(stopped());active={abort};signal?.addEventListener('abort',abort,{once:true});
    // Cache lifetime belongs to the top-level app, independent of an inference
    // document's teardown and browser iframe-storage partitioning.
    const descriptor=PRODUCTION_MODELS[kind];
    const base=`https://huggingface.co/${descriptor.id}/resolve/${descriptor.revision}/`;
    const allowed=new Set([descriptor.artifact,...Object.keys(descriptor.componentChecksums)].map(file=>base+file));
    Promise.all([prepareRuntime(),verifiedModelCache(descriptor,{allowDownload,signal:task.signal,onProgress:message=>{if(!settled)onProgress(message);}})]).then(([state,cache])=>{
      if(settled)return;
      state.port.onmessage=async({data})=>{
        if(settled)return;
        if(data.type==='cache-match'){
          try{
            const response=allowed.has(data.url)?await cache.match(data.url):undefined;
            const bytes=response?await response.arrayBuffer():null;
            if(!settled)state.port.postMessage({type:'cache-result',id:data.id,bytes,status:response?.status,headers:response?Object.fromEntries(response.headers):undefined},bytes?[bytes]:[]);
          }catch(error){finish(error);}
          return;
        }
        if(data.type==='progress'){onProgress(data.message);return;}
        if(data.type==='result'){
          try{
            await onResult(data.id,data.key,data.vector,data.metadata,data.input);
            if(settled)return;
            results.set(data.id,data.vector);state.port.postMessage({type:'ack',id:data.id});
          }catch(error){finish(error);}
        }else if(data.type==='complete')finish();
        else if(data.type==='error')finish(new Error(data.message));
      };
      // Never transfer privacy, relationships, positions or capture receipts.
      state.port.postMessage({type:'enrich',kind,allowDownload,sparks:targets.map(({id,title,body,context,image})=>({id,title,body,context,image}))});
    }).catch(finish);
  });
}
export async function releaseModels(){active?.abort();removeRuntime();}
