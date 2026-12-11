import {forwardRef,useCallback,useEffect,useImperativeHandle,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import GeometryWindow from './GeometryWindow.jsx';
import WindowedGarden from '../WindowedGarden.jsx';
import OrganicImage from './OrganicImage.jsx';
import {createGardenFocusController} from './focus-controller.js';
import {layoutTextContent,layoutImageHeader,attachedHeaderLayout} from './typography.js';
import {retainGardenImages,retainRefractedImage} from './image-treatment.js';
import {gardenPreferences} from './preferences.js';
import {focusBounds,titleScrollPosition} from './focus-layout.js';
import {allowAssociatedControlActivation} from './control-activation.js';
import './organic-garden.css';
let textContext;
function measure(text,size,family){if(!textContext)textContext=document.createElement('canvas').getContext('2d');textContext.font=`${size}px ${family}`;return textContext.measureText(text).width;}
const rectangles=new WeakMap();
function actualRegion(rect){if(rect.path)return rect;let r=rectangles.get(rect);if(!r){r={...rect,area:rect.width*rect.height,path:`M0 0H${rect.width}V${rect.height}H0Z`,points:[[0,0],[rect.width,0],[rect.width,rect.height],[0,rect.height]]};rectangles.set(rect,r);}return r;}
const owner=node=>node?.closest?.('[data-garden-owner]')?.dataset.gardenOwner||null;
const viewportFor=node=>node?.closest('.garden-content,.public-garden');
function safeBounds(shell,probe){
 const viewport=viewportFor(shell)?.getBoundingClientRect();if(!viewport)return null;
 const style=getComputedStyle(probe),insets={left:parseFloat(style.paddingLeft)||0,right:parseFloat(style.paddingRight)||0,top:parseFloat(style.paddingTop)||0,bottom:parseFloat(style.paddingBottom)||0},v=window.visualViewport;
 return focusBounds(viewport,{left:v?.offsetLeft||0,top:v?.offsetTop||0,width:v?.width||innerWidth,height:v?.height||innerHeight},insets);
}
function SparkSurface({spark,region,index,total,focused,keyboardModality,attached,suppressed,appearance,controller,register,scale,fontEpoch,selected,weight}){
 const ref=useRef(),[nativeFocus,setNativeFocus]=useState(false),[prepared,setPrepared]=useState(null),prepare=useCallback(value=>setPrepared(value),[]),preferredSource=spark.animated?spark.image:spark.thumbnail||spark.image,presentation=prepared?.region===region&&prepared.inputSource===preferredSource&&prepared.animated===!!spark.animated?prepared:null,text=useMemo(()=>spark.image?null:layoutTextContent(region,{title:spark.title,body:spark.body,measure,scale}),[region,spark.title,spark.body,spark.image,scale,fontEpoch]),header=useMemo(()=>spark.image?presentation?layoutImageHeader(region,{title:spark.title,measure,scale,presentation,appearance}):{kind:'pending'}:text.header?{kind:'integrated',x:text.interior.x,y:text.interior.y,width:text.interior.width,height:text.header.height,lines:text.header.lines,fontSize:text.header.fontSize,lineHeight:text.header.lineHeight}:{kind:'external',title:spark.title},[region,spark.title,spark.image,text,scale,fontEpoch,presentation,appearance]);
 useLayoutEffect(()=>register(spark.id,{node:ref.current,header,region,spark,presentation,image:!!spark.image}),[register,region,header,spark.id,spark.title,spark.source,spark.body]);
 const reveal=!attached&&!suppressed&&(!spark.image||appearance==='always-visible'||appearance==='on-focus'&&focused);
 return <button ref={ref} type="button" className={`content-card organic-spark ${spark.type}${focused?' is-focused':''}${selected?' selected':''}${presentation?.error?' is-image-error':''}`} data-id={spark.id} data-garden-owner={spark.id} data-keyboard-focus={nativeFocus&&keyboardModality||undefined} data-score={weight?.score||0} data-tier={weight?.tier||1} data-header-placement={header.kind} aria-label={spark.title||'Untitled Spark'} aria-description={`${presentation?.error?'Image unavailable. ':''}Spark ${index+1} of ${total}. Open for the complete content. Shift F10 opens Spark actions. Arrow and Page keys read a long expanded title.`} style={{left:region.x,top:region.y,width:region.width,height:region.height,clipPath:`path('${region.path}')`}}
  onPointerEnter={event=>controller.hover(spark.id,event.pointerType)} onPointerLeave={event=>{if(event.pointerType==='mouse')controller.leave(spark.id,owner(event.relatedTarget));}}
  onFocus={()=>{setNativeFocus(true);controller.focus(spark.id);}} onBlur={event=>{setNativeFocus(false);controller.blur(spark.id,owner(event.relatedTarget));}}
  onContextMenu={event=>{event.preventDefault();controller.context(spark.id);}}
  onClick={event=>{const e=event.nativeEvent;if(!controller.activate(spark.id,{detail:event.detail,pointerType:e.pointerType,firesTouchEvents:e.sourceCapabilities?.firesTouchEvents}))event.preventDefault();}}>
  {spark.image?<OrganicImage spark={spark} region={region} onPrepared={prepare}/>:<span className="organic-text-content" style={{left:text.interior.x,top:text.interior.y,width:text.interior.width,height:text.interior.height}}>
   {text.header&&<h2 style={{fontSize:text.header.fontSize,lineHeight:`${text.header.lineHeight}px`,marginBottom:spark.body?12*scale:0}}>{text.header.text}</h2>}
   {!!spark.body&&<p data-body-truncated={text.body.truncated} style={{fontSize:text.bodySize,lineHeight:`${text.bodyLine}px`}}>{text.body.text}</p>}
  </span>}
  {spark.image&&header.kind==='integrated'&&!header.scrollable&&<span className={`organic-image-heading${reveal?' is-revealed':''}`} data-edge={header.edge} aria-hidden="true" style={{left:header.x,top:header.y,width:header.width,minHeight:header.height,textAlign:header.align,'--organic-shade':header.shade??.58}}><h2 style={{fontSize:header.fontSize,lineHeight:`${header.lineHeight}px`}}>{header.lines.join('\n')}</h2></span>}
  <svg className="organic-focus-shape" aria-hidden="true" focusable="false" viewBox={`0 0 ${region.width} ${region.height}`}><path d={region.path} vectorEffect="non-scaling-stroke"/></svg>
 </button>;
}
function FocusCaption({entry,position,onOpen,controller,persistent=false,reducedMotion=false,embedded=false}){
 const activate=event=>{if(!embedded)return;const native=event.nativeEvent;controller.activate(entry.spark.id,{detail:event.detail,pointerType:native.pointerType,firesTouchEvents:native.sourceCapabilities?.firesTouchEvents});};
 return <section data-garden-owner={entry.spark.id} data-embedded-title={embedded||undefined} className={`garden-associated-overlay garden-focus-caption ${position.kind}${persistent?' persistent':''}`} data-reduced-motion={reducedMotion||undefined}
  onFocus={()=>controller.focus(entry.spark.id)} onBlur={event=>controller.blur(entry.spark.id,owner(event.relatedTarget))} aria-label={`Complete title: ${entry.spark.title}`}
  style={{left:position.x,top:position.y,width:position.width,height:position.height,padding:position.padding,'--organic-shade':position.shade}}
  onPointerEnter={event=>controller.hover(entry.spark.id,event.pointerType)} onPointerLeave={event=>{if(event.pointerType==='mouse')controller.leave(entry.spark.id,owner(event.relatedTarget));}}
  onClick={activate} onContextMenu={event=>{event.preventDefault();controller.context(entry.spark.id);}} onKeyDown={event=>{if(embedded&&event.key==='Enter'){event.preventDefault();onOpen(entry.spark.id);}}}>
  <div className="garden-caption-reading" tabIndex={position.scrollable?0:undefined}><h2 style={{fontSize:position.fontSize,lineHeight:`${position.lineHeight}px`}}>{entry.spark.title}</h2>{!persistent&&entry.spark.source&&<p style={{fontSize:position.contextSize,lineHeight:`${position.contextLine}px`}}>{entry.spark.source}</p>}</div>
  {position.hasAction!==false&&!persistent&&<button type="button" onClick={event=>onOpen(entry.spark.id,event)}>Open Spark</button>}
 </section>;
}
export default forwardRef(function OrganicGarden({sparks,weights,threads,dimension,compositionKey,planCache,initialScroll,selectedId,project,reducedMotion,transition,settings,onOpen,onManageVisibility},ref){
 const shell=useRef(),safeArea=useRef(),windowRef=useRef(),current=useRef(),registry=useRef(new Map()),controllerRef=useRef(),menuRef=useRef(),pointerOrigin=useRef(),[focus,setFocus]=useState({pointer:null,keyboard:null,touch:null,menu:null}),[revision,setRevision]=useState(0),[fontEpoch,setFontEpoch]=useState(0),[scale,setScale]=useState(()=>parseFloat(getComputedStyle(document.documentElement).fontSize)/16),[captions,setCaptions]=useState([]),[suppressed,setSuppressed]=useState([]),[menuPosition,setMenuPosition]=useState(null);
 const preferences=gardenPreferences(settings);current.current={onOpen,onManageVisibility,preferences,sparks,focus};
 if(!controllerRef.current)controllerRef.current=createGardenFocusController({onChange:setFocus,onOpen:id=>current.current.onOpen(id)});const controller=controllerRef.current;
 const allowControl=event=>{if(!event)return true;const native=event.nativeEvent,allowed=allowAssociatedControlActivation({detail:event.detail,pointerType:native.pointerType,firesTouchEvents:native.sourceCapabilities?.firesTouchEvents,modality:controller.state().modality},event.currentTarget,pointerOrigin.current);if(!allowed)event.preventDefault();return allowed;};
 const register=useCallback((id,entry)=>{registry.current.set(id,entry);if(current.current.focus.menu===id||current.current.focus.touch===id||current.current.focus.pointer===id||current.current.focus.keyboard===id||current.current.preferences.appearance==='always-visible')setRevision(n=>n+1);return()=>{if(registry.current.get(id)===entry)registry.current.delete(id);};},[]);
 useImperativeHandle(ref,()=>({collapse:()=>windowRef.current?.collapse(),reveal:(...args)=>windowRef.current?.reveal(...args),layout:()=>windowRef.current?.layout()}),[]);
 useEffect(()=>retainGardenImages(),[]);
 useEffect(()=>{const eventData=event=>{const card=event.target.closest?.('.organic-spark'),inGarden=card&&shell.current?.contains(card),caption=event.target.closest?.('.garden-focus-caption'),captionId=!event.target.closest?.('button,a,input,select,textarea')&&caption?.dataset.gardenOwner;return {id:inGarden?card.dataset.id:captionId&&registry.current.has(captionId)?captionId:null,associatedOwner:owner(event.target),pointerId:event.pointerId,pointerType:event.pointerType,x:event.clientX,y:event.clientY,button:event.button};};
  const down=event=>{pointerOrigin.current=event.target;const data=eventData(event);if(data.pointerType==='mouse'&&!data.id&&!data.associatedOwner)controller.dismiss();controller.pointerDown(data);},up=event=>controller.pointerUp(eventData(event)),move=event=>controller.pointerMove(eventData(event)),cancel=event=>controller.pointerCancel(eventData(event)),key=event=>{
   const id=owner(document.activeElement),menuId=controller.state().menu;
   if(controller.key(event.key,{id,shiftKey:event.shiftKey})&&(id||owner(event.target)))event.preventDefault();
   if(event.key==='Escape'){if(menuId||event.target.closest?.('.garden-associated-overlay')){registry.current.get(menuId||id)?.node.focus({preventScroll:true});controller.key('Escape',{id});}return;}
   if(id)controller.focus(id);
   if(!id||!event.target.closest?.('.organic-spark')||event.altKey||event.ctrlKey||event.metaKey)return;
   const caption=[...document.querySelectorAll('.garden-focus-caption')].find(node=>node.dataset.gardenOwner===id),reading=caption?.querySelector('.garden-caption-reading');if(!reading)return;
   const top=titleScrollPosition(event.key,{top:reading.scrollTop,height:reading.scrollHeight,viewport:reading.clientHeight,lineHeight:parseFloat(getComputedStyle(reading.querySelector('h2')).lineHeight)});
   if(top!==null){event.preventDefault();reading.scrollTop=top;}
  };
  document.addEventListener('pointerdown',down,true);document.addEventListener('pointerup',up,true);document.addEventListener('pointermove',move,{passive:true});document.addEventListener('pointercancel',cancel,true);document.addEventListener('keydown',key,true);
  let frame;const reposition=()=>{if(!controller.active()&&current.current.preferences.appearance!=='always-visible')return;if(frame!==undefined)return;frame=requestAnimationFrame(()=>{frame=undefined;setRevision(n=>n+1);});};
  const scroll=viewportFor(shell.current),changed=()=>{controller.scroll();reposition();},resized=()=>{setScale(parseFloat(getComputedStyle(document.documentElement).fontSize)/16);setRevision(n=>n+1);};scroll.addEventListener('scroll',changed,{passive:true});window.addEventListener('scroll',reposition,{passive:true});window.addEventListener('resize',resized);window.visualViewport?.addEventListener('resize',resized);window.visualViewport?.addEventListener('scroll',reposition);document.fonts?.addEventListener('loadingdone',resized);const fonts=()=>setFontEpoch(n=>n+1);document.fonts?.addEventListener('loadingdone',fonts);
  return()=>{controller.dispose();cancelAnimationFrame(frame);document.removeEventListener('pointerdown',down,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('pointermove',move);document.removeEventListener('pointercancel',cancel,true);document.removeEventListener('keydown',key,true);scroll.removeEventListener('scroll',changed);window.removeEventListener('scroll',reposition);window.removeEventListener('resize',resized);window.visualViewport?.removeEventListener('resize',resized);window.visualViewport?.removeEventListener('scroll',reposition);document.fonts?.removeEventListener('loadingdone',resized);document.fonts?.removeEventListener('loadingdone',fonts);};
 },[]);
 useLayoutEffect(()=>{
  const bounds=shell.current&&safeArea.current?safeBounds(shell.current,safeArea.current):null;if(!bounds)return;
  const embedded=[],clipped=[];let menu=null;
  if(focus.menu){const entry=registry.current.get(focus.menu);if(entry?.node.isConnected){const rect=entry.node.getBoundingClientRect(),width=Math.min(240*scale,bounds.width-24),height=Math.min((onManageVisibility?2:1)*Math.max(44,14*scale*1.4+20)+12,bounds.height-24);menu={x:Math.max(bounds.left+12,Math.min(rect.left,bounds.left+bounds.width-width-12)),y:Math.max(bounds.top+12,Math.min(rect.bottom+8,bounds.top+bounds.height-height-12)),width,height};}}
  for(const entry of registry.current.values()){
   if(!entry.node.isConnected)continue;const rect=entry.node.getBoundingClientRect(),visibleHeight=Math.min(rect.bottom,bounds.top+bounds.height)-Math.max(rect.top,bounds.top),visible=visibleHeight>=Math.min(rect.height,20*scale+8)&&rect.right>bounds.left&&rect.left<bounds.left+bounds.width;if(!visible){clipped.push(entry.spark.id);if(owner(document.activeElement)===entry.spark.id&&document.activeElement.closest('.garden-focus-caption'))entry.node.focus({preventScroll:true});continue;}
   const persistent=entry.image&&preferences.appearance==='always-visible',focused=[focus.pointer,focus.keyboard,focus.touch,focus.menu].includes(entry.spark.id),allowed=!entry.image||preferences.appearance!=='image-only',h=entry.header;if(!allowed||h.kind==='pending')continue;
   const box={x:rect.left+h.x,y:rect.top+h.y,width:h.width,height:h.height},inside=h.kind==='integrated'&&box.x>=bounds.left&&box.y>=bounds.top&&box.x+box.width<=bounds.left+bounds.width&&box.y+box.height<=bounds.top+bounds.height;
   if(inside&&(!entry.image||persistent||focused)){
    if(h.scrollable)embedded.push({entry,persistent:true,embedded:true,position:{...box,kind:'integrated',fontSize:h.fontSize,lineHeight:h.lineHeight,padding:h.padding,shade:h.shade,scrollable:true,hasAction:false}});
    continue;
   }
   if(!persistent&&!focused)continue;
   const position=attachedHeaderLayout({title:entry.spark.title,region:entry.region,anchor:rect,viewport:bounds,measure,scale,image:entry.image,presentation:entry.presentation});
   embedded.push({entry,persistent:true,embedded:true,position});
  }
  setCaptions(embedded);setSuppressed(clipped);setMenuPosition(menu);
 },[focus.pointer,focus.keyboard,focus.touch,focus.menu,revision,preferences.appearance,preferences.layout,sparks,scale,fontEpoch,onManageVisibility]);
 useLayoutEffect(()=>{if(focus.menu&&menuPosition)menuRef.current?.querySelector('button')?.focus({preventScroll:true});},[focus.menu,!!menuPosition]);
 const byId=useMemo(()=>new Map(sparks.map(s=>[s.id,s])),[sparks]),pinned=useMemo(()=>[...new Set([focus.pointer,focus.touch,focus.keyboard,focus.menu].filter(Boolean))],[focus.pointer,focus.touch,focus.keyboard,focus.menu]);
 const render=(spark,rect,index)=>{const region=actualRegion(rect);return <SparkSurface key={spark.id} spark={spark} region={region} index={index} total={sparks.length} focused={[focus.pointer,focus.keyboard,focus.touch,focus.menu].includes(spark.id)} keyboardModality={focus.modality==='keyboard'} attached={captions.some(c=>c.entry.spark.id===spark.id)} suppressed={suppressed.includes(spark.id)} appearance={preferences.appearance} controller={controller} register={register} scale={scale} fontEpoch={fontEpoch} selected={selectedId===spark.id} weight={weights.get(spark.id)}/>;};
 const originals=useMemo(()=>sparks.map(s=><button key={s.id} className={`content-card ${s.type}`} data-id={s.id} data-aspect={s.imageWidth&&s.imageHeight?s.imageWidth/s.imageHeight:1.45}>{s.image&&<img src={s.thumbnail||s.image} alt="" width={s.imageWidth} height={s.imageHeight}/>}<div className="card-copy"><h2>{s.title}</h2>{s.body&&<p>{s.body}</p>}</div></button>),[sparks]);
 const common={weights,transition,reducedMotion,project,initialScroll,selectedId,planCache,retainImage:retainRefractedImage,windowRevision:`${scale}:${fontEpoch}`};
 return <div ref={shell} className={`organic-garden-view${reducedMotion?' reduced-motion':''}`} data-garden-layout={preferences.layout} data-garden-appearance={preferences.appearance}>
  <span ref={safeArea} className="garden-safe-area-probe" aria-hidden="true"/>
  {preferences.layout==='traditional'?<WindowedGarden ref={windowRef} {...common} pinnedIds={pinned} renderCard={(child,rect,index)=>render(byId.get(child.props['data-id']),rect,index)}>{originals}</WindowedGarden>:<GeometryWindow ref={windowRef} {...common} sparks={sparks} threads={threads} dimension={dimension} compositionKey={compositionKey} pinnedIds={pinned} renderCard={render}/>}
  {createPortal(<>{captions.map(c=><FocusCaption key={c.entry.spark.id} {...c} reducedMotion={reducedMotion} controller={controller} onOpen={(id,event)=>{if(allowControl(event))controller.activate(id,{detail:0});}}/>)}
   {focus.menu&&menuPosition&&<div ref={menuRef} role="menu" aria-label="Spark actions" className="garden-associated-overlay garden-spark-menu" data-garden-owner={focus.menu} style={{left:menuPosition.x,top:menuPosition.y,width:menuPosition.width,maxHeight:menuPosition.height}} onKeyDown={event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const buttons=[...event.currentTarget.querySelectorAll('button')],index=buttons.indexOf(document.activeElement);buttons[(index+(event.key==='ArrowDown'?1:buttons.length-1))%buttons.length].focus();}}}>
    <button role="menuitem" onClick={event=>{if(allowControl(event))controller.activate(focus.menu,{detail:0});}}>Open Spark</button>{onManageVisibility&&<button role="menuitem" onClick={event=>{if(!allowControl(event))return;const spark=byId.get(focus.menu);controller.dismiss();if(spark)onManageVisibility(spark);}}>Manage visibility</button>}
   </div>}</>,document.body)}
 </div>;
});
