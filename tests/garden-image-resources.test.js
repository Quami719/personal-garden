import test from 'node:test';
import assert from 'node:assert/strict';
import {createGardenImageCache} from '../src/garden/image-resources.js';
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
async function until(predicate){for(let i=0;i<40&&!predicate();i++)await Promise.resolve();assert.ok(predicate(),'expected asynchronous stage');}
function fixture(options={}){
 let sequence=0;const decoded=[],rendered=[],revoked=[];
 const cache=createGardenImageCache({decodeSource:async source=>{decoded.push(source);return {width:100,height:100,palette:[source]};},renderField:async request=>{rendered.push(request);return {url:'blob:field-'+(++sequence),bytes:40};},keyFor:r=>r.info.id+'|'+r.region.id,maximumBytes:70,revoke:url=>revoked.push(url),...options});
 return {cache,decoded,rendered,revoked,acquire:(id='one',extra={})=>cache.acquire('source',{id},{primary:{}},extra)};
}

test('shared source and field work produces independent, idempotent checkouts',async()=>{
 const f=fixture(),[a,b]=await Promise.all([f.acquire(),f.acquire()]);assert.equal(a.url,b.url);assert.equal(f.decoded.length,1);assert.equal(f.rendered.length,1);assert.equal(f.cache.resources().pinnedImages,1);
 a.release();a.release();assert.equal(f.cache.resources().pinnedImages,1);b.release();assert.equal(f.cache.resources().pinnedImages,0);f.cache.releaseAll();assert.deepEqual(f.revoked,[a.url]);
});
test('cancelling one requester never cancels another requester of the same field',async()=>{
 const gate=deferred(),f=fixture({renderField:()=>gate.promise}),cancel=new AbortController(),first=f.acquire('one',{signal:cancel.signal}),second=f.acquire();
 await until(()=>f.cache.resources().pendingRenders===1);cancel.abort();await assert.rejects(first,{name:'AbortError'});gate.resolve({url:'blob:shared',bytes:40});const handle=await second;assert.equal(handle.url,'blob:shared');assert.equal(f.cache.resources().pinnedImages,1);assert.deepEqual(f.revoked,[]);handle.release();f.cache.releaseAll();
});
test('eviction never revokes a newly checked-out or still-visible field, even above its cache budget',async()=>{
 const f=fixture(),a=await f.acquire('one'),b=await f.acquire('two');assert.equal(f.cache.resources().retainedBytes,80);assert.deepEqual(f.revoked,[]);
 a.release();assert.deepEqual(f.revoked,[a.url]);assert.equal(f.cache.resources().retainedBytes,40);assert.equal(f.cache.resources().pinnedImages,1);
 const c=await f.acquire('three');assert.ok(!f.revoked.includes(c.url));b.release();assert.deepEqual(f.revoked,[a.url,b.url]);c.release();f.cache.releaseAll();assert.deepEqual(f.revoked,[a.url,b.url,c.url]);
});
test('closing skips obsolete queued decodes and reopening does not wait for a native operation that ignores abort',async()=>{
 const gate=deferred(),started=[],f=fixture({decodeSource:source=>{started.push(source);return source==='blocked'?gate.promise:Promise.resolve({width:1,height:1});}});
 const a=f.cache.readSource('blocked'),b=f.cache.readSource('queued'),checks=Promise.all([assert.rejects(a,{name:'AbortError'}),assert.rejects(b,{name:'AbortError'})]);await until(()=>started.length===1);f.cache.releaseAll();
 const next=await f.cache.readSource('new');assert.equal(next.width,1);await checks;assert.deepEqual(started,['blocked','new']);gate.resolve({width:99,height:99});await Promise.resolve();assert.equal(f.cache.resources().sourceAnalyses,1);
});
test('a late render after closure is revoked and never retained or delivered',async()=>{
 const gate=deferred();let started=false;const f=fixture({renderField:()=>{started=true;return gate.promise;}}),pending=f.acquire();await until(()=>started);const rejected=assert.rejects(pending,{name:'AbortError'});f.cache.releaseAll();await rejected;
 gate.resolve({url:'blob:late',bytes:40});await until(()=>f.revoked.includes('blob:late'));assert.equal(f.cache.resources().derivedImages,0);assert.equal(f.cache.resources().retainedBytes,0);
});
test('decode/render failures are retryable and do not poison either queue',async()=>{
 let decodeFails=true,renderFails=true;const f=fixture({decodeSource:async()=>{if(decodeFails){decodeFails=false;throw Error('decode failed');}return {width:1,height:1};},renderField:async()=>{if(renderFails){renderFails=false;throw Error('render failed');}return {url:'blob:retry',bytes:40};}});
 await assert.rejects(f.acquire(),/decode failed/);await assert.rejects(f.acquire(),/render failed/);const handle=await f.acquire();assert.equal(handle.url,'blob:retry');assert.equal(f.cache.resources().pendingRenders,0);handle.release();f.cache.releaseAll();
});
test('the bounded source LRU releases metadata while field checkouts remain valid',async()=>{
 const f=fixture({sourceLimit:2}),handle=await f.acquire();await f.cache.readSource('two');await f.cache.readSource('three');assert.equal(f.cache.resources().sourceAnalyses,2);assert.equal(f.cache.resources().pinnedImages,1);assert.deepEqual(f.revoked,[]);handle.release();f.cache.releaseAll();
});
test('a temporary Atlas transition can retain a field after its original card unmounts',async()=>{
 const f=fixture(),card=await f.acquire('card'),ghost=f.cache.retainURL(card.url);card.release();const next=await f.acquire('next');next.release();assert.ok(!f.revoked.includes(card.url));assert.ok(f.revoked.includes(next.url));ghost();ghost();assert.equal(f.cache.resources().pinnedImages,0);f.cache.releaseAll();assert.equal(f.revoked.filter(url=>url===card.url).length,1);
});
test('Garden lifetime preserves transition resources, allows a quick return, and releases exactly once',async()=>{
 let time=0,id=0;const timers=new Map(),tick=ms=>{time+=ms;for(const [key,timer] of [...timers])if(timer.at<=time){timers.delete(key);timer.callback();}};
 const f=fixture({setTimer:(callback,delay)=>{timers.set(++id,{at:time+delay,callback});return id;},clearTimer:id=>timers.delete(id)}),drop=f.cache.retain(),handle=await f.acquire();drop();drop();tick(550);assert.deepEqual(f.revoked,[]);
 const back=f.cache.retain();tick(200);assert.deepEqual(f.revoked,[]);back();tick(600);assert.deepEqual(f.revoked,[handle.url]);handle.release();assert.equal(f.cache.resources().retainedBytes,0);assert.equal(f.cache.resources().owners,0);
});
