import {test,expect} from '@playwright/test';
const settings=page=>page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return (await readCollection()).settings;});

test('settings switches retain accessible names, keyboard behavior and saved preferences',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/');await page.getByRole('button',{name:'Lumari settings',exact:true}).click();
 const chromatic=page.getByRole('switch',{name:'Chromatic affinity',exact:true});await expect(chromatic).toBeChecked();const before=await chromatic.locator('..').boundingBox();await chromatic.focus();await page.keyboard.press('Space');await expect(chromatic).not.toBeChecked();await expect.poll(async()=>(await settings(page)).chromaticAffinity).toBe(false);expect(await chromatic.locator('..').boundingBox()).toEqual(before);
 const original=page.getByRole('switch',{name:'Keep original image',exact:true});await original.click();await expect(original).toBeChecked();await expect.poll(async()=>(await settings(page)).keepOriginal).toBe(true);await expect(page.getByRole('switch',{name:'Automatic text updates',exact:true})).toBeDisabled();await expect(page.getByRole('switch',{name:'Automatic visual updates',exact:true})).toBeDisabled();
 await page.reload();await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await expect(page.getByRole('switch',{name:'Chromatic affinity',exact:true})).not.toBeChecked();await expect(page.getByRole('switch',{name:'Keep original image',exact:true})).toBeChecked();
});

test('device reduced-motion preference remains enforced and explained',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');await page.getByRole('button',{name:'Lumari settings',exact:true}).click();const motion=page.getByRole('switch',{name:'Reduce motion',exact:true});await expect(motion).toBeChecked();await expect(motion).toBeDisabled();await expect(motion).toHaveAccessibleDescription('Enabled by your device');
});

test('saturation defaults to the current look, supports keyboard changes and survives closing or reload',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Lumari settings',exact:true}).click();const slider=page.getByRole('slider',{name:'Chromatic saturation',exact:true});await expect(slider).toHaveValue('100');await slider.fill('150');await slider.press('Tab');await expect.poll(async()=>(await settings(page)).chromaticSaturation).toBe(1.5);
 await slider.focus();await slider.press('End');await expect(slider).toHaveValue('200');await expect(slider).toHaveAttribute('aria-valuetext','200%');await expect.poll(async()=>(await settings(page)).chromaticSaturation).toBe(2);await slider.press('ArrowLeft');await expect.poll(async()=>(await settings(page)).chromaticSaturation).toBe(1.95);
 await slider.fill('175');await page.keyboard.press('Escape');await expect(page.getByRole('dialog',{name:'Lumari settings'})).not.toBeVisible();await expect.poll(async()=>(await settings(page)).chromaticSaturation).toBe(1.75);
 await page.reload();await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await expect(page.getByRole('slider',{name:'Chromatic saturation',exact:true})).toHaveValue('175');await page.getByRole('switch',{name:'Chromatic affinity',exact:true}).click();await expect(slider).toBeDisabled();await expect(slider).toHaveValue('175');await page.getByRole('switch',{name:'Chromatic affinity',exact:true}).click();await expect(slider).toBeEnabled();await expect(slider).toHaveValue('175');
});
