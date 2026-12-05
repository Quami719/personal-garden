import {migrateLegacyChartQueue,legacyChartMigrationIssues} from '../../src/legacy/chart-queue-v1.js';
import {validateChart,validChartReceipt,MAX_CHART_BYTES} from "../../shared/chart-protocol.js";
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Chart queue write interrupted.'));tx.onerror=()=>{};});
export function createChartQueue({factory=globalThis.indexedDB,name="lumari-chart-queue"}={}){
 let connection;const open=()=>connection??=new Promise((resolve,reject)=>{let cancelled=false;const r=factory.open(name,2);r.onupgradeneeded=()=>{if(cancelled){r.transaction.abort();return;}for(const store of ['pending','meta'])if(!r.result.objectStoreNames.contains(store))r.result.createObjectStore(store);};r.onsuccess=()=>{if(cancelled){r.result.close();return;}r.result.onversionchange=()=>{r.result.close();connection=null;};resolve(r.result);};r.onerror=()=>{connection=null;reject(r.error);};r.onblocked=()=>{cancelled=true;connection=null;reject(new Error('Close other Chart extension pages, then retry.'));};}).then(async db=>{try{if(name==='lumari-chart-queue')await migrateLegacyChartQueue({factory,destination:db});return db;}catch(error){db.close();connection=null;throw error;}});
 async function list(){const db=await open(),tx=db.transaction('pending'),completion=done(tx),rows=await request(tx.objectStore('pending').getAll());await completion;return rows.sort((a,b)=>a.chart.created-b.chart.created||a.chart.id.localeCompare(b.chart.id));}
 async function enqueue(input,blob){
  const chart=validateChart(input,{allowUnresolvedImage:true});if(chart.asset&&!blob)throw new Error('Image queue bytes are missing.');if(blob && (blob.size>MAX_CHART_BYTES||blob.size!==chart.asset?.bytes))throw new Error('Image queue data does not match its metadata.');
  const db=await open(),tx=db.transaction('pending','readwrite'),completion=done(tx),store=tx.objectStore('pending');
  try{const [existing,count]=await Promise.all([request(store.get(chart.id)),request(store.count())]);
   if(existing){if(JSON.stringify(existing.chart)!==JSON.stringify(chart))throw new Error('Chart identifier reused for different content.');}
   else {if(count>=200)throw new Error('Chart queue is full. Open Lumari to deliver pending Charts.');store.add({chart,blob:blob||null,attempts:0,error:'',nextAttempt:0},chart.id);}
   await completion;return chart;
  }catch(e){try{tx.abort();}catch{}await completion.catch(()=>{});throw e;}
 }
 async function update(id,transform){const db=await open(),tx=db.transaction('pending','readwrite'),completion=done(tx),store=tx.objectStore('pending');
  try{const row=await request(store.get(id));if(row){const next=transform(row);if(next)store.put(next,id);else store.delete(id);}await completion;}
  catch(e){try{tx.abort();}catch{}await completion.catch(()=>{});throw e;}}
 async function attach(id,asset,blob){await update(id,row=>{const chart=validateChart({...row.chart,asset});if(blob.size!==asset.bytes)throw new Error('Image queue length mismatch.');return {...row,chart,blob,error:'',nextAttempt:0};});}
 async function fail(id,error,{retry=true}={}){await update(id,row=>({...row,attempts:row.attempts+1,error:String(error).slice(0,500),nextAttempt:retry?Date.now()+Math.min(3600000,30000*2**Math.min(7,row.attempts)):null}));}
 async function retry(id){await update(id,row=>({...row,error:'',nextAttempt:0}));}
 async function acknowledge(id,receipt){if(!validChartReceipt(receipt,id))throw new Error('Collection persistence acknowledgement is invalid. Chart remains queued.');await update(id,()=>null);}
 return {list,enqueue,attach,fail,retry,acknowledge,migrationIssues:async()=>legacyChartMigrationIssues(await open()),close:async()=>{(await connection)?.close();connection=null;}};
}
