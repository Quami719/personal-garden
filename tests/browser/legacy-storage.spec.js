import {test,expect} from '@playwright/test';
async function seed(page,{hold=false}={}){
 await page.goto('/tests/browser/fixtures/storage-origin.html');
 return page.evaluate(async hold=>{
  const bytes='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',digest=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(n=>n.toString(16).padStart(2,'0')).join('');
  const asset=await digest(bytes),document={schema:1,items:[{id:'existing-spark',type:'note',title:'Existing observation',body:'Original context and source stay intact',created:100,position:[12,-4,8],visits:[102],captureId:'old-source-chart-00001',assetRefs:{image:asset},sourceURL:'https://example.org/original'}],manual:[],dismissed:[],settings:{theme:'light',textModelEnabled:false},example:false};
  const snapshot={format:1,revision:3,created:101,document,checksum:await digest(JSON.stringify(document))};
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('personal-garden',2);r.onupgradeneeded=()=>{for(const name of ['garden','assets','checkpoints','meta','settings','receipts'])r.result.createObjectStore(name);};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  await new Promise((resolve,reject)=>{const tx=db.transaction([...db.objectStoreNames],'readwrite');tx.objectStore('assets').put(bytes,asset);tx.objectStore('checkpoints').put(snapshot,3);tx.objectStore('meta').put({revision:3,checksum:snapshot.checksum},'head');tx.objectStore('receipts').put({id:'old-deleted-chart-0001',itemId:'already-deleted',revision:2,preserved:102},'old-deleted-chart-0001');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});
  if(hold){window.__legacyDb=db;db.onversionchange=()=>{};}else db.close();return {bytes};
 },hold);
}
async function current(page){return page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return readCollection();});}
test('real IndexedDB migration preserves Sparks, images, source, coordinates and deleted-Spark receipts',async({page})=>{
 const {bytes}=await seed(page);await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();const data=await current(page);expect(data.schema).toBe(3);expect(data.sparks).toHaveLength(1);expect(data.sparks[0]).toMatchObject({id:'existing-spark',chartId:'old-source-chart-00001',image:bytes,position:[12,-4,8],sourceURL:'https://example.org/original'});expect(data.items).toBeUndefined();expect(data.sparks[0].captureId).toBeUndefined();
 const receipt=await page.evaluate(async()=>{const {chartReceipt}=await import('/src/storage.js');return chartReceipt('old-deleted-chart-0001');});expect(receipt.sparkId).toBe('already-deleted');await page.reload();await page.getByRole('button',{name:'Chart',exact:true}).waitFor();expect((await current(page)).sparks[0].position).toEqual([12,-4,8]);
});
test('an old tab must close before migration can seal its writes and open Lumari',async({page,context})=>{
 await seed(page,{hold:true});const app=await context.newPage();await app.goto('/');await expect(app.getByText(/Close the older application tabs/).first()).toBeVisible();
 await page.evaluate(()=>window.__legacyDb.close());await app.reload();await app.getByRole('button',{name:'Chart',exact:true}).waitFor();expect((await current(app)).sparks.map(spark=>spark.id)).toEqual(['existing-spark']);
});
