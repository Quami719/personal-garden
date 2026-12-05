import test from 'node:test';
import assert from 'node:assert/strict';
import {verifiedModelCache,MODEL_CACHE} from '../src/model-cache.js';
import {sha256} from '../src/preservation.js';
class Cache {rows=new Map();async match(url){return this.rows.get(String(url))?.clone();}async put(url,response){this.rows.set(String(url),response.clone());}async delete(url){return this.rows.delete(String(url));}async keys(){return [...this.rows.keys()];}}
class Storage {names=new Map();async open(name){if(!this.names.has(name))this.names.set(name,new Cache());return this.names.get(name);}async keys(){return [...this.names.keys()];}async delete(name){return this.names.delete(name);}}
async function setup(){const storage=new Storage(),bytes=new TextEncoder().encode('pinned-public-model'),checksum=await sha256(bytes),model={id:'test/model',revision:'pinned',artifact:'weights.bin',artifactChecksum:checksum,componentChecksums:{}},url='https://huggingface.co/test/model/resolve/pinned/weights.bin';await (await storage.open('personal-garden-models-v1')).put(url,new Response(bytes));return {storage,model,url};}
test('verified legacy model bytes move into the Lumari namespace with no network download',async()=>{
 const {storage,model,url}=await setup(),prior=globalThis.caches,fetch=globalThis.fetch;globalThis.caches=storage;globalThis.fetch=()=>{throw new Error('Unexpected network');};try{const cache=await verifiedModelCache(model);assert.equal(await (await cache.match(url)).text(),'pinned-public-model');assert.deepEqual(await storage.keys(),[MODEL_CACHE]);}finally{globalThis.caches=prior;globalThis.fetch=fetch;}
});
test('corrupt canonical cache cannot silently fall back to a good legacy artifact',async()=>{
 const {storage,model,url}=await setup(),prior=globalThis.caches;globalThis.caches=storage;try{await (await storage.open(MODEL_CACHE)).put(url,new Response('corrupt'));await assert.rejects(verifiedModelCache(model),/checksum/);assert.equal(await (await (await storage.open('personal-garden-models-v1')).match(url)).text(),'pinned-public-model');}finally{globalThis.caches=prior;}
});
test('legacy corruption is refused during cache-only migration and remains available for diagnosis',async()=>{
 const {storage,model,url}=await setup(),prior=globalThis.caches;globalThis.caches=storage;try{await (await storage.open('personal-garden-models-v1')).put(url,new Response('corrupt'));await assert.rejects(verifiedModelCache(model),/legacy model component failed/);assert.equal(await (await storage.open(MODEL_CACHE)).match(url),undefined);}finally{globalThis.caches=prior;}
});
