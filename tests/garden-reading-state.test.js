import test from 'node:test';
import assert from 'node:assert/strict';
import {createGardenReadingState} from '../src/garden/reading-state.js';
const fixture=()=>({sparks:[{id:'a',type:'image',title:'A coastal window',body:'Light: shadow',context:'The place I remember',image:'one',thumbnail:'one',created:1,visits:[],privacy:{visibility:'only-me'}}],manualThreads:[],dismissedThreads:[],settings:{}});
const inputs=collection=>({collection,threads:[{source:'a',target:'b',strength:.42}],view:'garden',dimension:'visual',scope:null,from:'',to:'',query:''});
test('background visits and embedding results preserve the Garden reading graph while the caller retains its live graph',()=>{
 const read=createGardenReadingState(),initial=inputs(fixture()),original=structuredClone(initial),a=read(initial),collection=structuredClone(initial.collection);collection.sparks[0].visits=[100];collection.sparks[0].visualVector=[1,0];collection.sparks[0].visualEmbedding={model:'test'};const threads=[...initial.threads,{source:'a',target:'c',strength:.8}],b=read({...initial,collection,threads});assert.equal(b,a);assert.equal(b.threads,initial.threads);assert.equal(threads.length,2);assert.deepEqual(initial,original);
});
test('a deliberate dimension, filter, neighborhood or view transition adopts the current exact graph',()=>{
 for(const change of [{dimension:'textual'},{query:'light'},{from:'2026-01-01'},{to:'2026-12-31'},{scope:{kind:'spark',id:'a'}},{view:'atlas'}]){const read=createGardenReadingState(),initial=inputs(fixture()),before=read(initial),threads=[{source:'a',target:'c',strength:.7}],after=read({...initial,...change,threads});assert.notEqual(after,before);assert.equal(after.threads,threads);}
});
test('content, equal-length imagery, Context and explicit Thread decisions invalidate reading state',()=>{
 for(const change of [c=>c.sparks[0].image='two',c=>c.sparks[0].thumbnail='two',c=>c.sparks[0].context='A different memory',c=>c.sparks[0].title='Another window',c=>c.sparks[0].body='Another observation',c=>c.manualThreads.push('a|b'),c=>c.dismissedThreads.push('a|b'),c=>c.sparks.push({...c.sparks[0],id:'new'})]){const read=createGardenReadingState(),initial=inputs(fixture()),before=read(initial),collection=structuredClone(initial.collection);change(collection);assert.notEqual(read({...initial,collection}),before);}
});
test('appearance preferences do not reconstruct a reading session, and text separators cannot hide an edit',()=>{
 const read=createGardenReadingState(),initial=inputs(fixture()),before=read(initial),collection=structuredClone(initial.collection);collection.settings={gardenLayout:'traditional',gardenAppearance:'always-visible',theme:'light'};assert.equal(read({...initial,collection}),before);
 const a=inputs(fixture());a.collection.sparks[0].title='A:B';a.collection.sparks[0].body='C';const first=read(a),changed=structuredClone(a.collection);changed.sparks[0].title='A';changed.sparks[0].body='B:C';assert.notEqual(read({...a,collection:changed}),first);
});
