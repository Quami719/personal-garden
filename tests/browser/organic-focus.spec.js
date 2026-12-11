import {test,expect} from '@playwright/test';
import {openGarden,settleImages,targets,card,stableState,noDetails} from './organic-browser-helpers.js';
test.afterEach(async({page},info)=>{const log=await page.evaluate(()=>window.__titleTransit||null).catch(()=>null);if(log)await info.attach('floating-title-pointer-transit',{body:JSON.stringify(log,null,2),contentType:'application/json'});});

test('mouse hover, one-click opening and context actions preserve composition and image framing',async({page})=>{
 await openGarden(page);const [a,b]=await targets(page);expect(b).toBeTruthy();const baseline=await stableState(page);
 await expect(card(page,a).locator('.organic-image-heading')).toBeHidden();
 await page.mouse.move(a.x,a.y);await expect(card(page,a).locator('.organic-image-heading')).toBeVisible();await noDetails(page);
 await page.mouse.move(b.x,b.y);await expect(card(page,b)).toHaveClass(/is-focused/);
 await page.mouse.move(5,5);await expect(card(page,a)).not.toHaveClass(/is-focused/);await expect(card(page,b)).not.toHaveClass(/is-focused/);
 expect(await stableState(page)).toEqual(baseline);
 await page.mouse.click(a.x,a.y,{button:'right'});await expect(page.getByRole('menu',{name:'Spark actions'})).toBeVisible();await noDetails(page);
 await page.keyboard.press('Escape');await expect(page.getByRole('menu')).toHaveCount(0);
 await page.mouse.click(a.x,a.y);await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();
 await expect(page.getByRole('complementary',{name:'Selected Spark'}).getByRole('heading',{name:a.title,exact:true})).toBeVisible();
});

test('keyboard traverses the complete windowed collection, independent of mouse hover',async({page})=>{
 await openGarden(page);const [a,b]=await targets(page);const baseline=await stableState(page);
 await page.keyboard.press('Tab');await card(page,a).evaluate(node=>node.focus({preventScroll:true}));await expect(card(page,a)).toHaveClass(/is-focused/);
 await page.mouse.move(b.x,b.y);await expect(card(page,b)).toHaveClass(/is-focused/);await expect(card(page,a)).toHaveClass(/is-focused/);
 await page.mouse.move(5,5);await expect(card(page,a)).toHaveClass(/is-focused/);await expect(card(page,b)).not.toHaveClass(/is-focused/);
 expect(await stableState(page)).toEqual(baseline);
 await page.keyboard.press('Shift+F10');await expect(page.getByRole('menu')).toBeVisible();await expect(page.getByRole('menuitem',{name:'Open Spark',exact:true})).toBeFocused();
 await page.keyboard.press('ArrowDown');await expect(page.getByRole('menuitem',{name:'Manage visibility',exact:true})).toBeFocused();
 await page.keyboard.press('Escape');await expect(card(page,a)).toBeFocused();
 const order=baseline.plan.rectangles.map(r=>r.id);
 await page.locator(`.organic-spark[data-id="${order[0]}"]`).evaluate(node=>node.focus({preventScroll:true}));
 for(const id of order.slice(1)){await page.keyboard.press('Tab');await expect(page.locator(`.organic-spark[data-id="${id}"]`)).toBeFocused();}
 for(const id of order.slice(0,-1).reverse()){await page.keyboard.press('Shift+Tab');await expect(page.locator(`.organic-spark[data-id="${id}"]`)).toBeFocused();}
 await page.keyboard.press('Enter');await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();
});

test.describe('actual touch input, including wide hybrid viewports',()=>{
 test.use({hasTouch:true,viewport:{width:1280,height:1000}});
 test('first tap focuses, a delayed second opens, another transfers, outside and scrolling dismiss',async({page})=>{
  await openGarden(page);const [a,b]=await targets(page);expect(b).toBeTruthy();const baseline=await stableState(page);
  await page.touchscreen.tap(a.x,a.y);await expect(card(page,a)).toHaveClass(/is-focused/);await noDetails(page);
  await page.touchscreen.tap(b.x,b.y);await expect(card(page,b)).toHaveClass(/is-focused/);await expect(card(page,a)).not.toHaveClass(/is-focused/);await noDetails(page);
  await page.touchscreen.tap(5,120);await expect(card(page,b)).not.toHaveClass(/is-focused/);
  await page.touchscreen.tap(a.x,a.y);await page.locator('.garden-content').evaluate(n=>n.scrollTop+=100);await expect(card(page,a)).not.toHaveClass(/is-focused/);await noDetails(page);
  await page.locator('.garden-content').evaluate(n=>n.scrollTop=0);await settleImages(page);await page.touchscreen.tap(a.x,a.y);await noDetails(page);
  expect(await stableState(page)).toEqual(baseline);
  await page.waitForTimeout(1200);await page.touchscreen.tap(a.x,a.y);await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();
 });
 test('real mouse input immediately opens after touch, and native assistive activation bypasses two taps',async({page})=>{
  await openGarden(page);const [a,b]=await targets(page);
  await page.touchscreen.tap(a.x,a.y);await noDetails(page);
  await page.mouse.click(b.x,b.y);await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();
  await page.getByRole('button',{name:'Close Spark details',exact:true}).click();
  await card(page,a).evaluate(node=>node.click());await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();
 });
 test('cancelled, moved and multi-contact pointer sequences do not focus or open; a hold opens actions',async({page})=>{
  await openGarden(page);const [a]=await targets(page),node=card(page,a),event={pointerType:'touch',pointerId:11,clientX:a.x,clientY:a.y,button:0,bubbles:true};
  for(const kind of ['cancel','move','multi']){
   await node.dispatchEvent('pointerdown',event);await expect(node).not.toHaveClass(/is-focused/);
   if(kind==='cancel')await node.dispatchEvent('pointercancel',event);
   if(kind==='move')await node.dispatchEvent('pointermove',{...event,clientX:a.x+25});
   if(kind==='multi'){await node.dispatchEvent('pointerdown',{...event,pointerId:12});await node.dispatchEvent('pointerup',{...event,pointerId:12});}
   await node.dispatchEvent('pointerup',event);await node.dispatchEvent('click',{detail:1,pointerType:'touch'});await expect(node).not.toHaveClass(/is-focused/);await noDetails(page);
  }
  await node.dispatchEvent('pointerdown',event);await expect(page.getByRole('menu')).toBeVisible();await node.dispatchEvent('pointerup',event);await node.dispatchEvent('click',{detail:1,pointerType:'touch'});await noDetails(page);
 });
});

test('mouse behavior remains single-click at a phone-sized viewport',async({page})=>{
 await page.setViewportSize({width:390,height:844});await openGarden(page);const [a]=await targets(page);expect(a).toBeTruthy();
 await page.mouse.move(a.x,a.y);await expect(card(page,a)).toHaveClass(/is-focused/);
 await page.mouse.click(a.x,a.y);await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();
});

test('a complete on-card title remains reachable and respects reduced motion',async({page})=>{
 await page.setViewportSize({width:1440,height:1400});await openGarden(page);
 const title='A study of coastal light and the quiet relationship between architecture and the landscape. '.repeat(3).trim();
 const id=await page.evaluate(async title=>{const {createCollectionStorage}=await import('/src/preservation.js'),storage=createCollectionStorage();try{const collection=await storage.read(),spark=collection.sparks.find(s=>s.image);spark.title=title;collection.settings.reducedMotion=true;await storage.write(collection);return spark.id;}finally{await storage.close();}},title);
 await page.reload();await page.emulateMedia({reducedMotion:'no-preference'});await expect(page.locator('html')).toHaveAttribute('data-motion','reduced');await page.getByRole('button',{name:'Garden',exact:true}).click();await page.locator('.organic-spark').first().waitFor();await settleImages(page);
 const [a]=await targets(page,`.organic-spark[data-id="${id}"]`);expect(a).toBeTruthy();const baseline=await stableState(page);await page.mouse.move(a.x,a.y);
 const caption=page.locator(`.garden-focus-caption[data-garden-owner="${id}"]`);await expect(caption).toBeVisible();await expect(caption.getByRole('heading')).toHaveText(title);await expect(caption.getByRole('button')).toHaveCount(0);
 const source=await card(page,a).boundingBox(),box=await caption.boundingBox();expect(box.x).toBeGreaterThanOrEqual(source.x);expect(box.y).toBeGreaterThanOrEqual(source.y);expect(box.x+box.width).toBeLessThanOrEqual(source.x+source.width+1);expect(box.y+box.height).toBeLessThanOrEqual(source.y+source.height+1);
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.waitForTimeout(200);await expect(caption).toBeVisible();expect(await caption.evaluate(n=>getComputedStyle(n).animationName)).toBe('none');expect(await stableState(page)).toEqual(baseline);
 await page.keyboard.press('Shift');await caption.locator('.garden-caption-reading').evaluate(n=>n.focus({preventScroll:true}));await page.keyboard.press('Enter');await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();
});
