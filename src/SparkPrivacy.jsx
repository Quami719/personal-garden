import {useEffect,useId,useState} from 'react';
import {normalizePrivacy} from './privacy.js';
export function PrivacyEye({open}){
 return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{open?<><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/></>:<><path d="M3 10c3 7 15 7 18 0M5 14l-2 2m6-1-1 3m7-3 1 3m3-4 2 2"/></>}</svg>;
}
export default function SparkPrivacy({spark,onSave,mode='permissions'}){
 const [permission,setPermission]=useState(()=>normalizePrivacy(spark.privacy)),[pending,setPending]=useState(false),[error,setError]=useState(''),description=useId(),isPublic=permission.visibility==='public';
 useEffect(()=>{if(!pending)setPermission(normalizePrivacy(spark.privacy));},[spark.privacy,pending]);
 async function save(patch){const previous=permission;setPermission({...permission,...patch});setPending(true);setError('');try{await onSave(spark.id,patch);}catch{setPermission(previous);setError('Privacy could not be saved. The previous preference is unchanged.');}finally{setPending(false);}}
 if(mode==='visibility')return <div className="spark-visibility">
  <button className="privacy-toggle" aria-label={`Visibility: ${isPublic?'Public':'Only me'}. Set to ${isPublic?'Only me':'Public'}`} aria-pressed={isPublic} aria-describedby={description} disabled={pending} onClick={()=>void save({visibility:isPublic?'private':'public'})}><PrivacyEye open={isPublic}/><span>{isPublic?'Public':'Only me'}</span></button>
  <span className="context-status" id={description}>Public is a locally saved disclosure preference, not publication.</span>
  <span className="context-status" role="status">{pending?'Saving privacy preference.':''}</span>{error&&<span className="context-status" role="alert">{error}</span>}
 </div>;
 if(!isPublic)return null;
 return <section className="spark-privacy" aria-label="Spark disclosure permissions">
  <details className="privacy-permissions"><summary>Disclosure permissions</summary>
   <label className="checkbox"><input type="checkbox" checked={permission.content} disabled={pending} onChange={e=>void save({content:e.target.checked})}/>Content</label>
   <p className="fine">Original content, images, address, attribution, title and description. A note or poem you wrote is Content.</p>
   <label className="checkbox"><input type="checkbox" checked={permission.personalContext} disabled={pending} onChange={e=>void save({personalContext:e.target.checked})}/>Personal Context</label>
   <p className="fine">Your attached thoughts and the date charted. Visits, relationships and local model data always stay private.</p>
  </details>
  <span className="context-status" role="status">{pending?'Saving privacy preference.':''}</span>{error&&<p className="fine" role="alert">{error}</p>}
 </section>;
}

export function BulkPrivacy({snapshot,onApply,onClose}){
 const [ids,setIds]=useState(()=>new Set(snapshot.sparks.map(s=>s.id))),[visibility,setVisibility]=useState('private'),[content,setContent]=useState('keep'),[personalContext,setPersonalContext]=useState('keep'),[review,setReview]=useState(null),[pending,setPending]=useState(false),[error,setError]=useState('');
 const selected=snapshot.sparks.filter(s=>ids.has(s.id)),privateCount=selected.filter(s=>normalizePrivacy(s.privacy).visibility==='private').length;
 function patch(){return {visibility,...(content==='keep'?{}:{content:content==='allow'}),...(personalContext==='keep'?{}:{personalContext:personalContext==='allow'})};}
 async function apply(plan,confirmed=false){setPending(true);setError('');try{await onApply(plan.ids,plan.patch,{confirmed});onClose();}catch(e){setError(e.message||'Privacy could not be saved.');}finally{setPending(false);}}
 function submit(){const plan={ids:[...ids],patch:patch()};if(visibility==='public'&&privateCount>1)setReview(plan);else void apply(plan);}
 return <section className="bulk-privacy" aria-label="Bulk privacy preferences">
  <p className="subtle">{snapshot.label}. {review?review.ids.length:selected.length} Sparks selected. This applies only to this selection, not to future Constellation members.</p>
  <p className="fine">Public records a local preference. Nothing is uploaded or published.</p>
  {review?<>
   <h3>Make {review.ids.length} selected Sparks Public?</h3><p>Content and Personal Context permissions stay as chosen. You can go back to exclude Sparks before confirming.</p>
   <button className="primary" disabled={pending} onClick={()=>void apply(review,true)}>Confirm Public for {review.ids.length} Sparks</button>
   <button className="text-button" disabled={pending} onClick={()=>setReview(null)}>Back to selection</button>
  </>:<>
   <div className="privacy-selection-actions"><button className="text-button" onClick={()=>setIds(new Set(snapshot.sparks.map(s=>s.id)))}>Select all {snapshot.sparks.length}</button><button className="text-button" onClick={()=>setIds(new Set())}>Clear selection</button></div>
   <div className="privacy-selection" role="group" aria-label="Sparks to change">{snapshot.sparks.map(s=><label className="checkbox" key={s.id}><input type="checkbox" aria-label={`Include ${s.title||'Untitled Spark'}`} checked={ids.has(s.id)} onChange={e=>setIds(current=>{const next=new Set(current);e.target.checked?next.add(s.id):next.delete(s.id);return next;})}/><span>{s.title||'Untitled Spark'}</span></label>)}</div>
   <fieldset className="privacy-target"><legend>Visibility for selected Sparks</legend>{[['private','Only me'],['public','Public']].map(([value,label])=><label className="checkbox" key={value}><input type="radio" name="bulk-visibility" value={value} checked={visibility===value} onChange={()=>setVisibility(value)}/>{label}</label>)}</fieldset>
   {visibility==='public'&&<details className="privacy-permissions"><summary>Change disclosure permissions</summary>{[['content','Content',content,setContent],['personalContext','Personal Context',personalContext,setPersonalContext]].map(([key,label,value,set])=><label className="privacy-select-label" key={key}>{label}<select aria-label={`Bulk ${label}`} value={value} onChange={e=>set(e.target.value)}><option value="keep">Keep each Spark’s preference</option><option value="allow">Allow disclosure</option><option value="deny">Keep private</option></select></label>)}<p className="fine">Personal Context includes the date charted. Visits and derived information stay private.</p></details>}
   <button className="primary" disabled={!ids.size||pending} onClick={submit}>{visibility==='public'&&privateCount>1?'Review Public for':'Apply '+(visibility==='public'?'Public to':'Only me to')} {ids.size} Sparks</button>
  </>}
  <span className="context-status" role="status">{pending?'Saving privacy preferences.':''}</span>{error&&<p className="fine" role="alert">{error}</p>}
 </section>;
}
