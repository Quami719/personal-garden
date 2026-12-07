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
 const result=await page.evaluate(()=>{const p=window.__sceneProbe;p.live=false;return {sameCanvas:p.canvas===document.querySelector(".atlas-canvas canvas"),sameLabels:[...p.labels].every(([id,element])=>document.querySelector(`.spark-label[data-spark-id="${id}"]`)===element),disposals:p.disposals,frames:p.frames,emptyFrames:p.emptyFrames};});expect(result.sameCanvas).toBe(true);expect(result.sameLabels).toBe(true);expect(result.disposals).toBe(0);expect(result.frames).toBeGreaterThan(10);expect(result.emptyFrames).toBe(0);
});

test('an immediate pointer move and click selects the visible node without waiting for a scene rebuild',async({page})=>{
 // Initial layout/painting is distinct from hover handling. The synthetic
 // overview camera below only matches the displayed scene after its first draw.
 await page.goto('/');await page.locator('.constellation-label:visible').first().waitFor();
 const point=await page.evaluate(async runtimeURL=>{const THREE=await import(runtimeURL),{createCollectionStorage}=await import('/src/preservation.js');const storage=createCollectionStorage();let collection;try{collection=await storage.read();}finally{await storage.close();}const {atlasOverviewDistance}=await import('/src/spatial-layout.js');const rect=document.querySelector(".atlas-canvas").getBoundingClientRect(),camera=new THREE.PerspectiveCamera(45,rect.width/rect.height,.1,2000);camera.position.set(0,0,atlasOverviewDistance(collection.sparks,camera.aspect));camera.lookAt(0,0,0);camera.updateMatrixWorld();return collection.sparks.map(spark=>{const projected=new THREE.Vector3(...spark.position).project(camera);return {title:spark.title,x:rect.left+(projected.x+1)*rect.width/2,y:rect.top+(1-projected.y)*rect.height/2};}).find(point=>point.x>rect.left+rect.width*.5&&point.y>rect.top+rect.height*.35&&point.y<rect.bottom-100&&document.elementFromPoint(point.x,point.y)?.tagName==='CANVAS');},await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 await page.mouse.click(point.x,point.y);await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();
});
