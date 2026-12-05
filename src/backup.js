import {importCollection} from './collection-import.js';
import {validateCollection} from './engine.js';
export const MAX_BACKUP_BYTES=512*1024*1024;
// Field chunks avoid constructing one enormous JSON string before checking the shared limit.
export function backupBlob(collection,{limit=MAX_BACKUP_BYTES}={}) {
  const data=validateCollection(collection),parts=[],encoder=new TextEncoder();let bytes=0;
  const add=text=>{bytes+=encoder.encode(text).byteLength;if(bytes>limit)throw new Error('This collection exceeds the 512 MB portable-backup limit. No backup was replaced. Keep originals separately or reduce retained assets.');parts.push(text);};
  add('{');let first=true;
  for(const [key,value] of Object.entries(data)){
    if(!first)add(',');first=false;add(JSON.stringify(key)+':');
    if(key!=="sparks"){add(JSON.stringify(value));continue;}
    add('[');for(let n=0;n<value.length;n++){if(n)add(',');add('{');let firstField=true;
      for(const [field,content] of Object.entries(value[n])){if(content===undefined)continue;if(!firstField)add(',');firstField=false;add(JSON.stringify(field)+':');add(JSON.stringify(content));}add('}');}add(']');
  }add('}');return new Blob(parts,{type:'application/json'});
}
export async function readBackup(file,{limit=MAX_BACKUP_BYTES}={}) {
  if(!file || file.size>limit)throw new Error('This backup exceeds the 512 MB supported import limit.');
  try{return importCollection(JSON.parse(await file.text()));}catch(e){throw new Error('Backup validation failed: '+e.message);}
}
export async function writeExternalBackup(directory,collection,previousSlot='B') {
  if(await directory.queryPermission({mode:'readwrite'})!=='granted')throw new Error('Backup folder permission is needed. Reconnect it in Settings.');
  const blob=backupBlob(collection),slot=previousSlot==='A'?'B':'A';
  const file=await directory.getFileHandle(`lumari-${slot}.json`,{create:true});
  const writer=await file.createWritable();try{await writer.write(blob);await writer.close();}catch(e){await writer.abort().catch(()=>{});throw e;}
  const checked=await readBackup(await file.getFile());
  if(checked.sparks.length!==collection.sparks.length)throw new Error('External backup validation failed. The previous backup was retained.');
  return {slot,updated:Date.now(),bytes:blob.size,count:checked.sparks.length};
}
