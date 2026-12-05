import {test,expect} from '@playwright/test';
import {runtimeImportURL} from './runtime-import.js';
import {writeFile} from 'node:fs/promises';
import sharp from 'sharp';
test('stellar visibility at overview and close range preserves bounded cores in both themes',async({page})=>{
 await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();
 const captures=await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),{exampleCollection}=await import('/src/examples.js'),{buildThreads}=await import('/src/engine.js'),{atlasOverviewDistance}=await import('/src/spatial-layout.js'),{STELLAR,activitySignal}=await import('/src/stellar-activity.js'),{activityPhaseId}=await import('/src/stellar-events.js'),{createAtlasScene,updateAtlasScene,updateStellarAppearance,disposeAtlasScene}=await import('/src/atlas-scene.js');
  const {advanceToTwinkle}=await import('/tests/browser/stellar-clock.js');const now=1800000000000,c=exampleCollection(now),threads=buildThreads(c),spark=c.sparks.find(s=>s.id==='example-0-9'),width=1000,height=700,host=document.createElement('div');host.style.cssText=`width:${width}px;height:${height}px`;document.body.append(host);
  const camera=new THREE.PerspectiveCamera(45,width/height,.1,2000),renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(width,height);const captures=[],overview=atlasOverviewDistance(c.sparks,width/height,45),event=spark.stellarActivity,start=activitySignal({id:activityPhaseId(spark),at:event.at,now}).nextAt;
  for(const theme of ['dark','light'])for(const view of ['overview','close']){
   const scene=new THREE.Scene(),cache=createAtlasScene(scene,host),distance=view==='overview'?overview:65,center=view==='overview'?new THREE.Vector3():new THREE.Vector3(...spark.position);camera.position.copy(center).add(new THREE.Vector3(0,0,distance));camera.lookAt(center);camera.updateMatrixWorld();scene.fog.near=Math.max(10,distance*.8);scene.fog.far=distance+350;renderer.setClearColor(theme==='dark'?0x0b0c0e:0xf9f9f7);
   for(const phase of ['rest','peak','selected']){
    updateAtlasScene(cache,{sparks:c.sparks,threads,constellations:[],theme,reducedMotion:false,selected:phase==='selected'?spark.id:null},null,null);
    if(phase==='peak')advanceToTwinkle(updateStellarAppearance,cache,camera,height,overview/255,now,spark.id);else updateStellarAppearance(cache,camera,height,overview/255,now);renderer.render(scene,camera);const node=cache.renderedSparks.get(spark.id),projected=new THREE.Vector3(...spark.position).project(camera),pixelsPerWorld=height/(2*Math.tan(camera.fov*Math.PI/360)*(camera.position.z-spark.position[2]));
    captures.push({name:`${theme}-${view}-${phase}`,x:(projected.x+1)*width/2,y:(1-projected.y)*height/2,coreRadius:node.sphere.scale.x*pixelsPerWorld,haloOpacity:node.sprite.material.opacity,novaCount:cache.novaSprites.filter(sprite=>sprite.visible).length,haloRadius:node.sprite.scale.x*pixelsPerWorld/2,image:renderer.domElement.toDataURL('image/png')});
   }disposeAtlasScene(cache);
  }renderer.dispose();host.remove();return captures;
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 for(const capture of captures){expect(capture.coreRadius).toBeLessThanOrEqual(9.00001);expect(capture.haloRadius).toBeLessThanOrEqual(22.00001);await writeFile(test.info().outputPath(capture.name+'.png'),Buffer.from(capture.image.split(',')[1],'base64'));delete capture.image;}
 // Check actual halo pixels away from the already-white/dark core. A
 // mathematically nonzero opacity alone did not catch the former invisibility.
 for(const theme of ['dark','light']){
  const rest=captures.find(c=>c.name===theme+'-overview-rest'),peak=captures.find(c=>c.name===theme+'-overview-peak');
  const a=await sharp(test.info().outputPath(rest.name+'.png')).removeAlpha().raw().toBuffer({resolveWithObject:true}),b=await sharp(test.info().outputPath(peak.name+'.png')).removeAlpha().raw().toBuffer();
  const inner=Math.max(peak.coreRadius+1,peak.haloRadius*.4),outer=peak.haloRadius*.85;let total=0,count=0;
  for(let y=Math.floor(peak.y-outer);y<=Math.ceil(peak.y+outer);y++)for(let x=Math.floor(peak.x-outer);x<=Math.ceil(peak.x+outer);x++){
   const radius=Math.hypot(x-peak.x,y-peak.y);if(radius<inner||radius>outer)continue;const offset=(y*a.info.width+x)*3;total+=Math.abs(a.data[offset]-b[offset]);count++;
  }
  peak.haloPixelChange=total/count;expect(peak.haloPixelChange).toBeGreaterThan(1);
 }
 await writeFile(test.info().outputPath('visibility.json'),JSON.stringify(captures,null,2));
 await test.info().attach('stellar-visibility',{body:JSON.stringify(captures,null,2),contentType:'application/json'});
});
