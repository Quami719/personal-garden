import {migrateLegacyCollection} from '../../src/legacy/personal-garden-v1.js';
import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const oldExample=migrateLegacyCollection(JSON.parse(readFileSync(new URL('../../benchmarks/design/fixtures/baseline-garden.json',import.meta.url),'utf8')));
const titleCount=page=>page.locator('.spark-label[data-focused-title="false"]').evaluateAll(nodes=>nodes.filter(node=>getComputedStyle(node).visibility==='visible'&&Number(node.style.opacity)>.01).length);
test('overview hides ordinary titles; approaching reveals local titles in both themes',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 for(const theme of ['dark','light']){
  await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await page.getByRole('button',{name:theme==='dark'?'Night Sky':'Ink',exact:true}).click();await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  await page.getByRole('button',{name:'Reset camera to full Atlas',exact:true}).click();await expect.poll(()=>titleCount(page)).toBe(0);expect(await page.locator(".constellation-label:visible").count()).toBeGreaterThan(0);
  await page.screenshot({path:test.info().outputPath(`${theme}-overview.png`)});
  await page.locator(".constellation-label:visible").first().click();
  // Constellation framing fits the region; actual proximity may require further
  // exploration, especially for a wide, sparse region. Never count hover titles.
  const canvas=page.locator('.atlas-canvas canvas'),box=await canvas.boundingBox();
  await expect(async()=>{await page.mouse.move(box.x+box.width*.5,box.y+box.height*.6);await page.mouse.wheel(0,-250);await page.mouse.move(10,10);await expect.poll(()=>titleCount(page),{timeout:2500}).toBeGreaterThan(0);}).toPass({timeout:15000});
  await page.waitForTimeout(500);await page.screenshot({path:test.info().outputPath(`${theme}-approach.png`)});
  await page.getByRole('button',{name:'Reset camera to full Atlas',exact:true}).click();await expect.poll(()=>titleCount(page)).toBe(0);
 }
});
test('legacy untouched examples refresh once while collections with personal captures preserve coordinates',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 const seed=async collection=>{await page.evaluate(async collection=>{const {createCollectionStorage}=await import('/src/preservation.js'),storage=createCollectionStorage();await storage.read();await storage.write(collection);await storage.close();},collection);await page.reload();await page.getByRole('button',{name:'Chart',exact:true}).waitFor();return page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return readCollection();});};
 const refreshed=await seed(oldExample);expect(refreshed.settings.exampleLayoutVersion).toBe(3);expect(refreshed.sparks.map(spark=>spark.position)).not.toEqual(oldExample.sparks.map(spark=>spark.position));
 const again=await seed(refreshed);expect(again.sparks.map(spark=>spark.position)).toEqual(refreshed.sparks.map(spark=>spark.position));
 const personal={...oldExample,sparks:[...oldExample.sparks,{id:'personal-memory',type:'note',title:'My own memory',body:'',created:0,visits:[],position:[40,20,10]}]};const preserved=await seed(personal);expect(preserved.sparks.map(spark=>spark.position)).toEqual(personal.sparks.map(spark=>spark.position));
});
