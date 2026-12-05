import {useEffect,useState} from 'react';
import {nativeStorage,storageDetails,requestPersistentStorage,storageSettings,listRecovery,restoreRecovery} from './storage.js';
import {writeExternalBackup} from './backup.js';
let backupQueue=Promise.resolve();
export function maintainExternalBackup(collection){
  const task=backupQueue.then(async()=>{
    const config=await storageSettings('externalBackup');if(!config?.directory)return;
    try{const result=await writeExternalBackup(config.directory,collection,config.slot);await storageSettings('externalBackup',{...config,...result,error:''});}
    catch(e){await storageSettings('externalBackup',{...config,error:e.message});throw e;}
  });backupQueue=task.catch(()=>{});return task;
}
export function RecoveryPanel({onRestore}){
  const [points,setPoints]=useState([]),[error,setError]=useState(''),[chosen,setChosen]=useState(null);
  useEffect(()=>{listRecovery().then(setPoints).catch(e=>setError(e.message));},[]);
  async function restore(){try{const collection=await restoreRecovery(chosen.id,{confirmed:true});await onRestore(collection);setChosen(null);}catch(e){setError(e.message);}}
  return <section className="settings-section"><h3>Recent recovery points</h3>
    <p className="fine">{nativeStorage?'Six checkpoints share images in app-managed files. Removing the app removes its local collection and recovery points.':'Six local checkpoints share image assets. They can help after an interrupted write, but clearing browser storage removes them too.'}</p>
    {points.map(point=><div className="recovery-row" key={point.id}><span>{new Date(point.created).toLocaleString()} · {point.valid?`${point.count} items${point.current?' · current':''}`:'failed validation'}</span>
      <button className="text-button" disabled={!point.valid||point.current} onClick={()=>setChosen(point)}>Review restore</button></div>)}
    {!points.length && <p className="fine">No readable recovery points are available.</p>}
    {chosen && <div className="clear-confirm"><p>Restore {chosen.count} items from {new Date(chosen.created).toLocaleString()}? This replaces the current collection and may bring back previously deleted content.</p>
      <button className="secondary" onClick={restore}>Restore this recovery point</button> <button className="text-button" onClick={()=>setChosen(null)}>Keep current collection</button></div>}
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}
export default function Preservation({collection,onRestore}){
  const [details,setDetails]=useState(null),[backup,setBackup]=useState(null),[message,setMessage]=useState('');
  async function refresh(){try{setDetails(await storageDetails());setBackup(await storageSettings('externalBackup'));}catch(e){setMessage(e.message);}}
  useEffect(()=>{refresh();},[]);
  async function connect(){
    try{
      const old=await storageSettings('externalBackup');let directory=old?.directory;
      if(directory){if(await directory.requestPermission({mode:'readwrite'})!=='granted')throw new Error('Folder permission was not granted. Local preservation continues.');}
      else directory=await window.showDirectoryPicker({mode:'readwrite',id:'lumari-backups'});
      await storageSettings('externalBackup',{...old,directory});await maintainExternalBackup(collection);await refresh();setMessage('External backup validated.');
    }catch(e){if(e.name!=='AbortError')setMessage(e.message);}
  }
  return <section className="settings-section"><h3>Preservation</h3>
    <p className="subtle">Lumari preserves every change automatically. Checkpoints share image assets and verify their integrity before restoration.</p>
    <p className="fine">{details?.native?'Native app-managed files · automatic validated checkpoints':details?`${details.persistent===true?'Persistent browser storage granted':details.persistent===false?'Browser storage may be evicted':'Persistent-storage status unavailable'}${details.usage!==undefined?` · ${(details.usage/1048576).toFixed(1)} MB used`:''}`:'Reading preservation details…'}</p>
    {!nativeStorage && <button className="text-button" onClick={async()=>{try{const result=await requestPersistentStorage();setMessage(result===true?'Persistent storage granted.':result===false?'Persistent storage was not granted. External backups remain useful.':'This browser does not expose a persistent-storage request.');await refresh();}catch(e){setMessage(e.message);}}}>Request persistent browser storage</button>}
    <h3 className="preservation-subheading">External backup folder</h3>
    <p className="fine">When supported, authorize a folder once. While this app is running and permission remains available, changes update two alternating, validated JSON backups. This is not an unattended background service.</p>
    {typeof window.showDirectoryPicker==='function'?<div className="button-row"><button className="secondary" onClick={connect}>{backup?.directory?'Reconnect backup folder':'Choose backup folder'}</button>
      {backup?.directory && <button className="text-button" onClick={async()=>{await storageSettings('externalBackup',null);await refresh();}}>Disconnect folder</button>}</div>:<p className="fine">Automatic folder writes are unavailable in this browser. Use Export collection for portable backups. Mobile and iOS browser filesystem access is limited.</p>}
    {backup?.updated && <p className="fine">Last validated backup: {new Date(backup.updated).toLocaleString()} · {(backup.bytes/1048576).toFixed(1)} MB</p>}
    {backup?.error && <p className="error" role="alert">{backup.error}</p>}
    {message && <p className="fine" role="status">{message}</p>}
    <RecoveryPanel onRestore={onRestore}/>
  </section>;
}
