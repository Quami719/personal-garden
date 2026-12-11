import {Children,forwardRef,useImperativeHandle,useLayoutEffect,useRef} from 'react';
import {composeEditorial,editorialColumns,measureEditorial,fitEditorialExcerpts} from './editorial-layout.js';
import './editorial.css';
const ghosts=new Set();
export function clearGardenTransitions(){for(const root of ghosts){for(const animation of root.getAnimations({subtree:true}))animation.cancel();root.remove();}ghosts.clear();}
export function collapseGarden(el,p){
 if(p.reducedMotion||!el)return;clearGardenTransitions();const root=document.createElement('div');root.className=(el.closest('.organic-garden-view')?'organic-garden-view ':'')+el.className+' garden-transitions';root.setAttribute('aria-hidden','true');root.inert=true;Object.assign(root.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',zIndex:'6',pointerEvents:'none',margin:'0'});document.body.append(root);ghosts.add(root);const animations=[],releaseImages=[];
 for(const node of el.querySelectorAll('.content-card')){const rect=node.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight||rect.right<0||rect.left>innerWidth)continue;const point=p.project(node.dataset.id);if(!point)continue;const clone=node.cloneNode(true);clone.disabled=true;Object.assign(clone.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',margin:'0',transformOrigin:'center',pointerEvents:'none'});root.append(clone);for(const image of clone.querySelectorAll('img')){const release=p.retainImage?.(image.src);if(release)releaseImages.push(release);}for(const content of clone.children)if(!content.classList.contains('organic-focus-shape'))animations.push(content.animate([{opacity:1},{opacity:0}],{duration:220,fill:'forwards'}));const diameter=Math.max(.1,(point.radius||2)*2),target=`translate(${point.x-rect.left-rect.width/2}px,${point.y-rect.top-rect.height/2}px) scale(${diameter/rect.width},${diameter/rect.height})`;animations.push(clone.animate([{transform:'none',opacity:1},{transform:target,borderRadius:'50%',backgroundColor:getComputedStyle(document.documentElement).getPropertyValue('--text'),opacity:0}],{duration:480,easing:'cubic-bezier(.22,.7,.2,1)',fill:'forwards'}));}
 Promise.allSettled(animations.map(a=>a.finished)).then(()=>{root.remove();ghosts.delete(root);for(const release of releaseImages)release();});
}
const Garden=forwardRef(function Garden({children,weights,transition,reducedMotion,project,initialScroll=0,layoutKey=''},ref){
 const host=useRef(),latest=useRef(),oldLayout=useRef(new Map()),oldKey=useRef(),lastWidth=useRef(0),lastWeights=useRef(),animated=useRef(new WeakSet());latest.current={weights,transition,reducedMotion,project,initialScroll};
 const signature=layoutKey+'|'+Children.toArray(children).map(child=>child.key).join(',');
 useImperativeHandle(ref,()=>({collapse(){
  if(latest.current.reducedMotion||!host.current)return;clearGardenTransitions();const root=document.createElement('div');root.className=host.current.className+" garden-transitions";root.setAttribute('aria-hidden','true');root.inert=true;Object.assign(root.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',zIndex:'6',pointerEvents:'none',margin:'0'});document.body.append(root);ghosts.add(root);const animations=[];
  for(const node of host.current.children){const rect=node.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight||rect.right<0||rect.left>innerWidth)continue;const point=latest.current.project(node.dataset.id);if(!point)continue;const clone=node.cloneNode(true);clone.disabled=true;Object.assign(clone.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',margin:'0',transformOrigin:'center',pointerEvents:'none'});root.append(clone);for(const content of clone.children)if(!content.classList.contains('organic-focus-shape'))animations.push(content.animate([{opacity:1},{opacity:0}],{duration:220,fill:'forwards'}));const diameter=Math.max(.1,(point.radius||2)*2),target=`translate(${point.x-rect.left-rect.width/2}px,${point.y-rect.top-rect.height/2}px) scale(${diameter/rect.width},${diameter/rect.height})`;animations.push(clone.animate([{transform:'none',opacity:1},{transform:target,borderRadius:'50%',backgroundColor:getComputedStyle(document.documentElement).getPropertyValue('--text'),opacity:0}],{duration:480,easing:'cubic-bezier(.22,.7,.2,1)',fill:'forwards'}));}
  Promise.allSettled(animations.map(animation=>animation.finished)).then(()=>{root.remove();ghosts.delete(root);});
 }}),[]);
 useLayoutEffect(()=>{
  clearGardenTransitions();const el=host.current;let frame;
  const layout=()=>{
   const p=latest.current,width=el.clientWidth;if(!width)return;const gap=width<520?14:20,nodes=[...el.children],previous=new Map(nodes.map(node=>[node.dataset.id,node.getBoundingClientRect()])),key=signature;
   if(key===oldKey.current&&p.weights===lastWeights.current&&Math.abs(width-lastWidth.current)<.5)return;
   const pendingAnimations=nodes.flatMap(node=>node.getAnimations({subtree:true}));for(const animation of pendingAnimations)animation.cancel();
   for(const node of nodes){node.dataset.tier=p.weights.get(node.dataset.id)?.tier||1;node.dataset.score=p.weights.get(node.dataset.id)?.score||0;}
   const columns=editorialColumns(width),unit=(width-gap*(columns-1))/columns,cards=measureEditorial(nodes,columns,unit,gap),plan=composeEditorial(cards,{width,columns,gap}),rectangles=plan.rectangles,height=plan.height;
   el.style.height=Math.max(0,height)+'px';nodes.forEach((node,index)=>{const rect=rectangles[index];Object.assign(node.style,{left:rect.x+'px',top:rect.y+'px',width:rect.width+'px',height:rect.height+'px'});});fitEditorialExcerpts(nodes);
   if(oldKey.current===undefined){const scroll=el.closest(".garden-content");if(scroll)scroll.scrollTop=p.initialScroll;}
   const finalRects=nodes.map(node=>node.getBoundingClientRect());
   // Resolve every destination style and spatial origin before starting any
   // animations. Interleaving these reads with animate() flushes style per card.
   const viewport=el.closest(".garden-content")?.getBoundingClientRect()||{left:0,top:0,right:innerWidth,bottom:innerHeight};
   const inView=rect=>rect&&rect.bottom>=viewport.top&&rect.top<=viewport.bottom&&rect.right>=viewport.left&&rect.left<=viewport.right;
   const visible=nodes.map((node,index)=>inView(finalRects[index])||(oldLayout.current.has(node.dataset.id)&&inView(previous.get(node.dataset.id))));
   const ink=getComputedStyle(document.documentElement).getPropertyValue('--text');
   const origins=nodes.map((node,index)=>visible[index]&&!p.reducedMotion&&!animated.current.has(node)&&p.transition?p.project(node.dataset.id):null);
   const surfaces=nodes.map((node,index)=>{if(!origins[index])return null;const style=getComputedStyle(node);return {borderRadius:style.borderRadius,backgroundColor:style.backgroundColor};});
   nodes.forEach((node,index)=>{
    const rect=finalRects[index];if(p.reducedMotion||!visible[index]){animated.current.add(node);return;}
    if(!animated.current.has(node)&&p.transition){animated.current.add(node);const point=origins[index];if(point){const diameter=Math.max(.1,(point.radius||2)*2),start=`translate(${point.x-rect.left-rect.width/2}px,${point.y-rect.top-rect.height/2}px) scale(${diameter/rect.width},${diameter/rect.height})`;node.animate([{transform:start,borderRadius:'50%',backgroundColor:ink,opacity:point.opacity??.8},{transform:'none',borderRadius:surfaces[index].borderRadius,backgroundColor:surfaces[index].backgroundColor,opacity:1}],{duration:520,easing:'cubic-bezier(.22,.7,.2,1)'});for(const content of node.children)if(!content.classList.contains('organic-focus-shape'))content.animate([{opacity:0},{opacity:0,offset:.3},{opacity:1}],{duration:520});}return;}
    const before=previous.get(node.dataset.id);if(oldLayout.current.has(node.dataset.id)&&before&&rect.width&&rect.height&&(Math.abs(before.x-rect.x)+Math.abs(before.y-rect.y)+Math.abs(before.width-rect.width)+Math.abs(before.height-rect.height)>.5)){node.animate([{transform:`translate(${before.x-rect.x+(before.width-rect.width)/2}px,${before.y-rect.y+(before.height-rect.height)/2}px) scale(${before.width/rect.width},${before.height/rect.height})`},{transform:'none'}],{duration:360,easing:'cubic-bezier(.22,.7,.2,1)'});}
   });
   oldLayout.current=new Map(nodes.map((node,n)=>[node.dataset.id,finalRects[n]]));oldKey.current=key;lastWidth.current=width;lastWeights.current=p.weights;
  };
  layout();const observer=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(layout);});observer.observe(el);return()=>{cancelAnimationFrame(frame);observer.disconnect();};
 },[signature,weights]);
 return <div className="masonry packed weighted editorial" ref={host}>{children}</div>;
});export default Garden;
