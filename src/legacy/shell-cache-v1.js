// Embedded into the service worker so cleanup can run before old shell code is
// retired. It never removes model caches, IndexedDB or other origins/scopes.
export function legacyShellCleanupSource(){return `
async function removeLegacyShellCaches(){
 const prefix='personal-garden:'+self.registration.scope+':';
 await Promise.all((await caches.keys()).filter(key=>key.startsWith(prefix)).map(key=>caches.delete(key)));
}
`;}
