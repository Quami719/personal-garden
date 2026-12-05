import {validateCollection} from '../engine.js';
import {migrateLegacyCollection,migrateLegacyChartReceipt} from './personal-garden-v1.js';
// Only this versioned migration boundary knows the previous database/store names.
const SOURCE_DATABASE='personal-garden',SOURCE_VERSION=3,JOURNAL='lumariMigration';
const FIELDS=['image','thumbnail','originalImage'];
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Collection migration interrupted.'));tx.onerror=()=>{};});
async function read(db,store,key){if(!db.objectStoreNames.contains(store))return undefined;const tx=db.transaction(store),completion=done(tx),value=await request(tx.objectStore(store).get(key));await completion;return value;}
async function rows(db,store){if(!db.objectStoreNames.contains(store))return [];const tx=db.transaction(store),completion=done(tx),s=tx.objectStore(store),[keys,values]=await Promise.all([request(s.getAllKeys()),request(s.getAll())]);await completion;return keys.map((key,index)=>[key,values[index]]);}
async function write(db,stores,mutate){const tx=db.transaction(stores,'readwrite',{durability:'strict'}),completion=done(tx);try{await mutate(tx);await completion;}catch(error){try{tx.abort();}catch{}await completion.catch(()=>{});throw error;}}
function openSource(factory){return new Promise((resolve,reject)=>{let cancelled=false;const r=factory.open(SOURCE_DATABASE,SOURCE_VERSION);r.onupgradeneeded=()=>{if(cancelled){r.transaction.abort();return;}if(!r.result.objectStoreNames.contains('meta'))r.result.createObjectStore('meta');};r.onblocked=()=>{cancelled=true;reject(new Error('Close the older application tabs, then reload Lumari to finish collection migration.'));};r.onerror=()=>reject(r.error);r.onsuccess=()=>{if(cancelled){r.result.close();return;}r.result.onversionchange=()=>r.result.close();resolve(r.result);};});}
export async function migrateLegacyDatabase({factory,destination,digest}){
 const already=await read(destination,'meta',JOURNAL);if(already?.status==='complete')return;
 const source=await openSource(factory);
 try{
  const consumed=await read(source,'meta',JOURNAL);
  const finish=async()=>write(destination,['meta'],tx=>{tx.objectStore('meta').put({format:1,status:'complete',sourceVersion:SOURCE_VERSION},JOURNAL);});
  if(already?.status==='staged'&&consumed?.status==='consumed'&&already.plan===consumed.plan){await finish();return;}
  const [targetHead,targetSnapshots]=await Promise.all([read(destination,'meta','head'),rows(destination,'checkpoints')]);
  if(consumed?.status==='consumed'){
   const latest=await read(destination,'meta',JOURNAL);if(latest?.status==='complete')return;if(latest?.status==='staged'&&latest.plan===consumed.plan){await finish();return;}
   if(latest?.status==='copying')throw new Error('Collection migration was interrupted before its staged data became authoritative. The legacy archive is retained for explicit recovery.');
   // A cleared/new destination must never silently replay the historical archive.
   await finish();return;
  }
  if(!already&&(targetHead||targetSnapshots.length)){
   await write(source,['meta'],tx=>tx.objectStore('meta').put({format:1,status:'consumed',targetDatabase:destination.name,plan:'existing-canonical-collection'},JOURNAL));await finish();return;
  }
  const [head,current,snapshots,receipts,settings]=await Promise.all([read(source,'meta','head'),read(source,'garden','current'),rows(source,'checkpoints'),rows(source,'receipts'),rows(source,'settings')]);
  const needed=new Set(),inline=new Map(),converted=[];
  async function document(value){
   const raw=migrateLegacyCollection(value),normalized=validateCollection(raw);
   for(let index=0;index<normalized.sparks.length;index++){
    const spark=normalized.sparks[index],references=raw.sparks[index].assetRefs||{},refs={};
    for(const field of FIELDS){
     if(references[field]!==undefined){if(typeof references[field]!=='string'||!/^[a-f0-9]{64}$/.test(references[field]))throw new Error('Invalid legacy asset reference.');refs[field]=references[field];}
     else if(spark[field]){const checksum=await digest(spark[field]);refs[field]=checksum;inline.set(checksum,spark[field]);}
     if(refs[field]){needed.add(refs[field]);delete spark[field];}
    }
    if(Object.keys(refs).length)spark.assetRefs=refs;
   }
   return normalized;
  }
  const seen=new Set();
  for(const [key,snapshot] of snapshots){
   try{
    if(snapshot?.format!==1||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<1||seen.has(snapshot.revision)||snapshot.checksum!==await digest(JSON.stringify(snapshot.document)))throw new Error('Legacy checkpoint integrity failed.');
    seen.add(snapshot.revision);const normalized=await document(snapshot.document);
    converted.push([key,{...snapshot,document:normalized,checksum:await digest(JSON.stringify(normalized))},snapshot.checksum]);
   }catch(error){
    converted.push([key,{format:1,revision:Number.isSafeInteger(snapshot?.revision)?snapshot.revision:Number.isSafeInteger(key)?key:0,created:Number.isFinite(snapshot?.created)?snapshot.created:0,document:{schema:2,sparks:[],manualThreads:[],dismissedThreads:[],settings:{}},checksum:'invalid-legacy-checkpoint',migrationError:error.message},null]);
   }
  }
  let nextHead;
  if(head){const match=converted.find(([,snapshot,oldChecksum])=>snapshot.revision===head.revision&&oldChecksum===head.checksum);nextHead=match?{revision:head.revision,checksum:match[1].checksum}:{revision:head.revision,checksum:'invalid-legacy-pointer'};}
  else if(!snapshots.length&&current){const normalized=await document(current),snapshot={format:1,revision:1,created:Date.now(),document:normalized,checksum:await digest(JSON.stringify(normalized))};converted.push([1,snapshot,null]);nextHead={revision:1,checksum:snapshot.checksum};}
  const canonicalReceipts=receipts.map(([key,value])=>{try{const receipt=migrateLegacyChartReceipt(value);if(receipt.id!==key)throw new Error('Receipt identity mismatch.');return [key,receipt];}catch(error){return [key,{id:key,sparkId:'',revision:0,preserved:0,migrationError:error.message}];}});
  const plan=await digest(JSON.stringify({head:nextHead,snapshots:converted.map(([key,value])=>[key,value.checksum]),receipts:canonicalReceipts,settings:settings.map(([key])=>key),assets:[...needed].sort()}));
  await write(destination,['meta'],async tx=>{const meta=tx.objectStore('meta'),state=await request(meta.get(JOURNAL));if(state?.status==='complete'||state?.status==='staged')return;if(state?.plan&&state.plan!==plan)throw new Error('Collection migration source changed. The legacy archive is intact.');meta.put({format:1,status:'copying',plan},JOURNAL);});
  if((await read(destination,'meta',JOURNAL))?.status==='complete')return;
  // Copy one image at a time: do not materialize both databases' media in RAM.
  for(const key of needed){const value=inline.has(key)?inline.get(key):await read(source,'assets',key);if(value!==undefined)await write(destination,['assets','meta'],async tx=>{const state=await request(tx.objectStore('meta').get(JOURNAL));if(state?.status==='copying'&&state.plan===plan)tx.objectStore('assets').put(value,key);});}
  await write(destination,['meta','checkpoints','receipts','settings'],async tx=>{
   const meta=tx.objectStore('meta'),state=await request(meta.get(JOURNAL));if(state?.status==='complete'||state?.status==='staged')return;if(state?.plan!==plan)throw new Error('Collection migration ownership changed.');
   for(const [key,value] of converted)tx.objectStore('checkpoints').put(value,key);
   for(const [key,value] of canonicalReceipts)tx.objectStore('receipts').put(value,key);
   for(const [key,value] of settings)tx.objectStore('settings').put(value,key);
   if(nextHead)meta.put(nextHead,'head');meta.put({format:1,status:'staged',plan},JOURNAL);
  });
  // Consume the source before serving the staged destination. If the new
  // database is later cleared, archived deleted Sparks cannot silently return.
  await write(source,['meta'],tx=>tx.objectStore('meta').put({format:1,status:'consumed',targetDatabase:destination.name,plan},JOURNAL));
  await finish();
 }finally{source.close();}
}
