import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeStorage} from '../src/native-storage.js';
import {emptyCollection} from '../src/engine.js';
test('an old native bridge is rejected without creating a fresh browser database',async()=>{
 const priorWindow=globalThis.window,priorDB=globalThis.indexedDB;let opens=0;globalThis.window={webkit:{messageHandlers:{gardenStorage:{postMessage(){throw new Error('Do not invoke the legacy host');}}}}};globalThis.indexedDB={open(){opens++;throw new Error('Unexpected browser fallback');}};
 try{const storage=await import('../src/storage.js?legacy-host-test');await assert.rejects(storage.readCollection(),{name:'NativeUpgradeRequired'});await assert.rejects(storage.writeCollection(emptyCollection()),{name:'NativeUpgradeRequired'});assert.equal(opens,0);}finally{globalThis.window=priorWindow;globalThis.indexedDB=priorDB;}
});
test('a positive native revision without a Collection cannot be treated as empty',async()=>{
 const storage=createNativeStorage({postMessage:async()=>({revision:7})});await assert.rejects(storage.read(),/incomplete/);await assert.rejects(storage.write(emptyCollection()),/Open the current/);
});
