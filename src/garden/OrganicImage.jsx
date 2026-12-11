import {useEffect,useMemo,useRef,useState} from 'react';
import {chooseImageTreatment,readImageAnalysis,acquireRefractedImage,colorFieldBackground} from './image-treatment.js';
const observers=new Map();
function observe(node,notify){if(typeof IntersectionObserver==='undefined'){notify(true);return()=>{};}const root=node.closest('.garden-content,.public-garden')||null;let entry=observers.get(root);if(!entry){const callbacks=new Map(),observer=new IntersectionObserver(records=>{for(const record of records)callbacks.get(record.target)?.(record.isIntersecting);},{root,rootMargin:'100px'});entry={callbacks,observer};observers.set(root,entry);}entry.callbacks.set(node,notify);entry.observer.observe(node);return()=>{entry.observer.unobserve(node);entry.callbacks.delete(node);if(!entry.callbacks.size){entry.observer.disconnect();observers.delete(root);}};}
export default function OrganicImage({spark,region,onPrepared}){
 const choices=useMemo(()=>[...new Set(spark.animated?[spark.image]:[spark.thumbnail,spark.image])].filter(Boolean),[spark.animated,spark.thumbnail,spark.image]);
 const host=useRef(),[requested,setRequested]=useState(false),[prepared,setPrepared]=useState(null),[rejected,setRejected]=useState(null),[fieldFailed,setFieldFailed]=useState(null),lightweight=region.width<240||(navigator.deviceMemory>0&&navigator.deviceMemory<=4);
 const rejectedSources=rejected?.choices===choices?rejected.values:null;
 useEffect(()=>observe(host.current,near=>{if(near)setRequested(true);}),[]);
 useEffect(()=>{
  if(!requested)return;let live=true,drop;const task=new AbortController();
  const publish=value=>{if(!live)return;const next={...value,inputSource:choices[0],animated:!!spark.animated,region,choices};setPrepared(next);onPrepared?.(next);};
  (async()=>{
   for(const source of choices){
    if(rejectedSources?.has(source))continue;let handle;
    try{
     const base=await readImageAnalysis(source,{signal:task.signal});
     // A first-frame heuristic cannot promise to protect a moving GIF subject.
     const info=spark.animated?{...base,subjects:[{x:0,y:0,width:1,height:1}]}:base,treatment=chooseImageTreatment(region,info);
     if(treatment.kind==='refracted')try{handle=await acquireRefractedImage(source,region,treatment,{lightweight,signal:task.signal});}catch(error){if(error.name==='AbortError')throw error;/* The source-derived CSS color field preserves the same treatment. */}
     if(!live){handle?.release();return;}drop=handle?.release;publish({source,info,treatment,url:handle?.url});return;
    }catch(error){handle?.release();if(error.name==='AbortError'||!live)return;}
   }
   publish({error:true});
  })();
  return()=>{live=false;task.abort();drop?.();};
 },[requested,choices,region,lightweight,rejectedSources,spark.animated,onPrepared]);
 const current=prepared?.choices===choices&&prepared.region===region?prepared:null;
 const retry=()=>{const source=current?.source;if(!source)return;setRejected(previous=>({choices,values:new Set([...(previous?.choices===choices?previous.values:[]),source])}));};
 if(!current)return <span ref={host} className="organic-image" aria-busy="true"/>;
 if(current.error)return <span ref={host} className="organic-image" data-image-error="true"><span className="organic-image-error">Image unavailable</span></span>;
 const {source,info,treatment,url}=current;
 if(treatment.kind==='natural')return <span ref={host} className="organic-image" data-image-treatment="natural"><img src={source} alt="" draggable="false" onError={retry} style={{objectPosition:`${treatment.position.x*100}% ${treatment.position.y*100}%`}}/></span>;
 const p=treatment.primary,background=colorFieldBackground(info.palette);
 return <span ref={host} className="organic-image" data-image-treatment="refracted" data-render-quality={url&&fieldFailed!==url?(lightweight?'lightweight':'full'):'color-field'}>
  <span className="organic-color-field" style={{background}}/>{url&&fieldFailed!==url&&<img className="organic-refracted-field" src={url} alt="" draggable="false" onError={()=>setFieldFailed(url)}/>}
  <img className="organic-primary-image" src={source} alt="" draggable="false" onError={retry} style={{left:p.x,top:p.y,width:p.width,height:p.height,'--organic-feather':`${treatment.feather}px`}}/>
 </span>;
}
