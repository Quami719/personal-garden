// Resolve the module actually used by this Vite app instead of depending on a
// cache directory or accidentally instrumenting a second library instance.
export async function runtimeImportURL(page,source,marker){
 return page.evaluate(async({source,marker})=>{
  const response=await fetch(source);if(!response.ok)throw new Error('Runtime source unavailable: '+source);
  const code=await response.text(),imports=[...code.matchAll(/(?:from\s*|import\s*\(\s*)["']([^"']+)["']/g)].map(match=>match[1]);
  const url=imports.find(value=>value.includes(marker));if(!url)throw new Error('Runtime dependency not found: '+marker);return new URL(url,location.href).href;
 },{source,marker});
}
