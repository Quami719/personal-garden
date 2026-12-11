import {test,expect} from '@playwright/test';
import {openGarden,settleImages,targets,card,stableState} from './organic-browser-helpers.js';

// Remain within the app's existing 300-character title contract.
const longTitle='A complete reflection on coastal architecture and the unexpected texture of afternoon light. '.repeat(3).trim();
async function prepare(page,{persistent=false}={}){
 await openGarden(page);
 await page.evaluate(async({longTitle,persistent})=>{
  const {createCollectionStorage}=await import('/src/preservation.js'),storage=createCollectionStorage();
  try{const c=await storage.read();for(const s of c.sparks)if(s.image)s.title=longTitle;c.settings.gardenAppearance=persistent?'always-visible':'on-focus';await storage.write(c);}finally{await storage.close();}
 },{longTitle,persistent});
 await page.reload();await page.getByRole('button',{name:'Garden',exact:true}).click();await expect(page.locator('.organic-spark').first()).toBeVisible();await settleImages(page);
}
async function checkCaptions(page){
 const observation=await page.evaluate(()=>{
  const viewport=document.querySelector('.garden-content').getBoundingClientRect(),captions=[...document.querySelectorAll('.garden-focus-caption')].map(n=>{const r=n.getBoundingClientRect(),h=n.querySelector('h2'),reading=n.querySelector('.garden-caption-reading');const source=document.querySelector(`.organic-spark[data-id="${n.dataset.gardenOwner}"]`).getBoundingClientRect();return {source:source.toJSON(),id:n.dataset.gardenOwner,x:r.x,y:r.y,width:r.width,height:r.height,title:h.textContent,font:parseFloat(getComputedStyle(h).fontSize),scrollable:reading.scrollHeight>reading.clientHeight,readingHeight:reading.clientHeight};});
  return {viewport:viewport.toJSON(),captions,unplaced:Number(document.querySelector('.organic-garden-view').dataset.constrainedTitles||0)};
 });
 expect(observation.unplaced).toBe(0);
 for(const c of observation.captions){expect(c.title).toBe(longTitle);expect(c.x).toBeGreaterThanOrEqual(0);expect(c.y).toBeGreaterThanOrEqual(observation.viewport.top);expect(c.x+c.width).toBeLessThanOrEqual(observation.viewport.right+1);expect(c.y+c.height).toBeLessThanOrEqual(observation.viewport.bottom+1);expect(c.readingHeight).toBeGreaterThan(0);expect(c.x<c.source.right&&c.x+c.width>c.source.left&&c.y<c.source.bottom&&c.y+c.height>c.source.top,'Title remains over its own Spark').toBe(true);}
 for(let a=0;a<observation.captions.length;a++)for(let b=a+1;b<observation.captions.length;b++){const A=observation.captions[a],B=observation.captions[b];expect(A.x<B.x+B.width&&A.x+A.width>B.x&&A.y<B.y+B.height&&A.y+A.height>B.y,'Independent complete titles must not overlap').toBe(false);}
 return observation;
}
for(const width of [1440,820,390])test(`complete focused titles support enlarged text and keyboard reading at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});await prepare(page);
 for(const scale of [1,2]){
  await page.evaluate(scale=>document.documentElement.style.fontSize=16*scale+'px',scale);await page.evaluate(()=>dispatchEvent(new Event('resize')));await page.mouse.move(0,0);await page.keyboard.press('Escape');
  // At 200% text the Garden introduction can occupy the initial phone screen.
  // Deliberately scroll to content before measuring stationary focus behavior.
  await page.locator('.organic-spark.image').first().evaluate(n=>{const v=n.closest('.garden-content');v.scrollTop+=n.getBoundingClientRect().top-v.getBoundingClientRect().top-40;});await settleImages(page);
  const [a]=await targets(page,'.organic-spark.image');expect(a).toBeTruthy();const baseline=await stableState(page);await page.keyboard.press('Shift');await card(page,a).evaluate(n=>n.focus({preventScroll:true}));
  const caption=page.locator(`.garden-focus-caption[data-garden-owner="${a.id}"]`);await expect(caption).toBeVisible();await checkCaptions(page);
  await page.keyboard.press('End');await expect.poll(()=>caption.locator('.garden-caption-reading').evaluate(n=>n.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press('Home');await expect.poll(()=>caption.locator('.garden-caption-reading').evaluate(n=>n.scrollTop)).toBe(0);
  expect(await stableState(page)).toEqual(baseline);
  await page.keyboard.press('Escape');await expect(caption).toHaveCount(0);expect(await card(page,a).locator('.organic-focus-shape').evaluate(n=>getComputedStyle(n).opacity)).toBe('0.85');
 }
});
for(const width of [1440,820,390])test(`Always Visible complete titles remain bounded and readable at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});await prepare(page,{persistent:true});
 for(const scale of [1,2]){
  await page.evaluate(scale=>document.documentElement.style.fontSize=16*scale+'px',scale);await page.evaluate(()=>dispatchEvent(new Event('resize')));await page.locator('.organic-spark.image').first().evaluate(n=>{const v=n.closest('.garden-content');v.scrollTop+=n.getBoundingClientRect().top-v.getBoundingClientRect().top-40;});await settleImages(page);await expect(page.locator('.garden-focus-caption').first()).toBeVisible();
  for(const theme of ['dark','light']){await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);const observation=await checkCaptions(page);expect(observation.captions.length).toBeGreaterThan(0);await test.info().attach(`titles-${width}-${scale}-${theme}`,{body:JSON.stringify(observation,null,2),contentType:'application/json'});}
 }
});
