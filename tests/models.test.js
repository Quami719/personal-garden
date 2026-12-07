import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyCollection,buildThreads,validateCollection} from '../src/engine.js';
import {MODELS} from '../src/model-registry.js';
import {descriptorMetadata,compatibleItems} from '../src/embedding-metadata.js';
import {needsEmbedding,embeddingKey,stageEmbedding,finalizeEmbeddings} from '../src/embedding-state.js';
import {createCollectionStorage} from '../src/preservation.js';
import {IDBFactory} from 'fake-indexeddb';
const spark=(id)=>({id,type:'note',title:id,body:'original text',created:0,visits:[],position:[1,2,3],textVector:[1,0]});
const vector=Array(384).fill(0);vector[0]=1;
const meta=()=>descriptorMetadata(MODELS.minilm,'a'.repeat(64));

test('CLIP to DINO migration survives reopening and promotes the complete visual space atomically',async()=>{
 const clipVector=Array(512).fill(0);clipVector[0]=1;
 const original={...emptyCollection(),sparks:['a','b'].map(id=>({...spark(id),image:'data:image/png;base64,fixture',imageVector:clipVector,imageEmbedding:descriptorMetadata(MODELS.clip,'a'.repeat(64))}))};
 const staged=stageEmbedding(original,'a','visual',embeddingKey(original.sparks[0],'visual'),vector,descriptorMetadata(MODELS.dino,'a'.repeat(64)));
 const partial=finalizeEmbeddings(staged,'visual',MODELS.dino);
 assert.equal(partial.sparks[0].imageVector.length,512);assert.equal(compatibleItems(...partial.sparks,'visual'),true);
 const storage=createCollectionStorage({factory:new IDBFactory()});await storage.read();await storage.write(partial);
 const reopened=await storage.read();assert.equal(needsEmbedding(reopened.sparks[0],'visual',MODELS.dino),false);
 assert.equal(needsEmbedding(reopened.sparks[1],'visual',MODELS.dino),true);
 const completed=finalizeEmbeddings(stageEmbedding(reopened,'b','visual',embeddingKey(reopened.sparks[1],'visual'),vector,descriptorMetadata(MODELS.dino,'a'.repeat(64))),'visual',MODELS.dino);
 assert.ok(completed.sparks.every(s=>s.imageVector.length===384&&!s.pendingImageEmbedding));
 assert.equal(compatibleItems(...completed.sparks,'visual'),true);
 assert.deepEqual(completed.sparks.map(s=>s.position),original.sparks.map(s=>s.position));
 await storage.close();
});
test('same-dimensional vectors from incompatible models never compare in a shared space',()=>{
 const a={...spark('a'),textVector:vector,textEmbedding:meta()},b={...spark('b'),textVector:vector,textEmbedding:{...meta(),artifactChecksum:'b'.repeat(64)}};
 assert.equal(compatibleItems(a,b,'text'),false);assert.equal(buildThreads({...emptyCollection(),sparks:[a,b]})[0].textualEmbedded,false);
 b.textEmbedding=meta();assert.equal(compatibleItems(a,b,'text'),true);
 delete b.textEmbedding;assert.equal(compatibleItems(a,b,'text'),false);
});
test('migration preserves active relationships, checkpoints staged results and resumes without recomputation',async()=>{
 const original={...emptyCollection(),sparks:[spark('a'),spark('b')]};let g=stageEmbedding(original,'a','text',embeddingKey(original.sparks[0],'text'),vector,meta(),'a\noriginal text');
 assert.equal(g.sparks[0].textVector.length,2);assert.equal(needsEmbedding(g.sparks[0],'text',MODELS.minilm),false);assert.equal(needsEmbedding(g.sparks[1],'text',MODELS.minilm),true);
 assert.equal(finalizeEmbeddings(g,'text',MODELS.minilm),g);const factory=new IDBFactory(),s=createCollectionStorage({factory});await s.read();await s.write(g);await s.close();
 const reopened=createCollectionStorage({factory});g=await reopened.read();assert.ok(g.sparks[0].pendingTextEmbedding);assert.equal(needsEmbedding(g.sparks[0],'text',MODELS.minilm),false);
 g=stageEmbedding(g,'b','text',embeddingKey(g.sparks[1],'text'),vector,meta(),'b\noriginal text');g=finalizeEmbeddings(g,'text',MODELS.minilm);assert.equal(g.sparks[0].pendingTextEmbedding,undefined);assert.equal(g.sparks[1].textVector.length,384);assert.equal(compatibleItems(g.sparks[0],g.sparks[1],'text'),true);await reopened.close();
});
test('a stale migration result cannot overwrite changed content or an imported incompatible provenance',()=>{
 const g={...emptyCollection(),sparks:[spark('a')]},key=embeddingKey(g.sparks[0],'text');g.sparks[0].body='changed';const staged=stageEmbedding(g,'a','text',key,vector,meta(),'a\noriginal text');assert.equal(staged.sparks[0].pendingTextEmbedding,undefined);
 assert.throws(()=>validateCollection({...g,sparks:[{...g.sparks[0],textEmbedding:meta()}]}),/provenance/);
 const valid=validateCollection({...g,sparks:[{...g.sparks[0],textVector:vector,textEmbedding:meta()}]});assert.equal(valid.sparks[0].textEmbedding.modelRevision,MODELS.minilm.revision);
});

test('removing the final unfinished target permits atomic promotion, while stale pending spaces cannot downgrade active vectors',()=>{
 let collection={...emptyCollection(),sparks:[spark('a'),spark('b')]};collection=stageEmbedding(collection,'a','text',embeddingKey(collection.sparks[0],'text'),vector,meta(),'a\noriginal text');collection={...collection,sparks:collection.sparks.slice(0,1)};
 const ready=finalizeEmbeddings(collection,'text',MODELS.minilm);assert.equal(ready.sparks[0].textVector.length,384);assert.equal(ready.sparks[0].pendingTextEmbedding,undefined);assert.equal(finalizeEmbeddings(ready,'text',MODELS.minilm),ready);
 const stale={...ready,sparks:ready.sparks.map(i=>({...i,pendingTextEmbedding:{key:embeddingKey(i,'text'),vector:vector.map(v=>-v),metadata:{...meta(),modelRevision:'b'.repeat(40)}}}))};assert.equal(finalizeEmbeddings(stale,'text',MODELS.minilm),stale);assert.equal(stale.sparks[0].textVector[0],1);
});
