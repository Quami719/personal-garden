import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {createChartQueue} from '../extension/src/queue.js';
const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Aborted'));tx.onerror=()=>{};});
const oldChart={version:1,id:'legacy-chart-capture-001',kind:'website',url:'https://example.org/source',title:'Original title',description:'Original attribution',selection:'',created:12,imageSourceURL:''};
async function seed(factory,{invalid=false,image=false}={}){const r=factory.open('plant-capture-queue',1);r.onupgradeneeded=()=>r.result.createObjectStore('pending');const db=await req(r),tx=db.transaction('pending','readwrite'),completion=done(tx),capture={...oldChart,...(invalid?{url:'javascript:invalid'}:{}),...(image?{kind:'image',imageSourceURL:'https://example.org/pending.png'}:{})};tx.objectStore('pending').put({capture,blob:null,attempts:4,error:'Offline',nextAttempt:9000},capture.id);await completion;db.close();}
test('queued legacy Charts migrate once with retry deadlines, attribution and identity intact',async()=>{
 const factory=new IDBFactory();await seed(factory);const queue=createChartQueue({factory}),rows=await queue.list();assert.equal(rows.length,1);assert.equal(rows[0].chart.version,2);assert.equal(rows[0].chart.id,oldChart.id);assert.equal(rows[0].chart.description,oldChart.description);assert.equal(rows[0].attempts,4);assert.equal(rows[0].nextAttempt,9000);assert.equal(Object.hasOwn(rows[0],'capture'),false);assert.deepEqual(await queue.migrationIssues(),[]);
 await queue.acknowledge(oldChart.id,{version:2,kind:'preserved',chartId:oldChart.id,sparkId:'existing-spark'});await queue.close();const reopened=createChartQueue({factory});assert.deepEqual(await reopened.list(),[]);await reopened.close();await assert.rejects(req(factory.open('plant-capture-queue',1)),{name:'VersionError'});
});
test('unresolved legacy images remain actionable pending Charts',async()=>{const factory=new IDBFactory();await seed(factory,{image:true});const queue=createChartQueue({factory});assert.equal((await queue.list())[0].chart.imageSourceURL,'https://example.org/pending.png');assert.equal((await queue.list())[0].blob,null);await queue.close();});
test('malformed legacy rows are reported and archived without blocking new valid Charts',async()=>{
 const factory=new IDBFactory();await seed(factory,{invalid:true});const queue=createChartQueue({factory});assert.deepEqual(await queue.list(),[]);assert.equal((await queue.migrationIssues()).length,1);await queue.enqueue({...oldChart,version:2,id:'new-chart-request-00001'});assert.equal((await queue.list()).length,1);await queue.close();
 const archive=await req(factory.open('plant-capture-queue',2)),tx=archive.transaction('pending'),completion=done(tx),row=await req(tx.objectStore('pending').get(oldChart.id));await completion;archive.close();assert.equal(row.capture.url,'javascript:invalid');
});
test('clearing the canonical queue cannot replay acknowledged archived Charts',async()=>{const factory=new IDBFactory();await seed(factory);const queue=createChartQueue({factory});await queue.list();await queue.acknowledge(oldChart.id,{version:2,kind:'preserved',chartId:oldChart.id,sparkId:'existing-spark'});await queue.close();await req(factory.deleteDatabase('lumari-chart-queue'));const empty=createChartQueue({factory});assert.deepEqual(await empty.list(),[]);await empty.close();});
test('an interrupted queue copy resumes before delivery without discarding its archive',async()=>{
 const factory=new IDBFactory();await seed(factory);const original=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(value,key){if(this.transaction.db.name==='lumari-chart-queue'&&this.name==='pending')throw new DOMException('Quota exhausted','QuotaExceededError');return original.call(this,value,key);};const failed=createChartQueue({factory});try{await assert.rejects(failed.list(),{name:'QuotaExceededError'});}finally{IDBObjectStore.prototype.put=original;await failed.close();}const retry=createChartQueue({factory});assert.equal((await retry.list())[0].chart.id,oldChart.id);await retry.close();
});

test('concurrent extension contexts migrate once and cannot replay acknowledged Charts',async()=>{
 const factory=new IDBFactory();await seed(factory);const a=createChartQueue({factory}),b=createChartQueue({factory});const [one,two]=await Promise.all([a.list(),b.list()]);assert.deepEqual(one,two);await a.acknowledge(oldChart.id,{version:2,kind:'preserved',chartId:oldChart.id,sparkId:'saved-spark'});assert.deepEqual(await b.list(),[]);await a.close();await b.close();
});


test('legacy images claiming committed bytes cannot silently redownload missing media',async()=>{
 const factory=new IDBFactory();await seed(factory,{image:true});const db=await req(factory.open('plant-capture-queue',1)),tx=db.transaction('pending','readwrite'),completion=done(tx),store=tx.objectStore('pending'),row=await req(store.get(oldChart.id));row.capture.asset={bytes:4,mime:'image/png',checksum:'a'.repeat(64)};store.put(row,oldChart.id);await completion;db.close();
 const queue=createChartQueue({factory});assert.deepEqual(await queue.list(),[]);assert.match((await queue.migrationIssues())[0].reason,/image bytes/);await queue.close();
});
