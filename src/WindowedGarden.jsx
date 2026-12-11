import {Children,cloneElement,forwardRef,isValidElement,useImperativeHandle,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {composeEditorial,editorialColumns,measureEditorial,fitEditorialExcerpts,EDITORIAL_LAYOUT_VERSION} from './editorial-layout.js';
import {clearGardenTransitions,collapseGarden} from './Garden.jsx';
import {createGardenPlanCache,gardenWindow} from './garden-presentation.js';
import './editorial.css';
function text(node){return Children.toArray(node).map(value=>typeof value==='string'||typeof value==='number'?String(value):isValidElement(value)?text(value.props.children):'').join('');}
function descriptor(child,weight){let heading='',body='',hasBody=false;function walk(nodes){Children.forEach(nodes,node=>{if(!isValidElement(node))return;if(node.type==='h2')heading=text(node.props.children);else if(node.type==='p'){body=text(node.props.children);hasBody=true;}else if(typeof node.type==='string')walk(node.props.children);});}walk(child.props.children);const p=child.props;return [p['data-id'],p.className.split(' ').find(c=>['note','image','link'].includes(c)),p['data-aspect'],heading,hasBody,body,weight?.tier||1,weight?.score||0];}
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const WindowedGarden=forwardRef(function WindowedGarden({children,weights,transition,reducedMotion,project,initialScroll=0,selectedId,planCache,renderCard,retainImage,pinnedIds=[],windowRevision},ref){
 const host=useRef(),latest=useRef(),runtime=useRef({initialized:false,entered:false,entryTransition:!!transition,previous:new Map(),pendingFocus:null,lastSelected:selectedId}),localCache=useRef();if(!localCache.current)localCache.current=createGardenPlanCache();
 if(!runtime.current.entered&&transition)runtime.current.entryTransition=true;
 const items=useMemo(()=>Children.toArray(children),[children]),inputs=useMemo(()=>items.map(child=>descriptor(child,weights.get(child.props['data-id']))),[items,weights]);
 const [presentation,setPresentation]=useState({plan:null,ids:[],coreIds:[],measuring:false}),[revision,setRevision]=useState(0);latest.current={items,inputs,weights,transition,reducedMotion,project,initialScroll,selectedId,planCache:planCache||localCache.current,presentation,retainImage,pinnedIds};
 const cards=()=>[...(host.current?.children||[])].filter(node=>node.classList.contains('content-card'));
 const viewport=()=>host.current?.closest('.garden-content,.public-garden');
 function updateWindow(){const p=latest.current,r=runtime.current;if(!p.presentation.plan||!host.current)return;const scroll=viewport();if(!scroll)return;const bounds=scroll.getBoundingClientRect(),root=host.current.getBoundingClientRect(),focused=document.activeElement?.closest('.content-card'),pin=focused&&host.current.contains(focused)?[focused.dataset.id]:[];if(r.pendingFocus)pin.push(r.pendingFocus);pin.push(...p.pinnedIds,...(r.outgoingIds||[]));const coreIds=gardenWindow(p.presentation.plan,bounds.top-root.top,scroll.clientHeight),ids=gardenWindow(p.presentation.plan,bounds.top-root.top,scroll.clientHeight,scroll.clientHeight,pin);setPresentation(old=>old.plan===p.presentation.plan&&same(ids,old.ids)&&same(coreIds,old.coreIds)?old:{...old,ids,coreIds});}
 function reveal(id,{focus=false}={}){const p=latest.current,r=runtime.current,rect=p.presentation.plan?.rectangles.find(rect=>rect.id===id),scroll=viewport();if(!rect||!scroll)return false;if(focus)r.pendingFocus=id;const root=host.current.getBoundingClientRect(),bounds=scroll.getBoundingClientRect(),top=root.top+rect.y,bottom=top+rect.height;if(top<bounds.top)scroll.scrollTop+=top-bounds.top;else if(bottom>bounds.bottom)scroll.scrollTop+=Math.min(top-bounds.top,bottom-bounds.bottom);updateWindow();const node=cards().find(n=>n.dataset.id===id);if(focus&&node){node.focus({preventScroll:true});r.pendingFocus=null;}return true;}
 useLayoutEffect(()=>{updateWindow();},[pinnedIds.join('|'),windowRevision]);
 useImperativeHandle(ref,()=>({collapse(){collapseGarden(host.current,latest.current);},reveal,layout:()=>latest.current.presentation.plan}),[]);
 useLayoutEffect(()=>{
  const el=host.current,scroll=viewport();if(!el||!scroll)return;let frame;const previousAnchor=scroll.style.overflowAnchor;scroll.style.overflowAnchor='none';
  const change=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{updateWindow();setRevision(n=>n+1);});};
  const scrolled=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(updateWindow);};
  const fontsChanged=()=>{runtime.current.fontEpoch=(runtime.current.fontEpoch||0)+1;change();};
  const observer=new ResizeObserver(change);observer.observe(el);observer.observe(scroll);scroll.addEventListener('scroll',scrolled,{passive:true});document.fonts?.addEventListener('loadingdone',fontsChanged);
  return()=>{cancelAnimationFrame(frame);clearTimeout(runtime.current.retireTimer);observer.disconnect();scroll.style.overflowAnchor=previousAnchor;scroll.removeEventListener('scroll',scrolled);document.fonts?.removeEventListener('loadingdone',fontsChanged);};
 },[]);
 useLayoutEffect(()=>{
  const p=latest.current,r=runtime.current,el=host.current,scroll=viewport();if(!el||!scroll||!el.clientWidth)return;
  const width=el.clientWidth,style=getComputedStyle(el),font=[EDITORIAL_LAYOUT_VERSION,style.fontFamily,style.fontSize,document.documentElement.dataset.theme,innerWidth<=520,document.fonts?.status,r.fontEpoch||0].join('|'),sameInput=r.width===width&&r.font===font&&r.inputs?.length===p.inputs.length&&r.inputs.every((row,i)=>same(row,p.inputs[i]));
  // A theme/resize revision can arrive while measurement is being completed.
  // Finish that state even when the cached input metadata already matches.
  if(sameInput&&p.presentation.plan&&!p.presentation.measuring)return;
  if(!p.presentation.measuring){
   r.previous=new Map(cards().map(node=>[node.dataset.id,node.getBoundingClientRect()]));r.previousGeometry=p.presentation.plan?{rectangles:new Map(p.presentation.plan.rectangles.map(rect=>[rect.id,rect])),root:el.getBoundingClientRect()}:null;
   const bounds=scroll.getBoundingClientRect(),currentIds=new Set(p.inputs.map(row=>row[0])),editing=scroll.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select'),anchor=editing?null:cards().find(node=>{const rect=node.getBoundingClientRect();return currentIds.has(node.dataset.id)&&rect.bottom>bounds.top&&rect.top<bounds.bottom;});r.anchor=anchor?{id:anchor.dataset.id,offset:anchor.getBoundingClientRect().top-bounds.top}:null;
  }
  const cached=p.planCache.get(width,font,p.inputs);
  if(!cached&&!p.presentation.measuring){setPresentation(old=>({...old,measuring:true}));return;}
  let plan=cached;
  if(!plan){const nodes=cards(),gap=width<520?14:20,columns=editorialColumns(width),unit=(width-gap*(columns-1))/columns;for(const node of nodes){const w=p.weights.get(node.dataset.id);node.dataset.tier=w?.tier||1;node.dataset.score=w?.score||0;}
   plan=composeEditorial(measureEditorial(nodes,columns,unit,gap),{width,columns,gap});p.planCache.put(width,font,p.inputs,plan);
  }
  el.style.height=Math.max(0,plan.height)+'px';
  if(!r.initialized)scroll.scrollTop=p.initialScroll;
  else if(r.anchor){const rect=plan.rectangles.find(x=>x.id===r.anchor.id);if(rect)scroll.scrollTop+=el.getBoundingClientRect().top+rect.y-scroll.getBoundingClientRect().top-r.anchor.offset;}
  r.initialized=true;r.width=width;r.font=font;r.inputs=p.inputs;r.anchor=null;
  const bounds=scroll.getBoundingClientRect(),root=el.getBoundingClientRect(),focused=document.activeElement?.closest('.content-card'),pin=focused&&el.contains(focused)?[focused.dataset.id]:[],existing=new Set(plan.rectangles.map(rect=>rect.id));
  // Keep outgoing visible cards just long enough for the original 360ms reflow.
  // Offscreen origins come from the complete old geometry, not extra DOM nodes.
  clearTimeout(r.retireTimer);r.outgoingIds=p.reducedMotion?[]:[...r.previous].filter(([id,rect])=>existing.has(id)&&rect.bottom>=bounds.top&&rect.top<=bounds.bottom).map(([id])=>id);pin.push(...p.pinnedIds,...r.outgoingIds);
  if(r.outgoingIds.length)r.retireTimer=setTimeout(()=>{r.outgoingIds=[];updateWindow();},380);
  setPresentation({plan,coreIds:gardenWindow(plan,bounds.top-root.top,scroll.clientHeight),ids:gardenWindow(plan,bounds.top-root.top,scroll.clientHeight,scroll.clientHeight,pin),measuring:false});
 },[inputs,presentation.measuring,revision]);
 useLayoutEffect(()=>{
  if(!presentation.plan||presentation.measuring)return;const p=latest.current,r=runtime.current,nodes=cards(),scroll=viewport(),bounds=scroll.getBoundingClientRect();
  for(const node of nodes){node.querySelector('p')?.style.removeProperty('display');node.style.setProperty('--excerpt-lines',Number(node.dataset.tier)>=3?4:2);}fitEditorialExcerpts(nodes);
  const destinations=nodes.map(node=>node.getBoundingClientRect()),visible=rect=>rect.bottom>=bounds.top&&rect.top<=bounds.bottom,origins=nodes.map((node,i)=>!r.entered&&r.entryTransition&&!p.reducedMotion&&visible(destinations[i])?p.project(node.dataset.id):null),surfaces=nodes.map((node,i)=>origins[i]?{borderRadius:getComputedStyle(node).borderRadius,backgroundColor:getComputedStyle(node).backgroundColor}:null),ink=getComputedStyle(document.documentElement).getPropertyValue('--text');
  if(!r.entered)clearGardenTransitions();
  nodes.forEach((node,i)=>{const rect=destinations[i],origin=origins[i],prior=r.previousGeometry?.rectangles.get(node.dataset.id),root=r.previousGeometry?.root,before=r.previous.get(node.dataset.id)||(prior?{x:root.left+prior.x,y:root.top+prior.y,left:root.left+prior.x,top:root.top+prior.y,right:root.left+prior.x+prior.width,bottom:root.top+prior.y+prior.height,width:prior.width,height:prior.height}:null);if(p.reducedMotion||!visible(rect)&&!(before&&visible(before)))return;
   if(origin){const diameter=Math.max(.1,(origin.radius||2)*2),start=`translate(${origin.x-rect.left-rect.width/2}px,${origin.y-rect.top-rect.height/2}px) scale(${diameter/rect.width},${diameter/rect.height})`;node.animate([{transform:start,borderRadius:'50%',backgroundColor:ink,opacity:origin.opacity??.8},{transform:'none',borderRadius:surfaces[i].borderRadius,backgroundColor:surfaces[i].backgroundColor,opacity:1}],{duration:520,easing:'cubic-bezier(.22,.7,.2,1)'});for(const content of node.children)if(!content.classList.contains('organic-focus-shape'))content.animate([{opacity:0},{opacity:0,offset:.3},{opacity:1}],{duration:520});}
   else if(before&&(Math.abs(before.x-rect.x)+Math.abs(before.y-rect.y)+Math.abs(before.width-rect.width)+Math.abs(before.height-rect.height)>.5))node.animate([{transform:`translate(${before.x-rect.x+(before.width-rect.width)/2}px,${before.y-rect.y+(before.height-rect.height)/2}px) scale(${before.width/rect.width},${before.height/rect.height})`},{transform:'none'}],{duration:360,easing:'cubic-bezier(.22,.7,.2,1)'});
  });r.entered=true;r.previous.clear();r.previousGeometry=null;if(r.pendingFocus){const node=nodes.find(node=>node.dataset.id===r.pendingFocus);if(node){node.focus({preventScroll:true});r.pendingFocus=null;}}
 },[presentation]);
 useLayoutEffect(()=>{const r=runtime.current;if(r.lastSelected!==selectedId){r.pendingReveal=selectedId;r.lastSelected=selectedId;}if(!r.pendingReveal||!presentation.plan||presentation.measuring)return;const frame=requestAnimationFrame(()=>{if(reveal(r.pendingReveal))r.pendingReveal=null;});return()=>cancelAnimationFrame(frame);},[selectedId,presentation.plan,presentation.measuring]);
 const keep=new Set(presentation.ids),rects=new Map(presentation.plan?.rectangles.map(rect=>[rect.id,rect])||[]),mounted=items.filter(child=>presentation.measuring||keep.has(child.props['data-id']));
 function moveFocus(event){if(event.key!=='Tab'||event.altKey||event.ctrlKey||event.metaKey)return;const node=event.target.closest('.content-card');if(!node)return;const index=items.findIndex(child=>child.props['data-id']===node.dataset.id),next=index+(event.shiftKey?-1:1);if(next<0||next>=items.length)return;event.preventDefault();reveal(items[next].props['data-id'],{focus:true});}
 function adjacent(direction){const indexes=presentation.coreIds.map(id=>items.findIndex(c=>c.props['data-id']===id)).filter(n=>n>=0),next=direction<0?Math.min(...indexes)-1:Math.max(...indexes)+1;if(next>=0&&next<items.length)reveal(items[next].props['data-id'],{focus:true});}
 return <div className="masonry packed weighted editorial" ref={host} data-spark-count={items.length} onKeyDownCapture={moveFocus}>
  {!!presentation.coreIds.length&&presentation.coreIds[0]!==items[0]?.props['data-id']&&<button className="garden-reader-navigation" onClick={()=>adjacent(-1)}>Show earlier Sparks</button>}
  {mounted.map(child=>{const id=child.props['data-id'],rect=rects.get(id),w=weights.get(id),index=items.findIndex(item=>item.props['data-id']===id);if(renderCard&&rect&&!presentation.measuring)return renderCard(child,rect,index);return cloneElement(child,{'data-tier':w?.tier||1,'data-score':w?.score||0,'aria-description':`Spark ${index+1} of ${items.length}`,style:{...child.props.style,...(!presentation.measuring&&rect?{left:rect.x,top:rect.y,width:rect.width,height:rect.height}:{}),'--excerpt-lines':(w?.tier||1)>=3?4:2}});})}
  {!!presentation.coreIds.length&&presentation.coreIds.at(-1)!==items.at(-1)?.props['data-id']&&<button className="garden-reader-navigation" onClick={()=>adjacent(1)}>Show later Sparks</button>}
 </div>;
});export default WindowedGarden;
