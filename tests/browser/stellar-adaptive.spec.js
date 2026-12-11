import {test,expect} from '@playwright/test';
import {runtimeImportURL} from './runtime-import.js';

test('actual renderer uses viewport rates, screen density, independent envelopes and static reduced motion without changing data',async({page})=>{
 await page.goto('/');await page.locator('.atlas-canvas canvas').waitFor();
 const rows=await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),api=await import('/src/atlas-scene.js'),{STELLAR}=await import('/src/stellar-activity.js');
  const host=document.createElement('div');host.style.cssText='width:800px;height:600px';document.body.append(host);const rows=[],epoch=1800000000000;
  for(const theme of ['dark','light'])for(const overlapping of [false,true]){
   const sparks=Array.from({length:20},(_,i)=>({id:'render-'+i,title:'Synthetic',type:'note',body:'',created:epoch,visits:[],position:overlapping?[i*.001,0,i*.1]:[(i%5-2)*8,(Math.floor(i/5)-1.5)*8,0],stellarActivity:{version:1,type:'chart',eventId:'chart:render-'+i,at:epoch,initial:1}}));
   const before=JSON.stringify(sparks),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,800/600,.1,2000),cache=api.createAtlasScene(scene,host),props={sparks,threads:[],constellations:[],theme,reducedMotion:false,refinementConfig:{spatial:false},settings:{chromaticAffinity:false},stellarConfig:{...STELLAR,ambientEnabled:false}};
   api.updateAtlasScene(cache,props,null,null);camera.position.z=55;camera.lookAt(0,0,0);let starts=0,peak=0,maxHalo=0,firstPulse=null,restSize=null;
   for(let t=0;t<=60000;t+=50){api.updateStellarAppearance(cache,camera,600,1,epoch+t);const d=cache.stellarDiagnostic;starts+=d.started.length;peak=Math.max(peak,d.activeCount);
    for(const n of cache.renderedSparks.values()){const pixels=600/(2*Math.tan(Math.PI/8)*(camera.position.z-n.sphere.position.z));maxHalo=Math.max(maxHalo,n.sprite.scale.x*pixels/2);}
    const pulse=[...d.signals.entries()].find(([,s])=>s.pulse>.8);if(pulse&&!firstPulse){firstPulse={id:pulse[0],opacity:cache.renderedSparks.get(pulse[0]).sphere.material.opacity};restSize=cache.renderedSparks.get(pulse[0]).sphere.scale.x;}
   }
   api.updateAtlasScene(cache,{...props,reducedMotion:true},null,null);const reduced=api.updateStellarAppearance(cache,camera,600,1,epoch+60001),staticCount=[...cache.renderedSparks.values()].filter(n=>n.sprite.visible).length;
   const unchangedSize=firstPulse?cache.renderedSparks.get(firstPulse.id).sphere.scale.x===restSize:false;
   rows.push({theme,overlapping,starts,peak,maxHalo,reduced,staticCount,unchangedSize,dataUnchanged:before===JSON.stringify(sparks)});api.disposeAtlasScene(cache);
  }host.remove();return rows;
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 for(const r of rows){expect(r.starts).toBeGreaterThan(5);expect(r.starts).toBeLessThanOrEqual(21);expect(r.peak).toBeLessThanOrEqual(r.overlapping?1:2);expect(r.maxHalo).toBeLessThanOrEqual(22.0001);expect(r.reduced.animating).toBe(false);expect(r.staticCount).toBeLessThanOrEqual(2);expect(r.unchangedSize).toBe(true);expect(r.dataUnchanged).toBe(true);}
 await test.info().attach('actual-adaptive-renderer',{body:JSON.stringify(rows,null,2),contentType:'application/json'});
});

test('development laboratory has isolated synthetic controls and no production collection mutations',async({page})=>{
 await page.goto('/');await page.locator('.atlas-canvas canvas').waitFor();const before=await page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return JSON.stringify(await readCollection());});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/dev/stellar');await expect(page.getByLabel('Reduced motion',{exact:true})).toBeChecked();await expect(page.getByRole('heading',{name:'Stellar activity laboratory'})).toBeVisible();await expect(page.locator('.lab-canvas canvas')).toHaveCount(2);await expect(page.getByLabel('Fresh interval (seconds)',{exact:true})).toHaveValue('8');await expect(page.getByLabel('Scene events per minute',{exact:true})).toHaveValue('20');
 await page.getByLabel('Preset',{exact:true}).selectOption('Overlapping depths');await page.getByLabel('Activity age (hours)',{exact:true}).fill('48');await page.getByLabel('Theme',{exact:true}).selectOption('light');await page.getByLabel('Reduced motion',{exact:true}).check();await page.getByRole('button',{name:'Advance 4 seconds'}).click();await page.waitForTimeout(600);
 const after=await page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return JSON.stringify(await readCollection());});expect(after).toBe(before);
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:test.info().outputPath('laboratory-mobile-ink.png'),fullPage:true});
});

test('identical-scene comparative recordings cover sparse and dense activity in both themes',async({browser,browserName})=>{
 test.skip(browserName!=='chromium','Cross-engine functional renderer coverage is above; comparative recordings use one controlled browser.');test.setTimeout(180000);
 const reports=[];
 for(const theme of ['dark','light'])for(const preset of ['One active','Dispersed thirteen','Dense twenty']){
  const context=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:test.info().outputPath('recordings'),size:{width:1440,height:900}}}),page=await context.newPage();await page.goto('/dev/stellar');await page.getByRole('heading',{name:'Stellar activity laboratory'}).waitFor();
  await page.getByLabel('Theme',{exact:true}).selectOption(theme);await page.getByLabel('Preset',{exact:true}).selectOption(preset);await page.getByLabel('Camera distance',{exact:true}).fill('55');
  await page.waitForTimeout(21000);await page.screenshot({path:test.info().outputPath(theme+'-'+preset.replaceAll(' ','-')+'.png'),fullPage:true});
  const stats=await page.evaluate(()=>window.__stellarLabStats);reports.push({theme,preset,stats});const adaptive=stats.find(s=>s.name==='Adaptive schedule');expect(adaptive.events).toBeGreaterThan(0);expect(adaptive.peak).toBeLessThanOrEqual(2);const video=page.video();await context.close();await video.saveAs(test.info().outputPath(theme+'-'+preset.replaceAll(' ','-')+'.webm'));
 }
 await test.info().attach('comparative-observations',{body:JSON.stringify({scope:'Desktop browser; CPU render submissions, not GPU completion or physical-device performance.',reports},null,2),contentType:'application/json'});
});

test('phone-sized comparison preserves responsive controls and records frame submission evidence',async({browser,browserName})=>{
 test.skip(browserName!=='chromium','Phone-sized layout is also checked by the cross-engine laboratory test.');
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,recordVideo:{dir:test.info().outputPath('mobile-recording'),size:{width:390,height:844}}}),page=await context.newPage(),reports=[];
 await page.goto('/dev/stellar');await page.getByRole('heading',{name:'Stellar activity laboratory'}).waitFor();
 for(const theme of ['dark','light']){
  await page.getByLabel('Theme',{exact:true}).selectOption(theme);await page.getByLabel('Preset',{exact:true}).selectOption('Dispersed thirteen');await page.waitForTimeout(10000);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);reports.push({theme,stats:await page.evaluate(()=>window.__stellarLabStats)});await page.screenshot({path:test.info().outputPath('mobile-'+theme+'.png'),fullPage:true});
 }
 const video=page.video();await context.close();await video.saveAs(test.info().outputPath('mobile-themes.webm'));
 await test.info().attach('mobile-frame-submissions',{body:JSON.stringify({scope:'390×844 touch viewport, DPR 2, desktop Chromium. Browser emulation, not physical-phone testing, GPU timing or battery evidence.',reports},null,2),contentType:'application/json'});
});
