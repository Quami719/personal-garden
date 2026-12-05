import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {createCollectionStorage,sha256} from '../src/preservation.js';
import {emptyCollection} from '../src/engine.js';
const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Transaction aborted.'));tx.onerror=()=>{};});
const spark={id:'kept',type:'note',title:'Preserved',body:'Original observation',created:1,position:[1,2,3],visits:[2],captureId:'chart-from-legacy-00001'};
const document=()=>({schema:1,items:[structuredClone(spark)],manual:[],dismissed:[],settings:{theme:'light',textModelEnabled:true},example:false});
async function seed(factory,{format=2,badHead=false,badAsset=false}={}){
 const r=factory.open('personal-garden',format);r.onupgradeneeded=()=>{for(const name of ['garden','assets','checkpoints','meta','settings','receipts'])r.result.createObjectStore(name);};const db=await req(r),tx=db.transaction([...db.objectStoreNames],'readwrite'),completion=done(tx);
 const value=document();let descriptor;
 if(format===1)tx.objectStore('garden').put(value,'current');
 else{const bytes='data:image/png;base64,AAAA',checksum=await sha256(bytes);value.items[0].assetRefs={image:checksum};const snapshot={format:1,revision:7,created:10,document:value,checksum:await sha256(JSON.stringify(value))};descriptor={revision:7,checksum:badHead?'incorrect':snapshot.checksum};
 // Hashing completes before writes below; start a fresh transaction because
 // WebCrypto does not keep the earlier IndexedDB transaction alive.
 await completion;db.close();const reopened=await req(factory.open('personal-garden',format)),write=reopened.transaction([...reopened.objectStoreNames],'readwrite'),written=done(write);write.objectStore('assets').put(badAsset?'corrupt':bytes,checksum);write.objectStore('checkpoints').put(snapshot,7);write.objectStore('meta').put(descriptor,'head');write.objectStore('receipts').put({id:spark.captureId,itemId:spark.id,revision:7,preserved:11},spark.captureId);write.objectStore('settings').put({slot:'B'},'externalBackup');await written;reopened.close();return {descriptor};}
 await completion;db.close();return {descriptor};
}
test('legacy v1 current collection migrates to canonical database and survives recreation',async()=>{
 const factory=new IDBFactory();await seed(factory,{format:1});const a=createCollectionStorage({factory});const value=await a.read();assert.equal(value.schema,3);assert.equal(value.sparks[0].chartId,spark.captureId);assert.deepEqual(value.sparks[0].position,spark.position);assert.equal(Object.hasOwn(value,'items'),false);assert.equal((await a.list()).length,1);await a.close();
 const b=createCollectionStorage({factory});assert.equal((await b.read()).sparks[0].body,spark.body);await b.close();await assert.rejects(req(factory.open('personal-garden',2)),{name:'VersionError'});
});
test('legacy checkpoints, image bytes, preferences and deleted-Spark receipts migrate without replay',async()=>{
 const factory=new IDBFactory();await seed(factory);const storage=createCollectionStorage({factory}),value=await storage.read();assert.equal(value.sparks[0].image,'data:image/png;base64,AAAA');assert.deepEqual(await storage.setting('externalBackup'),{slot:'B'});assert.equal((await storage.receipt(spark.captureId)).sparkId,spark.id);assert.equal((await storage.list())[0].id,7);
 await storage.write(emptyCollection());await storage.close();const reopened=createCollectionStorage({factory});assert.equal((await reopened.read()).sparks.length,0);assert.equal((await reopened.receipt(spark.captureId)).sparkId,spark.id);await reopened.close();
});
test('invalid legacy head or media remains an explicit recovery failure, never an older fallback',async()=>{
 for(const options of [{badHead:true},{badAsset:true}]){const factory=new IDBFactory();await seed(factory,options);const storage=createCollectionStorage({factory});await assert.rejects(storage.read(),{name:'RecoveryRequired'});assert.equal((await storage.list()).length,1);await storage.close();}
});
test('clearing the canonical database cannot silently resurrect the consumed legacy archive',async()=>{
 const factory=new IDBFactory();await seed(factory);const first=createCollectionStorage({factory});await first.read();await first.write(emptyCollection());await first.close();await req(factory.deleteDatabase('lumari'));
 const fresh=createCollectionStorage({factory});assert.equal(await fresh.read(),undefined);await fresh.close();
});

test('quota interruption before publication resumes with source documents and images intact',async()=>{
 const factory=new IDBFactory();await seed(factory);const original=IDBObjectStore.prototype.put;
 IDBObjectStore.prototype.put=function(value,key){if(this.transaction.db.name==='lumari'&&this.name==='checkpoints')throw new DOMException('Quota exhausted','QuotaExceededError');return original.call(this,value,key);};
 const failed=createCollectionStorage({factory});try{await assert.rejects(failed.read(),{name:'QuotaExceededError'});}finally{IDBObjectStore.prototype.put=original;await failed.close();}
 const retry=createCollectionStorage({factory});assert.equal((await retry.read()).sparks[0].image,'data:image/png;base64,AAAA');await retry.close();
 const archive=await req(factory.open('personal-garden',3)),tx=archive.transaction('checkpoints'),completion=done(tx),snapshot=await req(tx.objectStore('checkpoints').get(7));await completion;archive.close();assert.equal(snapshot.document.schema,1);assert.equal(snapshot.document.items[0].id,spark.id);assert.equal(Object.hasOwn(snapshot.document,'sparks'),false);
});
test('interruption after consuming the source resumes the verified staged destination',async()=>{
 const factory=new IDBFactory();await seed(factory);const original=IDBObjectStore.prototype.put;
 IDBObjectStore.prototype.put=function(value,key){if(this.transaction.db.name==='lumari'&&key==='lumariMigration'&&value.status==='complete')throw new DOMException('Interrupted','QuotaExceededError');return original.call(this,value,key);};
 const failed=createCollectionStorage({factory});try{await assert.rejects(failed.read(),{name:'QuotaExceededError'});}finally{IDBObjectStore.prototype.put=original;await failed.close();}
 const retry=createCollectionStorage({factory});assert.equal((await retry.read()).sparks[0].id,spark.id);assert.equal((await retry.receipt(spark.captureId)).sparkId,spark.id);await retry.close();
});
test('concurrent first opens migrate once and retain normal stale-writer rejection',async()=>{
 const factory=new IDBFactory();await seed(factory);const a=createCollectionStorage({factory}),b=createCollectionStorage({factory});const [one,two]=await Promise.all([a.read(),b.read()]);assert.deepEqual(one,two);await a.write(emptyCollection());await assert.rejects(b.write(two),{name:'StorageConflict'});await a.close();await b.close();
});
test('a tab that cannot close blocks migration instead of permitting competing legacy writes',async()=>{
 const factory=new IDBFactory();await seed(factory);const held=await req(factory.open('personal-garden',2)),blocked=createCollectionStorage({factory});await assert.rejects(blocked.read(),/Close the older application tabs/);held.close();await new Promise(resolve=>setTimeout(resolve,0));await blocked.close();
 const retry=createCollectionStorage({factory});assert.equal((await retry.read()).sparks[0].id,spark.id);await retry.close();
});
