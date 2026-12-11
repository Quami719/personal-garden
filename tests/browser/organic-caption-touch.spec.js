import {test,expect} from '@playwright/test';
import {openGarden,settleImages,targets,card} from './organic-browser-helpers.js';
test.use({hasTouch:true,viewport:{width:390,height:844}});
test('an on-card phone header follows the Spark two-tap contract and never double-opens',async({page})=>{
 await openGarden(page);await page.evaluate(async()=>{const {createCollectionStorage}=await import('/src/preservation.js'),storage=createCollectionStorage();try{const c=await storage.read();for(const s of c.sparks)if(s.image)s.title='The changing light around familiar architecture and the meaning of an unexpected connection. '.repeat(3).trim();await storage.write(c);}finally{await storage.close();}});
 await page.reload();await page.getByRole('button',{name:'Garden',exact:true}).click();await page.locator('.organic-spark').first().waitFor();await settleImages(page);
 await page.locator('.organic-spark.image').first().evaluate(n=>{const v=n.closest('.garden-content');v.scrollTop+=n.getBoundingClientRect().top-v.getBoundingClientRect().top-40;});await settleImages(page);const [a]=await targets(page,'.organic-spark.image');expect(a).toBeTruthy();
 const visits=()=>page.evaluate(async id=>{const {readCollection}=await import('/src/storage.js');return (await readCollection()).sparks.find(s=>s.id===id).visits.length;},a.id),before=await visits();
 await page.touchscreen.tap(a.x,a.y);await expect(card(page,a)).toHaveClass(/is-focused/);await expect(page.getByRole('complementary',{name:'Selected Spark'})).toHaveCount(0);expect(await visits()).toBe(before);
 await expect(page.locator(`.garden-focus-caption[data-garden-owner="${a.id}"]`).getByRole('button')).toHaveCount(0);
 const reading=page.locator(`.garden-focus-caption[data-garden-owner="${a.id}"] .garden-caption-reading`);await expect(reading).toBeVisible();const r=await reading.boundingBox();await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await page.getByRole('complementary',{name:'Selected Spark'}).waitFor();await expect.poll(visits).toBe(before+1);
});
