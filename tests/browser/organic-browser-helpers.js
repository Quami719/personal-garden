import {expect} from '@playwright/test';

export async function openGarden(page,{motion='reduce',atlasReady=false}={}){
 await page.addInitScript(()=>{
  const NativeWorker=window.Worker;
  window.__gardenProbe={posts:0,plans:[]};
  window.Worker=class extends NativeWorker{
   constructor(url,options){super(url,options);this.garden=String(url).includes('geometry-worker');if(this.garden)this.addEventListener('message',event=>{if(event.data.plan)window.__gardenProbe.plans.push(event.data.plan);});}
   postMessage(...args){if(this.garden)window.__gardenProbe.posts++;return super.postMessage(...args);}
  };
 });
 await page.emulateMedia({reducedMotion:motion});
 await page.goto('/');
 await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 if(atlasReady)await page.locator('.constellation-label:visible').first().waitFor();
 await page.getByRole('button',{name:'Garden',exact:true}).click();
 await expect(page.locator('.organic-spark').first()).toBeVisible();
 await settleImages(page);
}
export async function settleImages(page){
 // An empty job queue can precede IntersectionObserver's first delivery, and
 // a finished job can precede React's paint. Wait for the nearby presentation,
 // not merely a momentary zero in the queue.
 await page.waitForFunction(()=>{const viewport=document.querySelector('.garden-content').getBoundingClientRect();return [...document.querySelectorAll('.organic-image')].filter(n=>{const r=n.getBoundingClientRect();return r.bottom>viewport.top-100&&r.top<viewport.bottom+100;}).every(n=>n.dataset.imageError==='true'||n.dataset.imageTreatment&&[...n.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth)&&(n.dataset.imageTreatment==='natural'||n.querySelector('.organic-refracted-field')||n.dataset.renderQuality==='color-field'));});
 await expect.poll(()=>page.evaluate(async()=>{const m=await import('/src/garden/image-treatment.js');const r=m.gardenImageResources();return r.pendingSources+r.pendingRenders;})).toBe(0);
}
export async function targets(page,selector='.organic-spark[data-header-placement="integrated"]'){return page.locator(selector).evaluateAll(nodes=>{
 const viewport=document.querySelector('.garden-content').getBoundingClientRect();
 nodes.sort((a,b)=>Number(b.classList.contains('image'))-Number(a.classList.contains('image')));
 return nodes.map(node=>{
  const r=node.getBoundingClientRect(),path=new Path2D(node.style.clipPath.slice(6,-2)),ctx=document.createElement('canvas').getContext('2d');
  for(const fy of [.5,.25,.75])for(const fx of [.5,.25,.75]){const x=r.left+r.width*fx,y=r.top+r.height*fy;if(y>viewport.top+20&&y<viewport.bottom-20&&ctx.isPointInPath(path,x-r.left,y-r.top)&&document.elementFromPoint(x,y)?.closest('.organic-spark')===node)return {id:node.dataset.id,title:node.getAttribute('aria-label'),x,y};}
  return null;
 }).filter(Boolean);
});}
export const card=(page,target)=>page.locator(`.organic-spark[data-id="${target.id}"]`);
export async function stableState(page){return page.evaluate(()=>({
 posts:window.__gardenProbe.posts,plan:window.__gardenProbe.plans.at(-1),scroll:document.querySelector('.garden-content').scrollTop,
 cards:[...document.querySelectorAll('.organic-spark')].map(n=>({id:n.dataset.id,geometry:n.getAttribute('style'),score:n.dataset.score,images:[...n.querySelectorAll('.organic-image img')].map(i=>({class:i.className,src:i.getAttribute('src'),style:i.getAttribute('style')})),treatment:n.querySelector('.organic-image')?.dataset.imageTreatment}))
}));}
export async function noDetails(page){await expect(page.getByRole('complementary',{name:'Selected Spark'})).toHaveCount(0);}
