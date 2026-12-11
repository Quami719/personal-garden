import {test,expect} from '@playwright/test';
import {openGarden,settleImages} from './organic-browser-helpers.js';
test('Always Visible headers leave with their own card instead of floating above a clipped edge',async({page})=>{
 await page.setViewportSize({width:390,height:844});await openGarden(page);
 await page.evaluate(async()=>{const {createCollectionStorage}=await import('/src/preservation.js'),storage=createCollectionStorage();try{const c=await storage.read();c.settings.gardenAppearance='always-visible';for(const s of c.sparks)if(s.image)s.title='A complete reflection on coastal architecture and the unexpected texture of afternoon light. '.repeat(3).trim();await storage.write(c);}finally{await storage.close();}});
 await page.reload();await page.getByRole('button',{name:'Garden',exact:true}).click();await page.locator('.organic-spark').first().waitFor();await settleImages(page);
 const id=await page.locator('.organic-spark.image').first().getAttribute('data-id'),source=page.locator(`.organic-spark[data-id="${id}"]`),caption=page.locator(`.garden-focus-caption[data-garden-owner="${id}"]`);
 await source.evaluate(n=>{const v=n.closest('.garden-content');v.scrollTop+=n.getBoundingClientRect().top-v.getBoundingClientRect().top-40;});await expect(caption).toBeVisible();
 await source.evaluate(n=>{const v=n.closest('.garden-content');v.scrollTop+=n.getBoundingClientRect().bottom-v.getBoundingClientRect().top-4;});await expect(caption).toHaveCount(0);
 await source.evaluate(n=>{const v=n.closest('.garden-content');v.scrollTop+=n.getBoundingClientRect().top-v.getBoundingClientRect().top-40;});await expect(caption).toBeVisible();
});
