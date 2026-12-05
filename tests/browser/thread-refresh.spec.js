import {test,expect} from '@playwright/test';import {runtimeImportURL} from './runtime-import.js';
test('clearing focus refreshes every Thread on the GPU while Rediscovery uses sparse color updates',async({page})=>{
 await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();
 const results=await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),{createAtlasScene,updateAtlasScene,updateStellarAppearance,disposeAtlasScene}=await import('/src/atlas-scene.js'),{emptyCollection,buildThreads}=await import('/src/engine.js');
  const now=Date.now(),texts=['Coastal stone courtyard architecture','Poetry language rhythm silence','Interface typography controls clarity','Botanical fern foliage growth'],sparks=Array.from({length:8},(_,i)=>({id:'refresh-'+i,type:'note',title:texts[Math.floor(i/2)],body:texts[Math.floor(i/2)],created:now-(90+i*3)*86400000,visits:[],position:[(Math.floor(i/2)-1.5)*24,(i%2?1:-1)*12,0]})),threads=buildThreads({...emptyCollection(),sparks}),first=threads.find(thread=>thread.source==='refresh-0'&&thread.target==='refresh-1');
  sparks[0].stellarActivity={version:1,type:'rediscovery',eventId:'refresh-discovery',at:now,initial:1,threadKey:first.key,evidence:first.evidence,cause:'chart'};
  const renderer=new THREE.WebGLRenderer({antialias:false}),target=new THREE.WebGLRenderTarget(640,400),camera=new THREE.PerspectiveCamera(45,640/400,.1,2000),host=document.createElement('div');host.style.cssText='width:640px;height:400px';document.body.append(host);renderer.setSize(640,400);renderer.setRenderTarget(target);camera.position.z=100;camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const pixels=scene=>{renderer.render(scene,camera);const data=new Uint8Array(640*400*4);renderer.readRenderTargetPixels(target,0,0,640,400,data);return data;},difference=(a,b)=>{let count=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])count++;return count;},rows=[];
  for(const theme of ['dark','light'])for(const simulateOldPartialUpload of [false,true]){
   renderer.setClearColor(theme==='dark'?0x0b0c0e:0xf9f9f7);const props={sparks,threads,constellations:[],theme,reducedMotion:true},scene=new THREE.Scene(),cache=createAtlasScene(scene,host);updateAtlasScene(cache,{...props,focusedIds:['refresh-0','refresh-1']},null,null);updateStellarAppearance(cache,camera,400,1,now+2000);const focused=pixels(scene);
   updateAtlasScene(cache,{...props,focusedIds:null},null,null);if(simulateOldPartialUpload)cache.lineFullUpdatePending=false;updateStellarAppearance(cache,camera,400,1,now+2000);const restored=pixels(scene);
   const referenceScene=new THREE.Scene(),reference=createAtlasScene(referenceScene,host);updateAtlasScene(reference,props,null,null);updateStellarAppearance(reference,camera,400,1,now+2000);const expected=pixels(referenceScene);
   rows.push({theme,simulateOldPartialUpload,remainingStalePixels:difference(restored,expected),focusChangedPixels:difference(focused,expected),threadCount:threads.length});disposeAtlasScene(cache);disposeAtlasScene(reference);
  }
  renderer.setRenderTarget(null);target.dispose();renderer.dispose();host.remove();return rows;
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 for(const result of results){expect(result.focusChangedPixels).toBeGreaterThan(0);expect(result.threadCount).toBeGreaterThanOrEqual(4);if(result.simulateOldPartialUpload)expect(result.remainingStalePixels).toBeGreaterThan(0);else expect(result.remainingStalePixels).toBe(0);}
 await test.info().attach('gpu-thread-restoration',{body:JSON.stringify(results,null,2),contentType:'application/json'});
});
