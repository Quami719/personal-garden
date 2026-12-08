import {importCollection} from './collection-import.js';
import {quietCollectionActivity} from './stellar-events.js';
// The native host owns durable files. Never fall back to an empty browser store
// after a native read fails: that would hide a damaged or inaccessible collection.
import {validateCollection} from './engine.js';
export function createNativeStorage(handler) {
  let revision;
  const call=async(action,args={})=>{
    const result=await handler.postMessage({version:3,action,...args});
    if(result?.error){const error=new Error(result.error);error.name=result.name||'Error';if(result.receipt)error.receipt=result.receipt;throw error;}
    return result;
  };
  return {
    async read(){const result=await call('read');if(!Number.isSafeInteger(result?.revision)||result.revision<0||(result.revision>0&&!result.collection))throw new Error('Native collection response is incomplete. No browser collection was opened.');const collection=result.collection?importCollection(result.collection):undefined;revision=result.revision;return collection;},
    async write(value,{chart=null,signal}={}){
      if(revision===undefined)throw new Error('Open the current collection before writing.');
      if(signal?.aborted)throw new DOMException('Preservation interrupted.','AbortError');
      const result=await call('write',{collection:validateCollection(value),revision,chart});revision=result.revision;return result;
    },
    list:()=>call('list'),
    async restore(id,{confirmed=false}={}){if(!confirmed)throw new Error('Confirm before restoring an older collection, which may contain deleted items.');const result=await call('restore',{id,confirmed,revision});if(!Number.isSafeInteger(result?.revision)||result.revision<1||!result.collection){revision=undefined;throw Error('Native restore response is incomplete. Reopen the collection before writing.');}const collection=importCollection(result.collection),quiet=quietCollectionActivity(collection);revision=result.revision;if(quiet!==collection){const saved=await call('write',{collection:quiet,revision,chart:null});if(!Number.isSafeInteger(saved?.revision)||saved.revision<=revision){revision=undefined;throw Error('Native activity suppression was not acknowledged. Reopen the collection before writing.');}revision=saved.revision;}return quiet;},
    setting:(key,value)=>call('setting',{key,...(value===undefined?{}:{value})}),
    derivedThreads:value=>call('derived-threads',value===undefined?{}:{value}),
    receipt:id=>call('receipt',{id}),
  };
}
