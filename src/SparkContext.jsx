import {useEffect,useRef,useState} from 'react';

export default function SparkContext({spark,epoch,onSave,onDraft,initialDraft}){
 const initial=initialDraft??spark.context??'',saved=spark.context||'';
 const [draft,setDraft]=useState(initial),[error,setError]=useState(''),[status,setStatus]=useState('');
 const state=useRef({value:initial,saved,lastQueued:saved,version:0,promise:Promise.resolve(),timer:null,mounted:false}),latest=useRef();
 latest.current={id:spark.id,epoch,onSave,onDraft};
 function flush(){
  const current=state.current;clearTimeout(current.timer);current.timer=null;
  if(current.value===current.lastQueued)return current.promise;
  const value=current.value,version=++current.version,{id,epoch,onSave}=latest.current;current.lastQueued=value;
  if(current.mounted){setError('');setStatus('Saving Context.');}
  current.promise=Promise.resolve(onSave(id,value,epoch)).then(()=>{if(current.mounted&&version===current.version)setStatus('Context saved.');}).catch(()=>{if(version===current.version){current.lastQueued=undefined;if(current.mounted){setError('Context could not be saved. Your draft is retained here.');setStatus('');}}});
  return current.promise;
 }
 useEffect(()=>{
  const current=state.current;current.mounted=true;
  const hidden=()=>{if(document.hidden)void flush();};const leaving=()=>{void flush();};
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',leaving);
  if(current.value!==current.lastQueued)current.timer=setTimeout(flush,500);
  return()=>{current.mounted=false;clearTimeout(current.timer);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',leaving);void flush();};
 },[]);
 useEffect(()=>{
  const current=state.current,next=spark.context||'',prior=current.saved;current.saved=next;
  if(current.value===prior){current.value=next;current.lastQueued=next;setDraft(next);}
 },[spark.context]);
 return <section className="spark-context">
  <label htmlFor={'context-'+spark.id}>What drew you to this?</label>
  <textarea id={'context-'+spark.id} aria-label="Context" placeholder="Leave a thought…" value={draft} maxLength={20000} rows={3}
   onChange={event=>{const value=event.target.value;state.current.value=value;setDraft(value);setError('');latest.current.onDraft(spark.id,value);clearTimeout(state.current.timer);state.current.timer=setTimeout(flush,500);}}
   onBlur={()=>void flush()}/>
  <span className="context-status" role="status">{status}</span>
  {error&&<p className="fine context-error" role="alert">{error}</p>}
 </section>;
}
