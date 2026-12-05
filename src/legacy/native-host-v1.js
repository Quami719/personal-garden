export function hasLegacyNativeHost(window){return !!window?.webkit?.messageHandlers?.gardenStorage;}
export function blockedLegacyNativeStorage(){
 const fail=async()=>{const error=new Error('Update the Lumari native host before opening this web bundle. The existing native collection has not been replaced.');error.name='NativeUpgradeRequired';throw error;};
 return {read:fail,write:fail,list:fail,restore:fail,setting:fail,receipt:fail,close:async()=>{}};
}
