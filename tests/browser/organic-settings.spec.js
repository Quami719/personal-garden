import {test,expect} from '@playwright/test';
import {openGarden,settleImages,stableState} from './organic-browser-helpers.js';

async function preference(page,label,value){
 await page.getByRole('button',{name:'Lumari settings',exact:true}).click();
 await page.getByRole('combobox',{name:label,exact:true}).selectOption(value);
 await page.getByRole('button',{name:'Close dialog',exact:true}).click();
}
const collection=page=>page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return readCollection();});
async function checkAppearance(page,value){
 await expect(page.locator('.organic-garden-view')).toHaveAttribute('data-garden-appearance',value);
 await expect(page.locator('.organic-text-content p').first()).toBeVisible();
 if(value==='always-visible')expect(await page.locator('.organic-image-heading.is-revealed').count()).toBeGreaterThan(0);
 if(value==='image-only')await expect(page.locator('.organic-image-heading.is-revealed')).toHaveCount(0);
}

test('Settings-only image titles do not recompose, reframe, alter weights or move scroll; export and reopening preserve them',async({page})=>{
 await openGarden(page);const original=await collection(page);
 await expect(page.getByRole('combobox',{name:'Garden layout',exact:true})).toHaveCount(0);
 await expect(page.getByRole('combobox',{name:'Garden image headers',exact:true})).toHaveCount(0);
 await page.locator('.garden-content').evaluate(n=>n.scrollTop=400);await settleImages(page);const baseline=await stableState(page);
 for(const value of ['always-visible','on-focus','image-only']){
  await preference(page,'Garden image headers',value);await checkAppearance(page,value);await settleImages(page);
  expect(await stableState(page)).toEqual(baseline);
 }
 const saved=await collection(page);expect(saved.sparks).toEqual(original.sparks);expect(saved.manualThreads).toEqual(original.manualThreads);expect(saved.dismissedThreads).toEqual(original.dismissedThreads);expect(saved.settings.gardenAppearance).toBe('image-only');
 await page.getByRole('button',{name:'Lumari settings',exact:true}).click();const downloading=page.waitForEvent('download');await page.getByRole('button',{name:'Export collection',exact:true}).click();const download=await downloading,stream=await download.createReadStream();let json='';for await(const chunk of stream)json+=chunk;const backup=JSON.parse(json);expect(backup.settings.gardenAppearance).toBe('image-only');expect(backup.sparks).toEqual(saved.sparks);
 await page.reload();await page.getByRole('button',{name:'Garden',exact:true}).click();await expect(page.locator('.organic-spark').first()).toBeVisible();await checkAppearance(page,'image-only');expect((await collection(page)).sparks).toEqual(original.sparks);
});

test('Traditional remains a Settings preference and all title preferences retain its complete geometry',async({page})=>{
 await openGarden(page);const original=await collection(page),organic=await stableState(page);
 await preference(page,'Garden layout','traditional');await expect(page.locator('.organic-garden-view')).toHaveAttribute('data-garden-layout','traditional');await expect(page.locator('.organic-spark').first()).toBeVisible();await settleImages(page);
 const traditional=await stableState(page);expect(traditional.cards.length).toBeGreaterThan(0);expect(traditional.cards.map(c=>c.geometry)).not.toEqual(organic.cards.map(c=>c.geometry));
 for(const value of ['always-visible','image-only','on-focus']){await preference(page,'Garden image headers',value);await checkAppearance(page,value);await settleImages(page);expect(await stableState(page)).toEqual(traditional);}
 await page.reload();await page.getByRole('button',{name:'Garden',exact:true}).click();await expect(page.locator('.organic-garden-view')).toHaveAttribute('data-garden-layout','traditional');await expect(page.locator('.organic-spark').first()).toBeVisible();
 await preference(page,'Garden layout','organic');await expect(page.locator('.organic-garden-view')).toHaveAttribute('data-garden-layout','organic');await expect(page.locator('.organic-spark').first()).toBeVisible();await settleImages(page);
 const restored=await stableState(page);expect(restored.plan).toEqual(organic.plan);expect(restored.cards.map(c=>[c.id,c.geometry,c.score,c.treatment])).toEqual(organic.cards.map(c=>[c.id,c.geometry,c.score,c.treatment]));expect((await collection(page)).sparks).toEqual(original.sparks);
});

test('portable import restores layout and title preferences through the real review and replacement flow',async({page})=>{
 await openGarden(page);const original=await collection(page),content=sparks=>sparks.map(s=>({id:s.id,title:s.title,body:s.body,image:s.image,originalImage:s.originalImage,position:s.position,privacy:s.privacy}));
 for(const [gardenLayout,gardenAppearance] of [['traditional','always-visible'],['organic','image-only']]){
  const payload={...original,settings:{...original.settings,gardenLayout,gardenAppearance}};
  await page.getByLabel('Import collection file',{exact:true}).setInputFiles({name:'garden-presentation.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
  await page.getByRole('button',{name:'Replace with imported collection',exact:true}).click();
  await expect(page.locator('.organic-garden-view')).toHaveAttribute('data-garden-layout',gardenLayout);await expect(page.locator('.organic-spark').first()).toBeVisible();await checkAppearance(page,gardenAppearance);
  const restored=await collection(page);expect(restored.settings.gardenLayout).toBe(gardenLayout);expect(restored.settings.gardenAppearance).toBe(gardenAppearance);expect(content(restored.sparks)).toEqual(content(original.sparks));expect(restored.manualThreads).toEqual(original.manualThreads);expect(restored.dismissedThreads).toEqual(original.dismissedThreads);
 }
});
