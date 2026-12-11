import {currentStellarActivity,activityPhaseId} from './stellar-events.js';
import {STELLAR,intrinsicLuminosity,stellarAppearance,activityEmphasis,distantStellarTreatment,activityBudget,distanceAppearance,activityDecay} from './stellar-activity.js';
import {createStellarScheduler,activityDistance,ambientScintillation,projectedDensity,stellarSeed} from './stellar-scheduler.js';
import * as THREE from 'three';
import {novaAlpha} from './stellar-nova.js';
import {prominence,prominenceIndex,displayThreads} from './engine.js';
import {CHROMATIC,semanticColors,chromaticColor,chromaticInfluence,regionalColor,labToSrgb,mixLab} from './atlas-chromatic.js';
import {atlasPreferences} from './atlas-preferences.js';
import {nodeAppearance} from './atlas-significance.js';
export {nodeAppearance} from './atlas-significance.js';
import {spatialInputs} from './atlas-spatial-state.js';
import {refineAtlasPositions} from './atlas-spatial.js';
import {atlasStellarConfig} from './atlas-activity.js';
import {createStellarBatch,createRegionalFieldBatch} from './atlas-batch.js';
import {regionalDensities,regionalDensityScale,regionalDepthFade} from './atlas-regions.js';
import {differentiateRegionalColors} from './atlas-regional-identity.js';
import {atlasLabelDescriptor,updateAdaptiveLabels,releaseAtlasLabel} from './atlas-label-renderer.js';
// Original checked-in node treatment (d10b765): retain the world radii,
// as the intrinsic base; camera-aware rendering bounds apparent sizes.
export function createAtlasScene(scene,host,count=0){
 const glow=document.createElement('canvas');glow.width=glow.height=64;const ctx=glow.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);gradient.addColorStop(0,'rgba(255,255,255,.85)');gradient.addColorStop(STELLAR.haloInnerFalloff,`rgba(255,255,255,${STELLAR.haloShoulderAlpha})`);gradient.addColorStop(STELLAR.haloOuterFalloff,`rgba(255,255,255,${STELLAR.haloOuterAlpha})`);gradient.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 const ink=document.createElement('canvas');ink.width=ink.height=64;const inkContext=ink.getContext('2d'),outline=inkContext.createRadialGradient(32,32,0,32,32,32);outline.addColorStop(0,'rgba(255,255,255,.68)');outline.addColorStop(.28,'rgba(255,255,255,.45)');outline.addColorStop(.58,'rgba(255,255,255,.18)');outline.addColorStop(.84,'rgba(255,255,255,.035)');outline.addColorStop(1,'rgba(255,255,255,0)');inkContext.fillStyle=outline;inkContext.fillRect(0,0,64,64);
 // Regional continuity owns its gradient; the established stellar halo maps
 // above remain byte-for-byte unchanged in both rendering paths.
 const regional=document.createElement('canvas');regional.width=regional.height=128;const regionalContext=regional.getContext('2d'),field=regionalContext.createRadialGradient(64,64,0,64,64,64);for(const [offset,alpha] of CHROMATIC.regionalGradient)field.addColorStop(offset,`rgba(255,255,255,${alpha})`);regionalContext.fillStyle=field;regionalContext.fillRect(0,0,128,128);
 const nova=document.createElement('canvas');nova.width=nova.height=128;const novaContext=nova.getContext('2d'),novaPixels=novaContext.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){const offset=(y*128+x)*4;novaPixels.data.set([255,255,255,Math.round(255*novaAlpha((x-63.5)/63.5,(y-63.5)/63.5))],offset);}novaContext.putImageData(novaPixels,0,0);
 const cache={scene,host,nova:new THREE.CanvasTexture(nova),novaSprites:[],ink:new THREE.CanvasTexture(ink),regionalField:new THREE.CanvasTexture(regional),renderedSparks:new Map(),constellations:new Map(),labels:[],objects:[],sphere:new THREE.SphereGeometry(1,12,8),hitSphere:new THREE.SphereGeometry(3.4,8,6),hitMaterial:new THREE.MeshBasicMaterial({visible:false}),glow:new THREE.CanvasTexture(glow),view:new THREE.Vector3(),projected:new THREE.Vector3(),capacity:Math.max(256,count*16),props:{}};
 cache.line=new THREE.LineSegments(lineGeometry(cache.capacity),new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));cache.line.material.onBeforeCompile=shader=>{shader.vertexShader='attribute float threadVisibility; varying float vThreadVisibility;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvThreadVisibility=threadVisibility;');shader.fragmentShader='varying float vThreadVisibility;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vThreadVisibility;');};cache.line.material.customProgramCacheKey=()=>'lumari-contextual-threads-v1';cache.line.frustumCulled=false;scene.add(cache.line);scene.fog=new THREE.Fog(0x0b0c0e,120,480);return cache;
}
function lineGeometry(capacity){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('threadVisibility',new THREE.BufferAttribute(new Float32Array(capacity).fill(1),1).setUsage(THREE.DynamicDrawUsage));geometry.setDrawRange(0,0);return geometry;}
function label(cache,id,constellation){return atlasLabelDescriptor(cache,id,constellation);}
const noResource=()=>{};
function stellarRecord(map){return {position:new THREE.Vector3(),scale:new THREE.Vector3(1,1,1),visible:false,userData:{},material:{map,opacity:0,color:new THREE.Color(),dispose:noResource}};}
function stellarObjects(cache){return cache.useBatch?{batched:true,sphere:stellarRecord(),hit:{position:new THREE.Vector3(),userData:{}},sprite:stellarRecord(cache.glow)}:{batched:false,sphere:new THREE.Mesh(cache.sphere,new THREE.MeshBasicMaterial({transparent:true})),hit:new THREE.Mesh(cache.hitSphere,cache.hitMaterial),sprite:new THREE.Sprite(new THREE.SpriteMaterial({map:cache.glow,transparent:true,depthWrite:false}))};}

export function updateAtlasScene(cache,props,hover,centeredId){
 cache.props=props;cache.hover=hover;cache.centeredId=centeredId;cache.useBatch=props.refinementConfig?.batch!==false;if(cache.useBatch&&!cache.batch)cache.batch=createStellarBatch(cache);if(cache.useBatch&&!cache.regionalBatch)cache.regionalBatch=createRegionalFieldBatch(cache);if(!cache.useBatch){if(cache.batch)cache.batch.mesh.visible=false;if(cache.regionalBatch)cache.regionalBatch.mesh.visible=false;}
 const {sparks,threads,constellations,selected,focusedIds,theme}=props,dark=theme==='dark',color=dark?0xf2f3f5:0x17191b,focus=new Set(focusedIds||[]),hasFocus=focusedIds!=null,related=new Set([selected]);
 let settlement=props.spatialState;
 if(props.refinementConfig?.spatial===false)settlement=null;
 else if(!props.deferSpatial&&(cache.spatialSparks!==sparks||cache.spatialThreads!==threads)){const input=spatialInputs(sparks,threads);if(cache.spatialKey!==input.key){cache.spatialResult=refineAtlasPositions(input.nodes,input.links,{referenceRadius:input.referenceRadius});cache.spatialKey=input.key;}cache.spatialSparks=sparks;cache.spatialThreads=threads;}
 if(!props.deferSpatial&&props.refinementConfig?.spatial!==false)settlement=cache.spatialResult;
 cache.spatialPending=!!props.deferSpatial&&!settlement;cache.host.dataset.spatialPending=String(cache.spatialPending);cache.spatialDiagnostic=settlement?.diagnostic;const settled=settlement?.positions,changedSettlement=settled!==cache.appliedSettlement,animateSettlement=changedSettlement&&cache.hasSettlement&&props.animateSpatial&&props.active!==false&&!props.reducedMotion;
 if(cache.chromaticSparks!==sparks||cache.chromaticThreads!==threads){cache.chromaticIdentity=semanticColors(sparks,threads);cache.chromaticSparks=sparks;cache.chromaticThreads=threads;}
 if(cache.regionalSparks!==sparks||cache.regionalThreads!==threads||cache.regionalConstellations!==constellations){cache.regionalIdentity=differentiateRegionalColors(sparks,threads,constellations,cache.chromaticIdentity);cache.regionalSparks=sparks;cache.regionalThreads=threads;cache.regionalConstellations=constellations;}
 if(selected)for(const thread of threads.filter(thread=>thread.source===selected||thread.target===selected).slice(0,10)){related.add(thread.source);related.add(thread.target);}
 const strengths=new Map();for(const thread of threads){strengths.set(thread.source,Math.max(strengths.get(thread.source)||0,thread.strength));strengths.set(thread.target,Math.max(strengths.get(thread.target)||0,thread.strength));}
 const emphasize=id=>selected?related.has(id):hasFocus?focus.has(id):true,byId=new Map(sparks.map(spark=>[spark.id,spark])),degrees=prominenceIndex(threads);
 for(const [id,node] of cache.renderedSparks)if(!byId.has(id)){cache.scene.remove(node.sphere,node.hit,node.sprite);node.sphere.material.dispose();node.sprite.material.dispose();if(node.region){cache.scene.remove(node.region);node.region.material.dispose();}releaseAtlasLabel(cache,node.label);cache.renderedSparks.delete(id);cache.stellarProjection=null;}
 for(const [sparkIndex,spark] of sparks.entries()){
  let node=cache.renderedSparks.get(spark.id);
  if(node&&node.batched!==cache.useBatch){const position=node.sphere.position.clone();cache.scene.remove(node.sphere,node.hit,node.sprite);node.sphere.material.dispose();node.sprite.material.dispose();if(node.region){cache.scene.remove(node.region);node.region.material.dispose();}node={...node,...stellarObjects(cache),region:null,appliedColorStep:undefined,appliedRegionalLab:undefined};node.sphere.position.copy(position);cache.renderedSparks.set(spark.id,node);cache.stellarProjection=null;}
  if(!node){node={...stellarObjects(cache),label:label(cache,spark.id,false)};if(!cache.useBatch)cache.scene.add(node.sphere,node.hit,node.sprite);cache.stellarProjection=null;cache.renderedSparks.set(spark.id,node);}
  if(cache.useBatch){cache.scene.remove(node.sphere,node.hit,node.sprite);if(node.region)cache.scene.remove(node.region);}else{cache.scene.add(node.sphere,node.hit,node.sprite);if(node.region)cache.scene.add(node.region);}
  const weight=prominence(spark,threads,degrees),chosen=spark.id===selected||spark.id===centeredId,bright=emphasize(spark.id),appearance=nodeAppearance(weight,dark,chosen,bright);
  node.stellar={appearance,chosen,bright,dark,intrinsic:intrinsicLuminosity({relationshipStrength:strengths.get(spark.id)||0,engagement:Array.isArray(spark.visits)?spark.visits.length:0})};
  const identity=cache.chromaticIdentity.get(spark.id);
  if(!node.identity){node.identity=identity;node.chroma=identity;}else if(Math.hypot(...identity.lab.map((n,k)=>n-node.identity.lab[k]))>1e-8||Math.abs(identity.confidence-node.identity.confidence)>1e-8){node.chromaFrom=node.chroma;node.identity=identity;node.chromaStarted=Date.now();}
  const regionalTarget=cache.regionalIdentity.get(spark.id).lab;
  if(!node.regionalLab){node.regionalTarget=regionalTarget;node.regionalLab=regionalTarget;}else if(Math.hypot(...regionalTarget.map((v,k)=>v-node.regionalTarget[k]))>1e-8){node.regionalFrom=node.regionalLab;node.regionalTarget=regionalTarget;node.regionalStarted=Date.now();}
  node.semanticSpacing=identity.neighbors.reduce((n,id)=>n+Math.hypot(...spark.position.map((v,k)=>v-byId.get(id).position[k])),0)/Math.max(1,identity.neighbors.length);
  if(identity.confidence>.1&&!node.region){node.region=cache.useBatch?stellarRecord(cache.regionalField):new THREE.Sprite(new THREE.SpriteMaterial({map:cache.regionalField,transparent:true,depthWrite:false}));if(!cache.useBatch){node.region.renderOrder=-2+sparkIndex/(sparks.length+1);cache.scene.add(node.region);}}
  const target=settled?.get(spark.id)||spark.position;
  if(animateSettlement){node.positionFrom=node.sphere.position.clone();node.positionTarget=new THREE.Vector3(...target);}else if(!cache.positionTransition||changedSettlement)node.sphere.position.set(...target);
  node.ready=!cache.spatialPending;node.sphere.visible=node.ready;node.sphere.scale.setScalar(appearance.radius);node.sphere.material.opacity=appearance.opacity;node.sphere.userData.spark=spark;
  node.hit.position.copy(node.sphere.position);node.hit.userData.spark=spark;
  node.sprite.position.copy(node.sphere.position);node.sprite.visible=appearance.glowVisible;node.sprite.scale.setScalar(appearance.glowScale);node.sprite.material.opacity=appearance.glowOpacity;
  node.label.position.copy(node.sphere.position);node.label.position.y+=5;if(node.label.text!==spark.title){node.label.text=spark.title||'Untitled Spark';if(node.label.element)node.label.element.textContent=node.label.text;}node.label.spark=spark;

  node.label.weight=weight;node.label.bright=bright;
 }
 const constellationIds=new Set(constellations.map(constellation=>constellation.id));for(const [id,entry] of cache.constellations)if(!constellationIds.has(id)){entry.element.remove();cache.constellations.delete(id);}
 for(const constellation of constellations){let entry=cache.constellations.get(constellation.id);if(!entry){entry=label(cache,constellation.id,true);entry.element.onclick=()=>cache.props.onConstellation(entry.constellation);cache.constellations.set(constellation.id,entry);}entry.constellation=constellation;entry.position.set(...constellation.position);entry.position.y-=30;entry.text=constellation.label;if(entry.element.textContent!==constellation.label){entry.element.textContent=constellation.label;const context=cache.glow.image.getContext('2d');context.font='13px Arial';entry.textWidth=context.measureText(constellation.label).width+constellation.label.length*.325;}entry.element.setAttribute('aria-label',`Explore Constellation: ${constellation.label}`);entry.bright=(!selected||constellation.ids.includes(selected))&&(!hasFocus||constellation.ids.some(id=>focus.has(id)));}
 const membership=new Map(constellations.flatMap(c=>c.ids.map(id=>[id,c.id])));cache.constellationMembership=membership;cache.threadLodProjection=null;for(const n of cache.renderedSparks.values())n.label.discovery=0;for(const e of threads){const cross=membership.get(e.source)!==membership.get(e.target)||(e.strength<.4&&Math.max(e.textual||0,e.visual||0)<.3);if(cross)for(const id of [e.source,e.target]){const entry=cache.renderedSparks.get(id)?.label;if(entry)entry.discovery=Math.max(entry.discovery,.5+.5*e.strength);}}
 cache.labels=[...cache.renderedSparks.values()].map(node=>node.label).concat([...cache.constellations.values()]);cache.objects=cache.useBatch?[]:[...cache.renderedSparks.values()].filter(node=>node.ready).flatMap(node=>[node.sphere,node.hit]);
 if(changedSettlement){cache.stellarProjection=null;cache.appliedSettlement=settled;const moved=animateSettlement&&[...cache.renderedSparks.values()].some(n=>n.positionFrom.distanceTo(n.positionTarget)>.0001);if(moved)cache.positionTransition={at:Date.now(),duration:600};else cache.positionTransition=null;if(settled)cache.hasSettlement=true;}updateConstellationPositions(cache);
 const visibleEdges=displayThreads(sparks,threads,constellations,selected),shown=new Set(visibleEdges.map(thread=>thread.key)),events=new Map();
 for(const spark of sparks){const event=spark.stellarActivity;if(event?.type==='rediscovery'&&!event.suppressed&&(!events.has(event.threadKey)||events.get(event.threadKey).at<event.at))events.set(event.threadKey,event);}
 cache.threadEvents=events;
 for(const thread of threads)if(events.has(thread.key)&&!shown.has(thread.key)){visibleEdges.push(thread);shown.add(thread.key);}
 const vertices=visibleEdges.length*2;
 if(vertices>cache.capacity){while(vertices>cache.capacity)cache.capacity*=2;const previous=cache.line.geometry;cache.line.geometry=lineGeometry(cache.capacity);previous.dispose();}
 const geometry=cache.line.geometry,positions=geometry.attributes.position.array,colors=geometry.attributes.color.array,shadeColor=new THREE.Color();let offset=0;cache.lineRecords=[];cache.emphasizedThreads=new Set();
 for(const thread of visibleEdges){const a=byId.get(thread.source),b=byId.get(thread.target);if(!a||!b)continue;cache.lineRecords.push({thread,index:offset/6});const linked=selected&&(thread.source===selected||thread.target===selected);let alpha=.035+thread.strength*.16;if(selected)alpha=linked?.22+thread.strength*.3:.015;else if(hasFocus&&!focus.has(a.id)&&!focus.has(b.id))alpha=.015;const shade=dark?alpha:1-alpha;shadeColor.setRGB(shade,shade,shade,THREE.SRGBColorSpace);for(const spark of [a,b]){cache.renderedSparks.get(spark.id).sphere.position.toArray(positions,offset);colors.set([shadeColor.r,shadeColor.g,shadeColor.b],offset);offset+=3;}}
 cache.lineBaseColors=colors.slice(0,offset);cache.lineFullUpdatePending=true;geometry.attributes.color.clearUpdateRanges();
 geometry.setDrawRange(0,offset/3);geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;cache.line.visible=!cache.spatialPending;cache.line.material.opacity=dark?.65:.7;cache.scene.fog.color.setHex(dark?0x0b0c0e:0xf9f9f7);
}
function updateConstellationPositions(cache){for(const entry of cache.constellations.values()){const nodes=entry.constellation.ids.map(id=>cache.renderedSparks.get(id)).filter(Boolean);if(!nodes.length)continue;entry.position.set(0,0,0);for(const n of nodes)entry.position.add(n.sphere.position);entry.position.multiplyScalar(1/nodes.length);entry.constellation={...entry.constellation,position:entry.position.toArray()};entry.position.y-=30;}}
export function updateSpatialPositions(cache,now=Date.now()){
 if(!cache.positionTransition)return false;const transition=cache.positionTransition,t=Math.max(0,Math.min(1,(now-transition.at)/transition.duration)),ease=t*t*(3-2*t);
 for(const node of cache.renderedSparks.values()){if(!node.positionTarget)continue;node.sphere.position.lerpVectors(node.positionFrom,node.positionTarget,ease);node.hit.position.copy(node.sphere.position);node.sprite.position.copy(node.sphere.position);node.label.position.copy(node.sphere.position);node.label.position.y+=5;if(t===1){node.positionFrom=null;node.positionTarget=null;}}
 const attribute=cache.line.geometry.attributes.position;for(const {thread,index} of cache.lineRecords||[]){cache.renderedSparks.get(thread.source)?.sphere.position.toArray(attribute.array,index*6);cache.renderedSparks.get(thread.target)?.sphere.position.toArray(attribute.array,index*6+3);}attribute.needsUpdate=true;updateConstellationPositions(cache);cache.stellarProjection=null;if(t===1)cache.positionTransition=null;return true;
}
export function updateSpatialLabels(cache,camera,height,dt=1/60){
 if(cache.props.refinementConfig?.labels===false){if(!cache.labelsDisabled){for(const entry of cache.labels)releaseAtlasLabel(cache,entry);cache.labelPolicy?.reset();cache.keyboardCanvas?.removeAttribute('aria-activedescendant');cache.labelsDisabled=true;}cache.labelDiagnostic={disabled:true,budget:0,selected:0};return false;}cache.labelsDisabled=false;
 if(cache.spatialPending){for(const entry of cache.labels){if(entry.element)entry.element.style.visibility='hidden';entry.opacity=0;}return false;}
 return updateAdaptiveLabels(cache,camera,height,dt);
}

export function disposeAtlasScene(cache){cache.batch?.dispose();cache.regionalBatch?.dispose();for(const node of cache.renderedSparks.values()){cache.scene.remove(node.sphere,node.hit,node.sprite);node.sphere.material.dispose();node.sprite.material.dispose();if(node.region){cache.scene.remove(node.region);node.region.material.dispose();}node.label.element?.remove();}for(const entry of cache.constellations.values())entry.element.remove();cache.scene.remove(cache.line);cache.line.geometry.dispose();cache.line.material.dispose();cache.sphere.dispose();cache.hitSphere.dispose();cache.hitMaterial.dispose();cache.glow.dispose();cache.ink.dispose();cache.regionalField.dispose();for(const sprite of cache.novaSprites){cache.scene.remove(sprite);sprite.material.dispose();}cache.nova.dispose();cache.novaSprites.length=0;for(const element of cache.labelPool||[])element.remove();cache.activeLabels?.clear();cache.labelPool=[];cache.renderedSparks.clear();cache.constellations.clear();}

// One viewport scheduler. Projection and neighborhood work are reused while the
// camera is stationary. Ambient-only drawing wakes at 20 Hz, not a polling RAF.
export function updateStellarAppearance(cache,camera,height,sceneScale=1,now=Date.now()){
 cache.labelSceneScale=sceneScale;camera.updateMatrixWorld();const config=cache.props.stellarConfig||(cache.props.refinementConfig?.activity===false?STELLAR:atlasStellarConfig(cache.props.settings)),width=cache.host.clientWidth,reducedMotion=!!cache.props.reducedMotion,preferences=atlasPreferences(cache.props.settings);
 if(cache.schedulerConfig!==config){cache.activityScheduler=createStellarScheduler(config);cache.schedulerConfig=config;}
 const signature=[...camera.matrixWorld.elements,...camera.projectionMatrix.elements,width,height,sceneScale].join(',');
 let projection=cache.stellarProjection;
 if(!projection||projection.signature!==signature||projection.props!==cache.props){
  const frames=[],all=[],cells=new Map();
  for(const node of cache.renderedSparks.values()){
   const view=cache.view.copy(node.sphere.position).applyMatrix4(camera.matrixWorldInverse),depth=-view.z,distance=view.length(),point=cache.projected.copy(node.sphere.position).project(camera),visible=node.ready!==false&&depth>0&&point.z>=-1&&point.z<=1&&Math.abs(point.x)<1&&Math.abs(point.y)<1;
   const margin=2*CHROMATIC.regionalRadiusPx*CHROMATIC.regionalRadiusScale,renderVisible=node.ready!==false&&depth>0&&point.z>=-1&&point.z<=1&&Math.abs(point.x)<1+margin/width&&Math.abs(point.y)<1+margin/height;
   const x=(point.x+1)*width/2,y=(1-point.y)*height/2,cell=`${Math.floor(x/STELLAR.densityCellPx)}:${Math.floor(y/STELLAR.densityCellPx)}`;
   if(visible){cells.set(cell,(cells.get(cell)||0)+1);all.push({id:node.label.id,x,y,visible});}
   frames.push({node,depth,distance,cell,visible,renderVisible,x,y});
  }
  // Every coherent source contributes continuously. A compact smooth kernel
  // replaces grid-cell winners, so camera movement cannot swap auras on/off.
  const regionalDensity=regionalDensities(frames.map(f=>({id:f.node.label.id,x:f.x,y:f.y,visible:f.node.ready!==false&&f.depth>camera.near&&!!f.node.region,weight:regionalDepthFade(f.depth,camera.near)})));
  projection={regionalDensity,signature,props:cache.props,frames,cells,density:projectedDensity(all,config.localHaloSeparationPx,config.densityMaximum)};cache.stellarProjection=projection;
 }
 updateThreadVisibility(cache,projection,sceneScale,now,config);
 const {frames,cells,density}=projection,candidates=[];
 for(const {node,distance,visible,x,y} of frames){
  const event=currentStellarActivity(node.sphere.userData.spark,now);
  if(event)candidates.push({id:node.label.id,eventId:activityPhaseId(node.sphere.userData.spark,event),at:event.at,initial:event.initial,type:event.type,acknowledged:event.acknowledgedAt!==undefined,distance,sceneScale,x,y,visible:visible&&node.stellar.bright,selected:node.stellar.chosen});
 }
 const scheduled=cache.activityScheduler.update(candidates,now,{reducedMotion,density,visiblePopulation:frames.filter(f=>f.visible).length,capabilityScale:(navigator.hardwareConcurrency||8)<=4?.7:1,performanceScale:cache.performanceScale||1,reservedHalos:frames.filter(f=>f.visible&&f.node.stellar.chosen).map(f=>({x:f.x,y:f.y}))});
 cache.stellarDiagnostic=scheduled;
 let nextAt=scheduled.nextAt,animating=scheduled.animating,novaCount=0,ambientVisible=false;
 for(const {node,depth,distance,cell,visible,renderVisible} of frames){
  const {appearance,chosen,bright,dark,intrinsic}=node.stellar,signal=scheduled.signals.get(node.label.id),distanceState=activityDistance(distance,sceneScale,config),localDensity=density.get(node.label.id)||1;
  if(node.chromaStarted!==undefined){const t=reducedMotion?1:Math.max(0,Math.min(1,(now-node.chromaStarted)/CHROMATIC.transitionMs));node.chroma={...node.identity,lab:mixLab(node.chromaFrom.lab,node.identity.lab,t),confidence:node.chromaFrom.confidence+(node.identity.confidence-node.chromaFrom.confidence)*t};if(t>=1)node.chromaStarted=undefined;else if(visible&&preferences.chromaticAffinity)animating=true;}
  if(node.regionalStarted!==undefined){const t=reducedMotion?1:Math.max(0,Math.min(1,(now-node.regionalStarted)/CHROMATIC.transitionMs));node.regionalLab=mixLab(node.regionalFrom,node.regionalTarget,t);if(t>=1)node.regionalStarted=undefined;else if(renderVisible&&preferences.chromaticAffinity)animating=true;}
  const pulse=signal?(reducedMotion?(signal.staticHalo?signal.strength*config.reducedMotionEmphasis:0):signal.pulse):0;
  const emphasis=signal?(reducedMotion?signal.strength*config.reducedMotionEmphasis:activityEmphasis(signal,false,config)):0;
  const activity=chosen?0:emphasis*(signal?.intensity||0)*(signal?.densityScale||0);
  const state=stellarAppearance({distance,depth,height,fov:camera.fov,worldRadius:appearance.radius,sceneScale,intrinsic,dark,selected:chosen,bright,density:cells.get(cell)||1,ambient:appearance.glowVisible,ambientWorldRadius:appearance.glowScale/2,activity,activityHalo:chosen?0:emphasis*(signal?.densityScale||0),activityHaloScale:distanceState.halo*(!signal?.animating&&!signal?.staticHalo?0:1)},config);
  if(node.ambientConfig!==config){node.ambientConfig=config;node.ambientPhase=stellarSeed(node.label.id+':ambient')*Math.PI*2;node.ambientPeriod=config.ambientPeriodMinSeconds+(config.ambientPeriodMaxSeconds-config.ambientPeriodMinSeconds)*stellarSeed(node.label.id+':period');}
  const ambient=visible&&bright?ambientScintillation(node.label.id,now,{dark,reducedMotion,selected:chosen,meaningful:signal?.strength||0,distance,sceneScale,density:localDensity,cachedPhase:node.ambientPhase,cachedPeriod:node.ambientPeriod},config):0;
  if(visible&&bright&&dark&&!chosen&&!reducedMotion&&config.ambientEnabled&&config.ambientVariation>0&&distanceState.ambient>0&&(signal?.strength||0)<.95)ambientVisible=true;
  node.sphere.scale.setScalar(state.coreWorldRadius);node.sphere.material.opacity=Math.max(0,Math.min(1,state.coreOpacity*(1+ambient)));
  const colorOptions={dark,distance,sceneScale,density:localDensity,focused:chosen||cache.hover===node.label.id||cache.props.keyboardFocusId===node.label.id,activity:pulse,enabled:preferences.chromaticAffinity},colorStep=Math.round(chromaticInfluence({...colorOptions,confidence:node.chroma.confidence,coherence:node.chroma.coherence})*1000);
  if(node.appliedColorStep!==colorStep||node.appliedColorLab!==node.chroma.lab||node.appliedColorTheme!==dark){node.sphere.material.color.setRGB(...chromaticColor(node.chroma,colorOptions),THREE.SRGBColorSpace);node.appliedColorStep=colorStep;node.appliedColorLab=node.chroma.lab;node.appliedColorTheme=dark;}
  if(node.region){const opacity=preferences.chromaticAffinity&&renderVisible&&bright?Math.min(CHROMATIC.regionalMaximum,(chosen?CHROMATIC.regionalFocusedOpacity:CHROMATIC.regionalOpacity)*node.chroma.confidence*node.chroma.coherence*regionalDensityScale(projection.regionalDensity.get(node.label.id)||1)*regionalDepthFade(depth,camera.near)):0;node.region.visible=opacity>.00001;node.region.position.copy(node.sphere.position);const pixelsPerWorld=depth>0?height/(2*Math.tan(camera.fov*Math.PI/360)*depth):0,radius=Math.min(CHROMATIC.regionalRadiusPx,Math.max(appearance.radius*4,node.semanticSpacing*.55)*pixelsPerWorld)*CHROMATIC.regionalRadiusScale;node.region.scale.setScalar(pixelsPerWorld?radius*2/pixelsPerWorld:0);node.region.material.opacity=opacity;const regionalGain=CHROMATIC.regionalChromaGain*preferences.chromaticSaturation;if(node.appliedRegionalLab!==node.regionalLab||node.appliedRegionalDark!==dark||node.appliedRegionalGain!==regionalGain){node.region.material.color.setRGB(...regionalColor({lab:node.regionalLab},{dark,gain:regionalGain}),THREE.SRGBColorSpace);node.appliedRegionalLab=node.regionalLab;node.appliedRegionalDark=dark;node.appliedRegionalGain=regionalGain;}}
  node.sprite.material.map=dark?cache.glow:cache.ink;node.sprite.material.color.setHex(dark?(chosen?0xfff4df:0xffffff):0x17191b);if(preferences.chromaticAffinity&&pulse>0){const tint=labToSrgb(dark?node.chroma.lab:[.26,node.chroma.lab[1],node.chroma.lab[2]]),amount=Math.min(.6,pulse*node.chroma.confidence*.6);if(dark)node.sprite.material.color.lerp(new THREE.Color().setRGB(...tint,THREE.SRGBColorSpace),amount);else node.sprite.material.color.setRGB(...tint,THREE.SRGBColorSpace);}
  node.sprite.visible=visible&&state.haloOpacity>.001;node.sprite.scale.setScalar(state.haloWorldDiameter);node.sprite.material.opacity=state.haloOpacity;
  if(visible&&bright&&!chosen&&pulse>0){
   const distant=distantStellarTreatment(distance,sceneScale,config),visibility=distanceAppearance({distance,depth,height,fov:camera.fov,worldRadius:appearance.radius,sceneScale},config).visibility;
   const novaOpacity=Math.min(1,config.novaOpacity*config.novaBrightness*pulse*distant.nova*Math.sqrt(visibility)*(signal?.intensity||0)*(signal?.densityScale||0));
   if(novaOpacity>.001){
    let sprite=cache.novaSprites[novaCount];if(!sprite){sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:cache.nova,transparent:true,depthWrite:false}));cache.novaSprites.push(sprite);if(!cache.useBatch)cache.scene.add(sprite);}
    const pixelsPerWorld=height/(2*Math.tan(camera.fov*Math.PI/360)*depth),radius=config.novaRadiusPx*(.65+.35*Math.sqrt(visibility));
    sprite.position.copy(node.sphere.position);sprite.scale.setScalar(2*radius/pixelsPerWorld);sprite.material.color.setHex(dark?0xf2f3f5:0x17191b);sprite.material.opacity=novaOpacity;sprite.visible=true;sprite.userData.sparkId=node.label.id;novaCount++;
   }
  }
 }
 for(let index=novaCount;index<cache.novaSprites.length;index++)cache.novaSprites[index].visible=false;for(const sprite of cache.novaSprites){if(cache.useBatch)cache.scene.remove(sprite);else if(sprite.visible)cache.scene.add(sprite);}
 const threadActivity=updateThreadIllumination(cache,camera,height,sceneScale,now,cells);animating=animating||threadActivity.animating;
 if(threadActivity.nextAt!==null)nextAt=nextAt===null?threadActivity.nextAt:Math.min(nextAt,threadActivity.nextAt);
 if(ambientVisible)nextAt=Math.min(nextAt??Infinity,now+config.ambientFrameMs);
 if(cache.useBatch){cache.regionalBatch.update(camera,height,projection);cache.batch.update(camera,height,projection);}
 return {animating,nextAt};
}
function updateThreadVisibility(cache,projection,sceneScale,now,config){
 const clockKey=Math.floor(now/config.activityRefreshMs);
 if(cache.threadLodProjection===projection&&cache.threadLodSelected===cache.props.selected&&cache.threadLodFocus===cache.props.focusedIds&&cache.threadLodClock===clockKey)return;cache.threadLodClock=clockKey;cache.threadLodProjection=projection;cache.threadLodSelected=cache.props.selected;cache.threadLodFocus=cache.props.focusedIds;const frames=new Map(projection.frames.map(f=>[f.node.label.id,f])),attribute=cache.line.geometry.attributes.threadVisibility;let changed=false;
 for(const {thread,index} of cache.lineRecords||[]){const a=frames.get(thread.source),b=frames.get(thread.target);if(!a||!b)continue;const linked=thread.source===cache.props.selected||thread.target===cache.props.selected,near=Math.max(0,Math.min(1,(300-(a.distance+b.distance)/2/sceneScale)/220)),density=Math.max(projection.cells.get(a.cell)||1,projection.cells.get(b.cell)||1),cross=cache.constellationMembership?.get(thread.source)!==cache.constellationMembership?.get(thread.target),event=cache.threadEvents?.get(thread.key),activity=event&&event.acknowledgedAt===undefined&&now-event.at<config.activityCutoffMs&&activityDecay(event.at,now,event.initial,config)>=config.negligible;let visibility=linked?1:Math.max(cross||activity?.65:.16,near+(1-near)*thread.strength**1.2/Math.sqrt(1+Math.max(0,density-4)*.06));visibility=Math.fround(visibility);if(attribute.array[index*2]!==visibility){attribute.array[index*2]=attribute.array[index*2+1]=visibility;changed=true;}}
 if(changed)attribute.needsUpdate=true;
}
function updateThreadIllumination(cache,camera,height,sceneScale,now,cells){
 const attribute=cache.line.geometry.attributes.color,colors=attribute.array,previous=cache.emphasizedThreads||new Set(),fullUpdate=!!cache.lineFullUpdatePending;cache.lineFullUpdatePending=false;if(!cache.threadEvents?.size&&!previous.size){if(fullUpdate)attribute.clearUpdateRanges();return {animating:false,nextAt:null};}const width=cache.host.clientWidth,candidates=[],effects=new Map();
 attribute.clearUpdateRanges();
 for(const index of previous){colors.set(cache.lineBaseColors.subarray(index*6,index*6+6),index*6);attribute.addUpdateRange(index*6,6);}
 let animating=false,nextAt=null;
 const center=new THREE.Vector3(),view=new THREE.Vector3(),projected=new THREE.Vector3(),shade=new THREE.Color();
 for(const {thread,index} of cache.lineRecords||[]){
  const event=cache.threadEvents?.get(thread.key),config=cache.schedulerConfig||STELLAR,strength=event&&event.acknowledgedAt===undefined&&config.meaningfulEnabled!==false&&now-event.at<config.activityCutoffMs?activityDecay(event.at,now,event.initial,config):0;if(strength<STELLAR.negligible)continue;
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
