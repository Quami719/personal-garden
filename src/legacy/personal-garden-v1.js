import {privatePrivacy} from '../privacy.js';
// The old vocabulary is confined to this one-way, versioned import boundary.
// Canonical Lumari code accepts schema 3 and never emits these legacy fields.
export const LEGACY_COLLECTION_SCHEMA = 1;
import {COLLECTION_SCHEMA} from '../domain.js';
const object = value => value && typeof value === 'object' && !Array.isArray(value);
export function migrateLegacyCollection(document) {
 if(!object(document)||document.schema!==LEGACY_COLLECTION_SCHEMA||!Array.isArray(document.items))throw new Error('Unsupported legacy collection document.');
 if(['sparks','manualThreads','dismissedThreads'].some(key=>Object.hasOwn(document,key)))throw new Error('Ambiguous collection contains both legacy and Lumari fields.');
 const {items,manual,dismissed,...rest}=document;
 const settings=object(document.settings)?{...document.settings}:{};
 delete settings.galleryMode; // Garden composition is automatic; no mode survives.
 const sparks=items.map(item=>{
  if(!object(item))throw new Error('Invalid legacy Spark.');
  if(Object.hasOwn(item,'chartId'))throw new Error('Ambiguous legacy Chart identifier.');
  const {captureId,...spark}=item;
  return {...spark,privacy:privatePrivacy(),...(captureId===undefined?{}:{chartId:captureId})};
 });
 return {...rest,schema:COLLECTION_SCHEMA,sparks,manualThreads:manual,dismissedThreads:dismissed,settings};
}
export function migrateLegacyChartReceipt(receipt) {
 if(!object(receipt)||typeof receipt.id!=='string'||!receipt.id||typeof receipt.itemId!=='string'||!receipt.itemId||!Number.isSafeInteger(receipt.revision)||receipt.revision<1||!Number.isFinite(receipt.preserved))throw new Error('Invalid legacy Chart receipt.');
 if(Object.hasOwn(receipt,'sparkId'))throw new Error('Ambiguous legacy Chart receipt.');
 return {id:receipt.id,sparkId:receipt.itemId,revision:receipt.revision,preserved:receipt.preserved};
}

export function assertCanonicalCollectionFields(document){
 if(['items','manual','dismissed'].some(key=>Object.hasOwn(document,key)))throw new Error('Collection schema 3 cannot contain legacy fields. Import a legacy backup through the migration boundary.');
}
