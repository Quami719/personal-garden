import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {createCollectionStorage} from '../src/preservation.js';
import {emptyCollection} from '../src/engine.js';
import {backupBlob,readBackup,writeExternalBackup} from '../src/backup.js';
const spark=(id='one')=>({id,type:'note',title:id,body:'A preserved thought',created:10,position:[1,2,3],visits:[]});
const collection=()=>({...emptyCollection(),sparks:[spark()]});
const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});
async function raw(factory){return req(factory.open('lumari',3));}
async function corrupt(factory,store,key,transform){const db=await raw(factory),tx=db.transaction(store,'readwrite'),completion=done(tx),s=tx.objectStore(store),value=await req(s.get(key));s.put(transform(value),key);await completion;db.close();}
async function counts(factory){const db=await raw(factory),tx=db.transaction(['assets','checkpoints']),completion=done(tx);const result=await Promise.all(['assets','checkpoints'].map(s=>req(tx.objectStore(s).count())));await completion;db.close();return result;}
test('checkpoints rotate without duplicating image bytes and reclaim only unreferenced assets',async()=>{
 const factory=new IDBFactory(),s=createCollectionStorage({factory,limit:3});await s.read();const g=collection();g.sparks[0].image='data:image/png;base64,AAAA';
 for(let i=0;i<8;i++){g.sparks[0].visits.push(i);await s.write(g);}assert.deepEqual(await counts(factory),[1,3]);assert.equal((await s.list()).filter(x=>x.valid).length,3);
 await s.write(emptyCollection());assert.equal((await s.read()).sparks.length,0);assert.equal((await s.list()).some(x=>x.count===1),true);
 await s.write(emptyCollection());await s.write(emptyCollection());assert.deepEqual(await counts(factory),[0,3]);await s.close();
});
test('aborted writes retain the head and previous recovery point',async()=>{
 const factory=new IDBFactory(),s=createCollectionStorage({factory});await s.read();await s.write(collection());
 const controller=new AbortController();controller.abort();await assert.rejects(s.write(emptyCollection(),{signal:controller.signal}),{name:'AbortError'});
 assert.equal((await s.read()).sparks.length,1);assert.equal((await s.list()).length,1);await s.close();
});
test('quota failure after a partially queued checkpoint rolls back all stores',async()=>{
 const factory=new IDBFactory(),s=createCollectionStorage({factory});await s.read();await s.write(collection());
 const original=IDBObjectStore.prototype.put;
 IDBObjectStore.prototype.put=function(value,key){if(this.name==='meta')throw new DOMException('Quota exhausted','QuotaExceededError');return original.call(this,value,key);};
 try{await assert.rejects(s.write(emptyCollection()),{name:'QuotaExceededError'});}finally{IDBObjectStore.prototype.put=original;}
 assert.equal((await s.read()).sparks.length,1);assert.equal((await s.list()).length,1);await s.close();
});
test('a stale tab cannot overwrite a newer deletion',async()=>{
 const factory=new IDBFactory(),a=createCollectionStorage({factory}),b=createCollectionStorage({factory});await a.read();await a.write(collection());await b.read();await a.write(emptyCollection());
 await assert.rejects(b.write(collection()),{name:'StorageConflict'});await b.close();await a.close();const reopened=createCollectionStorage({factory});assert.equal((await reopened.read()).sparks.length,0);await reopened.close();
});
test('invalid latest snapshots never silently resurrect deleted items; explicit validated restore is required',async()=>{
 const factory=new IDBFactory(),s=createCollectionStorage({factory});await s.read();await s.write(collection());await s.write(emptyCollection());await s.close();
 await corrupt(factory,'checkpoints',2,value=>({...value,checksum:'corrupted'}));const reopened=createCollectionStorage({factory});
 await assert.rejects(reopened.read(),{name:'RecoveryRequired'});const points=await reopened.list();assert.equal(points[0].valid,false);assert.equal(points[1].valid,true);
 await assert.rejects(reopened.restore(1),/Confirm/);await assert.rejects(reopened.restore(2,{confirmed:true}),/integrity/);
 assert.equal((await reopened.restore(1,{confirmed:true})).sparks.length,1);await reopened.close();
});
test('missing or corrupted assets are detected rather than replaced by an older collection',async()=>{
 const factory=new IDBFactory(),s=createCollectionStorage({factory});await s.read();const g=collection();g.sparks[0].image='data:image/png;base64,AAAA';await s.write(g);await s.close();
 const db=await raw(factory),tx=db.transaction('assets','readwrite'),completion=done(tx),store=tx.objectStore('assets'),keys=await req(store.getAllKeys());store.put('corrupt',keys[0]);await completion;db.close();
 const reopened=createCollectionStorage({factory});await assert.rejects(reopened.read(),/image/);assert.equal((await reopened.list())[0].valid,false);await reopened.close();
});
test('chart receipts commit with content and survive deletion and older explicit restore',async()=>{
 const factory=new IDBFactory(),s=createCollectionStorage({factory});await s.read();await s.write(collection(),{chart:{id:'chart-1',sparkId:'one'}});assert.equal((await s.receipt('chart-1')).sparkId,'one');
 await s.write(emptyCollection());await assert.rejects(s.write(collection(),{chart:{id:'chart-1',sparkId:'one'}}),{name:'DuplicateChart'});assert.equal((await s.read()).sparks.length,0);
 await s.restore(1,{confirmed:true});assert.equal((await s.receipt('chart-1')).sparkId,'one');await s.close();
});
test('one shared backup policy rejects oversize exports before downloading and validates imports',async()=>{
 const blob=backupBlob(collection());assert.equal((await readBackup(blob)).sparks.length,1);
 assert.throws(()=>backupBlob(collection(),{limit:5}),/portable-backup limit/);await assert.rejects(readBackup(blob,{limit:5}),/import limit/);
 await assert.rejects(readBackup(new Blob(['{"schema":99}'])),/validation/);
});
test('external backups alternate slots only after permission and readback validation',async()=>{
 const files=new Map(),directory={queryPermission:async()=> 'granted',getFileHandle:async name=>({createWritable:async()=>({write:async blob=>files.set(name,blob),close:async()=>{},abort:async()=>{}}),getFile:async()=>files.get(name)})};
 const first=await writeExternalBackup(directory,collection());assert.equal(first.slot,'A');const second=await writeExternalBackup(directory,emptyCollection(),first.slot);assert.equal(second.slot,'B');assert.equal((await readBackup(files.get('lumari-A.json'))).sparks.length,1);
 directory.queryPermission=async()=> 'denied';await assert.rejects(writeExternalBackup(directory,collection()),/permission/);assert.equal(files.size,2);
});

test('a live writer verifies shared asset bytes and repairs corruption before rotating checkpoints',async()=>{
 const factory=new IDBFactory(),storage=createCollectionStorage({factory,limit:2});await storage.read();const g=collection();g.sparks[0].image='data:image/png;base64,AAAA';await storage.write(g);
 const db=await raw(factory),tx=db.transaction('assets'),completion=done(tx),keys=await req(tx.objectStore('assets').getAllKeys());await completion;db.close();await corrupt(factory,'assets',keys[0],()=> 'damaged stored bytes');assert.equal((await storage.list())[0].valid,false);
 g.sparks[0].body='A new committed edit';await storage.write(g);assert.equal((await storage.read()).sparks[0].image,g.sparks[0].image);assert.equal((await storage.list()).every(point=>point.valid),true);assert.deepEqual(await counts(factory),[1,2]);await storage.close();
});
