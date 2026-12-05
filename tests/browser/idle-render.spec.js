import {test,expect} from '@playwright/test';
test('static reduced-motion Atlas stops GPU drawing and wakes for navigation, view return and resize',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{window.__atlasDraws=0;for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const original=WebGL2RenderingContext.prototype[name];WebGL2RenderingContext.prototype[name]=function(...args){window.__atlasDraws++;return original.apply(this,args);};}});
 await page.goto('/');await page.locator(".atlas-canvas canvas").waitFor();
 // This case verifies established stars. The bundled demo now deliberately
 // contains twinkles, exercised independently by stellar-activity.spec.js.
 await page.evaluate(async()=>{const {readCollection,writeCollection}=await import('/src/storage.js'),{quietCollectionActivity}=await import('/src/stellar-events.js');await writeCollection(quietCollectionActivity(await readCollection()));});await page.reload();await page.locator(".atlas-canvas canvas").waitFor();const draws=()=>page.evaluate(()=>window.__atlasDraws);
 for(const theme of ['Night Sky','Ink']){
  await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await page.getByRole('button',{name:theme,exact:true}).click();await page.getByRole('button',{name:'Close dialog',exact:true}).click();await expect.poll(async()=>{const before=await draws();await page.waitForTimeout(400);return (await draws())-before;},{timeout:25000}).toBe(0);
  const settled=await draws();expect(settled).toBeGreaterThan(0);const before=await page.locator(".atlas-canvas").screenshot();await page.waitForTimeout(650);expect(await draws()).toBe(settled);expect((await page.locator(".atlas-canvas").screenshot()).equals(before)).toBe(true);
  const rect=await page.locator(".atlas-canvas canvas").boundingBox();await page.mouse.move(rect.x+rect.width*.45,rect.y+rect.height*.55);await page.mouse.down();await page.mouse.move(rect.x+rect.width*.65,rect.y+rect.height*.6,{steps:10});await page.mouse.up();await expect.poll(draws).toBeGreaterThan(settled);await expect.poll(async()=>{const value=await draws();await page.waitForTimeout(350);return (await draws())-value;},{timeout:25000}).toBe(0);const stopped=await draws();await page.waitForTimeout(650);expect(await draws()).toBe(stopped);
  await page.getByRole('button',{name:'Garden',exact:true}).click();await page.getByRole('button',{name:'Atlas',exact:true}).click();await expect.poll(draws).toBeGreaterThan(stopped);
  const previous=await draws();await page.setViewportSize({width:theme==='Ink'?1050:1100,height:780});await expect.poll(draws).toBeGreaterThan(previous);await page.waitForTimeout(1200);await page.screenshot({path:test.info().outputPath(`idle-${theme.replaceAll(' ','-')}.png`)});
 }
 await test.info().attach('scope',{body:'Actual WebGL draw calls stop while settled; same compositor image before/after idle. Both themes resume after drag, Gallery return and resize. This is desktop browser evidence, not physical energy measurement.',contentType:'text/plain'});
});
