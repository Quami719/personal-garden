import {COLLECTION_SCHEMA} from '../domain.js';
import {privatePrivacy} from '../privacy.js';
// Schema 2 had no supported disclosure permissions. Never infer consent from it.
// Preserve original content, Context, activity and model provenance unchanged.
export function migrateLumariV2(document){
 if(!document||document.schema!==2||!Array.isArray(document.sparks))throw Error('Unsupported Lumari v2 collection.');
 return {...document,schema:COLLECTION_SCHEMA,sparks:document.sparks.map(spark=>({...spark,privacy:privatePrivacy()}))};
}
