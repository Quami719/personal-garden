import {test} from 'node:test';import assert from 'node:assert/strict';
import {createNativeStorage} from '../src/native-storage.js';
const collection={schema:3,sparks:[],manualThreads:[],dismissedThreads:[],settings:{}};
test('optional native derived cache uses a separate host action without changing collection revisions',async()=>{const calls=[],storage=createNativeStorage({postMessage:async m=>{calls.push(m);return m.action==='read'?{revision:3,collection}:null;}});await storage.read();await storage.derivedThreads({version:1,data:'isolated'});await storage.derivedThreads();assert.deepEqual(calls.slice(1).map(m=>m.action),['derived-threads','derived-threads']);assert.equal(calls[1].value.data,'isolated');assert.equal('value' in calls[2],false);});
test('native bridge waits for durable host acknowledgement and carries the revision and chart receipt atomically',async()=>{
 const calls=[];let finish;const storage=createNativeStorage({postMessage:async message=>{calls.push(message);if(message.action==='read')return {revision:9,collection};if(message.action==='write')return new Promise(resolve=>finish=resolve);}});
 await storage.read();let settled=false;const operation=storage.write(collection,{chart:{id:'native-chart-00001',sparkId:'item'}}).then(()=>settled=true);await Promise.resolve();await Promise.resolve();assert.equal(settled,false);assert.equal(calls[1].revision,9);assert.equal(calls[1].chart.id,'native-chart-00001');finish({revision:10});await operation;assert.equal(settled,true);
});
test('native failures never silently open a browser-only garden and preserve typed duplicate receipts',async()=>{
 const storage=createNativeStorage({postMessage:async()=>({error:'Damaged native collection',name:'RecoveryRequired'})});await assert.rejects(storage.read(),{name:'RecoveryRequired'});await assert.rejects(storage.write(collection),/Open the current/);
 const duplicate=createNativeStorage({postMessage:async m=>m.action==='read'?{revision:1,collection}:{error:'Already preserved',name:'DuplicateChart',receipt:{sparkId:'prior'}}});await duplicate.read();await assert.rejects(duplicate.write(collection),e=>e.name==='DuplicateChart'&&e.receipt.sparkId==='prior');
});
test('native restore requires explicit confirmation and aborted work never crosses the bridge',async()=>{
 const calls=[];const storage=createNativeStorage({postMessage:async m=>{calls.push(m);return {revision:1,collection};}});await storage.read();await assert.rejects(storage.restore(1),/Confirm/);const c=new AbortController();c.abort();await assert.rejects(storage.write(collection,{signal:c.signal}),{name:'AbortError'});assert.equal(calls.length,1);
});
