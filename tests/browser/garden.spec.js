import {quietCollectionActivity} from '../../src/stellar-events.js';
import {test,expect} from '@playwright/test';
async function open(page){await page.goto('/');await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();}
async function note(page,title){await page.getByRole('button',{name:'Chart',exact:true}).click();await page.getByLabel('Title optional',{exact:true}).fill(title);await page.getByRole('dialog').getByRole('button',{name:'Chart',exact:true}).click();await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();}
async function state(page){return page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return readCollection();});}
test('automatic persistence, recovery rotation, deletion and capture assets survive page closure',async({page,context})=>{
 await open(page);await note(page,'Persistent browser fixture');const g=await state(page);expect(g.sparks.length).toBe(41);
 await page.close();const reopened=await context.newPage();await open(reopened);expect((await state(reopened)).sparks.some(i=>i.title==='Persistent browser fixture')).toBe(true);
 await reopened.getByLabel('Search your Sparks',{exact:true}).fill('Persistent browser fixture');await reopened.getByRole('button',{name:'Persistent browser fixture',exact:true}).click();
 await reopened.getByRole('button',{name:'Delete Spark',exact:true}).click();await reopened.getByRole('button',{name:'Delete Spark',exact:true}).click();
 await expect.poll(async()=> (await state(reopened)).sparks.length).toBe(40);await reopened.reload();expect((await state(reopened)).sparks.some(i=>i.title==='Persistent browser fixture')).toBe(false);
 const points=await reopened.evaluate(async()=>{const {listRecovery}=await import('/src/storage.js');return listRecovery();});expect(points.length).toBeGreaterThan(1);expect(points.every(p=>p.valid)).toBe(true);expect(points[0].count).toBe(40);
});
test('invalid latest checkpoint requires explicit recovery and never auto-restores older content',async({page})=>{
 await open(page);await note(page,'Recovery fixture');await page.evaluate(async()=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('lumari',3);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 await new Promise((resolve,reject)=>{const tx=db.transaction('meta','readwrite'),s=tx.objectStore('meta'),r=s.get('head');r.onsuccess=()=>s.put({...r.result,checksum:'incomplete'},'head');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});db.close();});
 await page.reload();await expect(page.getByRole('heading',{name:'Let’s reopen Lumari.'})).toBeVisible();await expect(page.getByRole('button',{name:'Chart',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Review restore',exact:true}).last().click();await expect(page.getByText(/may bring back previously deleted content/)).toBeVisible();
 await page.getByRole('button',{name:'Restore this recovery point',exact:true}).click();await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();expect((await state(page)).sparks.length).toBe(40);
});
test('portable backup restores all fields and includes recovery-independent content',async({page})=>{
 await open(page);await note(page,'Backup roundtrip fixture');await page.getByRole('button',{name:'Lumari settings',exact:true}).click();
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Export collection',exact:true}).click();const download=await downloadPromise;
 const stream=await download.createReadStream();let text='';for await(const chunk of stream)text+=chunk;const exported=JSON.parse(text);expect(exported.sparks.length).toBe(41);
 await page.getByLabel('Import collection file',{exact:true}).setInputFiles({name:'garden.json',mimeType:'application/json',buffer:Buffer.from(text)});
 await page.getByRole('button',{name:'Replace with imported collection',exact:true}).click();expect((await state(page)).sparks).toEqual(quietCollectionActivity(exported).sparks);
});
test('themes, weighted dimensions, scroll context, reduced motion and mobile layout remain usable',async({page})=>{
 await open(page);await page.getByRole('button',{name:'Switch to Ink light theme',exact:true}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await page.getByRole('button',{name:'Garden',exact:true}).click();
 await expect(page.locator('.garden-content .masonry')).toHaveAttribute('data-spark-count','40');await page.getByRole('button',{name:'Visual',exact:true}).click();await expect(page.locator('.garden-content .masonry')).toHaveAttribute('data-spark-count','9');
 await page.getByRole('button',{name:'All Threads',exact:true}).click();await page.waitForTimeout(700);
 // Complementary recesses intentionally have intersecting bounding boxes.
 // Detect actual painted-path overlap, rather than rejecting valid shapes.
 const overlap=await page.locator('.organic-spark').evaluateAll(nodes=>{
  const ctx=document.createElement('canvas').getContext('2d'),cards=nodes.map(n=>({box:n.getBoundingClientRect(),path:new Path2D(n.style.clipPath.slice(6,-2))}));
  for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){const a=cards[i],b=cards[j],left=Math.max(a.box.left,b.box.left)+1,right=Math.min(a.box.right,b.box.right)-1,top=Math.max(a.box.top,b.box.top)+1,bottom=Math.min(a.box.bottom,b.box.bottom)-1;for(let y=top;y<bottom;y+=3)for(let x=left;x<right;x+=3)if(ctx.isPointInPath(a.path,x-a.box.left,y-a.box.top)&&ctx.isPointInPath(b.path,x-b.box.left,y-b.box.top))return true;}return false;
 });expect(overlap).toBe(false);
 await page.locator(".garden-content").evaluate(el=>el.scrollTop=900);await page.getByRole('button',{name:'Atlas',exact:true}).click();await page.getByRole('button',{name:'Garden',exact:true}).click();await expect.poll(()=>page.locator(".garden-content").evaluate(el=>el.scrollTop)).toBe(900);
 await page.emulateMedia({reducedMotion:'reduce'});await expect(page.locator('html')).toHaveAttribute('data-motion','reduced');await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
 await page.screenshot({path:test.info().outputPath('mobile-ink.png')});await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await page.getByRole('button',{name:'Night Sky',exact:true}).click();await page.getByRole('button',{name:'Close dialog',exact:true}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');await page.screenshot({path:test.info().outputPath('mobile-night.png')});
});
test('stale second tab cannot overwrite the first tab collection',async({page,context})=>{
 await open(page);const second=await context.newPage();await open(second);await note(page,'First tab capture');await second.getByRole('button',{name:'Chart',exact:true}).click();await second.getByLabel('Title optional',{exact:true}).fill('Stale capture');await second.getByRole('dialog').getByRole('button',{name:'Chart',exact:true}).click();
 await expect(second.getByRole('alert')).toContainText('Another Lumari tab');expect((await state(page)).sparks.some(i=>i.title==='Stale capture')).toBe(false);
});

test('camera rotate, pan and reset preserve positions; constellation and node selection retain gallery scope',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await open(page);const labels=page.locator(".constellation-label:visible");await expect(labels.first()).toBeVisible();const name=await labels.first().getAttribute('aria-label'),label=page.getByRole('button',{name,exact:true});const before=await label.boundingBox(),positions=(await state(page)).sparks.map(i=>i.position),canvas=page.locator(".atlas-canvas canvas").first(),bounds=await canvas.boundingBox();
 const drag=async(dx,dy)=>{const x=bounds.x+bounds.width*.15,y=bounds.y+bounds.height*.72;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:12});await page.mouse.up();};
 await drag(100,-40);await expect.poll(async()=>{const after=await label.boundingBox();return after?Math.hypot(after.x-before.x,after.y-before.y):100;}).toBeGreaterThan(5);
 await page.getByRole('button',{name:'Pan mode',exact:true}).click();await expect(page.getByRole('button',{name:'Pan mode',exact:true})).toHaveAttribute('aria-pressed','true');await drag(30,25);await page.getByRole('button',{name:'Reset camera to full Atlas',exact:true}).click();
 await expect.poll(async()=>{const after=await label.boundingBox();return after?Math.hypot(after.x-before.x,after.y-before.y):100;}).toBeLessThan(1);expect((await state(page)).sparks.map(i=>i.position)).toEqual(positions);
 await label.click();await page.getByRole('button',{name:'Garden',exact:true}).click();const cards=page.locator('.content-card');await expect(cards.first()).toBeVisible();expect(await cards.count()).toBeGreaterThan(1);expect(await cards.count()).toBeLessThan(40);const count=await page.locator('.garden-content .masonry').getAttribute('data-spark-count');await cards.first().click();await expect(page.getByRole('complementary',{name:'Selected Spark'})).toBeVisible();await page.getByRole('button',{name:'Close Spark details',exact:true}).click();await page.getByRole('button',{name:'Atlas',exact:true}).click();await page.getByRole('button',{name:'Garden',exact:true}).click();await expect(page.locator('.garden-content .masonry')).toHaveAttribute('data-spark-count',count);
});
