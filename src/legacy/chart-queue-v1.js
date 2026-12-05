import {validateChart} from '../../shared/chart-protocol.js';
const SOURCE='plant-capture-queue',JOURNAL='lumariChartMigration';
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Chart migration interrupted.'));tx.onerror=()=>{};});
async function read(db,store,key){if(!db.objectStoreNames.contains(store))return undefined;const tx=db.transaction(store),completion=done(tx),value=await request(tx.objectStore(store).get(key));await completion;return value;}
async function write(db,stores,mutate){const tx=db.transaction(stores,'readwrite',{durability:'strict'}),completion=done(tx);try{await mutate(tx);await completion;}catch(error){try{tx.abort();}catch{}await completion.catch(()=>{});throw error;}}
function openSource(factory){return new Promise((resolve,reject)=>{let cancelled=false;const r=factory.open(SOURCE,2);r.onupgradeneeded=()=>{if(cancelled){r.transaction.abort();return;}if(!r.result.objectStoreNames.contains('meta'))r.result.createObjectStore('meta');};r.onblocked=()=>{cancelled=true;reject(new Error('Close the older Chart extension pages, then retry queue migration.'));};r.onerror=()=>reject(r.error);r.onsuccess=()=>{if(cancelled){r.result.close();return;}r.result.onversionchange=()=>r.result.close();resolve(r.result);};});}
export function migrateLegacyChartRequest(input){if(input?.version!==1)throw new Error('Unsupported legacy Chart request.');return validateChart({...input,version:2},{allowUnresolvedImage:true});}
export async function migrateLegacyChartQueue({factory,destination}){
 let state=await read(destination,'meta',JOURNAL);if(state?.status==='complete')return;const source=await openSource(factory);
 try{
  const consumed=await read(source,'meta',JOURNAL);
  const finish=async issues=>write(destination,['meta'],tx=>tx.objectStore('meta').put({status:'complete',issues},JOURNAL));
  if(consumed?.status==='consumed'){
   state=await read(destination,'meta',JOURNAL);await finish(state?.issues||[]);return;
  }
  let rows=[];
  if(source.objectStoreNames.contains('pending')){const tx=source.transaction('pending'),completion=done(tx),store=tx.objectStore('pending'),[keys,values]=await Promise.all([request(store.getAllKeys()),request(store.getAll())]);await completion;rows=keys.map((key,index)=>[key,values[index]]);}
  const migrated=[],issues=[];
  for(const [key,row] of rows){
   try{const chart=migrateLegacyChartRequest(row.capture);if(chart.id!==key)throw new Error('Chart identity mismatch.');if((chart.asset&&!row.blob)||(row.blob&&(!chart.asset||row.blob.size!==chart.asset.bytes)))throw new Error('Chart image bytes do not match their metadata.');migrated.push([key,{chart,blob:row.blob||null,attempts:Number.isSafeInteger(row.attempts)&&row.attempts>=0?row.attempts:0,error:typeof row.error==='string'?row.error:'',nextAttempt:row.nextAttempt===null?null:Number.isFinite(row.nextAttempt)?row.nextAttempt:0}]);}
   catch(error){issues.push({id:String(key),reason:error.message});}
  }
  await write(destination,['pending','meta'],async tx=>{
   const meta=tx.objectStore('meta'),current=await request(meta.get(JOURNAL));if(current?.status==='complete'||current?.status==='staged')return;
   const store=tx.objectStore('pending');
   for(const [key,row] of migrated){const existing=await request(store.get(key));if(!existing)store.put(row,key);else if(JSON.stringify(existing.chart)!==JSON.stringify(row.chart))issues.push({id:String(key),reason:'Conflicting legacy Chart identity; current queued content retained.'});}
   meta.put({status:'staged',issues},JOURNAL);
  });
  await write(source,['meta'],tx=>tx.objectStore('meta').put({status:'consumed',targetDatabase:destination.name},JOURNAL));
  state=await read(destination,'meta',JOURNAL);await finish(state?.issues||issues);
 }finally{source.close();}
}
export async function legacyChartMigrationIssues(destination){return (await read(destination,'meta',JOURNAL))?.issues||[];}
export async function clearLegacyChartAlarm(alarms){if(alarms?.clear)await alarms.clear('plant-retry');}
