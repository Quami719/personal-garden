import {MAX_BACKUP_BYTES} from './backup.js';
import {sha256} from './preservation.js';
export const NATIVE_BACKUP_CHUNK_BYTES=256*1024;
const validID=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{16,100}$/.test(id);
function encode(bytes){let binary='';for(let n=0;n<bytes.length;n+=32768)binary+=String.fromCharCode(...bytes.subarray(n,n+32768));return btoa(binary);}
function decode(text){if(typeof text!=='string'||text.length>Math.ceil(NATIVE_BACKUP_CHUNK_BYTES/3)*4)throw Error('Invalid native backup chunk.');const binary=atob(text);return Uint8Array.from(binary,c=>c.charCodeAt(0));}
// The host stages bounded byte chunks. The web app retains schema validation and
// the existing explicit replacement review; picking a file never changes data.
export function createNativeBackups(handler){
 let busy=false;
 const call=async(action,args={})=>{const result=await handler.postMessage({version:3,action,...args});if(result?.error){const error=Error(result.error);error.name=result.name||'NativeBackupError';throw error;}return result;};
 async function run(work){if(busy)throw Error('Another backup operation is already open.');busy=true;let id;try{return await work(value=>{if(!validID(value))throw Error('Invalid native backup transfer.');id=value;});}finally{if(id)await call('backup-abort',{id}).catch(()=>{});busy=false;}}
 return {
  async exportBlob(blob,name){
   if(!blob||!Number.isSafeInteger(blob.size)||blob.size<1||blob.size>MAX_BACKUP_BYTES)throw Error('This backup exceeds the 512 MB supported export limit.');
   return run(async setID=>{const transfer=await call('backup-export-start',{bytes:blob.size,name});setID(transfer?.id);if(transfer.bytes!==blob.size)throw Error('Native backup size mismatch.');
    for(let offset=0;offset<blob.size;offset+=NATIVE_BACKUP_CHUNK_BYTES){const bytes=new Uint8Array(await blob.slice(offset,offset+NATIVE_BACKUP_CHUNK_BYTES).arrayBuffer()),result=await call('backup-export-chunk',{id:transfer.id,offset,data:encode(bytes),checksum:await sha256(bytes)});if(result?.nextOffset!==offset+bytes.length)throw Error('Native backup transfer was not acknowledged.');}
    const result=await call('backup-export-finish',{id:transfer.id});if(result?.bytes!==blob.size||!/^[a-f0-9]{64}$/.test(result.checksum)||typeof result.completed!=='boolean')throw Error('Native export did not return a verified completion.');return result;
   });
  },
  async pickImport(){return run(async setID=>{const transfer=await call('backup-import-pick');if(transfer?.cancelled===true)return null;setID(transfer?.id);
   if(!Number.isSafeInteger(transfer.bytes)||transfer.bytes<1||transfer.bytes>MAX_BACKUP_BYTES||!/^[a-f0-9]{64}$/.test(transfer.checksum))throw Error('Invalid native backup size or checksum. The import limit is 512 MB.');
   const chunks=[];for(let offset=0;offset<transfer.bytes;offset+=NATIVE_BACKUP_CHUNK_BYTES){const result=await call('backup-import-chunk',{id:transfer.id,offset}),bytes=decode(result?.data);if(bytes.length!==Math.min(NATIVE_BACKUP_CHUNK_BYTES,transfer.bytes-offset)||await sha256(bytes)!==result?.checksum)throw Error('Native backup failed transfer integrity validation.');chunks.push(bytes);}
   const result=await call('backup-import-finish',{id:transfer.id});if(result?.bytes!==transfer.bytes||result.checksum!==transfer.checksum)throw Error('Native backup failed final integrity validation.');
   return new File(chunks,typeof transfer.name==='string'?transfer.name:'lumari.json',{type:'application/json'});
  });},
 };
}
