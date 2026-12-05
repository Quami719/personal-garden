import {test,expect} from '@playwright/test';
const chart={version:2,id:'browser-chart-00001',kind:'text',url:'https://example.org/article',title:'Source title',description:'Source description',selection:'A thought preserved through Chart.',created:1796330000000};
async function state(page){return page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return readCollection();});}
async function deliver(page,input=chart){return page.evaluate(async input=>{
 const nonce='browser-test-nonce-00001';const channel='lumari.chart';
 await new Promise(resolve=>{const handler=e=>{if(e.data?.kind==='lumari-ready'&&e.data.nonce===nonce){removeEventListener('message',handler);resolve();}};addEventListener('message',handler);postMessage({channel,version:2,kind:'chart-hello',nonce},location.origin);});
 return new Promise((resolve,reject)=>{const requestId=crypto.randomUUID(),timer=setTimeout(()=>reject(Error('No preservation acknowledgement')),10000);const handler=e=>{if(e.data?.requestId===requestId&&e.data.kind==='lumari-response'){clearTimeout(timer);removeEventListener('message',handler);resolve(e.data.result);}};addEventListener('message',handler);postMessage({channel,version:2,kind:'chart-request',nonce,requestId,action:'chart',chart:input},location.origin);});
},input);}
test('Chart acknowledges committed content, deduplicates a lost acknowledgement, and does not resurrect a deleted chart',async({page})=>{
 await page.goto('/');await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();
 const receipt=await deliver(page);expect(receipt.kind).toBe('preserved');expect((await state(page)).sparks.filter(i=>i.chartId===chart.id)).toHaveLength(1);
 expect(await deliver(page)).toEqual(receipt);await page.reload();await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();expect(await deliver(page)).toEqual(receipt);
 await page.getByLabel('Search your Sparks',{exact:true}).fill(chart.selection);await page.getByRole('button',{name:chart.selection,exact:true}).click();await page.getByRole('button',{name:'Delete Spark',exact:true}).click();await page.getByRole('button',{name:'Delete Spark',exact:true}).click();
 await expect.poll(async()=> (await state(page)).sparks.some(i=>i.chartId===chart.id)).toBe(false);expect(await deliver(page)).toEqual(receipt);expect((await state(page)).sparks.some(i=>i.chartId===chart.id)).toBe(false);
});
test('Chart rejects invalid captures without a successful preservation acknowledgement',async({page})=>{
 await page.goto('/');await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();const before=(await state(page)).sparks.length;
 const response=await deliver(page,{...chart,url:'javascript:alert(1)'});expect(response.kind).toBe('error');expect((await state(page)).sparks).toHaveLength(before);
});

test('chunked Chart images require complete checked bytes before preservation and keep source attribution',async({page})=>{
 await page.goto('/');await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();
 const result=await page.evaluate(async()=>{
  const channel='lumari.chart',nonce='browser-image-nonce-00001';
  await new Promise(resolve=>{const listener=e=>{if(e.data?.kind==='lumari-ready'&&e.data.nonce===nonce){removeEventListener('message',listener);resolve();}};addEventListener('message',listener);postMessage({channel,version:2,kind:'chart-hello',nonce},location.origin);});
  const send=message=>new Promise((resolve,reject)=>{const requestId=crypto.randomUUID(),timer=setTimeout(()=>reject(Error('No image acknowledgement')),10000);const listener=e=>{if(e.data?.requestId===requestId&&e.data.kind==='lumari-response'){clearTimeout(timer);removeEventListener('message',listener);resolve(e.data.result);}};addEventListener('message',listener);postMessage({...message,channel,version:2,kind:'chart-request',nonce,requestId},location.origin);});
  const canvas=document.createElement('canvas');canvas.width=20;canvas.height=12;canvas.getContext('2d').fillRect(0,0,20,12);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),bytes=new Uint8Array(await blob.arrayBuffer()),checksum=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
  const chart={version:2,id:'browser-image-chart-00001',kind:'image',url:'https://example.org/page',title:'Charted image fixture',description:'Image attribution',selection:'',created:Date.now(),imageSourceURL:'https://example.org/photo.png',asset:{bytes:bytes.length,mime:'image/png',checksum}};
  let transferId=crypto.randomUUID();await send({action:'image-start',chart,transferId});const incomplete=await send({action:'image-finish',transferId});
  transferId=crypto.randomUUID();const start=await send({action:'image-start',chart,transferId});let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);const chunk=await send({action:'image-chunk',transferId,index:0,data:btoa(binary)}),finish=await send({action:'image-finish',transferId});
  return {incomplete,start,chunk,finish};
 });
 expect(result.incomplete.kind).toBe('error');expect(result.start.kind).toBe('ready');expect(result.chunk.kind).toBe('chunk');expect(result.finish.kind).toBe('preserved');
 await page.reload();await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();const spark=(await state(page)).sparks.find(i=>i.chartId==='browser-image-chart-00001');expect(spark.type).toBe('image');expect(spark.sourceURL).toBe('https://example.org/page');expect(spark.imageSourceURL).toBe('https://example.org/photo.png');expect(spark.image).toMatch(/^data:image\//);expect(spark.imageWidth).toBe(20);
});
