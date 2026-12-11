import {test,expect} from '@playwright/test';
import {openGarden} from './organic-browser-helpers.js';
test('height-only resizing updates the visible working set without rebuilding the composition',async({page})=>{
 await page.setViewportSize({width:1440,height:600});await openGarden(page);const before=await page.evaluate(()=>({posts:window.__gardenProbe.posts,plan:window.__gardenProbe.plans.at(-1)})),small=await page.locator('.organic-spark').count();
 await page.setViewportSize({width:1440,height:1400});
 await expect.poll(()=>page.evaluate(()=>{const p=window.__gardenProbe.plans.at(-1),host=document.querySelector('.organic-garden'),v=host.closest('.garden-content').getBoundingClientRect(),root=host.getBoundingClientRect(),mounted=new Set([...host.querySelectorAll('.organic-spark')].map(n=>n.dataset.id));return p.rectangles.filter(r=>root.top+r.y<v.bottom&&root.top+r.y+r.height>v.top&&!mounted.has(r.id)).map(r=>r.id);})).toEqual([]);
 expect(await page.locator('.organic-spark').count()).toBeGreaterThan(small);expect(await page.evaluate(()=>window.__gardenProbe.posts)).toBe(before.posts);expect(await page.evaluate(()=>window.__gardenProbe.plans.at(-1))).toEqual(before.plan);
 await page.setViewportSize({width:1440,height:600});await expect.poll(()=>page.locator('.organic-spark').count()).toBe(small);
});
