import {importCollection} from '../src/collection-import.js';
import {validateCollection,emptyCollection} from '../src/engine.js';
import {backupBlob,readBackup} from '../src/backup.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {migrateLegacyCollection,migrateLegacyChartReceipt} from '../src/legacy/personal-garden-v1.js';
const legacy=()=>({schema:1,items:[{id:'old-spark',type:'note',title:'Source stays intact',body:'Original observation',created:100,position:[3,-4,5],visits:[101],captureId:'legacy-chart-id-0001',textVector:[.1,.2],image:'data:image/png;base64,YQ==',sourceURL:'https://example.org/original'}],manual:['old-spark|other'],dismissed:['dismissed|old-spark'],settings:{theme:'dark',galleryMode:'standard',textModelEnabled:true},example:false});
test('legacy collection converts once, preserves identity, evidence, media and coordinates without mutation',()=>{
 const source=legacy(),before=structuredClone(source),next=migrateLegacyCollection(source);
 assert.deepEqual(source,before);assert.equal(next.schema,3);assert.equal(next.sparks[0].chartId,source.items[0].captureId);
 const {captureId,...original}=source.items[0];const {chartId,privacy,...converted}=next.sparks[0];assert.deepEqual(converted,original);
 assert.deepEqual(next.manualThreads,source.manual);assert.deepEqual(next.dismissedThreads,source.dismissed);
 for(const key of ['items','manual','dismissed'])assert.equal(Object.hasOwn(next,key),false);
 assert.equal(Object.hasOwn(next.sparks[0],'captureId'),false);assert.equal(Object.hasOwn(next.settings,'galleryMode'),false);assert.equal(next.settings.textModelEnabled,true);
});
test('legacy import never adds capture activity, rediscovery or annotation obligations',()=>{
 const source=legacy();delete source.items[0].captureId;const next=migrateLegacyCollection(source);
 assert.equal(Object.hasOwn(next.sparks[0],'chartId'),false);assert.equal(Object.hasOwn(next.sparks[0],'activity'),false);assert.equal(Object.hasOwn(next.sparks[0],'rediscovery'),false);
});
test('ambiguous schema mixing and repeated legacy conversion fail instead of silently preferring aliases',()=>{
 assert.throws(()=>migrateLegacyCollection({...legacy(),sparks:[]}),/Ambiguous/);
 assert.throws(()=>migrateLegacyCollection({...legacy(),manualThreads:[]}),/Ambiguous/);
 const source=legacy();source.items[0].chartId='different';assert.throws(()=>migrateLegacyCollection(source),/Ambiguous/);
 assert.throws(()=>migrateLegacyCollection(migrateLegacyCollection(legacy())),/Unsupported/);
});
test('receipt conversion retains deleted-Spark replay protection and committed revision',()=>{
 const receipt={id:'chart-id',itemId:'already-deleted-spark',revision:7,preserved:99};const next=migrateLegacyChartReceipt(receipt);
 assert.deepEqual(next,{id:'chart-id',sparkId:'already-deleted-spark',revision:7,preserved:99});assert.equal(receipt.itemId,'already-deleted-spark');
 assert.throws(()=>migrateLegacyChartReceipt({...receipt,sparkId:'conflict'}),/Ambiguous/);assert.throws(()=>migrateLegacyChartReceipt({...receipt,revision:0}),/Invalid/);
});

test('portable imports convert schema 1 once and always export canonical schema 3',async()=>{
 const source=legacy(),imported=await readBackup(new Blob([JSON.stringify(source)]));
 assert.equal(imported.schema,3);assert.equal(imported.sparks.length,1);assert.equal(imported.sparks[0].chartId,source.items[0].captureId);
 const exported=JSON.parse(await backupBlob(imported).text());assert.equal(exported.schema,3);assert.equal(Object.hasOwn(exported,'items'),false);assert.deepEqual(await readBackup(new Blob([JSON.stringify(exported)])),imported);
 assert.throws(()=>validateCollection(source),/supported/);assert.throws(()=>importCollection({...emptyCollection(),items:source.items}),/legacy fields/);
});
