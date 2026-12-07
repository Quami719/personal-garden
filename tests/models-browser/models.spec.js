import {test,expect} from '@playwright/test';
import {MODELS} from '../../src/model-registry.js';
test.use({video:'on'});
async function servePinned(page,{gate=false}={}){
 const calls=[];
 await page.exposeBinding('__recordModelFixture',(_source,entry)=>calls.push(entry));
 await page.addInitScript(({models,gate})=>{
  const fetchOriginal=window.fetch.bind(window);
  window.fetch=async(input,options)=>{
   const url=new URL(typeof input==='string'?input:input.url,location.href);
   if(url.origin!=='https://huggingface.co')return fetchOriginal(input,options);
   const model=Object.values(models).find(m=>url.pathname.startsWith(`/${m.id}/resolve/${m.revision}/`));
   if(!model){await window.__recordModelFixture({url:url.href,error:'unapproved resource'});throw new Error('Unapproved model fixture resource');}
   const file=url.pathname.split(`/resolve/${model.revision}/`)[1];if(gate&&file.endsWith('.onnx')){gate=false;await new Promise(resolve=>window.__releaseModelFixture=resolve);}
   await window.__recordModelFixture({model:model.key,file});
   return fetchOriginal(`/__model-fixtures/${model.key}/${model.revision}/${file}`,options);
  };
 },{models:MODELS,gate});return calls;
}
async function current(page){return page.evaluate(async()=>{const {createCollectionStorage}=await import('/src/preservation.js');const storage=createCollectionStorage();try{return await storage.read();}finally{await storage.close();}});}
test('explicit installation, pinned provenance and cached automatic updates with model downloads unavailable',async({page,context})=>{
 const calls=await servePinned(page);await page.goto('/');await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();expect(calls).toHaveLength(0);const initialActivity=(await current(page)).sparks.filter(s=>s.stellarActivity).map(s=>[s.id,s.stellarActivity]);
 await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await expect(page.getByText('Reading preservation details…',{exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Review restore',exact:true})).toHaveCount(1);await page.getByRole('button',{name:'Download & run text model',exact:true}).click();await expect.poll(async()=> (await current(page)).settings.textModelEnabled).toBe(true);
 await expect.poll(async()=> (await current(page)).sparks.filter(i=>i.textEmbedding?.modelRevision===MODELS.minilm.revision).length,{timeout:120000}).toBe(40);
 await page.getByRole('button',{name:'Download & run visual model',exact:true}).click();await expect.poll(async()=> (await current(page)).sparks.filter(i=>i.imageEmbedding?.modelRevision===MODELS.dino.revision).length,{timeout:120000}).toBe(9);
 expect((await current(page)).sparks.filter(s=>s.stellarActivity).map(s=>[s.id,s.stellarActivity])).toEqual(initialActivity);
 expect(calls.some(c=>c.file?.includes('text_model'))).toBe(false);expect(calls.filter(c=>c.file?.endsWith('.onnx')).map(c=>c.file)).toEqual(expect.arrayContaining([MODELS.minilm.artifact,MODELS.dino.artifact]));
 await page.getByRole('button',{name:'Close dialog',exact:true}).click();await page.evaluate(async()=>{const {releaseModels}=await import('/src/models.js');await releaseModels();});const before=calls.length;
 // Vite development modules require their server. Deny every model fixture
 // download here; full network-offline runtime/shell reuse is tested on dist.
 await context.route('**/__model-fixtures/**',route=>route.abort('internetdisconnected'));
 await page.getByRole('button',{name:'Chart',exact:true}).click();await page.getByLabel('Title optional',{exact:true}).fill('Offline automatic embedding fixture');await page.getByRole('dialog').getByRole('button',{name:'Chart',exact:true}).click();
 await expect.poll(async()=> (await current(page)).sparks.find(i=>i.title==='Offline automatic embedding fixture')?.textEmbedding?.artifactChecksum,{timeout:120000}).toBe(MODELS.minilm.artifactChecksum);expect(calls.length).toBe(before);
 const g=await current(page),spark=g.sparks.find(i=>i.title==='Offline automatic embedding fixture');expect(g.sparks.filter(spark=>spark.stellarActivity&&!spark.stellarActivity.eventId.startsWith('example:'))).toHaveLength(1);expect(spark.stellarActivity).toMatchObject({type:'chart',eventId:'chart:'+spark.id,at:spark.created,initial:1});expect(spark.textVector.length).toBe(384);expect(spark.textEmbedding.contentFingerprint).toMatch(/^[a-f0-9]{64}$/);
 expect(g.sparks.every(s=>s.privacy.visibility==='private')).toBe(true);await page.getByRole('button',{name:'Visibility: Only me. Set to Public',exact:true}).click();await expect.poll(async()=> (await current(page)).sparks.find(s=>s.id===spark.id).privacy.visibility).toBe('public');const disclosed=(await current(page)).sparks.find(s=>s.id===spark.id);expect(disclosed.textVector).toEqual(spark.textVector);expect(disclosed.textEmbedding).toEqual(spark.textEmbedding);expect(calls.length).toBe(before);
});
test('corrupted cache is refused during automatic processing without a remote request',async({page})=>{
 const calls=await servePinned(page);await page.goto('/');await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();
 const result=await page.evaluate(async descriptor=>{const {MODEL_CACHE,verifiedModelCache}=await import('/src/model-cache.js');const cache=await caches.open(MODEL_CACHE),url=`https://huggingface.co/${descriptor.id}/resolve/${descriptor.revision}/${descriptor.artifact}`;await cache.put(url,new Response('corrupt graph'));try{await verifiedModelCache(descriptor,{allowDownload:false});return 'unexpected success';}catch(e){return e.message;}},MODELS.minilm);
 expect(result).toContain('checksum');expect(calls.length).toBe(0);
});

test('approved visual replacement migrates actual CLIP collections without moving Sparks or manufacturing activity',async({page})=>{
 await servePinned(page);await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 const before=await page.evaluate(async()=>{
  const {readCollection,writeCollection}=await import('/src/storage.js');
  const {MODELS}=await import('/src/model-registry.js');
  const {descriptorMetadata}=await import('/src/embedding-metadata.js');
  const {embeddingKey}=await import('/src/embedding-state.js');
  const {sha256}=await import('/src/preservation.js');
  const collection=await readCollection();
  for(const spark of collection.sparks.filter(s=>s.image)){
   spark.imageVector=Array(512).fill(0);spark.imageVector[0]=1;
   spark.imageEmbedding=descriptorMetadata(MODELS.clip,await sha256(spark.image));
   spark.imageEmbeddingKey=embeddingKey(spark,'visual');
  }
  await writeCollection(collection);return collection;
 });
 await page.reload();await page.getByRole('button',{name:'Lumari settings',exact:true}).click();
 await page.getByRole('button',{name:'Download & run visual model',exact:true}).click();
 await expect.poll(async()=> (await current(page)).sparks.filter(s=>s.imageEmbedding?.modelRevision===MODELS.dino.revision).length,{timeout:120000}).toBe(9);
 const after=await current(page);
 expect(after.sparks.map(s=>[s.id,s.position,s.stellarActivity])).toEqual(before.sparks.map(s=>[s.id,s.position,s.stellarActivity]));
 expect(after.sparks.filter(s=>s.image).every(s=>s.imageVector.length===384&&!s.pendingImageEmbedding)).toBe(true);
 expect(after.sparks.filter(s=>s.image).every(s=>Math.abs(Math.hypot(...s.imageVector)-1)<1e-5)).toBe(true);
 await page.reload();expect((await current(page)).sparks.filter(s=>s.imageEmbedding?.modelRevision===MODELS.dino.revision)).toHaveLength(9);
});

test('single-item pinned model initialization',async({page})=>{
 const calls=await servePinned(page);await page.goto('/');await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();
 const result=await page.evaluate(async()=>{try{const {enrich}=await import('/src/models.js');const result=await enrich([{id:'diagnostic',title:'A quiet room',body:'Afternoon light on the wall.'}],'text',()=>{},null,{allowDownload:true});return {ok:true,count:result.size};}catch(e){return {ok:false,error:e.stack};}});expect(result.ok,result.error).toBe(true);expect(result.count).toBe(1);expect(calls.every(c=>!c.error)).toBe(true);
});

test('model runtime teardown cancels startup and failed persistence, then permits a clean retry',async({page})=>{
 await servePinned(page);await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 const result=await page.evaluate(async()=>{
  const {enrich,releaseModels}=await import('/src/models.js');
  const sparks=[{id:'lifetime-probe',title:'A quiet room',body:'Afternoon light.'}],controller=new AbortController();
  const cancelled=enrich(sparks,'text',()=>{},controller.signal,{allowDownload:true});controller.abort();
  let cancellation;try{await cancelled;}catch(error){cancellation=error.message;}
  let writes=0,failure;
  try{await enrich(sparks,'text',()=>{},null,{allowDownload:true,onResult:async()=>{writes++;throw new Error('Fixture persistence refused');}});}catch(error){failure=error.message;}
  const framesAfterFailure=document.querySelectorAll('iframe[title="Local model processing"]').length;
  const retried=await enrich(sparks,'text',()=>{},null,{allowDownload:false});
  await releaseModels();await releaseModels();
  return {cancellation,failure,writes,framesAfterFailure,framesAfterRelease:document.querySelectorAll('iframe[title="Local model processing"]').length,retried:retried.size};
 });
 expect(result).toEqual({cancellation:'Model processing stopped.',failure:'Fixture persistence refused',writes:1,framesAfterFailure:0,framesAfterRelease:0,retried:1});
});


test.describe('editorial reading during real background processing',()=>{
 test('automatic embedding commits preserve the current composition and scroll position',async({page})=>{
  await servePinned(page,{gate:true});await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await expect(page.getByText('Reading preservation details…',{exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Review restore',exact:true})).toHaveCount(1);await page.getByRole('button',{name:'Download & run text model',exact:true}).click();await page.waitForFunction(()=>typeof window.__releaseModelFixture==='function');await page.getByRole('button',{name:'Close dialog',exact:true}).click();await page.getByRole('button',{name:'Garden',exact:true}).click();
  await page.waitForTimeout(650);await page.locator(".garden-content").evaluate(el=>el.scrollTop=700);
  const measure=()=>page.locator(".garden-content .masonry").evaluate(host=>[...host.children].map(node=>({id:node.dataset.id,left:node.offsetLeft,top:node.offsetTop,width:node.offsetWidth,height:node.offsetHeight,tier:node.dataset.tier}))),before=await measure();await page.evaluate(()=>window.__releaseModelFixture());await expect.poll(async()=> (await current(page)).sparks.filter(i=>i.textEmbedding?.modelRevision===MODELS.minilm.revision).length,{timeout:120000}).toBe(40);await expect.poll(measure).toEqual(before);expect(await page.locator(".garden-content").evaluate(el=>el.scrollTop)).toBe(700);await expect(page.locator(".atlas-canvas .spark-label:visible")).toHaveCount(0);
  await page.screenshot({path:test.info().outputPath('reading-after-background-inference.png')});await test.info().attach('stable-composition',{body:JSON.stringify({before,after:await measure(),scrollTop:700,workload:'40 actual MiniLM embeddings through browser WASM and committed IndexedDB migrations. A controlled local fixture network gate makes the observation reproducible.'},null,2),contentType:'application/json'});
 });
});


test('personal Context updates only the affected real text embedding and formatting changes avoid another model commit',async({page})=>{
 await servePinned(page);await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await page.getByRole('button',{name:'Download & run text model',exact:true}).click();await expect.poll(async()=> (await current(page)).sparks.filter(s=>s.textEmbedding?.modelRevision===MODELS.minilm.revision).length,{timeout:120000}).toBe(40);
 await page.getByRole('button',{name:'Close dialog',exact:true}).click();const before=await current(page),target=before.sparks.find(s=>s.type==='note'),note='Fern leaves, botanical growth and the structure of a remembered forest.';await page.getByLabel('Search your Sparks',{exact:true}).fill(target.title);await page.getByRole('button',{name:target.title,exact:true}).click();await page.getByLabel('Search your Sparks',{exact:true}).fill('');await page.getByLabel('Context',{exact:true}).fill(note);
 const expected=await page.evaluate(async({spark,note})=>{const {textInput}=await import('/src/spark-text.js'),{sha256}=await import('/src/preservation.js');return sha256(textInput({...spark,context:note}));},{spark:target,note});await expect.poll(async()=> (await current(page)).sparks.find(s=>s.id===target.id).textEmbedding?.contentFingerprint,{timeout:120000}).toBe(expected);
 const after=await current(page),changed=after.sparks.find(s=>s.id===target.id);expect(changed.body).toBe(target.body);expect(changed.context).toBe(note);expect(changed.textVector).not.toEqual(target.textVector);for(const original of before.sparks.filter(s=>s.id!==target.id)){const preserved=after.sparks.find(s=>s.id===original.id);expect(preserved.textVector).toEqual(original.textVector);expect(preserved.textEmbedding).toEqual(original.textEmbedding);}
 const revision=()=>page.evaluate(async()=>{const {listRecovery}=await import('/src/storage.js');return Math.max(...(await listRecovery()).map(point=>point.id));}),previous=await revision(),formatting='  '+note.replaceAll(' ','  ')+'  ';await page.getByLabel('Context',{exact:true}).fill(formatting);await expect.poll(async()=> (await current(page)).sparks.find(s=>s.id===target.id).context).toBe(formatting);await page.waitForTimeout(1600);expect(await revision()).toBe(previous+1);expect((await current(page)).sparks.find(s=>s.id===target.id).textEmbedding.contentFingerprint).toBe(expected);
});
