import {runtimeImportURL} from './runtime-import.js';
import {test,expect} from '@playwright/test';
test('selection and detail resizing retain renderer, nodes and GPU geometry without empty rendered frames',async({page})=>{
 await page.goto('/');await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();await page.locator(".atlas-canvas canvas").waitFor();
 await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL);window.__sceneProbe={canvas:document.querySelector(".atlas-canvas canvas"),labels:new Map([...document.querySelectorAll('.spark-label')].map(el=>[el.dataset.sparkId,el])),disposals:0,draws:null,frames:0,emptyFrames:0,live:true};const original=THREE.BufferGeometry.prototype.dispose;THREE.BufferGeometry.prototype.dispose=function(){window.__sceneProbe.disposals++;return original.call(this);};
  const prototype=WebGL2RenderingContext.prototype;for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const draw=prototype[name];prototype[name]=function(...args){window.__sceneProbe.draws++;return draw.apply(this,args);};}const clear=prototype.clear;prototype.clear=function(...args){window.__sceneProbe.draws=0;return clear.apply(this,args);};function frame(){const p=window.__sceneProbe;if(!p.live)return;p.frames++;if(p.draws===0)p.emptyFrames++;requestAnimationFrame(frame);}requestAnimationFrame(frame);
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 // A retained idle image predates the instrumentation. Only a clear observed
 // by this probe can start a potentially empty rendered frame.
 const names=await page.evaluate(async()=>{const {createCollectionStorage}=await import('/src/preservation.js');const storage=createCollectionStorage();try{return (await storage.read()).sparks.filter(i=>i.type==='note').slice(0,3).map(i=>i.title);}finally{await storage.close();}});
 for(const name of names){await page.getByLabel('Search your Sparks',{exact:true}).fill(name);await page.getByRole('button',{name,exact:true}).click();await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();await page.getByLabel('Search your Sparks',{exact:true}).fill('');await page.getByRole('button',{name:'Close Spark details',exact:true}).click();}
 await page.getByRole('button',{name:'Reset camera to full Atlas',exact:true}).click();await page.waitForTimeout(400);
 const result=await page.evaluate(()=>{const p=window.__sceneProbe;p.live=false;return {sameCanvas:p.canvas===document.querySelector(".atlas-canvas canvas"),pooledLabelsBounded:document.querySelectorAll('.spark-label').length<=50,uniqueLabelIds:new Set([...document.querySelectorAll('.spark-label[data-spark-id]')].map(n=>n.dataset.sparkId)).size===document.querySelectorAll('.spark-label[data-spark-id]').length,disposals:p.disposals,frames:p.frames,emptyFrames:p.emptyFrames};});expect(result.sameCanvas).toBe(true);expect(result.pooledLabelsBounded).toBe(true);expect(result.uniqueLabelIds).toBe(true);expect(result.disposals).toBe(0);expect(result.frames).toBeGreaterThan(10);expect(result.emptyFrames).toBe(0);
});

test('an immediate pointer move and click selects the visible node without waiting for a scene rebuild',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/');await page.locator('.constellation-label:visible').first().waitFor();
 // Observe the actual rendered camera and instanced centers, rather than constructing a
 // second camera from persisted data while responsive layout may still settle.
 await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),original=THREE.Object3D.prototype.updateMatrixWorld;
  const probe=window.__clickScene={batch:null,camera:null,events:[]};
  THREE.Object3D.prototype.updateMatrixWorld=function(...args){
   if(this.isPerspectiveCamera)probe.camera=this;
   if(this.isMesh&&this.geometry?.attributes.sparkCenter)probe.batch=this;
   return original.apply(this,args);
  };
  probe.restore=()=>{THREE.Object3D.prototype.updateMatrixWorld=original;};
  const canvas=document.querySelector('.atlas-canvas canvas');
  for(const type of ['pointermove','pointerdown','pointerup'])canvas.addEventListener(type,event=>probe.events.push({type,x:event.clientX,y:event.clientY,isPrimary:event.isPrimary}));
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 await page.waitForFunction(()=>window.__clickScene.camera&&window.__clickScene.batch?.geometry.instanceCount>0);
 const target=await page.evaluate(()=>{
  const probe=window.__clickScene;probe.restore();const canvas=document.querySelector('.atlas-canvas canvas'),rect=canvas.getBoundingClientRect(),camera=probe.camera;
  camera.updateMatrixWorld();
  const points=probe.batch.geometry.attributes.sparkCenter;
  const point=Array.from({length:probe.batch.geometry.instanceCount},(_,i)=>{
   const p=probe.camera.position.clone().fromBufferAttribute(points,i).project(camera);
   return {instance:i,x:rect.left+(p.x+1)*rect.width/2,y:rect.top+(1-p.y)*rect.height/2,depth:p.z};
  }).find(p=>p.depth>=-1&&p.depth<=1&&p.x>rect.left+10&&p.x<rect.right-10&&p.y>rect.top+10&&p.y<rect.bottom-10&&document.elementFromPoint(p.x,p.y)===canvas);
  return {point,camera:camera.position.toArray(),aspect:camera.aspect};
 });
 expect(target.point,'A displayed Spark must be available for the immediate-click check').toBeTruthy();
 // mouse.click dispatches its move/down/up without an intervening scene wait.
 try{await page.mouse.click(target.point.x,target.point.y);await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();}
 finally{await info.attach('actual-scene-click',{body:JSON.stringify({...target,events:await page.evaluate(()=>window.__clickScene.events)},null,2),contentType:'application/json'});}
});
