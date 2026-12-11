import {test,expect} from '@playwright/test';
import {openGarden,settleImages,stableState} from './organic-browser-helpers.js';

test('a final layout arriving after the old transition timer still animates from Atlas projections',async({page})=>{
 await page.setViewportSize({width:1440,height:1000});await page.addInitScript(()=>{
  const Native=Worker;window.__lateEntry=[];window.Worker=class extends Native{constructor(url,options){super(url,options);this.geometry=String(url).includes('geometry-worker');}postMessage(...args){if(this.geometry){window.__geometryRequested=performance.now();this.timer=setTimeout(()=>super.postMessage(...args),900);}else super.postMessage(...args);}terminate(){clearTimeout(this.timer);return super.terminate();}};
  const animate=Element.prototype.animate;Element.prototype.animate=function(frames,options){if(this.matches('.organic-spark'))window.__lateEntry.push({at:performance.now(),clip:this.style.clipPath});return animate.call(this,frames,options);};
 });await openGarden(page,{motion:'no-preference',atlasReady:true});
 const entry=await page.evaluate(()=>({requested:window.__geometryRequested,entries:window.__lateEntry}));expect(entry.entries.length).toBeGreaterThan(0);for(const item of entry.entries){expect(item.at-entry.requested).toBeGreaterThan(650);expect(item.clip).toMatch(/^path\(/);}
});

test('Atlas transitions use final clipped shapes and retain image/text styles, coordinates and Garden scroll on return',async({page})=>{
 await page.setViewportSize({width:1440,height:1000});
 await page.addInitScript(()=>{
  const animate=Element.prototype.animate;window.__gardenTransition=[];
  Element.prototype.animate=function(frames,options){
   if(this.matches('.organic-spark')){
    const image=this.querySelector('.organic-image'),text=this.querySelector('.organic-text-content');
    window.__gardenTransition.push({id:this.dataset.id,phase:this.closest('.garden-transitions')?'return':'entry',clip:this.style.clipPath,imagePosition:image?getComputedStyle(image).position:null,textPosition:text?getComputedStyle(text).position:null,frames,hidden:this.closest('.garden-transitions')?.getAttribute('aria-hidden'),inert:this.closest('.garden-transitions')?.inert});
   }
   return animate.call(this,frames,options);
  };
 });
 await openGarden(page,{motion:'no-preference',atlasReady:true});
 const entries=await page.evaluate(()=>window.__gardenTransition.filter(r=>r.phase==='entry'));expect(entries.length).toBeGreaterThan(0);for(const entry of entries){expect(entry.clip).toMatch(/^path\(/);expect(entry.frames.at(-1).transform).toBe('none');}
 await page.waitForTimeout(550);
 const positions=await page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return (await readCollection()).sparks.map(s=>[s.id,s.position]);});
 await page.locator('.garden-content').evaluate(n=>n.scrollTop=900);await settleImages(page);const before=await stableState(page),styles=new Map(before.cards.map(c=>[c.id,c.geometry]));
 await page.getByRole('button',{name:'Atlas',exact:true}).click();
 const returns=await page.evaluate(()=>window.__gardenTransition.filter(r=>r.phase==='return'));expect(returns.length).toBeGreaterThan(0);
 for(const item of returns){expect(item.clip).toMatch(/^path\(/);expect(styles.get(item.id)).toContain(item.clip);if(item.imagePosition)expect(item.imagePosition).toBe('absolute');if(item.textPosition)expect(item.textPosition).toBe('absolute');expect(item.hidden).toBe('true');expect(item.inert).toBe(true);}
 await expect(page.locator('.garden-transitions')).toHaveCount(0);
 await page.getByRole('button',{name:'Garden',exact:true}).click();await expect(page.locator('.organic-spark').first()).toBeVisible();
 await expect.poll(()=>page.locator('.garden-content').evaluate(n=>n.scrollTop)).toBe(900);
 const after=await stableState(page);expect(after.plan).toEqual(before.plan);expect(after.posts).toBe(before.posts);
 expect(await page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return (await readCollection()).sparks.map(s=>[s.id,s.position]);})).toEqual(positions);
 await test.info().attach('native-transition-records',{body:JSON.stringify({entries,returns},null,2),contentType:'application/json'});
});
