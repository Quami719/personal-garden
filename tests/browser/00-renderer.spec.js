import {test,expect} from '@playwright/test';

test('browser test host provides WebGL 2 for actual Atlas rendering',async({page},info)=>{
 const errors=[];page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();
 const capabilities=await page.evaluate(()=>{
  const canvas=document.querySelector('.atlas-canvas canvas'),gl=canvas?.getContext('webgl2');
  const debug=gl?.getExtension('WEBGL_debug_renderer_info');
  return {atlas:!!canvas,webgl2:!!gl,version:gl?.getParameter(gl.VERSION),renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,userAgent:navigator.userAgent};
 });
 await info.attach('rendering-capabilities',{body:JSON.stringify({...capabilities,errors},null,2),contentType:'application/json'});
 expect(capabilities.webgl2,`Atlas tests need WebGL 2. Host report: ${JSON.stringify({...capabilities,errors})}`).toBe(true);
 await expect(page.locator('.constellation-label').first()).toBeVisible();
});
