import {activityDecay,STELLAR} from './stellar-activity.js';

// Optional document metadata: absence is the established/legacy state. Never
// infer capture activity from an existing Spark's creation date at startup.
export function chartActivity(spark){
 return {version:1,type:'chart',eventId:'chart:'+spark.id,at:spark.created,initial:1};
}
export function validateStellarActivity(value){
 if(value===undefined)return undefined;
 if(!value||value.version!==1||!['chart','rediscovery'].includes(value.type)||typeof value.eventId!=='string'||!value.eventId||value.eventId.length>180||!Number.isFinite(value.at)||Math.abs(value.at)>8.64e15||!Number.isFinite(value.initial)||value.initial<0||value.initial>1||(value.suppressed!==undefined&&typeof value.suppressed!=='boolean'))throw Error('Invalid stellar activity metadata.');
 if(value.acknowledgedAt!==undefined&&(!Number.isFinite(value.acknowledgedAt)||value.acknowledgedAt<value.at||value.acknowledgedAt>8.64e15))throw Error('Invalid stellar acknowledgment.');
 const event={version:1,type:value.type,eventId:value.eventId,at:value.at,initial:value.initial,...(value.suppressed?{suppressed:true}:{}),...(value.acknowledgedAt===undefined?{}:{acknowledgedAt:value.acknowledgedAt})};
 if(value.type==='rediscovery'){
  if(typeof value.threadKey!=='string'||value.threadKey.length>201||value.threadKey.split('|').length!==2||!Array.isArray(value.evidence)||!value.evidence.length||value.evidence.length>8||value.evidence.some(text=>typeof text!=='string'||!text||text.length>300)||!['chart','context','manual','visit'].includes(value.cause)||(value.separationDays!==undefined&&(!Number.isFinite(value.separationDays)||value.separationDays<0||value.separationDays>2e8)))throw Error('Invalid Rediscovery event metadata.');
  Object.assign(event,{threadKey:value.threadKey,evidence:value.evidence.slice(),cause:value.cause,...(value.separationDays!==undefined?{separationDays:value.separationDays}:{})});
 }
 return event;
}
export function quietCollectionActivity(collection){
 const quietExample=collection.example&&collection.settings.exampleActivityVersion!==1;
 let changed=false;const sparks=collection.sparks.map(spark=>{
  if((!spark.stellarActivity||spark.stellarActivity.suppressed)&&!spark.discoveryIntents)return spark;
  changed=true;const quiet={...spark};if(spark.stellarActivity)quiet.stellarActivity={...spark.stellarActivity,suppressed:true};delete quiet.discoveryIntents;return quiet;
 });
 return changed||quietExample?{...collection,sparks,...(quietExample?{settings:{...collection.settings,exampleActivityVersion:1}}:{})}:collection;
}
export const activityPhaseId=(spark,event=spark.stellarActivity)=>event.eventId+':'+spark.id;
export function acknowledgeStellarActivity(spark,now=Date.now()){const event=spark.stellarActivity;return event&&!event.suppressed&&event.acknowledgedAt===undefined?{...spark,stellarActivity:{...event,acknowledgedAt:Math.max(event.at,now)}}:spark;}
export function currentStellarActivity(spark,now){
 const activity=spark.stellarActivity;
 return activity&&!activity.suppressed&&now-activity.at<STELLAR.activityCutoffMs&&activityDecay(activity.at,now,activity.initial)>=STELLAR.negligible?activity:null;
}
export function stellarActivityDescription(spark,now=Date.now()){
 const event=currentStellarActivity(spark,now);if(!event)return '';if(event.eventId.startsWith('example:'))return event.type==='chart'?(now-event.at>=86400000?'Example of fading Chart activity. Its twinkle and halo are quieter after a day.':'Example of a recently charted Spark. A brief twinkle and soft halo grow quieter with time.'):'Example of Rediscovery. An older Spark and its existing Thread are gently illuminated. '+event.evidence.join(' · ');return event.type==='chart'?'Recently charted. Stellar activity fades naturally with time.':'An emerging Thread. '+event.evidence.join(' · ');
}
