import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {workerSource} from '../src/offline.js';

test('offline navigation to the GitHub Pages directory resolves the cached index shell',async()=>{
  const handlers={},shell={body:'garden app'},scope='https://example.github.io/personal-garden/';
  vm.runInNewContext(workerSource(['index.html'],'test'),{
    URL,
    self:{registration:{scope},location:{origin:'https://example.github.io'},addEventListener:(name,handler)=>handlers[name]=handler},
    caches:{match:async request=>request===scope+'index.html'?shell:undefined},
    fetch:async()=>{throw new Error('Network is offline');}
  });
  let response;
  handlers.fetch({request:{method:'GET',url:scope,mode:'navigate'},respondWith:promise=>response=promise});
  assert.equal(await response,shell);
});

test('optional runtime assets are cached on demand and external model requests are left to the browser',async()=>{
  const handlers={},stored=[],pending=[],response={ok:true,clone:()=>({body:'runtime'})};
  vm.runInNewContext(workerSource(['index.html'],'test'),{
    URL,
    self:{registration:{scope:'https://example.github.io/garden/'},location:{origin:'https://example.github.io'},addEventListener:(name,handler)=>handlers[name]=handler},
    caches:{match:async()=>undefined,open:async()=>({put:async(request,copy)=>stored.push([request.url,copy.body])})},
    fetch:async()=>response,
  });
  let result;
  handlers.fetch({request:{method:'GET',url:'https://example.github.io/garden/assets/model.wasm',mode:'cors'},respondWith:promise=>result=promise,waitUntil:promise=>pending.push(promise)});
  assert.equal(await result,response);await Promise.all(pending);assert.deepEqual(stored,[['https://example.github.io/garden/assets/model.wasm','runtime']]);
  let intercepted=false;
  handlers.fetch({request:{method:'GET',url:'https://huggingface.co/model',mode:'cors'},respondWith:()=>intercepted=true});
  assert.equal(intercepted,false);
});
