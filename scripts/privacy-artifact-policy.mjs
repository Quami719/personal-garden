const exact=new Set(['index.html','model-runtime.html','sw.js','icon.svg','manifest.webmanifest']);
const branding=new Set(['app-icon-180.png','app-icon-192.png','app-icon-512.png','ascendant-arc-neutral.svg','chart-neutral.svg','chart-compact-neutral.svg','chart-saved-neutral.svg']);
export const PRIVATE_TEST_CANARIES=['SYNTHETIC_GPS_DEVICE_PATH_DATE_SECRET','SYNTHETIC_EXIF_GPS_SECRET','PRIVATE_INTERNAL_ID','SYNTHETIC_PRIVATE_CONTEXT','SYNTHETIC_STELLAR_LAB_ONLY'];
export function assertDeploymentPrivacy(entries){
 for(const {name,text} of entries){
  const allowed=exact.has(name)||(name.startsWith('branding/')&&branding.has(name.slice(9)))||/^assets\/[^/]+-[a-zA-Z0-9_-]+\.(js|mjs|css|wasm)$/.test(name);
  if(!allowed)throw Error('Deployment contains an unexpected file. Keep personal exports, diagnostics and fixtures outside published assets.');
  if(typeof text==='string'){
   if(PRIVATE_TEST_CANARIES.some(value=>text.includes(value)))throw Error('A synthetic private-data canary reached deployment assets.');
   if(/\.map$/.test(name))throw Error('Unexpected source map in deployment assets.');
   if((name.endsWith('.json')||name.endsWith('.webmanifest'))){let value;try{value=JSON.parse(text);}catch{throw Error('Invalid deployed JSON.');}if(value?.sparks||value?.items)throw Error('A collection document reached deployment assets.');}
  }
 }
 return {files:entries.length,passed:true};
}
