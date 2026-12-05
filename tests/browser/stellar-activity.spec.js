import {test,expect} from '@playwright/test';
import {runtimeImportURL} from './runtime-import.js';
test.use({video:'on'});
const current=page=>page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return readCollection();});

test('new Chart activity survives reload unchanged, then an explicit import remains quiet',async({page})=>{
 await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).click();await page.getByLabel('Title optional',{exact:true}).fill('Stellar persistence fixture');await page.getByRole('dialog').getByRole('button',{name:'Chart',exact:true}).click();await expect(page.locator('[data-stellar-description]')).toContainText('Recently charted');
 const saved=await current(page),spark=saved.sparks.find(s=>s.title==='Stellar persistence fixture');expect(spark.stellarActivity).toMatchObject({version:1,type:'chart',eventId:'chart:'+spark.id,at:spark.created,initial:1});expect(saved.sparks.filter(s=>s.stellarActivity&&!s.stellarActivity.eventId.startsWith('example:'))).toHaveLength(1);
 await page.reload();await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();expect((await current(page)).sparks.find(s=>s.id===spark.id).stellarActivity).toEqual(spark.stellarActivity);
 await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await page.getByLabel('Import collection file',{exact:true}).setInputFiles({name:'activity.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});await page.getByRole('button',{name:'Replace with imported collection',exact:true}).click();await expect.poll(async()=> (await current(page)).sparks.find(s=>s.id===spark.id).stellarActivity.suppressed).toBe(true);await page.reload();await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();expect((await current(page)).sparks.find(s=>s.id===spark.id).stellarActivity).toEqual({...spark.stellarActivity,suppressed:true});
});

test('real Atlas rendering wakes for a visible burst, sleeps between events and stops while inactive or reduced',async({page})=>{
 await page.addInitScript(()=>{const realNow=Date.now.bind(Date);let offset=0;Date.now=()=>realNow()+offset;window.__setStellarNow=now=>offset=now-realNow();window.__stellarFrames=0;const clear=WebGL2RenderingContext.prototype.clear;WebGL2RenderingContext.prototype.clear=function(mask){if(mask&this.COLOR_BUFFER_BIT)window.__stellarFrames++;return clear.call(this,mask);};});
 await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).click();await page.getByLabel('Title optional',{exact:true}).fill('Visible activity fixture');await page.getByRole('dialog').getByRole('button',{name:'Chart',exact:true}).click();await page.getByText('Charted.',{exact:true}).waitFor();await page.reload();await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();
 const frames=()=>page.evaluate(()=>window.__stellarFrames),settle=()=>expect.poll(async()=>{const before=await frames();await page.waitForTimeout(400);return (await frames())-before;},{timeout:30000}).toBe(0);
 await settle();
 const beginBurst=()=>page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js'),{activitySignal}=await import('/src/stellar-activity.js'),{activityPhaseId}=await import('/src/stellar-events.js'),spark=(await readCollection()).sparks.find(s=>s.title==='Visible activity fixture'),event=spark.stellarActivity;let now=Date.now(),signal=activitySignal({id:activityPhaseId(spark,event),at:event.at,initial:event.initial,now});if(signal.animating){now=signal.nextAt+1;signal=activitySignal({id:activityPhaseId(spark,event),at:event.at,initial:event.initial,now});}if(!signal.nextAt)throw Error('Expected future event');window.__setStellarNow(signal.nextAt+100);return event;});
 await beginBurst();await page.setViewportSize({width:1279,height:720});const starting=await frames();await expect.poll(frames,{timeout:5000}).toBeGreaterThan(starting+2);await page.waitForTimeout(3500);await settle();const stopped=await frames();await page.waitForTimeout(500);expect(await frames()).toBe(stopped);
 await page.getByRole('button',{name:'Garden',exact:true}).click();await beginBurst();const inactive=await frames();await page.waitForTimeout(500);expect(await frames()).toBe(inactive);await page.getByRole('button',{name:'Atlas',exact:true}).click();await expect.poll(frames).toBeGreaterThan(inactive);
 await page.emulateMedia({reducedMotion:'reduce'});await settle();await beginBurst();await page.setViewportSize({width:1280,height:720});await settle();const reduced=await frames();await page.waitForTimeout(500);expect(await frames()).toBe(reduced);
 await page.screenshot({path:test.info().outputPath('reduced-static-activity.png')});
});

test('actual Three scene budgets simultaneous events, retains cores and distances, and translates activity into Ink outlines',async({page})=>{
 await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();
 const report=await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),{createAtlasScene,updateAtlasScene,updateStellarAppearance,disposeAtlasScene}=await import('/src/atlas-scene.js'),{chartActivity}=await import('/src/stellar-events.js'),{activitySignal,STELLAR}=await import('/src/stellar-activity.js');
  const host=document.createElement('div');host.style.cssText='position:fixed;width:800px;height:600px';document.body.append(host);const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,800/600,.1,2000),cache=createAtlasScene(scene,host),now=1700000000000;
  const sparks=Array.from({length:1000},(_,index)=>{const id='activity-'+index,eventId='chart:'+id,offset=activitySignal({id:eventId+':'+id,at:0,now:0}).nextAt,created=now-offset-STELLAR.twinkleDurationMs/2,spark={id,type:'note',title:id,body:'',visits:[],created,position:[(index%20-10)*4,(Math.floor(index/20)%10-5)*4,Math.floor(index/200)*2]};return {...spark,stellarActivity:chartActivity(spark)};});
  const reports=[];
  for(const theme of ['dark','light']){
   const props={sparks,threads:[],constellations:[],theme,reducedMotion:false};updateAtlasScene(cache,props,null,null);camera.position.set(0,0,100);camera.lookAt(0,0,0);camera.updateMatrixWorld();const state=updateStellarAppearance(cache,camera,600,1,now),nodes=[...cache.renderedSparks.values()],peak=nodes.filter(node=>node.sprite.visible).length,radii=nodes.map(node=>node.sphere.scale.x);
   const reducedProps={...props,reducedMotion:true};updateAtlasScene(cache,reducedProps,null,null);const reduced=updateStellarAppearance(cache,camera,600,1,now);const reducedVisible=nodes.filter(node=>node.sprite.visible).length;
   const quietProps={...props,sparks:sparks.map(({stellarActivity,...spark})=>spark)};updateAtlasScene(cache,quietProps,null,null);updateStellarAppearance(cache,camera,600,1,now);const quietRadii=nodes.map(node=>node.sphere.scale.x);
   updateAtlasScene(cache,props,null,null);camera.position.set(0,0,500);camera.updateMatrixWorld();const far=updateStellarAppearance(cache,camera,600,1,now);
   reports.push({theme,state,reduced,reducedVisible,peak,coreCount:cache.renderedSparks.size,unchangedSize:JSON.stringify(radii)===JSON.stringify(quietRadii),far});
  }
  disposeAtlasScene(cache);host.remove();return reports;
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 for(const row of report){expect(row.coreCount).toBe(1000);expect(row.peak).toBeGreaterThan(0);expect(row.peak).toBeLessThanOrEqual(8);expect(row.reducedVisible).toBeGreaterThan(0);expect(row.reducedVisible).toBeLessThanOrEqual(8);expect(row.unchangedSize).toBe(true);expect(row.state.animating).toBe(true);expect(row.reduced.animating).toBe(false);expect(row.far).toEqual({animating:false,nextAt:null});}
 await test.info().attach('actual-scene-budget',{body:JSON.stringify(report,null,2),contentType:'application/json'});
});
