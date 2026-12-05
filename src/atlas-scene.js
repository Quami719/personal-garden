import {currentStellarActivity,activityPhaseId} from './stellar-events.js';
import {STELLAR,intrinsicLuminosity,stellarAppearance,activityEmphasis,distantStellarTreatment,activityBudget,distanceAppearance,activityDecay} from './stellar-activity.js';
import {createStellarScheduler,activityDistance,ambientScintillation,projectedDensity} from './stellar-scheduler.js';
import * as THREE from 'three';
import {novaAlpha} from './stellar-nova.js';
import {prominence,prominenceIndex,displayThreads} from './engine.js';
import {spatialLabel,spatialLabelVisibility} from './spatial-labels.js';
// Original checked-in node treatment (d10b765): retain the world radii,
// as the intrinsic base; camera-aware rendering bounds apparent sizes.
export function nodeAppearance(weight,dark,chosen,bright){
 return {radius:(dark?.75:.85*weight)*(chosen?1.8:1),opacity:bright?(dark?.62+weight*.13:1):.12,glowVisible:dark&&bright&&weight>1.3,glowScale:weight*(chosen?11:6),glowOpacity:chosen?.9:.34};
}
export function createAtlasScene(scene,host,count=0){
 const glow=document.createElement('canvas');glow.width=glow.height=64;const ctx=glow.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);gradient.addColorStop(0,'rgba(255,255,255,.85)');gradient.addColorStop(STELLAR.haloInnerFalloff,`rgba(255,255,255,${STELLAR.haloShoulderAlpha})`);gradient.addColorStop(STELLAR.haloOuterFalloff,`rgba(255,255,255,${STELLAR.haloOuterAlpha})`);gradient.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 const ink=document.createElement('canvas');ink.width=ink.height=64;const inkContext=ink.getContext('2d'),outline=inkContext.createRadialGradient(32,32,0,32,32,32);outline.addColorStop(0,'rgba(0,0,0,0)');outline.addColorStop(.5,'rgba(0,0,0,0)');outline.addColorStop(.7,'rgba(0,0,0,.52)');outline.addColorStop(.84,'rgba(0,0,0,.16)');outline.addColorStop(1,'rgba(0,0,0,0)');inkContext.fillStyle=outline;inkContext.fillRect(0,0,64,64);
 const nova=document.createElement('canvas');nova.width=nova.height=128;const novaContext=nova.getContext('2d'),novaPixels=novaContext.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){const offset=(y*128+x)*4;novaPixels.data.set([255,255,255,Math.round(255*novaAlpha((x-63.5)/63.5,(y-63.5)/63.5))],offset);}novaContext.putImageData(novaPixels,0,0);
 const cache={scene,host,nova:new THREE.CanvasTexture(nova),novaSprites:[],ink:new THREE.CanvasTexture(ink),renderedSparks:new Map(),constellations:new Map(),labels:[],objects:[],sphere:new THREE.SphereGeometry(1,12,8),hitSphere:new THREE.SphereGeometry(3.4,8,6),hitMaterial:new THREE.MeshBasicMaterial({visible:false}),glow:new THREE.CanvasTexture(glow),view:new THREE.Vector3(),projected:new THREE.Vector3(),capacity:Math.max(256,count*16),props:{}};
 cache.line=new THREE.LineSegments(lineGeometry(cache.capacity),new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));cache.line.frustumCulled=false;scene.add(cache.line);scene.fog=new THREE.Fog(0x0b0c0e,120,480);return cache;
}
function lineGeometry(capacity){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage));geometry.setDrawRange(0,0);return geometry;}
function label(cache,id,constellation){const element=document.createElement(constellation?'button':'span');element.className=constellation?"constellation-label":'spark-label';element.dataset[constellation?'constellationId':'sparkId']=id;element.style.opacity='0';element.style.visibility='hidden';if(constellation)element.type='button';cache.host.append(element);return {id,element,isConstellation:constellation,position:new THREE.Vector3(),opacity:0,weight:1,bright:true};}
export function updateAtlasScene(cache,props,hover,centeredId){
 cache.props=props;cache.hover=hover;cache.centeredId=centeredId;
 const {sparks,threads,constellations,selected,focusedIds,theme}=props,dark=theme==='dark',color=dark?0xf2f3f5:0x17191b,focus=new Set(focusedIds||[]),hasFocus=focusedIds!=null,related=new Set([selected]);
 if(selected)for(const thread of threads.filter(thread=>thread.source===selected||thread.target===selected).slice(0,10)){related.add(thread.source);related.add(thread.target);}
 const strengths=new Map();for(const thread of threads){strengths.set(thread.source,Math.max(strengths.get(thread.source)||0,thread.strength));strengths.set(thread.target,Math.max(strengths.get(thread.target)||0,thread.strength));}
 const emphasize=id=>selected?related.has(id):hasFocus?focus.has(id):true,byId=new Map(sparks.map(spark=>[spark.id,spark])),degrees=prominenceIndex(threads);
 for(const [id,node] of cache.renderedSparks)if(!byId.has(id)){cache.scene.remove(node.sphere,node.hit,node.sprite);node.sphere.material.dispose();node.sprite.material.dispose();node.label.element.remove();cache.renderedSparks.delete(id);}
 for(const spark of sparks){
  let node=cache.renderedSparks.get(spark.id);
  if(!node){node={sphere:new THREE.Mesh(cache.sphere,new THREE.MeshBasicMaterial({transparent:true})),hit:new THREE.Mesh(cache.hitSphere,cache.hitMaterial),sprite:new THREE.Sprite(new THREE.SpriteMaterial({map:cache.glow,transparent:true,depthWrite:false})),label:label(cache,spark.id,false)};cache.scene.add(node.sphere,node.hit,node.sprite);cache.renderedSparks.set(spark.id,node);}
  const weight=prominence(spark,threads,degrees),chosen=spark.id===selected||spark.id===centeredId,bright=emphasize(spark.id),appearance=nodeAppearance(weight,dark,chosen,bright);
  node.stellar={appearance,chosen,bright,dark,intrinsic:intrinsicLuminosity({relationshipStrength:strengths.get(spark.id)||0,engagement:Array.isArray(spark.visits)?spark.visits.length:0})};
  node.sphere.position.set(...spark.position);node.sphere.scale.setScalar(appearance.radius);node.sphere.material.color.setHex(color);node.sphere.material.opacity=appearance.opacity;node.sphere.userData.spark=spark;
  node.hit.position.copy(node.sphere.position);node.hit.userData.spark=spark;
  node.sprite.position.copy(node.sphere.position);node.sprite.visible=appearance.glowVisible;node.sprite.scale.setScalar(appearance.glowScale);node.sprite.material.opacity=appearance.glowOpacity;
  node.label.position.copy(node.sphere.position);node.label.position.y+=5;if(node.label.element.textContent!==spark.title){node.label.element.textContent=spark.title;const context=cache.glow.image.getContext('2d');context.font='12px Arial';node.label.textWidth=Math.min(210,context.measureText(spark.title).width);}
  node.label.weight=weight;node.label.bright=bright;
 }
 const constellationIds=new Set(constellations.map(constellation=>constellation.id));for(const [id,entry] of cache.constellations)if(!constellationIds.has(id)){entry.element.remove();cache.constellations.delete(id);}
 for(const constellation of constellations){let entry=cache.constellations.get(constellation.id);if(!entry){entry=label(cache,constellation.id,true);entry.element.onclick=()=>cache.props.onConstellation(entry.constellation);cache.constellations.set(constellation.id,entry);}entry.constellation=constellation;entry.position.set(...constellation.position);entry.position.y-=30;if(entry.element.textContent!==constellation.label){entry.element.textContent=constellation.label;const context=cache.glow.image.getContext('2d');context.font='13px Arial';entry.textWidth=context.measureText(constellation.label).width+constellation.label.length*.325;}entry.element.setAttribute('aria-label',`Explore Constellation: ${constellation.label}`);entry.bright=(!selected||constellation.ids.includes(selected))&&(!hasFocus||constellation.ids.some(id=>focus.has(id)));}
 cache.labels=[...cache.renderedSparks.values()].map(node=>node.label).concat([...cache.constellations.values()]);cache.objects=[...cache.renderedSparks.values()].flatMap(node=>[node.sphere,node.hit]);
 const visibleEdges=displayThreads(sparks,threads,constellations,selected),shown=new Set(visibleEdges.map(thread=>thread.key)),events=new Map();
 for(const spark of sparks){const event=spark.stellarActivity;if(event?.type==='rediscovery'&&!event.suppressed&&(!events.has(event.threadKey)||events.get(event.threadKey).at<event.at))events.set(event.threadKey,event);}
 cache.threadEvents=events;
 for(const thread of threads)if(events.has(thread.key)&&!shown.has(thread.key)){visibleEdges.push(thread);shown.add(thread.key);}
 const vertices=visibleEdges.length*2;
 if(vertices>cache.capacity){while(vertices>cache.capacity)cache.capacity*=2;const previous=cache.line.geometry;cache.line.geometry=lineGeometry(cache.capacity);previous.dispose();}
 const geometry=cache.line.geometry,positions=geometry.attributes.position.array,colors=geometry.attributes.color.array,shadeColor=new THREE.Color();let offset=0;cache.lineRecords=[];cache.emphasizedThreads=new Set();
 for(const thread of visibleEdges){const a=byId.get(thread.source),b=byId.get(thread.target);if(!a||!b)continue;cache.lineRecords.push({thread,index:offset/6});const linked=selected&&(thread.source===selected||thread.target===selected);let alpha=.035+thread.strength*.16;if(selected)alpha=linked?.22+thread.strength*.3:.015;else if(hasFocus&&!focus.has(a.id)&&!focus.has(b.id))alpha=.015;const shade=dark?alpha:1-alpha;shadeColor.setRGB(shade,shade,shade,THREE.SRGBColorSpace);for(const spark of [a,b]){positions.set(spark.position,offset);colors.set([shadeColor.r,shadeColor.g,shadeColor.b],offset);offset+=3;}}
 cache.lineBaseColors=colors.slice(0,offset);cache.lineFullUpdatePending=true;geometry.attributes.color.clearUpdateRanges();
 geometry.setDrawRange(0,offset/3);geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;cache.line.material.opacity=dark?.65:.7;cache.scene.fog.color.setHex(dark?0x0b0c0e:0xf9f9f7);
}
export function updateSpatialLabels(cache,camera,height,dt=1/60){
 camera.updateMatrixWorld();const smoothing=cache.props.reducedMotion?1:1-Math.exp(-12*Math.min(.1,dt)),width=cache.host.clientWidth,projectedLabels=[];
 for(const entry of cache.labels){const view=cache.view.copy(entry.position).applyMatrix4(camera.matrixWorldInverse),depth=-view.z,projected=cache.projected.copy(entry.position).project(camera),emphasis=!entry.isConstellation&&(entry.id===cache.props.selected||entry.id===cache.centeredId||entry.id===cache.hover),state=spatialLabel({depth,distance:view.length(),x:projected.x,y:projected.y,height,fov:camera.fov,constellation:entry.isConstellation,emphasis,weight:entry.weight,bright:entry.bright}),x=(projected.x+1)*width/2,y=(1-projected.y)*height/2,fontSize=(entry.isConstellation?13:12)*state.scale,textWidth=(entry.textWidth||100)*state.scale+(entry.isConstellation?28:0),textHeight=fontSize*1.2+(entry.isConstellation?20:0);
  entry.frame={depth,state,x,y,fontSize};projectedLabels.push({id:(entry.isConstellation?'constellation:':'spark:')+entry.id,x:x-textWidth/2,y:y-textHeight/2,width:textWidth,height:textHeight,opacity:state.opacity,priority:emphasis?100000:entry.isConstellation?10000:entry.weight*100});
 }
 const visibility=spatialLabelVisibility(projectedLabels,width,height);let settling=false;
 for(const entry of cache.labels){const {depth,state,x,y,fontSize}=entry.frame,target=visibility.get((entry.isConstellation?'constellation:':'spark:')+entry.id)||0;entry.opacity+=(target-entry.opacity)*smoothing;if(Math.abs(target-entry.opacity)<.0005)entry.opacity=target;else settling=true;const element=entry.element,visible=depth>0&&entry.opacity>.002;element.style.visibility=visible?'visible':'hidden';element.style.opacity=String(entry.opacity);element.style.pointerEvents=entry.isConstellation&&visible&&entry.opacity>.08?'auto':'none';
  if(visible){element.style.fontSize=fontSize+'px';element.style.maxWidth=entry.isConstellation?'none':210*state.scale+'px';element.style.lineHeight='1.2';element.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px)`;}
 }
 return settling;
}
export function disposeAtlasScene(cache){for(const node of cache.renderedSparks.values()){cache.scene.remove(node.sphere,node.hit,node.sprite);node.sphere.material.dispose();node.sprite.material.dispose();node.label.element.remove();}for(const entry of cache.constellations.values())entry.element.remove();cache.scene.remove(cache.line);cache.line.geometry.dispose();cache.line.material.dispose();cache.sphere.dispose();cache.hitSphere.dispose();cache.hitMaterial.dispose();cache.glow.dispose();cache.ink.dispose();for(const sprite of cache.novaSprites){cache.scene.remove(sprite);sprite.material.dispose();}cache.nova.dispose();cache.novaSprites.length=0;cache.renderedSparks.clear();cache.constellations.clear();}

// One viewport scheduler. Projection and neighborhood work are reused while the
// camera is stationary. Ambient-only drawing wakes at 20 Hz, not a polling RAF.
export function updateStellarAppearance(cache,camera,height,sceneScale=1,now=Date.now()){
 camera.updateMatrixWorld();const config=cache.props.stellarConfig||STELLAR,width=cache.host.clientWidth,reducedMotion=!!cache.props.reducedMotion;
 if(cache.schedulerConfig!==config){cache.activityScheduler=createStellarScheduler(config);cache.schedulerConfig=config;}
 const signature=[...camera.matrixWorld.elements,...camera.projectionMatrix.elements,width,height,sceneScale].join(',');
 let projection=cache.stellarProjection;
 if(!projection||projection.signature!==signature||projection.props!==cache.props){
  const frames=[],all=[],cells=new Map();
  for(const node of cache.renderedSparks.values()){
   const view=cache.view.copy(node.sphere.position).applyMatrix4(camera.matrixWorldInverse),depth=-view.z,distance=view.length(),point=cache.projected.copy(node.sphere.position).project(camera),visible=depth>0&&point.z>=-1&&point.z<=1&&Math.abs(point.x)<1&&Math.abs(point.y)<1;
   const x=(point.x+1)*width/2,y=(1-point.y)*height/2,cell=`${Math.floor(x/STELLAR.densityCellPx)}:${Math.floor(y/STELLAR.densityCellPx)}`;
   if(visible){cells.set(cell,(cells.get(cell)||0)+1);all.push({id:node.label.id,x,y,visible});}
   frames.push({node,depth,distance,cell,visible,x,y});
  }
  projection={signature,props:cache.props,frames,cells,density:projectedDensity(all,config.localHaloSeparationPx,config.densityMaximum)};cache.stellarProjection=projection;
 }
 const {frames,cells,density}=projection,candidates=[];
 for(const {node,distance,visible,x,y} of frames){
  const event=currentStellarActivity(node.sphere.userData.spark,now);
  if(event)candidates.push({id:node.label.id,eventId:activityPhaseId(node.sphere.userData.spark,event),at:event.at,initial:event.initial,type:event.type,distance,sceneScale,x,y,visible:visible&&node.stellar.bright,selected:node.stellar.chosen});
 }
 const scheduled=cache.activityScheduler.update(candidates,now,{reducedMotion,density,reservedHalos:frames.filter(f=>f.visible&&f.node.stellar.chosen).map(f=>({x:f.x,y:f.y}))});
 cache.stellarDiagnostic=scheduled;
 let nextAt=scheduled.nextAt,animating=scheduled.animating,novaCount=0,ambientVisible=false;
 for(const {node,depth,distance,cell,visible} of frames){
  const {appearance,chosen,bright,dark,intrinsic}=node.stellar,signal=scheduled.signals.get(node.label.id),distanceState=activityDistance(distance,sceneScale,config),localDensity=density.get(node.label.id)||1;
  const pulse=signal?(reducedMotion?(signal.staticHalo?signal.strength*config.reducedMotionEmphasis:0):signal.pulse):0;
  const emphasis=signal?(reducedMotion?signal.strength*config.reducedMotionEmphasis:activityEmphasis(signal,false,config)):0;
  const activity=chosen?0:emphasis*(signal?.intensity||0)*(signal?.densityScale||0);
  const state=stellarAppearance({distance,depth,height,fov:camera.fov,worldRadius:appearance.radius,sceneScale,intrinsic,dark,selected:chosen,bright,density:cells.get(cell)||1,ambient:appearance.glowVisible,ambientWorldRadius:appearance.glowScale/2,activity,activityHalo:chosen?0:emphasis*(signal?.densityScale||0),activityHaloScale:distanceState.halo*(!signal?.animating&&!signal?.staticHalo?0:1)},config);
  const ambient=visible&&bright?ambientScintillation(node.label.id,now,{dark,reducedMotion,selected:chosen,meaningful:signal?.strength||0,distance,sceneScale,density:localDensity},config):0;
  if(visible&&bright&&dark&&!chosen&&!reducedMotion&&config.ambientEnabled&&config.ambientVariation>0&&distanceState.ambient>0&&(signal?.strength||0)<.95)ambientVisible=true;
  node.sphere.scale.setScalar(state.coreWorldRadius);node.sphere.material.opacity=Math.max(0,Math.min(1,state.coreOpacity*(1+ambient)));
  node.sprite.material.map=dark?cache.glow:cache.ink;node.sprite.material.color.setHex(dark&&chosen?0xfff4df:0xffffff);
  node.sprite.visible=visible&&state.haloOpacity>.001;node.sprite.scale.setScalar(state.haloWorldDiameter);node.sprite.material.opacity=state.haloOpacity;
  if(visible&&bright&&!chosen&&pulse>0){
   const distant=distantStellarTreatment(distance,sceneScale,config),visibility=distanceAppearance({distance,depth,height,fov:camera.fov,worldRadius:appearance.radius,sceneScale},config).visibility;
   const novaOpacity=Math.min(1,config.novaOpacity*config.novaBrightness*pulse*distant.nova*Math.sqrt(visibility)*(signal?.intensity||0)*(signal?.densityScale||0));
   if(novaOpacity>.001){
    let sprite=cache.novaSprites[novaCount];if(!sprite){sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:cache.nova,transparent:true,depthWrite:false}));cache.novaSprites.push(sprite);cache.scene.add(sprite);}
    const pixelsPerWorld=height/(2*Math.tan(camera.fov*Math.PI/360)*depth),radius=config.novaRadiusPx*(.65+.35*Math.sqrt(visibility));
    sprite.position.copy(node.sphere.position);sprite.scale.setScalar(2*radius/pixelsPerWorld);sprite.material.color.setHex(dark?0xf2f3f5:0x17191b);sprite.material.opacity=novaOpacity;sprite.visible=true;sprite.userData.sparkId=node.label.id;novaCount++;
   }
  }
 }
 for(let index=novaCount;index<cache.novaSprites.length;index++)cache.novaSprites[index].visible=false;
 const threadActivity=updateThreadIllumination(cache,camera,height,sceneScale,now,cells);animating=animating||threadActivity.animating;
 if(threadActivity.nextAt!==null)nextAt=nextAt===null?threadActivity.nextAt:Math.min(nextAt,threadActivity.nextAt);
 if(ambientVisible)nextAt=Math.min(nextAt??Infinity,now+config.ambientFrameMs);
 return {animating,nextAt};
}
function updateThreadIllumination(cache,camera,height,sceneScale,now,cells){
 const attribute=cache.line.geometry.attributes.color,colors=attribute.array,previous=cache.emphasizedThreads||new Set(),fullUpdate=!!cache.lineFullUpdatePending;cache.lineFullUpdatePending=false;if(!cache.threadEvents?.size&&!previous.size){if(fullUpdate)attribute.clearUpdateRanges();return {animating:false,nextAt:null};}const width=cache.host.clientWidth,candidates=[],effects=new Map();
 attribute.clearUpdateRanges();
 for(const index of previous){colors.set(cache.lineBaseColors.subarray(index*6,index*6+6),index*6);attribute.addUpdateRange(index*6,6);}
 let animating=false,nextAt=null;
 const center=new THREE.Vector3(),view=new THREE.Vector3(),projected=new THREE.Vector3(),shade=new THREE.Color();
 for(const {thread,index} of cache.lineRecords||[]){
  const event=cache.threadEvents?.get(thread.key),strength=event?activityDecay(event.at,now,event.initial):0;if(strength<STELLAR.negligible)continue;
  const a=cache.renderedSparks.get(thread.source),b=cache.renderedSparks.get(thread.target);if(!a||!b||!a.stellar.bright||!b.stellar.bright)continue;
  center.copy(a.sphere.position).add(b.sphere.position).multiplyScalar(.5);view.copy(center).applyMatrix4(camera.matrixWorldInverse);projected.copy(center).project(camera);if(view.z>=0||Math.abs(projected.x)>1.1||Math.abs(projected.y)>1.1)continue;
  let visibility=1;for(const node of [a,b]){view.copy(node.sphere.position).applyMatrix4(camera.matrixWorldInverse);visibility*=distanceAppearance({distance:view.length(),depth:-view.z,height,fov:camera.fov,sceneScale}).visibility;}visibility=Math.sqrt(visibility);if(visibility<.001)continue;
  const x=(projected.x+1)*width/2,y=(1-projected.y)*height/2,cell=`${Math.floor(x/STELLAR.densityCellPx)}:${Math.floor(y/STELLAR.densityCellPx)}`,density=1/Math.sqrt(Math.max(1,cells.get(cell)||1));
  const selected=thread.source===cache.props.selected||thread.target===cache.props.selected,focus=cache.props.selected&&!selected?.5:1,t=Math.max(0,Math.min(1,(now-event.at)/STELLAR.threadOnsetMs)),onset=cache.props.reducedMotion?1:t*t*(3-2*t);
  candidates.push({id:thread.key,x,y,visible:true,strength:strength*visibility,selected});effects.set(thread.key,{index,amount:STELLAR.maximumThreadEmphasis*strength*visibility*density*focus*onset,onsetActive:!cache.props.reducedMotion&&t<1});
 }
 const budget=activityBudget(candidates,{...STELLAR,maximumActive:STELLAR.maximumActiveThreads}),active=new Set();
 for(const [key,scale] of budget){if(!scale)continue;const {index,amount,onsetActive}=effects.get(key);animating=animating||onsetActive;nextAt=now+STELLAR.activityRefreshMs;if(amount===0)continue;active.add(index);
  for(let vertex=0;vertex<2;vertex++){const offset=index*6+vertex*3;shade.fromArray(cache.lineBaseColors,offset).convertLinearToSRGB();const delta=amount*scale*(cache.props.theme==='dark'?1:-1);shade.r=Math.max(0,Math.min(1,shade.r+delta));shade.g=Math.max(0,Math.min(1,shade.g+delta));shade.b=Math.max(0,Math.min(1,shade.b+delta));shade.convertSRGBToLinear().toArray(colors,offset);}attribute.addUpdateRange(index*6,6);
 }
 // A scene reconciliation changes every base color. Sparse effect ranges must
 // never narrow that pending full upload before the renderer consumes it.
 if(fullUpdate)attribute.clearUpdateRanges();
 if(previous.size||active.size)attribute.needsUpdate=true;cache.emphasizedThreads=active;return {animating,nextAt};
}
