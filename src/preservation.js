import {importCollection} from './collection-import.js';
import {quietCollectionActivity} from './stellar-events.js';
import {migrateLegacyDatabase} from './legacy/indexeddb-v2.js';
import { validateCollection } from './engine.js';
export const RECOVERY_LIMIT = 6;
const ASSETS = ['image','thumbnail','originalImage'];
const request = r => new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const complete = tx => new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||new Error('Storage transaction interrupted.'));tx.onerror=()=>{};});
export async function sha256(value) {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
}
export class StorageConflict extends Error { constructor(){super('Another Lumari tab changed this collection. Reload before continuing.');this.name='StorageConflict';} }
export class RecoveryRequired extends Error { constructor(message){super(message);this.name='RecoveryRequired';} }
export class DuplicateChart extends Error { constructor(receipt){super('ChartDialog already preserved.');this.name='DuplicateChart';this.receipt=receipt;} }
export function createCollectionStorage({factory=globalThis.indexedDB,name='lumari',limit=RECOVERY_LIMIT,now=()=>Date.now()}={}) {
  let connection,revision,assetHashes=new Map();
  const open=()=>{
    if(!connection)connection=new Promise((resolve,reject)=>{
      let cancelled=false;const r=factory.open(name,3);
      r.onupgradeneeded=()=>{if(cancelled){r.transaction.abort();return;}for(const store of ['assets','checkpoints','meta','settings','receipts'])if(!r.result.objectStoreNames.contains(store))r.result.createObjectStore(store);};
      r.onsuccess=()=>{if(cancelled){r.result.close();return;}r.result.onversionchange=()=>{r.result.close();connection=null;};resolve(r.result);};
      r.onerror=()=>{connection=null;reject(r.error);};r.onblocked=()=>{cancelled=true;connection=null;reject(new Error('Close other Lumari tabs to upgrade preservation.'));};
    }).then(async db=>{try{if(name==='lumari')await migrateLegacyDatabase({factory,destination:db,digest:sha256});return db;}catch(error){db.close();connection=null;throw error;}});return connection;
  };
  async function records(){
    const db=await open(),tx=db.transaction(['meta','assets','checkpoints'],'readonly'),done=complete(tx);
    const reads=await Promise.all([request(tx.objectStore('meta').get('head')),request(tx.objectStore('checkpoints').getAll()),request(tx.objectStore('assets').getAllKeys()),request(tx.objectStore('assets').getAll())]);
    await done;return {head:reads[0],snapshots:reads[1],assets:new Map(reads[2].map((key,index)=>[key,reads[3][index]]))};
  }
  async function hydrate(snapshot,assets){
    if(!snapshot || snapshot.format!==1 || !Number.isSafeInteger(snapshot.revision) || snapshot.checksum!==await sha256(JSON.stringify(snapshot.document)))
      throw new RecoveryRequired('This recovery point is incomplete or failed its integrity check.');
    const collection=structuredClone(snapshot.document);
    for(const spark of collection.sparks){
      for(const field of ASSETS){const key=spark.assetRefs?.[field];if(!key)continue;const value=assets.get(key);
        if(typeof value!=='string'||await sha256(value)!==key)throw new RecoveryRequired('A preserved image is missing or failed its integrity check.');
        spark[field]=value;
      }delete spark.assetRefs;
    }
    return importCollection(collection);
  }
  async function read(){
    const {head,snapshots,assets}=await records();
    if(head){const snap=snapshots.find(s=>s.revision===head.revision);
      if(!snap || head.checksum!==snap.checksum)throw new RecoveryRequired('The latest collection is incomplete. Choose a validated recovery point explicitly.');
      const collection=await hydrate(snap,assets);revision=head.revision;return collection;
    }
    if(snapshots.length)throw new RecoveryRequired('The collection pointer is missing. Review recovery points before restoring.');
    revision=0;return undefined;
  }
  async function write(value,{chart=null,signal}={}){
    if(revision===undefined)throw new Error('Open the current collection before writing.');
    const collection=validateCollection(value),document=structuredClone(collection),assets=new Map(),nextHashes=new Map();
    for(const spark of document.sparks){
      for(const field of ASSETS){const value=spark[field];if(!value)continue;const key=assetHashes.get(value)||await sha256(value);
        nextHashes.set(value,key);assets.set(key,value);spark.assetRefs??={};spark.assetRefs[field]=key;delete spark[field];}
    }
    const snapshot={format:1,revision:revision+1,created:now(),document,checksum:await sha256(JSON.stringify(document))};
    if(signal?.aborted)throw new DOMException('Preservation interrupted.','AbortError');
    const db=await open(),tx=db.transaction(['assets','checkpoints','meta','receipts'],'readwrite',{durability:'strict'}),done=complete(tx);
    let failure;
    const abort=()=>{failure=new DOMException('Preservation interrupted.','AbortError');try{tx.abort();}catch{}};
    signal?.addEventListener('abort',abort,{once:true});
    try{
      const entries=[...assets];
      const [head,old,keys,seen,existingAssets]=await Promise.all([request(tx.objectStore('meta').get('head')),request(tx.objectStore('checkpoints').getAll()),
        request(tx.objectStore('assets').getAllKeys()),chart?request(tx.objectStore('receipts').get(chart.id)):null,Promise.all(entries.map(([key])=>request(tx.objectStore('assets').get(key))))]);
      if((head?.revision??0)!==revision){failure=new StorageConflict();tx.abort();}
      else if(seen){failure=new DuplicateChart(seen);tx.abort();}
      else {
        const retained=[snapshot,...old.sort((a,b)=>b.revision-a.revision)].slice(0,limit);
        const referenced=new Set(retained.flatMap(s=>(Array.isArray(s.document?.sparks)?s.document.sparks:[]).flatMap(i=>Object.values(i.assetRefs||{}))));
        // Compare stored bytes before publishing/pruning a checkpoint. A hash-key
        // collision with corrupt storage must not preserve corrupt image bytes.
        for(let index=0;index<entries.length;index++){const [key,data]=entries[index];if(existingAssets[index]!==data)tx.objectStore('assets').put(data,key);}
        for(const key of keys)if(!referenced.has(key))tx.objectStore('assets').delete(key);
        tx.objectStore('checkpoints').put(snapshot,snapshot.revision);
        for(const previous of old)if(!retained.some(s=>s.revision===previous.revision))tx.objectStore('checkpoints').delete(previous.revision);
        tx.objectStore('meta').put({revision:snapshot.revision,checksum:snapshot.checksum},'head');
        if(chart)tx.objectStore('receipts').add({id:chart.id,sparkId:chart.sparkId,revision:snapshot.revision,preserved:now()},chart.id);
      }
      await done;
      revision=snapshot.revision;assetHashes=nextHashes;return {revision,created:snapshot.created};
    }catch(e){try{tx.abort();}catch{}await done.catch(()=>{});throw failure||e;}
    finally{signal?.removeEventListener('abort',abort);}
  }
  async function list(){
    const {snapshots,assets,head}=await records();
    return Promise.all(snapshots.sort((a,b)=>b.revision-a.revision).map(async s=>{
      try{const g=await hydrate(s,assets);return {id:s.revision,created:s.created,count:g.sparks.length,valid:true,current:s.revision===head?.revision};}
      catch(e){return {id:s.revision,created:s.created,valid:false,error:e.message,current:s.revision===head?.revision};}
    }));
  }
  async function restore(id,{confirmed=false}={}){
    if(!confirmed)throw new Error('Confirm before restoring an older collection, which may contain deleted items.');
    const {snapshots,assets,head}=await records(),snapshot=snapshots.find(s=>s.revision===id);
    const collection=quietCollectionActivity(await hydrate(snapshot,assets));revision=head?.revision??0;await write(collection);return collection;
  }
  async function setting(key,value){const db=await open(),tx=db.transaction('settings',value===undefined?'readonly':'readwrite'),done=complete(tx);
    const result=value===undefined?await request(tx.objectStore('settings').get(key)):await request(tx.objectStore('settings').put(value,key));await done;return result;}
  async function receipt(id){const db=await open(),tx=db.transaction('receipts'),done=complete(tx);const result=await request(tx.objectStore('receipts').get(id));await done;if(result?.migrationError)throw new RecoveryRequired('A preserved Chart receipt needs explicit review. The legacy archive is retained.');return result;}
  return {read,write,list,restore,setting,receipt,close:async()=>{(await connection)?.close();connection=null;revision=undefined;}};
}
