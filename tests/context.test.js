import test from 'node:test';import assert from 'node:assert/strict';
import {textInput,withContext,hasSparkText} from '../src/spark-text.js';
import {emptyCollection,validateCollection,buildThreads} from '../src/engine.js';
import {embeddingKey,needsEmbedding,stageEmbedding,finalizeEmbeddings} from '../src/embedding-state.js';
import {descriptorMetadata} from '../src/embedding-metadata.js';import {PRODUCTION_MODELS} from '../src/model-registry.js';
import {backupBlob,readBackup} from '../src/backup.js';import {createThreadCache} from '../src/thread-cache.js';
const model=PRODUCTION_MODELS.text,meta=descriptorMetadata(model,'a'.repeat(64)),spark=(id='one')=>({id,type:'note',title:'Coastal study',body:'Original concrete light',created:100,visits:[],position:[1,2,3],sourceURL:'https://example.org/original',imageVector:[1,0]});
const embedded=()=>{const value=spark();return {...value,textVector:Array.from({length:384},(_,i)=>i?0:1),textEmbedding:meta,textEmbeddingKey:embeddingKey(value,'text')};};
test('optional Context preserves original text/attribution and backup roundtrips without changing old inputs',async()=>{
 const original=spark(),changed=withContext(original,'  A personal association.\nA memory.  ');assert.equal(textInput(original),'Coastal study\nOriginal concrete light');assert.equal(textInput(changed),'Coastal study\nA personal association. A memory.\nOriginal concrete light');for(const key of ['title','body','sourceURL','position','visits','imageVector'])assert.deepEqual(changed[key],original[key]);assert.equal(original.context,undefined);
 const value=validateCollection({...emptyCollection(),sparks:[changed]});assert.equal(value.sparks[0].context,changed.context);assert.deepEqual(await readBackup(backupBlob(value)),value);assert.equal(hasSparkText({title:'',body:'',context:'A memory'}),true);assert.equal(hasSparkText({context:'  '}),false);assert.throws(()=>validateCollection({...value,sparks:[{...changed,context:{invalid:true}}]}),/Context/);
});
test('meaningful Context changes invalidate only affected text; formatting-only edits reuse valid embeddings',()=>{
 const original=embedded();assert.equal(needsEmbedding(original,'text',model),false);const changed=withContext(original,'A memory');assert.equal(changed.textVector,undefined);assert.equal(changed.textEmbedding,undefined);assert.equal(changed.imageVector,original.imageVector);assert.equal(needsEmbedding(changed,'text',model),true);
 const enriched={...changed,textVector:original.textVector,textEmbedding:meta,textEmbeddingKey:embeddingKey(changed,'text')},formatting=withContext(enriched,'  A   memory\n');assert.equal(formatting.textVector,enriched.textVector);assert.equal(embeddingKey(formatting,'text'),embeddingKey(enriched,'text'));assert.equal(needsEmbedding(formatting,'text',model),false);
 const untouched={...embedded(),id:'other'},collection={...emptyCollection(),sparks:[changed,untouched]};assert.deepEqual(collection.sparks.filter(s=>needsEmbedding(s,'text',model)).map(s=>s.id),['one']);
});
test('stale Context model results cannot attach to newer text; finalization keeps unaffected vectors',()=>{
 const first=withContext(embedded(),'First Context'),next=withContext(first,'Second Context'),other={...embedded(),id:'other'},collection={...emptyCollection(),sparks:[next,other]};const stale=stageEmbedding(collection,'one','text',embeddingKey(first,'text'),other.textVector,meta,textInput(first));assert.equal(stale.sparks[0].pendingTextEmbedding,undefined);
 const staged=stageEmbedding(collection,'one','text',embeddingKey(next,'text'),other.textVector,meta,textInput(next)),final=finalizeEmbeddings(staged,'text',model);assert.equal(final.sparks[0].textVector,other.textVector);assert.equal(final.sparks[1],other);assert.equal(final.sparks[0].context,'Second Context');
});
test('Context participates in real lexical evidence and exact incremental Thread caching',()=>{
 const one={...spark(),title:'A room',body:'Quiet geometry'},two={...spark('two'),title:'A fern',body:'Botanical leaf'},collection={...emptyCollection(),sparks:[one,two]},cache=createThreadCache();const before=cache(collection),changed={...collection,sparks:[withContext(one,'Botanical leaf'),two]},after=cache(changed);assert.deepEqual(after,buildThreads(changed));assert.ok(after[0].textual>before[0].textual);const formatting={...changed,sparks:[withContext(changed.sparks[0],' Botanical  leaf '),two]};assert.equal(cache(formatting),after);
});
