import {pairKey} from './engine.js';
import {textInput} from './spark-text.js';
import {embeddingSpace} from './embedding-metadata.js';
// Bump whenever exact scoring/evidence/input semantics change. A source-contract
// test pins the engine and its input adapters to this identity.
export const THREAD_DERIVATION='exact-four-dimensions-v1';
export const DERIVED_THREAD_KEY='private-derived-threads-v1';
export const MAX_DERIVED_BYTES=16*1024*1024;
const STRIDE=64,encoder=new TextEncoder(),decoder=new TextDecoder(),dimensions=['temporal','textual','visual','behavioral','strength'];
const check=signal=>{if(signal?.aborted)throw new DOMException('Derived work cancelled.','AbortError');};
const yieldTask=()=>globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(resolve=>{const channel=new MessageChannel();channel.port1.onmessage=()=>{channel.port1.close();channel.port2.close();resolve();};channel.port2.postMessage(0);});
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
export async function threadInputHash(collection,{signal}={}){
 // Avoid one large foreground JSON/vector allocation. Chunk boundaries are
 // deterministic; every semantic input and its collection order is retained.
 async function chunks(values,serialize){const hashes=[];let parts=[],length=0;const flush=async()=>{if(!parts.length)return;check(signal);hashes.push(await sha(encoder.encode(parts.join('\n'))));parts=[];length=0;await yieldTask();};for(const value of values){const part=serialize(value);if(length+part.length>256*1024)await flush();parts.push(part);length+=part.length;}await flush();return hashes;}
 const sparks=await chunks(collection.sparks,s=>JSON.stringify([s.id,s.created,s.title,s.body,textInput(s),s.visits||[],s.textVector||[],s.imageVector||[],s.colors||[],embeddingSpace(s,'text'),embeddingSpace(s,'visual')])),manual=await chunks([...new Set(collection.manualThreads)].sort(),JSON.stringify),dismissed=await chunks([...new Set(collection.dismissedThreads)].sort(),JSON.stringify);check(signal);return sha(encoder.encode(JSON.stringify({version:THREAD_DERIVATION,fingerprint:'bounded-chunks-v1',count:collection.sparks.length,sparks,manual,dismissed})));
}
const base64=bytes=>{let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(binary);};
export async function encodeDerivedThreads(collection,threads,{signal,inputHash,encoding='base64'}={}){
 // A cache budget never prunes the authoritative graph. Skip caching instead.
 if(8+threads.length*STRIDE>MAX_DERIVED_BYTES)return null;
 check(signal);const ids=collection.sparks.map(s=>s.id),indices=new Map(ids.map((id,i)=>[id,i])),dictionary=[],phrases=new Map();
 for(let i=0;i<threads.length;i++){if(i%2048===0){check(signal);await yieldTask();}for(const word of threads[i].evidence){if(!phrases.has(word)){phrases.set(word,dictionary.length);dictionary.push(word);}}}
 if(dictionary.length>65535||threads.some(t=>t.evidence.length>6))return null;
 const header=encoder.encode(JSON.stringify({version:THREAD_DERIVATION,inputHash:inputHash||await threadInputHash(collection,{signal}),ids,dictionary,count:threads.length}));if(8+header.length+threads.length*STRIDE>MAX_DERIVED_BYTES)return null;
 const bytes=new Uint8Array(8+header.length+threads.length*STRIDE),view=new DataView(bytes.buffer);bytes.set([76,77,82,49]);view.setUint32(4,header.length,true);bytes.set(header,8);
 for(let i=0;i<threads.length;i++){if(i%1024===0){check(signal);await yieldTask();}const t=threads[i],offset=8+header.length+i*STRIDE;view.setUint32(offset,indices.get(t.source),true);view.setUint32(offset+4,indices.get(t.target),true);dimensions.forEach((d,k)=>view.setFloat64(offset+8+k*8,t[d],true));view.setUint8(offset+48,Number(t.isManual)|Number(t.textualEmbedded)<<1|Number(t.visualEmbedded)<<2);view.setUint8(offset+49,t.evidence.length);t.evidence.forEach((word,k)=>view.setUint16(offset+50+k*2,phrases.get(word),true));}
 check(signal);const checksum=await sha(bytes);check(signal);return {version:1,encoding,checksum,data:encoding==='array-buffer'?bytes.buffer:base64(bytes)};
}
export async function decodeDerivedThreads(collection,packet,{signal}={}){
 try{
  check(signal);if(packet?.version!==1||!/^[a-f0-9]{64}$/.test(packet.checksum))return null;
  let bytes;if(packet.encoding==='array-buffer'&&packet.data instanceof ArrayBuffer&&packet.data.byteLength<=MAX_DERIVED_BYTES)bytes=new Uint8Array(packet.data);else if(packet.encoding==='base64'&&typeof packet.data==='string'&&packet.data.length<=Math.ceil(MAX_DERIVED_BYTES/3)*4)bytes=Uint8Array.from(atob(packet.data),c=>c.charCodeAt(0));else return null;
  if(bytes.length<8||bytes.length>MAX_DERIVED_BYTES||await sha(bytes)!==packet.checksum)return null;
  if(![76,77,82,49].every((v,i)=>bytes[i]===v))return null;const view=new DataView(bytes.buffer),length=view.getUint32(4,true);if(length>bytes.length-8)return null;
  const h=JSON.parse(decoder.decode(bytes.subarray(8,8+length))),n=collection.sparks.length;
  if(h.version!==THREAD_DERIVATION||h.inputHash!==await threadInputHash(collection,{signal})||JSON.stringify(h.ids)!==JSON.stringify(collection.sparks.map(s=>s.id))||!Number.isSafeInteger(h.count)||h.count<0||h.count>n*(n-1)/2||8+length+h.count*STRIDE!==bytes.length||!Array.isArray(h.dictionary)||h.dictionary.length>65535||h.dictionary.some(s=>typeof s!=='string'||s.length>500))return null;
  const seen=new Uint8Array(Math.ceil(n*(n-1)/2/8)),manual=new Set(collection.manualThreads),dismissed=new Set(collection.dismissedThreads),threads=[];let priorStrength=Infinity,priorA=-1,priorB=-1;
  for(let i=0;i<h.count;i++){
   if(i%1024===0){check(signal);await yieldTask();}const offset=8+length+i*STRIDE,a=view.getUint32(offset,true),b=view.getUint32(offset+4,true),flags=view.getUint8(offset+48),count=view.getUint8(offset+49);if(a>=b||b>=n||flags>7||count>6)return null;
   const bit=a*n-a*(a+1)/2+b-a-1;if(seen[bit>>3]&(1<<(bit&7)))return null;seen[bit>>3]|=1<<(bit&7);
   const source=h.ids[a],target=h.ids[b],key=pairKey(source,target),thread={key,source,target};dimensions.forEach((d,k)=>thread[d]=view.getFloat64(offset+8+k*8,true));if(dimensions.some(d=>!Number.isFinite(thread[d])||thread[d]<0||thread[d]>1)||thread.strength<.13||dismissed.has(key)||!!(flags&1)!==manual.has(key))return null;
   if(thread.strength>priorStrength||(thread.strength===priorStrength&&(a<priorA||a===priorA&&b<priorB)))return null;priorStrength=thread.strength;priorA=a;priorB=b;
   Object.assign(thread,{isManual:!!(flags&1),textualEmbedded:!!(flags&2),visualEmbedded:!!(flags&4),evidence:[]});for(let k=0;k<count;k++){const word=h.dictionary[view.getUint16(offset+50+k*2,true)];if(word===undefined)return null;thread.evidence.push(word);}threads.push(thread);
  }
  check(signal);return threads;
 }catch(error){if(error.name==='AbortError')throw error;return null;}
}
// Optional private cache: never part of capture acknowledgement or backup data.
// Failed/quota/stale writes leave authoritative collection preservation alone.
export function createDerivedThreadPersistence(setting,{encoding='base64'}={}){
 let savedThreads,generation=0,queue=Promise.resolve();
 return {
  async load(collection){try{const threads=await decodeDerivedThreads(collection,await setting(DERIVED_THREAD_KEY));if(threads)savedThreads=threads;return threads;}catch{return null;}},
  async save(collection,threads,{signal}={}){if(threads===savedThreads)return;const ticket=++generation;try{const packet=await encodeDerivedThreads(collection,threads,{signal,encoding});check(signal);if(ticket!==generation)return;const write=queue.catch(()=>{}).then(async()=>{check(signal);if(ticket!==generation)return;await setting(DERIVED_THREAD_KEY,packet);savedThreads=threads;});queue=write;await write;}catch{/* A derived cache is always replaceable by an exact solve. */}},
 };
}
export async function preserveAfterCacheEviction(write,evict){try{return await write();}catch(error){if(error.name!=='QuotaExceededError')throw error;try{await evict();}catch{throw error;}return write();}}
