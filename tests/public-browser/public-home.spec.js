import {test,expect} from '@playwright/test';

test.beforeEach(async({page})=>{
 await page.addInitScript(()=>{window.__publicDatabaseOpens=0;const open=indexedDB.open.bind(indexedDB);indexedDB.open=(...args)=>{window.__publicDatabaseOpens++;return open(...args);};});
});

test('published introduction has a real Atlas and Garden, both themes and isolated sample selection',async({page})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:5196/')&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))external.push(r.url());});
 await page.goto('/');await expect(page.getByRole('heading',{name:'A constellation of you.'})).toBeVisible();await expect(page.getByRole('heading',{name:'Meaning grows through attention.'})).toBeVisible();
 await page.getByRole('link',{name:'Explore a sample',exact:false}).click();await expect(page.locator('.public-preview canvas')).toBeVisible();await expect(page.locator('.constellation-label:visible').first()).toBeVisible();await page.screenshot({path:test.info().outputPath('night-atlas.png'),fullPage:true});
 await page.locator('.constellation-label:visible').first().click();await expect(page.getByRole('button',{name:'Show all sample Sparks'})).toBeVisible();await page.getByRole('button',{name:'Reset sample collection'}).click();await expect(page.getByText('40 sample Sparks',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Garden',exact:true}).click();await expect(page.locator('.public-sample-garden .organic-garden')).toHaveAttribute('data-spark-count','40');await expect(page.locator('.public-sample-garden .organic-spark').first()).toBeVisible();await page.locator('.public-sample-garden .content-card').first().click();await expect(page.getByRole('complementary',{name:'Sample Spark details'})).toBeVisible();await page.getByRole('button',{name:'Close sample Spark details'}).click();
 await page.getByRole('button',{name:'Switch sample to Ink'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');await page.screenshot({path:test.info().outputPath('ink-garden.png'),fullPage:true});
 await page.getByRole('button',{name:'Atlas',exact:true}).click();await page.getByRole('button',{name:'Reset sample collection'}).click();expect(await page.evaluate(()=>window.__publicDatabaseOpens)).toBe(0);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('phone-sized introduction supports reduced motion, sample cards and keyboard navigation',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');await page.getByRole('heading',{name:'A constellation of you.'}).waitFor();await page.getByRole('link',{name:'Skip to the interactive sample'}).focus();await expect(page.getByRole('link',{name:'Skip to the interactive sample'})).toBeFocused();await page.keyboard.press('Enter');await expect(page).toHaveURL(/#explore$/);
 await page.getByRole('link',{name:'Explore a sample',exact:false}).click();await page.getByRole('button',{name:'Garden',exact:true}).click();await expect(page.locator('.public-sample-garden .organic-garden')).toHaveAttribute('data-spark-count','40');await expect(page.locator('.public-sample-garden .organic-spark').first()).toBeVisible();await page.locator('.public-sample-garden .content-card').first().focus();await page.keyboard.press('Enter');await expect(page.getByRole('complementary',{name:'Sample Spark details'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:test.info().outputPath('mobile-sample.png'),fullPage:true});expect(await page.evaluate(()=>window.__publicDatabaseOpens)).toBe(0);
});

test('opening the introduction never replaces a saved personal collection',async({page})=>{
 await page.goto('/?app=1');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).click();await page.getByLabel('Title optional',{exact:true}).fill('Synthetic owner-only continuity check');await page.getByRole('dialog').getByRole('button',{name:'Chart',exact:true}).click();await page.getByText('Charted.',{exact:true}).waitFor();
 await page.goto('/');await expect(page.getByText('40 sample Sparks',{exact:true})).toBeVisible();await expect(page.getByText('Synthetic owner-only continuity check',{exact:true})).toHaveCount(0);expect(await page.evaluate(()=>window.__publicDatabaseOpens)).toBe(0);
 await page.getByRole('banner').getByRole('link',{name:'Open Lumari',exact:false}).click();await page.getByLabel('Search your Sparks',{exact:true}).fill('Synthetic owner-only continuity check');await expect(page.locator('.search-results').getByRole('button',{name:'Synthetic owner-only continuity check',exact:true})).toBeVisible();
});

test('the sample remains usable through Garden when WebGL is unavailable',async({page})=>{
 await page.addInitScript(()=>{const getContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return String(kind).startsWith('webgl')?null:getContext.call(this,kind,...args);};});
 await page.goto('/');await expect(page.getByRole('button',{name:'Garden',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('button',{name:'Atlas',exact:true})).toBeDisabled();await expect(page.locator('.public-sample-garden .organic-garden')).toHaveAttribute('data-spark-count','40');await expect(page.locator('.public-sample-garden .organic-spark').first()).toBeVisible();expect(await page.evaluate(()=>window.__publicDatabaseOpens)).toBe(0);
});
