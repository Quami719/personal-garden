import {test,expect} from '@playwright/test';
import {openGarden,settleImages,stableState,targets} from './organic-browser-helpers.js';

test('native image work is shared, one cancellation is isolated, and closing revokes retained fields',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 await page.evaluate(async()=>{
  const m=await import('/src/garden/image-treatment.js');m.releaseRefractedImages();const drop=m.retainGardenImages(),canvas=document.createElement('canvas');canvas.width=64;canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#8c6450';ctx.fillRect(0,0,64,256);ctx.fillStyle='#bfa980';ctx.fillRect(0,100,64,140);const source=canvas.toDataURL();
  const probe=window.__imageWork={m,drop,source,decoded:0,blobs:[],results:[],handles:[]},decode=HTMLImageElement.prototype.decode,toBlob=HTMLCanvasElement.prototype.toBlob;
  HTMLImageElement.prototype.decode=function(){if(this.src===source)probe.decoded++;return decode.call(this);};
  HTMLCanvasElement.prototype.toBlob=function(...args){probe.blobs.push(()=>toBlob.apply(this,args));};
  const region={width:320,height:180,area:57600,points:[[0,0],[320,0],[320,180],[0,180]]},info=await m.readImageAnalysis(source),treatment=m.chooseImageTreatment(region,info),cancel=new AbortController();probe.cancel=cancel;probe.info=info;probe.treatment=treatment;probe.region=region;
  for(const signal of [cancel.signal,undefined])m.acquireRefractedImage(source,region,treatment,{lightweight:true,signal}).then(handle=>{probe.handles.push(handle);probe.results.push('ready');},error=>probe.results.push(error.name));
 });
 await page.waitForFunction(()=>window.__imageWork.blobs.length===1);
 await page.evaluate(()=>{const p=window.__imageWork;p.cancel.abort();p.blobs.shift()();});
 await page.waitForFunction(()=>window.__imageWork.results.length===2);
 const result=await page.evaluate(async()=>{
  const p=window.__imageWork,image=new Image();image.src=p.handles[0].url;await image.decode();const dimensions=[image.naturalWidth,image.naturalHeight];image.src='';
  return {decoded:p.decoded,results:p.results,dimensions,stats:p.m.gardenImageResources(),url:p.handles[0].url};
 });
 expect(result.decoded).toBe(1);expect(result.results.sort()).toEqual(['AbortError','ready']);expect(result.dimensions[0]).toBeLessThanOrEqual(96);expect(result.dimensions[1]).toBeLessThanOrEqual(96);expect(result.stats.pinnedImages).toBe(1);
 expect(await page.evaluate(async url=>(await fetch(url)).ok,result.url)).toBe(true);
 await page.evaluate(()=>{const p=window.__imageWork;p.handles[0].release();p.handles[0].release();p.drop();});
 await expect.poll(()=>page.evaluate(()=>window.__imageWork.m.gardenImageResources().retainedBytes)).toBe(0);
 expect(await page.evaluate(async url=>{try{await fetch(url);return true;}catch{return false;}},result.url)).toBe(false);
});

async function replaceImage(page,{unavailable=false}={}){
 return page.evaluate(async unavailable=>{
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=400;const ctx=canvas.getContext('2d');ctx.fillStyle='#20262a';ctx.fillRect(0,0,640,400);ctx.fillStyle='#f1ba49';ctx.fillRect(20,80,150,240);const original=canvas.toDataURL();
  const {createCollectionStorage}=await import('/src/preservation.js'),storage=createCollectionStorage();try{const collection=await storage.read(),spark=collection.sparks.find(s=>s.image);spark.title='A small subject at the edge';spark.thumbnail='data:image/png;base64,AAA=';spark.image=unavailable?'data:image/png;base64,AAAA':original;spark.originalImage=original;spark.imageWidth=640;spark.imageHeight=400;await storage.write(collection);return {id:spark.id,title:spark.title,image:spark.image,original,thumbnail:spark.thumbnail,position:spark.position};}finally{await storage.close();}
 },unavailable);
}
async function reopenImage(page,fixture){
 await page.reload();await page.getByRole('button',{name:'Garden',exact:true}).click();await page.getByRole('textbox',{name:'Search Garden',exact:true}).fill(fixture.title);const card=page.locator(`.organic-spark[data-id="${fixture.id}"]`);await expect(card).toBeVisible();await settleImages(page);return card;
}
test('a broken thumbnail falls back to the stored image, preserves the subject and originals, and stays still on focus',async({page})=>{
 await openGarden(page);const fixture=await replaceImage(page),card=await reopenImage(page,fixture),image=card.locator('.organic-image img:not(.organic-refracted-field)');await expect(image).toHaveAttribute('src',fixture.image);
 const subjectFits=await card.evaluate(node=>{
  const img=node.querySelector('.organic-image img:not(.organic-refracted-field)'),path=new Path2D(node.style.clipPath.slice(6,-2)),ctx=document.createElement('canvas').getContext('2d'),w=node.clientWidth,h=node.clientHeight;
  let x=Number.parseFloat(img.style.left)||0,y=Number.parseFloat(img.style.top)||0,scale;if(img.classList.contains('organic-primary-image'))scale=parseFloat(img.style.width)/640;else {scale=Math.max(w/640,h/400);const [px,py]=img.style.objectPosition.split(' ').map(parseFloat);x=(w-640*scale)*px/100;y=(h-400*scale)*py/100;}
  return [20,95,170].every(sx=>[80,200,320].every(sy=>ctx.isPointInPath(path,x+sx*scale,y+sy*scale)));
 });expect(subjectFits).toBe(true);const before=await stableState(page),[point]=await targets(page,`.organic-spark[data-id="${fixture.id}"]`);expect(point).toBeTruthy();await page.mouse.move(point.x,point.y);expect(await stableState(page)).toEqual(before);
 const stored=await page.evaluate(async id=>{const {readCollection}=await import('/src/storage.js');return (await readCollection()).sparks.find(s=>s.id===id);},fixture.id);expect(stored.image).toBe(fixture.image);expect(stored.thumbnail).toBe(fixture.thumbnail);expect(stored.originalImage).toBe(fixture.original);expect(stored.position).toEqual(fixture.position);
 await card.evaluate(n=>n.click());const detail=page.getByRole('complementary',{name:'Selected Spark'});await expect(detail).toBeVisible();await expect(detail.getByRole('link',{name:/Download original image/})).toHaveAttribute('href',fixture.original);
});
test('a failed raster export keeps color-only Refracted Edges and an undistorted primary image',async({page})=>{
 await page.addInitScript(()=>{HTMLCanvasElement.prototype.toBlob=function(callback){queueMicrotask(()=>callback(null));};});
 await openGarden(page);const refracted=page.locator('.organic-image[data-image-treatment="refracted"]');expect(await refracted.count()).toBeGreaterThan(0);
 const states=await refracted.evaluateAll(nodes=>nodes.map(n=>({quality:n.dataset.renderQuality,background:n.querySelector('.organic-color-field')?.style.background,primary:n.querySelector('.organic-primary-image')?.naturalWidth,field:!!n.querySelector('.organic-refracted-field')})));
 for(const state of states){expect(state.quality).toBe('color-field');expect(state.background).toContain('gradient');expect(state.primary).toBeGreaterThan(0);expect(state.field).toBe(false);}
});
test('unavailable imagery retains an accessible Spark and the untouched downloadable original',async({page})=>{
 await openGarden(page);const fixture=await replaceImage(page,{unavailable:true}),card=await reopenImage(page,fixture);await expect(card.getByText('Image unavailable',{exact:true})).toBeVisible();await expect(card).toHaveAttribute('aria-label',fixture.title);await expect(card).toHaveAttribute('aria-description',/Image unavailable/);
 await card.evaluate(n=>n.click());await expect(page.getByRole('complementary',{name:'Selected Spark'}).getByRole('link',{name:/Download original image/})).toHaveAttribute('href',fixture.original);
});
