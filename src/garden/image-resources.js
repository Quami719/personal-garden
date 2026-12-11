// Presentation resources only. No collection, embedding or original-image
// mutation belongs here. Shared work survives one consumer's cancellation.
const aborted=()=>new DOMException('Image presentation cancelled.','AbortError');
const check=signal=>{if(signal?.aborted)throw aborted();};
function waitFor(promise,signal){
 if(!signal)return promise;
 if(signal.aborted)return Promise.reject(aborted());
 return new Promise((resolve,reject)=>{
  const cancel=()=>{signal.removeEventListener('abort',cancel);reject(aborted());};
  signal.addEventListener('abort',cancel,{once:true});
  promise.then(value=>{signal.removeEventListener('abort',cancel);resolve(value);},error=>{signal.removeEventListener('abort',cancel);reject(error);});
 });
}

export function createGardenImageCache({decodeSource,renderField,keyFor,maximumBytes=12*1024*1024,sourceLimit=64,releaseDelay=600,revoke=url=>URL.revokeObjectURL(url),setTimer=setTimeout,clearTimer=clearTimeout}){
 const sources=new Map(),sourceJobs=new Map(),fields=new Map(),fieldJobs=new Map();
 let lifetime=new AbortController(),sourceQueue=Promise.resolve(),renderQueue=Promise.resolve(),retained=0,nextSource=0,owners=0,disposeTimer;
 const touch=(map,key,value)=>{map.delete(key);map.set(key,value);};
 function dispose(entry){if(entry.disposed)return;entry.disposed=true;revoke(entry.url);retained-=entry.bytes;if(fields.get(entry.key)===entry)fields.delete(entry.key);}
 function evict(){for(const entry of fields.values()){if(retained<=maximumBytes)break;if(!entry.references)dispose(entry);}}
 function release(entry){if(entry.disposed)return;entry.references=Math.max(0,entry.references-1);evict();}
 function handle(entry){let held=true;return {url:entry.url,release(){if(!held)return;held=false;release(entry);}};}

 function readSource(source,{signal}={}){
  if(signal?.aborted)return Promise.reject(aborted());
  if(sources.has(source)){const info=sources.get(source);touch(sources,source,info);return Promise.resolve(info);}
  let task=sourceJobs.get(source);
  if(!task){
   const session=lifetime.signal;
   task=sourceQueue.catch(()=>{}).then(async()=>{
    check(session); // Never start an obsolete decode from a closed Garden.
    const decoded=await waitFor(Promise.resolve(decodeSource(source,{signal:session})),session);check(session);
    const info={...decoded,id:++nextSource};touch(sources,source,info);
    while(sources.size>sourceLimit)sources.delete(sources.keys().next().value);
    return info;
   }).finally(()=>{if(sourceJobs.get(source)===task)sourceJobs.delete(source);});
   sourceQueue=task;sourceJobs.set(source,task);
  }
  return waitFor(task,signal);
 }

 async function acquire(source,region,treatment,{lightweight=false,signal}={}){
  check(signal);const session=lifetime.signal,info=await readSource(source,{signal});check(signal);check(session);
  const request={source,info,region,treatment,lightweight},key=keyFor(request),cached=fields.get(key);
  if(cached){touch(fields,key,cached);cached.references++;return handle(cached);}
  let job=fieldJobs.get(key);
  if(!job){
   job={waiters:new Set(),promise:null};const current=job;
   job.promise=renderQueue.catch(()=>{}).then(async()=>{
    check(session);
    // Guard late results too, even if a decoder/renderer cannot immediately
    // stop its native operation when the lifetime signal is cancelled.
    const rendered=Promise.resolve(renderField(request,{signal:session})).then(value=>{if(session.aborted){revoke(value.url);throw aborted();}return value;});
    const resource=await waitFor(rendered,session);check(session);
    const entry={...resource,key,references:0,disposed:false};
    // Reserve every waiting consumer before eviction. A newly generated URL
    // can never be evicted between its creation and the consumer's checkout.
    for(const waiter of current.waiters)if(waiter.alive){waiter.entry=entry;entry.references++;}
    touch(fields,key,entry);retained+=entry.bytes;evict();return entry;
   }).finally(()=>{if(fieldJobs.get(key)===current)fieldJobs.delete(key);current.waiters.clear();});
   renderQueue=job.promise;fieldJobs.set(key,job);
  }
  return new Promise((resolve,reject)=>{
   const waiter={alive:true,entry:null};job.waiters.add(waiter);
   const cancel=()=>{if(!waiter.alive)return;waiter.alive=false;job.waiters.delete(waiter);signal?.removeEventListener('abort',cancel);if(waiter.entry)release(waiter.entry);reject(aborted());};
   signal?.addEventListener('abort',cancel,{once:true});
   if(signal?.aborted){cancel();return;}
   job.promise.then(entry=>{if(!waiter.alive)return;waiter.alive=false;signal?.removeEventListener('abort',cancel);if(session.aborted||entry.disposed){release(entry);reject(aborted());return;}resolve(handle(entry));},error=>{if(!waiter.alive)return;waiter.alive=false;signal?.removeEventListener('abort',cancel);if(waiter.entry)release(waiter.entry);reject(error);});
  });
 }

 function releaseAll(){
  lifetime.abort();lifetime=new AbortController();
  for(const entry of fields.values())dispose(entry);
  fields.clear();sources.clear();sourceJobs.clear();fieldJobs.clear();retained=0;
  // Reopening must not wait on an obsolete native decode that ignores abort.
  sourceQueue=Promise.resolve();renderQueue=Promise.resolve();
 }
 function retain(){clearTimer(disposeTimer);owners++;let held=true;return()=>{if(!held)return;held=false;owners=Math.max(0,owners-1);if(!owners)disposeTimer=setTimer(()=>{if(!owners)releaseAll();},releaseDelay);};}
 function retainURL(url){const entry=[...fields.values()].find(v=>v.url===url&&!v.disposed);if(!entry)return()=>{};entry.references++;return handle(entry).release;}
 const resources=()=>({retainedBytes:retained,derivedImages:fields.size,pinnedImages:[...fields.values()].filter(v=>v.references>0).length,sourceAnalyses:sources.size,pendingSources:sourceJobs.size,pendingRenders:fieldJobs.size,owners,maximumBytes});
 return {readSource,acquire,releaseAll,retain,retainURL,resources};
}
