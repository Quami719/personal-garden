import {test,expect} from '@playwright/test';
import {runtimeImportURL} from './runtime-import.js';
test.use({video:'on'});
test('actual Three scene applies bounded perspective, selective halos and equivalent theme attention',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 const result=await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),{createAtlasScene,updateAtlasScene,updateStellarAppearance,disposeAtlasScene}=await import('/src/atlas-scene.js');
  const host=document.createElement('div');host.style.cssText='position:fixed;width:800px;height:600px';document.body.append(host);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,800/600,.01,2000),cache=createAtlasScene(scene,host),sparks=[{id:'ordinary',title:'Ordinary',type:'note',body:'',created:0,visits:[],position:[0,0,0]},{id:'neighbour',title:'Neighbour',type:'note',body:'',created:0,visits:[],position:[2,0,0]}],props={sparks,threads:[],constellations:[],theme:'dark',selected:'ordinary',refinementConfig:{spatial:false}};
  const frames=[];
  for(const theme of ['dark','light'])for(const distance of [300,100,1]){
   updateAtlasScene(cache,{...props,theme},null,null);camera.position.set(0,0,distance);camera.lookAt(0,0,0);camera.updateMatrixWorld();updateStellarAppearance(cache,camera,600);
   const node=cache.renderedSparks.get('ordinary'),quiet=cache.renderedSparks.get('neighbour'),pixelsPerWorld=600/(2*Math.tan(camera.fov*Math.PI/360)*distance);
   frames.push({theme,distance,radius:node.sphere.scale.x*pixelsPerWorld,haloRadius:node.sprite.scale.x*pixelsPerWorld/2,opacity:node.sprite.material.opacity,selectedHalo:node.sprite.visible,quietHalo:quiet.sprite.visible});
  }
  disposeAtlasScene(cache);host.remove();return frames;
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 for(const frame of result){expect(frame.radius).toBeLessThanOrEqual(9.00001);expect(frame.haloRadius).toBeLessThanOrEqual(22.00001);expect(frame.selectedHalo).toBe(true);expect(frame.quietHalo).toBe(false);}
 for(const theme of ['dark','light']){const frames=result.filter(frame=>frame.theme===theme);expect(frames[1].opacity).toBeGreaterThan(frames[0].opacity);expect(frames[1].radius).toBeGreaterThan(frames[0].radius);expect(frames[2].radius).toBeGreaterThanOrEqual(frames[1].radius);}
 for(const name of ['Night Sky','Ink']){
  await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await page.getByRole('button',{name,exact:true}).click();await page.getByRole('button',{name:'Close dialog',exact:true}).click();await page.waitForTimeout(1400);await page.screenshot({path:test.info().outputPath(`${name}-overview.png`)});
  await page.locator('.constellation-label:visible').first().click();await page.waitForTimeout(1600);await page.screenshot({path:test.info().outputPath(`${name}-exploration.png`)});
  await page.getByRole('button',{name:'Reset camera to full Atlas',exact:true}).click();
  const title=await page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return (await readCollection()).sparks.find(spark=>spark.type==='note').title;});
  await page.getByLabel('Search your Sparks',{exact:true}).fill(title);await page.getByRole('button',{name:title,exact:true}).click();await page.getByLabel('Search your Sparks',{exact:true}).fill('');await page.waitForTimeout(1800);await page.screenshot({path:test.info().outputPath(`${name}-selected.png`)});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(1200);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:test.info().outputPath(`${name}-selected-mobile.png`)});
  await page.getByRole('button',{name:'Close Spark details',exact:true}).click();await page.setViewportSize({width:1280,height:720});await page.getByRole('button',{name:'Reset camera to full Atlas',exact:true}).click();
 }
});
