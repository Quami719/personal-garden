import {runtimeImportURL} from './runtime-import.js';
import {test,expect} from '@playwright/test';
test('scoped DOM model image resizing matches the native browser canvas path where available',async({page})=>{
 await page.goto('/');const result=await page.evaluate(async runtimeURL=>{
  const {RawImage}=await import(runtimeURL);const {modelImageFromCanvas}=await import('/src/model-image.js');const canvas=document.createElement('canvas');canvas.width=311;canvas.height=257;const ctx=canvas.getContext('2d'),gradient=ctx.createLinearGradient(0,0,311,257);gradient.addColorStop(0,'#d6a382');gradient.addColorStop(1,'#234766');ctx.fillStyle=gradient;ctx.fillRect(0,0,311,257);ctx.fillStyle='#eee';ctx.fillRect(30,50,42,70);
  const adapted=await (await modelImageFromCanvas(RawImage,canvas).rgb().resize(287,224)).center_crop(224,224);
  let maximumDifference=null;if(typeof OffscreenCanvas!=='undefined'){const native=await (await RawImage.fromCanvas(canvas).rgb().resize(287,224)).center_crop(224,224);maximumDifference=adapted.data.reduce((maximum,value,index)=>Math.max(maximum,Math.abs(value-native.data[index])),0);}
  return {width:adapted.width,height:adapted.height,channels:adapted.channels,length:adapted.data.length,maximumDifference};
 },await runtimeImportURL(page,'/src/model-engine.js','@huggingface_transformers.js'));expect(result.width).toBe(224);expect(result.height).toBe(224);expect(result.channels).toBe(3);expect(result.length).toBe(224*224*3);if(result.maximumDifference!==null)expect(result.maximumDifference).toBe(0);
});
