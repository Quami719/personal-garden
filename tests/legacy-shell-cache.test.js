import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {workerSource} from '../src/offline.js';
test('Lumari activation removes only the old shell for this exact app scope',async()=>{
 const scope='https://example.org/lumari/',keys=['personal-garden:'+scope+':old','personal-garden:https://example.org/other/:old','personal-garden-models-v1','lumari:'+scope+':older','lumari:'+scope+':current'],removed=[],events={};let waiting,claimed=false;
 const context={URL,Request,self:{registration:{scope},location:{origin:'https://example.org'},addEventListener:(name,handler)=>events[name]=handler,skipWaiting(){},clients:{claim:async()=>claimed=true}},caches:{keys:async()=>keys,delete:async key=>{removed.push(key);return true;}}};
 vm.runInNewContext(workerSource(['index.html'],'current'),context);events.activate({waitUntil:promise=>waiting=promise});await waiting;
 assert.deepEqual(removed.sort(),['lumari:'+scope+':older','personal-garden:'+scope+':old'].sort());assert.equal(claimed,true);assert.equal(removed.includes('personal-garden-models-v1'),false);
});
