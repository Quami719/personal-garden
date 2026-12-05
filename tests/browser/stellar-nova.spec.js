import {test,expect} from '@playwright/test';
import {runtimeImportURL} from './runtime-import.js';
import {writeFile} from 'node:fs/promises';
test('distant bursts render four nova rays, fade smoothly nearby, pool sprites and remain steady with reduced motion',async({page})=>{
 await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();
 const rows=await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),{createAtlasScene,updateAtlasScene,updateStellarAppearance,disposeAtlasScene}=await import('/src/atlas-scene.js'),{activitySignal,STELLAR}=await import('/src/stellar-activity.js'),{chartActivity,activityPhaseId}=await import('/src/stellar-events.js');
  const {advanceToTwinkle}=await import('/tests/browser/stellar-clock.js');const at=1800000000000,spark={id:'nova-fixture',title:'Distant twinkle',type:'note',body:'',created:at,visits:[],position:[0,0,0]};spark.stellarActivity=chartActivity(spark);const start=activitySignal({id:activityPhaseId(spark),at,now:at}).nextAt,now=start+STELLAR.twinkleDurationMs/2,host=document.createElement('div');host.style.cssText='width:512px;height:512px';document.body.append(host);
  const camera=new THREE.PerspectiveCamera(45,1,.1,2000),renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true}),target=new THREE.WebGLRenderTarget(512,512);renderer.setSize(512,512);const rows=[];
  for(const theme of ['dark','light']){
   const scene=new THREE.Scene(),cache=createAtlasScene(scene,host),props={sparks:[spark],threads:[],constellations:[],theme,reducedMotion:false};updateAtlasScene(cache,props,null,null);camera.position.set(0,0,255);camera.lookAt(0,0,0);camera.updateMatrixWorld();renderer.setClearColor(theme==='dark'?0x0b0c0e:0xf9f9f7);const peak=advanceToTwinkle(updateStellarAppearance,cache,camera,512,1,at,spark.id),pulse=peak.state;renderer.setRenderTarget(target);renderer.render(scene,camera);const pixels=new Uint8Array(512*512*4);renderer.readRenderTargetPixels(target,0,0,512,512,pixels);
   const contrast=(x,y)=>{let sum=0,count=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const offset=((Math.round(y)+dy)*512+Math.round(x)+dx)*4;sum+=theme==='dark'?pixels[offset]-11:249-pixels[offset];count++;}return sum/count;};
   let axes=0,diagonals=0;for(const radius of [7,9,11]){const d=radius/Math.sqrt(2);for(const sign of [-1,1]){axes+=contrast(255.5+sign*radius,255.5)+contrast(255.5,255.5+sign*radius);diagonals+=contrast(255.5+sign*d,255.5+d)+contrast(255.5+sign*d,255.5-d);}}axes/=12;diagonals/=12;
   renderer.setRenderTarget(null);renderer.render(scene,camera);const image=renderer.domElement.toDataURL('image/png'),pool=cache.novaSprites[0],farCount=cache.novaSprites.filter(sprite=>sprite.visible).length;
   updateStellarAppearance(cache,camera,512,1,peak.now+4000);const restingCount=cache.novaSprites.filter(sprite=>sprite.visible).length;advanceToTwinkle(updateStellarAppearance,cache,camera,512,1,peak.now+4000,spark.id);const reused=cache.novaSprites[0]===pool&&cache.novaSprites.length===1;
   updateAtlasScene(cache,{...props,reducedMotion:true},null,null);const reduced=updateStellarAppearance(cache,camera,512,1,peak.now),staticCount=cache.novaSprites.filter(sprite=>sprite.visible).length;
   camera.position.z=65;camera.updateMatrixWorld();updateStellarAppearance(cache,camera,512,1,peak.now);const nearCount=cache.novaSprites.filter(sprite=>sprite.visible).length;camera.position.z=500;camera.updateMatrixWorld();updateStellarAppearance(cache,camera,512,1,peak.now);const beyondCount=cache.novaSprites.filter(sprite=>sprite.visible).length;
   rows.push({theme,axes,diagonals,pulse,farCount,restingCount,reused,reduced,staticCount,nearCount,beyondCount,image});disposeAtlasScene(cache);
  }target.dispose();renderer.dispose();host.remove();return rows;
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 for(const row of rows){await writeFile(test.info().outputPath(row.theme+'-nova.png'),Buffer.from(row.image.split(',')[1],'base64'));delete row.image;}
 await test.info().attach('nova-rendering',{body:JSON.stringify(rows,null,2),contentType:'application/json'});
 for(const row of rows){expect(row.axes-row.diagonals).toBeGreaterThan(.5);expect(row.pulse.animating).toBe(true);expect(row.farCount).toBe(1);expect(row.restingCount).toBe(0);expect(row.reused).toBe(true);expect(row.reduced.animating).toBe(false);expect(row.staticCount).toBe(1);expect(row.nearCount).toBe(0);expect(row.beyondCount).toBe(0);}
});
