import test from 'node:test';import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {emptyCollection,validateCollection,buildThreads} from '../src/engine.js';
import {createCollectionStorage} from '../src/preservation.js';
import {backupBlob,readBackup} from '../src/backup.js';
import {chartActivity,quietCollectionActivity,currentStellarActivity,stellarActivityDescription} from '../src/stellar-events.js';
import {createChartReceiver} from '../src/chart-capture.js';
import {createNativeStorage} from '../src/native-storage.js';
import {activitySignal,stellarAppearance} from '../src/stellar-activity.js';
const at=1700000000000,day=86400000;
const spark=(id='one')=>({id,type:'note',title:'Coastal architecture',body:'Concrete and light',created:at,visits:[],position:[1,2,3]});
const collection=()=>({...emptyCollection(),sparks:[spark('one'),spark('two')]});

test('only explicit new Chart events are persisted; legacy dates do not imply activity',async()=>{
 const value=collection();assert.equal(currentStellarActivity(value.sparks[0],at),null);value.sparks[0].stellarActivity=chartActivity(value.sparks[0]);
 const before=JSON.stringify(value.sparks[0].stellarActivity),factory=new IDBFactory(),storage=createCollectionStorage({factory});await storage.read();await storage.write(value);await storage.close();const reopened=createCollectionStorage({factory}),saved=await reopened.read();assert.equal(JSON.stringify(saved.sparks[0].stellarActivity),before);assert.equal(currentStellarActivity(saved.sparks[0],at+day).at,at);assert.equal(currentStellarActivity(saved.sparks[0],at+20*day),null);assert.equal(currentStellarActivity(saved.sparks[0],at-1),null);
 assert.deepEqual(await readBackup(backupBlob(saved)),saved);assert.match(stellarActivityDescription(saved.sparks[0],at),/Recently charted/);await reopened.close();
});

test('bulk import suppression is immutable, idempotent, and leaves content, Threads and coordinates intact',()=>{
 const value=collection();value.sparks=value.sparks.map(s=>({...s,stellarActivity:chartActivity(s)}));const original=JSON.stringify(value),threads=buildThreads(value),quiet=quietCollectionActivity(value);
 assert.equal(JSON.stringify(value),original);assert.deepEqual(buildThreads(quiet),threads);assert.deepEqual(quiet.sparks.map(s=>s.position),value.sparks.map(s=>s.position));assert.equal(quietCollectionActivity(quiet),quiet);assert.ok(quiet.sparks.every(s=>!currentStellarActivity(s,at)));assert.ok(quiet.sparks.every(s=>s.stellarActivity.at===at));assert.equal(stellarActivityDescription(quiet.sparks[0],at),'');
 const legacy=collection();assert.equal(quietCollectionActivity(legacy),legacy);
});

test('explicit browser recovery persists suppression while retaining event identity and receipt history',async()=>{
 const factory=new IDBFactory(),storage=createCollectionStorage({factory});await storage.read();const value=collection();value.sparks[0].stellarActivity=chartActivity(value.sparks[0]);await storage.write(value,{chart:{id:'receipt-survives-activity',sparkId:'one'}});await storage.write(emptyCollection());const restored=await storage.restore(1,{confirmed:true});assert.equal(restored.sparks[0].stellarActivity.suppressed,true);assert.equal(restored.sparks[0].stellarActivity.eventId,'chart:one');await storage.close();const reopened=createCollectionStorage({factory});assert.equal((await reopened.read()).sparks[0].stellarActivity.suppressed,true);assert.equal((await reopened.receipt('receipt-survives-activity')).sparkId,'one');await reopened.close();
});

test('Chart activity follows durable commit and retries/duplicate acknowledgments cannot refresh it',async()=>{
 let value=emptyCollection(),savedReceipt,fail=true,writes=0;const request={version:2,id:'durable-chart-event-001',kind:'text',url:'https://example.org/source',title:'',description:'',selection:'A charted thought',created:at,imageSourceURL:''};
 const receiver=createChartReceiver({current:()=>value,receipt:async()=>savedReceipt,commit:async transform=>{writes++;if(fail)throw Error('Quota exhausted');value=validateCollection(transform(value));savedReceipt={sparkId:value.sparks[0].id};}});
 await assert.rejects(receiver.persist(request),/Quota/);assert.equal(value.sparks.length,0);assert.equal(savedReceipt,undefined);fail=false;await receiver.persist(request);const activity=structuredClone(value.sparks[0].stellarActivity);assert.equal(activity.at,at);assert.equal(activity.type,'chart');await receiver.persist(request);assert.deepEqual(value.sparks[0].stellarActivity,activity);assert.equal(writes,2);assert.equal(value.sparks.length,1);
});

test('native adapters preserve atomic quiet restores and quiet older host responses before exposing them',async()=>{
 const value=collection();value.sparks[0].stellarActivity=chartActivity(value.sparks[0]);const calls=[];const storage=createNativeStorage({postMessage:async message=>{calls.push(message);if(message.action==='read')return {revision:1,collection:value};if(message.action==='restore')return {revision:2,collection:value};return {revision:3};}});await storage.read();const restored=await storage.restore(1,{confirmed:true});assert.equal(restored.sparks[0].stellarActivity.suppressed,true);assert.equal(calls.at(-1).action,'write');assert.equal(calls.at(-1).revision,2);
 const quiet=quietCollectionActivity(value),atomicCalls=[],atomic=createNativeStorage({postMessage:async message=>{atomicCalls.push(message);return {revision:2,collection:quiet};}});await atomic.restore(1,{confirmed:true});assert.deepEqual(atomicCalls.map(m=>m.action),['restore']);
});

test('malformed activity is refused; adding activity never changes intrinsic size or stable selection halos',()=>{
 const value=collection();for(const invalid of [{version:9}, {...chartActivity(value.sparks[0]),initial:NaN},{...chartActivity(value.sparks[0]),at:Infinity}]){assert.throws(()=>validateCollection({...value,sparks:[{...value.sparks[0],stellarActivity:invalid}]}),/stellar activity/);}
 const input={distance:100,depth:100,height:874,worldRadius:.75,selected:true};const quiet=stellarAppearance(input),pulse=stellarAppearance({...input,activity:1});assert.equal(quiet.coreWorldRadius,pulse.coreWorldRadius);assert.equal(quiet.haloWorldDiameter,pulse.haloWorldDiameter);assert.equal(quiet.haloOpacity,pulse.haloOpacity);assert.ok(pulse.coreOpacity>quiet.coreOpacity);
 const activity=chartActivity(value.sparks[0]),time=activitySignal({id:activity.eventId,at,now:at}).nextAt;assert.deepEqual(activitySignal({id:activity.eventId,at,now:time+1000}),activitySignal({id:activity.eventId,at,now:time+1000}));
});


test('incomplete native recovery acknowledgments block subsequent writes instead of losing the revision guard',async()=>{
 const missing=createNativeStorage({postMessage:async()=>({collection:collection()})});await assert.rejects(missing.restore(1,{confirmed:true}),/incomplete/);await assert.rejects(missing.write(collection()),/Open the current/);
 const value=collection();value.sparks[0].stellarActivity=chartActivity(value.sparks[0]);const unacknowledged=createNativeStorage({postMessage:async message=>message.action==='restore'?{revision:2,collection:value}:{} });await assert.rejects(unacknowledged.restore(1,{confirmed:true}),/not acknowledged/);await assert.rejects(unacknowledged.write(value),/Open the current/);
});
