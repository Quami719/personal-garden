import {normalizePrivacy} from './privacy.js';
import {COLLECTION_SCHEMA} from './domain.js';
import {sanitizeAssetDerivative} from './privacy-assets.js';
function address(value){try{const url=new URL(value);if(!['http:','https:'].includes(url.protocol))return '';url.username='';url.password='';url.hash='';return url.href;}catch{return '';}}
// Construct a new allowlisted document. Never clone the owner Atlas or expose
// its IDs, ordering, scores, counts, labels, positions, embeddings or history.
export async function createAuthorizedRepresentation(collection){
 if(collection?.schema!==COLLECTION_SCHEMA||!Array.isArray(collection.sparks)||collection.sparks.length>1000)throw Error('Unsupported collection for privacy boundary.');
 const sparks=[];
 for(const spark of collection.sparks){
  const permission=normalizePrivacy(spark?.privacy);if(permission.visibility!=='public'||(!permission.content&&!permission.personalContext))continue;
  const record={};
  if(permission.content){
   for(const key of ['title','body','source'])if(typeof spark[key]==='string')record[key]=spark[key];
   if(['note','link','image'].includes(spark.type))record.type=spark.type;
   for(const key of ['url','sourceURL','imageSourceURL']){const url=address(spark[key]);if(url)record[key]=url;}
   if(spark.image){const derivative=await sanitizeAssetDerivative(spark.image);if(derivative)record.image=derivative;}
  }
  if(permission.personalContext){
   const personalContext={};if(typeof spark.context==='string')personalContext.text=spark.context;
   if(Number.isFinite(spark.created)&&Math.abs(spark.created)<=8.64e15)personalContext.chartedAt=spark.created;
   record.personalContext=personalContext;
  }
  sparks.push(record);
 }
 // Only authorized bytes determine ordering. Excluded nodes cannot influence it.
 sparks.sort((a,b)=>{const x=JSON.stringify(a),y=JSON.stringify(b);return x<y?-1:x>y?1:0;});
 return {format:'lumari-authorized-content',version:1,sparks};
}
