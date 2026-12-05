export const PRIVACY_VERSION=1;
export const privatePrivacy=()=>({version:PRIVACY_VERSION,visibility:'private',content:true,personalContext:false});
// Fail closed as one unit; a malformed permission must not leave Public enabled.
export function normalizePrivacy(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join('|')!=='content|personalContext|version|visibility'||value.version!==PRIVACY_VERSION||!['private','public'].includes(value.visibility)||typeof value.content!=='boolean'||typeof value.personalContext!=='boolean')return privatePrivacy();
 return {version:PRIVACY_VERSION,visibility:value.visibility,content:value.content,personalContext:value.personalContext};
}
export function applyPrivacyChange(collection,ids,patch,{confirmed=false}={}){
 if(!Array.isArray(ids)||ids.length>1000||ids.some(id=>typeof id!=='string')||!patch||Object.keys(patch).some(key=>!['visibility','content','personalContext'].includes(key))||('visibility'in patch&&!['private','public'].includes(patch.visibility))||['content','personalContext'].some(key=>key in patch&&typeof patch[key]!=='boolean'))throw Error('Invalid privacy change.');
 const selected=new Set(ids);
 if(patch.visibility==='public'&&!confirmed&&collection.sparks.filter(s=>selected.has(s.id)&&normalizePrivacy(s.privacy).visibility==='private').length>1)throw Error('Confirm before making multiple private Sparks Public.');
 let changed=false;
 const sparks=collection.sparks.map(spark=>{
  if(!selected.has(spark.id))return spark;
  const before=normalizePrivacy(spark.privacy),privacy={...before,...patch};
  if(JSON.stringify(before)===JSON.stringify(privacy))return spark;
  changed=true;return {...spark,privacy};
 });
 return changed?{...collection,sparks}:collection;
}
