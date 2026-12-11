import {test,expect} from '@playwright/test';

// Check the rendered excerpt, including the browser's font metrics and the
// actual safe interior. Pure wrapping tests cannot detect a clipped last line.
for(const width of [1440,820,390])test(`Garden body excerpts end visibly with ellipses at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');
 await page.getByRole('button',{name:'Chart',exact:true}).first().waitFor();
 await page.getByRole('button',{name:'Garden',exact:true}).click();
 await expect(page.locator('.organic-spark').first()).toBeVisible();
 await page.evaluate(()=>document.fonts.ready);
 const observations=[];
 for(const theme of ['dark','light']){
  await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
  for(const scroll of [0,700,1400]){
   await page.locator('.garden-content').evaluate((node,top)=>node.scrollTop=top,scroll);
   await expect.poll(()=>page.locator('.organic-spark').count()).toBeGreaterThan(0);
   await page.waitForTimeout(120);
   observations.push(...await page.locator('.organic-text-content').evaluateAll(nodes=>nodes.map(node=>{
    const body=node.querySelector('p'),header=node.querySelector('h2'),bounds=node.getBoundingClientRect();
    const fits=element=>{if(!element)return true;const range=document.createRange();range.selectNodeContents(element);return [...range.getClientRects()].every(r=>r.bottom<=bounds.bottom+1&&r.top>=bounds.top-1&&r.left>=bounds.left-1&&r.right<=bounds.right+1);};
    return {id:node.closest('[data-id]').dataset.id,body:body?.textContent||'',truncated:body?.dataset.bodyTruncated==='true',bodyFits:fits(body),headerFits:fits(header),header:header?.textContent||'',title:node.closest('button').getAttribute('aria-label')};
   })));
  }
 }
 expect(observations.some(item=>item.truncated)).toBe(true);
 for(const item of observations){
  expect(item.bodyFits,`body inside ${item.id}`).toBe(true);
  expect(item.headerFits,`complete header inside ${item.id}`).toBe(true);
  if(item.truncated)expect(item.body.endsWith('…'),item.id).toBe(true);
  // Narrow interiors may insert a line break within a word; every original
  // character must still be present, rather than replacing a title with “…”.
  if(item.header)expect(item.header.replace(/\s/gu,'')).toBe(item.title.replace(/\s/gu,''));
 }
 await test.info().attach('rendered-body-ellipsis-check',{body:JSON.stringify({width,observations},null,2),contentType:'application/json'});
});
