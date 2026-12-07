import {test,expect} from '@playwright/test';

test('stationary stellar rendering leaves settled label styles alone and navigation updates them',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/');await page.locator('.constellation-label:visible').first().waitFor();await page.waitForTimeout(1800);
 await page.evaluate(()=>{
  const probe=window.__labelWork={mutations:0,draws:0};
  const observer=new MutationObserver(records=>{probe.mutations+=records.filter(record=>record.target.matches('.spark-label,.constellation-label')).length;});
  observer.observe(document.querySelector('.atlas-canvas'),{subtree:true,attributes:true,attributeFilter:['style']});
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
   const original=WebGL2RenderingContext.prototype[name];WebGL2RenderingContext.prototype[name]=function(...args){probe.draws++;return original.apply(this,args);};
  }
 });
 await page.waitForTimeout(700);
 const resting=await page.evaluate(()=>({...window.__labelWork}));
 expect(resting.draws).toBeGreaterThan(0);expect(resting.mutations).toBe(0);
 const rect=await page.locator('.atlas-canvas canvas').boundingBox();
 await page.mouse.move(rect.x+rect.width*.4,rect.y+rect.height*.65);await page.mouse.down();
 await page.mouse.move(rect.x+rect.width*.55,rect.y+rect.height*.7,{steps:5});await page.mouse.up();
 await expect.poll(()=>page.evaluate(()=>window.__labelWork.mutations)).toBeGreaterThan(0);
});
