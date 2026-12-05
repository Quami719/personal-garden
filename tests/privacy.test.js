import {syntheticPNG} from './fixtures/privacy-assets.js';
import test from 'node:test';import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {normalizePrivacy,privatePrivacy,applyPrivacyChange} from '../src/privacy.js';
import {createAuthorizedRepresentation} from '../src/privacy-boundary.js';
import {stripPNGMetadata,sanitizeAssetDerivative} from '../src/privacy-assets.js';
import {emptyCollection,validateCollection,buildThreads,buildConstellations,prominence} from '../src/engine.js';
import {importCollection} from '../src/collection-import.js';import {backupBlob,readBackup} from '../src/backup.js';
import {createCollectionStorage,sha256} from '../src/preservation.js';import {createNativeStorage} from '../src/native-storage.js';
const permission=(rest={})=>({...privatePrivacy(),visibility:'public',...rest});
const spark=(id,rest={})=>({id,type:'note',title:'An original poem '+id,body:'A room by the sea. Concrete light.',context:'Private explanation '+id,created:1700000000000,visits:[1700000000010],position:[1,2,3],...rest});
const collection=(sparks=[spark('one')])=>validateCollection({...emptyCollection(),sparks});
const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});

test('privacy defaults fail closed for missing, malformed, future and unrecognized metadata',()=>{
 for(const value of [undefined,null,{},[],true,{version:2,visibility:'public',content:true,personalContext:true},permission({content:1}),permission({personalContext:undefined}),{...permission(),unknown:true},{...permission(),visibility:'Public'}])assert.deepEqual(normalizePrivacy(value),privatePrivacy());
 for(const visibility of ['private','public'])for(const content of [true,false])for(const personalContext of [true,false])assert.deepEqual(normalizePrivacy({version:1,visibility,content,personalContext}),{version:1,visibility,content,personalContext});
 assert.deepEqual(collection().sparks[0].privacy,privatePrivacy());
});
test('schema 1 and 2 cannot supply disclosure consent; originals, Context and derived data survive migration',()=>{
 const original=spark('old',{privacy:permission({personalContext:true}),textVector:[.2,.3],stellarActivity:{version:1,type:'chart',eventId:'chart:old',at:1700000000000,initial:1}}),v2={...emptyCollection(),schema:2,sparks:[original]},before=structuredClone(v2),next=importCollection(v2);
 assert.deepEqual(v2,before);assert.equal(next.schema,3);assert.deepEqual(next.sparks[0].privacy,privatePrivacy());for(const key of ['body','context','position','visits','textVector','stellarActivity'])assert.deepEqual(next.sparks[0][key],original[key]);
 const v1=importCollection({schema:1,items:[original],manual:[],dismissed:[],settings:{}});assert.deepEqual(v1.sparks[0].privacy,privatePrivacy());
 assert.throws(()=>validateCollection(v2),/supported/);
});
test('privacy never affects the owner Threads, Constellations or significance, and bulk consent is explicit',()=>{
 const original=collection([spark('one'),spark('two')]),threads=buildThreads(original),clusters=buildConstellations(original.sparks,threads),before=structuredClone(original);
 assert.throws(()=>applyPrivacyChange(original,['one','two'],{visibility:'public'}),/Confirm/);
 let next=applyPrivacyChange(original,['one','two'],{visibility:'public'},{confirmed:true});next=applyPrivacyChange(next,['one'],{personalContext:true});next=applyPrivacyChange(next,['one'],{visibility:'private'});
 assert.deepEqual(original,before);assert.deepEqual(buildThreads(next),threads);assert.deepEqual(buildConstellations(next.sparks,buildThreads(next)),clusters);assert.equal(prominence(next.sparks[0],threads),prominence(original.sparks[0],threads));assert.equal(next.sparks[0].privacy.personalContext,true);assert.equal(next.sparks[1].privacy.personalContext,false);
 const added={...next,sparks:[...next.sparks,spark('later')]};assert.equal(normalizePrivacy(added.sparks[2].privacy).visibility,'private');assert.equal(applyPrivacyChange(next,['deleted'],{visibility:'public'}),next);
 assert.throws(()=>applyPrivacyChange(original,['one'],{secret:true}),/Invalid/);
});
test('privacy boundary uses explicit permissions and never serializes history, IDs, derived fields or unknown data',async()=>{
 const c=collection([spark('private'),spark('content',{privacy:permission(),secret:'MUST_NOT_LEAK',textVector:[1,2],source:'Approved attribution'}),spark('context',{privacy:permission({content:false,personalContext:true})}),spark('neither',{privacy:permission({content:false})})]);
 c.sparks[1].unknown={privateGraph:'SECRET'};c.settings.device='SECRET';c.secret='SECRET';
 const out=await createAuthorizedRepresentation(c);assert.equal(out.sparks.length,2);const text=JSON.stringify(out);
 for(const secret of ['Private explanation content','privateGraph','MUST_NOT_LEAK','visits','position','textVector','stellarActivity','manualThreads','1700000000010','"id"','"privacy"','"settings"'])assert.ok(!text.includes(secret),secret);
 assert.ok(text.includes('An original poem content'));const personal=out.sparks.find(s=>s.personalContext);assert.deepEqual(personal,{personalContext:{text:'Private explanation context',chartedAt:1700000000000}});
});
test('private edits, additions, deletion, visits and unauthorized annotations cannot influence sanitized output',async()=>{
 const base=collection([spark('public',{privacy:permission()}),spark('private')]),expected=await createAuthorizedRepresentation(base);
 for(const change of [c=>c.sparks.push(spark('new-private')),c=>c.sparks.pop(),c=>{c.sparks[1].title='Different private subject';c.sparks[1].body='Different private words';c.sparks[1].visits.push(1900000000000);c.sparks[1].position=[400,300,200];},c=>{c.sparks[0].context='A different undisclosed annotation';c.sparks[0].created=1800000000000;c.sparks[0].textVector=[99,42];c.sparks[0].position=[-90,20,80];},c=>c.sparks.reverse()]){const c=structuredClone(base);change(c);c.constellations=[{label:'PRIVATE LABEL'}];c.statistics={privateCount:42};assert.deepEqual(await createAuthorizedRepresentation(c),expected);}
});
test('original poems use Content permission while Context and dates have a separate authorization',async()=>{
 const c=collection([spark('poem',{privacy:permission()})]);let out=await createAuthorizedRepresentation(c);assert.equal(out.sparks[0].body,c.sparks[0].body);assert.equal(out.sparks[0].personalContext,undefined);
 c.sparks[0].privacy.personalContext=true;out=await createAuthorizedRepresentation(c);assert.equal(out.sparks[0].personalContext.chartedAt,c.sparks[0].created);
 c.sparks[0].privacy.content=false;out=await createAuthorizedRepresentation(c);assert.equal(out.sparks[0].body,undefined);assert.equal(out.sparks[0].title,undefined);assert.ok(out.sparks[0].personalContext);
 c.sparks[0].privacy.visibility='private';assert.equal((await createAuthorizedRepresentation(c)).sparks.length,0);
});
test('sanitized PNG derivatives retain only pixel structure and leave original metadata bytes untouched',async()=>{
 const original=syntheticPNG(),before=Buffer.from(original),clean=stripPNGMetadata(original);assert.deepEqual(original,before);const text=new TextDecoder().decode(clean);assert.ok(!text.includes('SECRET'));assert.ok(!text.includes('tEXt'));assert.ok(!text.includes('eXIf'));assert.ok(text.includes('IDAT'));assert.deepEqual(stripPNGMetadata(clean),clean);
 const bad=Buffer.from(original);bad[bad.length-1]^=1;assert.throws(()=>stripPNGMetadata(bad),/Invalid/);assert.throws(()=>stripPNGMetadata(Buffer.concat([clean,Buffer.from('PRIVATE TRAILER')])),/Invalid/);
 assert.equal(await sanitizeAssetDerivative('https://example.org/tracker.jpg'),null);assert.equal(await sanitizeAssetDerivative('data:application/pdf;base64,AAAA'),null);assert.equal(await sanitizeAssetDerivative('data:image/svg+xml;base64,AAAA'),null);
});
test('complete backups preserve private Sparks, privacy preferences, Context, relationships and local history',async()=>{
 const c=collection([spark('private'),spark('public',{privacy:permission({personalContext:true}),textVector:[.1,.2]})]);c.manualThreads=['private|public'];const copy=await readBackup(backupBlob(c));assert.deepEqual(copy,c);assert.notEqual(copy.format,'lumari-authorized-content');const authorized=await createAuthorizedRepresentation(c);assert.equal(authorized.sparks.length,1);await assert.rejects(readBackup(new Blob([JSON.stringify(authorized)])),/validation failed/);
});
test('schema 2 checksummed recovery bytes are verified before migration and older writers are sealed out',async()=>{
 // A standalone canonical-v2 fixture avoids any dependency on current serializers.
 const fixture=new IDBFactory();const r=fixture.open('lumari',2);r.onupgradeneeded=()=>{for(const s of ['meta','checkpoints','assets','settings','receipts'])r.result.createObjectStore(s);};const old=await req(r),document={schema:2,sparks:[spark('old',{privacy:permission({personalContext:true})})],manualThreads:[],dismissedThreads:[],settings:{theme:'dark'},example:false},checksum=await sha256(JSON.stringify(document)),snapshot={format:1,revision:1,created:1,document,checksum};
 const tx=old.transaction(['meta','checkpoints'],'readwrite'),completion=done(tx);tx.objectStore('meta').put({revision:1,checksum},'head');tx.objectStore('checkpoints').put(snapshot,1);await completion;old.close();
 const store=createCollectionStorage({factory:fixture}),migrated=await store.read();assert.equal(migrated.schema,3);assert.deepEqual(migrated.sparks[0].privacy,privatePrivacy());assert.equal(migrated.sparks[0].context,document.sparks[0].context);
 await assert.rejects(req(fixture.open('lumari',2)),{name:'VersionError'});const raw=await req(fixture.open('lumari',3)),read=raw.transaction('checkpoints'),finished=done(read);assert.deepEqual(await req(read.objectStore('checkpoints').get(1)),snapshot);await finished;raw.close();
 await store.write(applyPrivacyChange(migrated,['old'],{visibility:'public',personalContext:true}));await store.close();const reopened=createCollectionStorage({factory:fixture}),saved=await reopened.read();assert.equal(saved.sparks[0].privacy.personalContext,true);assert.equal(saved.sparks[0].privacy.visibility,'public');const restored=await reopened.restore(1,{confirmed:true});assert.deepEqual(restored.sparks[0].privacy,privatePrivacy());const publicRestore=await reopened.restore(2,{confirmed:true});assert.equal(publicRestore.sparks[0].privacy.visibility,'public');assert.equal(publicRestore.sparks[0].privacy.personalContext,true);await reopened.close();
});
test('native adapter uses the new storage protocol and migrates older reads without losing owner data',async()=>{
 const calls=[],v2={...collection(),schema:2},store=createNativeStorage({postMessage:async message=>{calls.push(message);return message.action==='read'?{revision:4,collection:v2}:{revision:5};}}),c=await store.read();assert.equal(c.schema,3);assert.deepEqual(c.sparks[0].privacy,privatePrivacy());await store.write(c);assert.ok(calls.every(m=>m.version===3));assert.equal(calls[1].collection.sparks[0].context,c.sparks[0].context);
});


test('private relationships can alter the owner graph while all disclosure-derived information remains absent',async()=>{
 const allowed=[spark('one',{privacy:permission(),visits:[]}),spark('two',{privacy:permission(),visits:[]})],privateSpark=spark('private',{created:1,visits:[]}),a=collection([...allowed,privateSpark]),b=collection([...allowed,{...privateSpark,title:'Unrelated subject',body:'Quantum circuits electron conduction'}]);
 const ta=buildThreads(a),tb=buildThreads(b);assert.notDeepEqual(ta,tb);assert.notEqual(prominence(a.sparks[0],ta),prominence(b.sparks[0],tb));
 const output=await createAuthorizedRepresentation(a);assert.deepEqual(await createAuthorizedRepresentation(b),output);
 for(const value of output.sparks)for(const key of ['id','position','weight','prominence','evidence','threads','constellation','textVector'])assert.equal(value[key],undefined);
 assert.equal(output.statistics,undefined);assert.equal(output.constellations,undefined);assert.equal(output.threads,undefined);
});
