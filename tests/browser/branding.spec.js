import {test,expect} from '@playwright/test';
test('supplied identity is visible in both themes and Chart reports saved content only after persistence',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
 for(const theme of ['Night Sky','Ink']){
  await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await page.getByRole('button',{name:theme,exact:true}).click();await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  const mark=page.getByRole('button',{name:'Lumari home'}).locator('.identity-mark');await expect(mark).toBeVisible();expect(await mark.evaluate(el=>getComputedStyle(el).maskImage)).toContain('ascendant-arc-neutral.svg');
  await page.waitForTimeout(1400);await page.screenshot({path:test.info().outputPath(`branding-${theme.replaceAll(' ','-')}-desktop.png`)});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await page.screenshot({path:test.info().outputPath(`branding-${theme.replaceAll(' ','-')}-mobile.png`)});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.setViewportSize({width:1280,height:720});
 }
 await page.getByRole('button',{name:'Chart',exact:true}).click();await page.getByLabel('Title optional',{exact:true}).fill('Chart identity persistence fixture');await page.getByRole('dialog').getByRole('button',{name:'Chart',exact:true}).click();await expect(page.getByText('Charted.',{exact:true})).toBeVisible();
 const saved=await page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return (await readCollection()).sparks.find(i=>i.title==='Chart identity persistence fixture');});expect(saved?.id).toBeTruthy();await page.reload();await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();
});
