import {test,expect} from '@playwright/test';
import {runtimeImportURL} from './runtime-import.js';
const state=page=>page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return readCollection();});
test('the bundled forty persist sample activity, show an honest explanation and do not restart on reload or quiet import',async({page})=>{
 await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();
 const initial=await state(page),events=initial.sparks.filter(s=>s.stellarActivity);expect(initial.sparks).toHaveLength(40);expect(events).toHaveLength(3);
 const spark=events.find(s=>s.stellarActivity.type==='rediscovery');await page.getByLabel('Search your Sparks',{exact:true}).fill(spark.title);await page.locator('.search-results').getByRole('button',{name:spark.title,exact:true}).click();await expect(page.locator('[data-stellar-description]')).toContainText('Example of Rediscovery');
 await page.reload();await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();expect((await state(page)).sparks.filter(s=>s.stellarActivity).map(s=>[s.id,s.stellarActivity])).toEqual(events.map(s=>[s.id,s.stellarActivity]));
 await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await page.getByLabel('Import collection file',{exact:true}).setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(initial))});await page.getByRole('button',{name:'Replace with imported collection',exact:true}).click();await expect.poll(async()=> (await state(page)).sparks.filter(s=>s.stellarActivity?.suppressed).length).toBe(3);
 await page.reload();await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();expect((await state(page)).sparks.filter(s=>s.stellarActivity?.suppressed)).toHaveLength(3);
});
test('original forty render their sample twinkles, intrinsic light and halos in both themes, with steady reduced motion',async({page})=>{
 await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();
 const rows=await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),{exampleCollection}=await import('/src/examples.js'),{buildThreads}=await import('/src/engine.js'),{createAtlasScene,updateAtlasScene,updateStellarAppearance,disposeAtlasScene}=await import('/src/atlas-scene.js'),{activitySignal,STELLAR}=await import('/src/stellar-activity.js'),{activityPhaseId}=await import('/src/stellar-events.js');
  const now=1800000000000,c=exampleCollection(now),host=document.createElement('div');host.style.cssText='width:1000px;height:700px';document.body.append(host);const rows=[];
  for(const theme of ['dark','light'])for(const id of ['example-0-9','example-3-7']){
   const scene=new THREE.Scene(),cache=createAtlasScene(scene,host),spark=c.sparks.find(s=>s.id===id),camera=new THREE.PerspectiveCamera(45,1000/700,.1,2000);camera.position.set(...spark.position);camera.position.z+=65;camera.lookAt(...spark.position);camera.updateMatrixWorld();
   const props={sparks:c.sparks,threads:buildThreads(c),constellations:[],theme,reducedMotion:false};updateAtlasScene(cache,props,null,null);updateStellarAppearance(cache,camera,700,1,now);const node=cache.renderedSparks.get(id),quiet=node.sphere.material.opacity,quietHalo=node.sprite.material.opacity,core=node.sphere.scale.x;
   const start=activitySignal({id:activityPhaseId(spark),at:spark.stellarActivity.at,now}).nextAt,pulse=updateStellarAppearance(cache,camera,700,1,start+STELLAR.twinkleDurationMs/2),peak=node.sphere.material.opacity,peakHalo=node.sprite.material.opacity;
   const halo=node.sprite.visible&&node.sprite.material.opacity>0;updateAtlasScene(cache,{...props,reducedMotion:true},null,null);const reduced=updateStellarAppearance(cache,camera,700,1,start+STELLAR.twinkleDurationMs/2);
   rows.push({theme,id,quiet,peak,quietHalo,peakHalo,halo,coreUnchanged:node.sphere.scale.x===core,reducedAnimating:reduced.animating,reducedHalo:node.sprite.visible,animating:pulse.animating});disposeAtlasScene(cache);
  }host.remove();return rows;
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 for(const row of rows){expect(row.peak).toBeGreaterThanOrEqual(row.quiet);expect(row.peakHalo).toBeGreaterThan(row.quietHalo);expect(row.halo).toBe(true);expect(row.animating).toBe(true);expect(row.coreUnchanged).toBe(true);expect(row.reducedAnimating).toBe(false);expect(row.reducedHalo).toBe(true);}await test.info().attach('example-stellar-states',{body:JSON.stringify(rows,null,2),contentType:'application/json'});
});
