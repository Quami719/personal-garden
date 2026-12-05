const LEGACY_MODEL_CACHE='personal-garden-models-v1';
// Move only an exact pinned public artifact, never arbitrary cached responses.
// Existing target corruption is handled before this boundary is consulted.
export async function takeLegacyModelComponent({storage,destination,url,checksum,digest,allowDownload=false}){
 if(typeof storage.keys!=='function'||!(await storage.keys()).includes(LEGACY_MODEL_CACHE))return undefined;
 const source=await storage.open(LEGACY_MODEL_CACHE),response=await source.match(url);if(!response)return undefined;
 const bytes=await response.arrayBuffer();
 if(await digest(bytes)!==checksum){if(!allowDownload)throw new Error('Cached legacy model component failed its checksum. Choose Download & run to restore it.');await source.delete(url);return undefined;}
 await destination.put(url,new Response(bytes,{headers:response.headers}));
 await source.delete(url);
 if(typeof source.keys==='function'&&!(await source.keys()).length)await storage.delete(LEGACY_MODEL_CACHE);
 return destination.match(url);
}
