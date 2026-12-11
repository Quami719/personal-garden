import {test,expect} from '@playwright/test';
import {openGarden,settleImages,targets,card} from './organic-browser-helpers.js';

for(const layout of ['organic','traditional'])test(`${layout} keeps keyboard focus while its header leaves the viewport with its Spark`,async({page})=>{
 await page.setViewportSize({width:1440,height:1400});await openGarden(page);
 // One genuinely unbroken title exercises external presentation even when
 // Traditional gives an image enough width for an ordinary long sentence.
 await page.evaluate(async layout=>{const {createCollectionStorage}=await import('/src/preservation.js'),storage=createCollectionStorage();try{const c=await storage.read();c.settings.gardenLayout=layout;for(const s of c.sparks)if(s.image)s.title='Architecture'+'Light'.repeat(50);await storage.write(c);}finally{await storage.close();}},layout);
 await page.reload();await page.getByRole('button',{name:'Garden',exact:true}).click();await page.locator('.organic-spark').first().waitFor();await settleImages(page);
 const [a]=await targets(page,'.organic-spark.image');expect(a).toBeTruthy();await page.keyboard.press('Shift');await card(page,a).evaluate(n=>n.focus({preventScroll:true}));
 const caption=page.locator(`.garden-focus-caption[data-garden-owner="${a.id}"]`),reading=caption.locator('.garden-caption-reading');await expect(reading).toBeVisible();await reading.evaluate(n=>n.focus({preventScroll:true}));await expect(reading).toBeFocused();
 await page.locator('.garden-content').evaluate(n=>n.scrollTop=3000);await expect(card(page,a)).toBeAttached();await expect(caption).toHaveCount(0);await expect(card(page,a)).toBeFocused();
 const scroll=await page.locator('.garden-content').evaluate(n=>n.scrollTop);await page.keyboard.press('Shift+F10');await expect(page.getByRole('menu')).toBeVisible();await page.keyboard.press('Escape');await expect(card(page,a)).toBeFocused();await expect(caption).toHaveCount(0);expect(await page.locator('.garden-content').evaluate(n=>n.scrollTop)).toBe(scroll);
});
