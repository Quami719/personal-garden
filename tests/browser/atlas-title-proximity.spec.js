import {test,expect} from '@playwright/test';
import {runtimeImportURL} from './runtime-import.js';

test('actual label rendering prefers nearby titles and never grants distance exemptions to activity or remembered pivots',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 const result=await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),{atlasLabelDescriptor,updateAdaptiveLabels}=await import('/src/atlas-label-renderer.js');
  const wrapper=document.createElement('div'),host=document.createElement('div');host.style.cssText='position:fixed;inset:0;width:800px;height:600px';wrapper.append(host);document.body.append(wrapper);
  const cache={host,labels:[],renderedSparks:new Map(),props:{settings:{},reducedMotion:true},glow:{image:document.createElement('canvas')},view:new THREE.Vector3(),projected:new THREE.Vector3(),labelSceneScale:20},camera=new THREE.PerspectiveCamera(45,800/600,.1,2000);camera.position.z=255;
  for(const [id,position,metadata] of [['near',[0,0,155],{}],['competing',[1,0,148],{weight:20,discovery:1}],['far',[60,0,0],{weight:20,discovery:1}]]){const entry=atlasLabelDescriptor(cache,id,false);entry.text=id+' — a complete saved Spark title';entry.position.set(...position);Object.assign(entry,metadata);entry.spark={id,stellarActivity:{version:1,type:'rediscovery',eventId:id,at:Date.now(),initial:1}};cache.labels.push(entry);cache.renderedSparks.set(id,{});}
  const shown=()=>[...host.querySelectorAll('.spark-label')].filter(n=>getComputedStyle(n).visibility==='visible').map(n=>({id:n.dataset.sparkId,focused:n.dataset.focusedTitle,text:n.textContent}));
  try{
   cache.centeredId='far';updateAdaptiveLabels(cache,camera,600);const ordinary=shown();
   cache.hover='far';updateAdaptiveLabels(cache,camera,600);const hover=shown();
   cache.hover=null;updateAdaptiveLabels(cache,camera,600);const cleared=shown();
   return {ordinary,hover,cleared};
  }finally{wrapper.remove();}
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 expect(result.ordinary.map(n=>n.id)).toEqual(['near']);expect(result.hover.find(n=>n.id==='far')).toEqual({id:'far',focused:'true',text:'far — a complete saved Spark title'});expect(result.cleared.map(n=>n.id)).toEqual(['near']);
});

test('leaving the Atlas and beginning zoom both release a hovered distant title',async({page})=>{
 await page.goto('/');await expect(page.locator('.atlas-canvas')).toHaveAttribute('data-spatial-pending','false');
 await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),original=THREE.Object3D.prototype.updateMatrixWorld,probe=window.__titleScene={};
  THREE.Object3D.prototype.updateMatrixWorld=function(...args){if(this.isPerspectiveCamera)probe.camera=this;if(this.isMesh&&this.geometry?.attributes.sparkCenter)probe.batch=this;return original.apply(this,args);};probe.restore=()=>{THREE.Object3D.prototype.updateMatrixWorld=original;};
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 // Resize invalidates the real scene even when its current theme is idle.
 await page.setViewportSize({width:1400,height:950});await page.waitForFunction(()=>window.__titleScene.camera&&window.__titleScene.batch?.geometry.instanceCount>0);
 const point=await page.evaluate(()=>{const probe=window.__titleScene;probe.restore();const canvas=document.querySelector('.atlas-canvas canvas'),r=canvas.getBoundingClientRect(),camera=probe.camera;camera.updateMatrixWorld();const centers=probe.batch.geometry.attributes.sparkCenter;return Array.from({length:probe.batch.geometry.instanceCount},(_,i)=>{const p=camera.position.clone().fromBufferAttribute(centers,i).project(camera);return {x:r.x+(p.x+1)*r.width/2,y:r.y+(1-p.y)*r.height/2,z:p.z};}).find(p=>p.z>=-1&&p.z<=1&&document.elementFromPoint(p.x,p.y)===canvas);});
 expect(point).toBeTruthy();const focused=page.locator('.spark-label[data-focused-title="true"]:visible');
 await page.mouse.move(point.x,point.y);await expect(focused).toHaveCount(1);
 await page.mouse.move(10,10);await expect(focused).toHaveCount(0);
 await page.mouse.move(point.x,point.y);await expect(focused).toHaveCount(1);
 await page.mouse.wheel(0,-100);await expect(focused).toHaveCount(0);
});
