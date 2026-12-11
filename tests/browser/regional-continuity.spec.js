import {test,expect} from '@playwright/test';
import {runtimeImportURL} from './runtime-import.js';

for(const theme of ['dark','light'])test(`Regional continuity renders independently of stellar halos in ${theme}`,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 const result=await page.evaluate(async({theme,threeUrl})=>{
  const THREE=await import(threeUrl),{createAtlasScene,updateAtlasScene,updateStellarAppearance,disposeAtlasScene}=await import('/src/atlas-scene.js'),{exampleCollection}=await import('/src/examples.js'),{buildThreads,buildConstellations}=await import('/src/engine.js'),{CHROMATIC}=await import('/src/atlas-chromatic.js'),{STELLAR}=await import('/src/stellar-activity.js');
  const now=Date.UTC(2026,11,9,18),c=exampleCollection(now),sparks=c.sparks.map(({stellarActivity,...s})=>s),threads=buildThreads(c),constellations=buildConstellations(sparks,threads),host=document.createElement('div');host.style.cssText='position:fixed;inset:0;width:800px;height:600px';document.body.append(host);
  const renderer=new THREE.WebGLRenderer({antialias:true}),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,800/600,.1,2000),cache=createAtlasScene(scene,host);renderer.setSize(800,600);renderer.setClearColor(theme==='dark'?0x0b0c0e:0xf9f9f7);host.append(renderer.domElement);camera.position.z=150;camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const snapshots=[];
  try{
   const oldMap=document.createElement('canvas');oldMap.width=oldMap.height=64;const ctx=oldMap.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);for(const [p,a] of [[0,.85],[STELLAR.haloInnerFalloff,STELLAR.haloShoulderAlpha],[STELLAR.haloOuterFalloff,STELLAR.haloOuterAlpha],[1,0]])g.addColorStop(p,`rgba(255,255,255,${a})`);ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
   const pixels=canvas=>Array.from(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data),haloUnchanged=JSON.stringify(pixels(oldMap))===JSON.stringify(pixels(cache.glow.image));
   const sample=(canvas,f)=>canvas.getContext('2d').getImageData(Math.floor(canvas.width*(.5+.5*f)),canvas.height/2,1,1).data[3];
   const broaderFalloff=sample(cache.regionalField.image,.6)>sample(cache.glow.image,.6);
   for(const batch of [true,false]){
    const props={sparks,threads,constellations,theme,reducedMotion:true,settings:{chromaticAffinity:true},refinementConfig:{batch}};updateAtlasScene(cache,props,null,null);updateStellarAppearance(cache,camera,600,1,now);renderer.render(scene,camera);
    const visible=cache.stellarProjection.frames.filter(f=>f.node.region?.visible);snapshots.push({batch,visible:visible.length,opacityBounded:visible.every(f=>f.node.region.material.opacity<=.03),radiiMatch:visible.every(({node,depth})=>{const ppu=600/(2*Math.tan(camera.fov*Math.PI/360)*depth),expected=Math.min(72,Math.max(node.stellar.appearance.radius*4,node.semanticSpacing*.55)*ppu)*2.3;return Math.abs(node.region.scale.x*ppu/2-expected)<1e-9;}),separateMaps:[...cache.renderedSparks.values()].every(n=>(!n.region||n.region.material.map===cache.regionalField)&&n.sprite.material.map===(theme==='dark'?cache.glow:cache.ink)),shaderSeparate:!batch||cache.regionalBatch.mesh.material.uniforms.regionalMap.value===cache.regionalField&&cache.batch.mesh.material.uniforms.haloMap.value===cache.glow&&cache.regionalBatch.mesh.renderOrder<cache.batch.mesh.renderOrder});
    updateAtlasScene(cache,{...props,settings:{chromaticAffinity:false}},null,null);updateStellarAppearance(cache,camera,600,1,now);if([...cache.renderedSparks.values()].some(n=>n.region?.visible))throw Error('Chromatic Off left a field visible');
   }
   return {haloUnchanged,broaderFalloff,snapshots,opacity:CHROMATIC.regionalOpacity};
  }finally{disposeAtlasScene(cache);renderer.dispose();host.remove();}
 },{theme,threeUrl:await runtimeImportURL(page,'/src/Atlas.jsx','/three.js')});
 expect(result.opacity).toBe(.03);expect(result.haloUnchanged).toBe(true);expect(result.broaderFalloff).toBe(true);for(const state of result.snapshots){expect(state.visible).toBeGreaterThan(0);expect(state.opacityBounded).toBe(true);expect(state.radiiMatch).toBe(true);expect(state.separateMaps).toBe(true);expect(state.shaderSeparate).toBe(true);}expect(errors).toEqual([]);
});

test('regional color remains continuous through camera motion, core changes and viewport-edge crossings',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 const result=await page.evaluate(async threeUrl=>{
  const THREE=await import(threeUrl),api=await import('/src/atlas-scene.js'),{exampleCollection}=await import('/src/examples.js'),{buildThreads,buildConstellations}=await import('/src/engine.js');
  const now=Date.UTC(2026,11,9,18),c=exampleCollection(now),sparks=c.sparks.map(({stellarActivity,...s})=>s),threads=buildThreads(c),constellations=buildConstellations(sparks,threads),host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;width:800px;height:600px';document.body.append(host);const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,800/600,.1,2000),cache=api.createAtlasScene(scene,host);
  try{
   api.updateAtlasScene(cache,{sparks,threads,constellations,theme:'light',settings:{chromaticAffinity:true},reducedMotion:true},null,null);
   let previous,maxStep=0,switches=0,centers,stableCenters=true;const anchors=[...cache.renderedSparks.values()].map(n=>n.sphere.position.toArray());
   for(let i=0;i<=240;i++){const angle=(i-120)*.001;camera.position.set(Math.sin(angle)*255,0,Math.cos(angle)*255);camera.lookAt(0,0,0);camera.updateMatrixWorld();api.updateStellarAppearance(cache,camera,600,1,now+i*16);const current=[...cache.renderedSparks.values()].map(n=>n.region?.visible?n.region.material.opacity:0);if(previous)for(let j=0;j<current.length;j++){maxStep=Math.max(maxStep,Math.abs(current[j]-previous[j]));if((current[j]>0)!==(previous[j]>0))switches++;}previous=current;const data=Array.from(cache.regionalBatch.mesh.geometry.attributes.fieldCenter.array);if(centers&&JSON.stringify(data)!==JSON.stringify(centers))stableCenters=false;centers=data;}
   const geometry=cache.regionalBatch.mesh.geometry,alpha=Array.from(geometry.attributes.fieldOpacity.array),versions=()=>Object.values(geometry.attributes).filter(a=>a.isInstancedBufferAttribute).map(a=>a.version),beforeVersions=versions();
   for(const n of cache.renderedSparks.values()){n.sphere.material.opacity=.01;n.sphere.scale.setScalar(20);n.sprite.material.opacity=.95;n.sprite.scale.setScalar(50);}
   cache.regionalBatch.update(camera,600,cache.stellarProjection);const independent=JSON.stringify(alpha)===JSON.stringify(Array.from(geometry.attributes.fieldOpacity.array)),noIdleUploads=JSON.stringify(versions())===JSON.stringify(beforeVersions);
   const source=[...cache.renderedSparks.values()].find(n=>n.region),p=source.sphere.position,shift=1.05*Math.tan(camera.fov*Math.PI/360)*100*camera.aspect;camera.position.set(p.x-shift,p.y,p.z+100);camera.lookAt(p.x-shift,p.y,p.z);camera.updateMatrixWorld();api.updateStellarAppearance(cache,camera,600,1,now+5000);const frame=cache.stellarProjection.frames.find(f=>f.node===source);
   return {maxStep,switches,stableCenters,independent,noIdleUploads,retainedOffscreenField:!frame.visible&&frame.renderVisible&&source.region.visible,anchorsPreserved:JSON.stringify(anchors)===JSON.stringify([...cache.renderedSparks.values()].map(n=>n.sphere.position.toArray()))};
  }finally{api.disposeAtlasScene(cache);host.remove();}
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 expect(result.maxStep).toBeLessThan(.0001);expect(result.switches).toBe(0);expect(result.stableCenters).toBe(true);expect(result.independent).toBe(true);expect(result.noIdleUploads).toBe(true);expect(result.retainedOffscreenField).toBe(true);expect(result.anchorsPreserved).toBe(true);
});

test('saturation changes regional pigment without changing cores, halos, opacity or field geometry',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 const rows=await page.evaluate(async threeUrl=>{
  const THREE=await import(threeUrl),api=await import('/src/atlas-scene.js'),{exampleCollection}=await import('/src/examples.js'),{buildThreads,buildConstellations}=await import('/src/engine.js'),{srgbToLab}=await import('/src/atlas-chromatic.js'),c=exampleCollection(),sparks=c.sparks.map(({stellarActivity,...s})=>s),threads=buildThreads(c),constellations=buildConstellations(sparks,threads),host=document.createElement('div');host.style.cssText='width:800px;height:600px';document.body.append(host);const scene=new THREE.Scene(),cache=api.createAtlasScene(scene,host),camera=new THREE.PerspectiveCamera(45,800/600,.1,2000),rows=[];camera.position.z=150;camera.lookAt(0,0,0);camera.updateMatrixWorld();
  try{for(const theme of ['dark','light'])for(const chromaticSaturation of [0,1,2]){api.updateAtlasScene(cache,{sparks,threads,constellations,theme,reducedMotion:true,settings:{chromaticSaturation}},null,null);api.updateStellarAppearance(cache,camera,600,1,1700000000000);const nodes=[...cache.renderedSparks.values()],protectedState=JSON.stringify(nodes.map(n=>[n.sphere.position.toArray(),n.sphere.scale.toArray(),n.sphere.material.opacity,n.sphere.material.color.toArray(),n.sprite.scale.toArray(),n.sprite.material.opacity,n.sprite.material.color.toArray(),n.region?.scale.toArray(),n.region?.material.opacity]));const chroma=nodes.filter(n=>n.region).reduce((s,n)=>{const lab=srgbToLab(n.region.material.color.clone().convertLinearToSRGB().toArray());return s+Math.hypot(lab[1],lab[2]);},0);rows.push({theme,chromaticSaturation,protectedState,chroma});}return rows;}finally{api.disposeAtlasScene(cache);host.remove();}
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 for(const theme of ['dark','light']){const values=rows.filter(r=>r.theme===theme);expect(values[1].protectedState).toBe(values[0].protectedState);expect(values[2].protectedState).toBe(values[0].protectedState);expect(values[0].chroma).toBeLessThan(.00001);expect(values[2].chroma).toBeGreaterThan(values[1].chroma+.001);}
});
