import {STELLAR} from './stellar-activity.js';
const finiteDate=value=>Number.isFinite(value)&&Math.abs(value)<=8.64e15;
const causeKind=value=>['chart','context','manual','visit'].includes(value);
const identity=value=>typeof value==='string'&&value.length>0&&value.length<=180;
const validKey=(key,ids)=>typeof key==='string'&&key.length<=201&&key.split('|').length===2&&key.split('|')[0]!==key.split('|')[1]&&key.split('|').every(id=>ids.has(id));
export function validateDiscoveryIntents(value){
 if(value===undefined)return undefined;
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['text','visual'].includes(key)))throw Error('Invalid discovery intent metadata.');
 const result={};for(const [kind,intent] of Object.entries(value)){
  if(!intent||!identity(intent.id)||!['chart','context'].includes(intent.kind)||!finiteDate(intent.at)||typeof intent.key!=='string'||intent.key.length>100||typeof intent.space!=='string'||!intent.space||intent.space.length>1200)throw Error('Invalid discovery intent metadata.');
  result[kind]={id:intent.id,kind:intent.kind,at:intent.at,key:intent.key,space:intent.space};
 }return result;
}
export function validateRediscoveryLedger(value,ids){
 if(value===undefined)return undefined;
 if(!value||value.version!==1||!value.threads||typeof value.threads!=='object'||Array.isArray(value.threads)||Object.keys(value.threads).length>STELLAR.maximumRediscoveryRecords)throw Error('Invalid Rediscovery ledger.');
 const threads={};for(const [key,record] of Object.entries(value.threads)){
  if(!validKey(key,ids))continue;
  if(!record||typeof record.armed!=='boolean'||!Number.isFinite(record.highWater)||record.highWater<0||record.highWater>1||!finiteDate(record.updatedAt)||(record.eventAt!==undefined&&!finiteDate(record.eventAt))||(record.causeId!==undefined&&!identity(record.causeId)))throw Error('Invalid Rediscovery ledger record.');
  const signals=record.signals||{};if(Object.keys(signals).some(kind=>!['textual','visual','behavioral'].includes(kind))||Object.values(signals).some(value=>!Number.isFinite(value)||value<0||value>1))throw Error('Invalid Rediscovery signal baseline.');
  const pending=record.pendingBaseline;if(pending&&(!Number.isFinite(pending.strength)||pending.strength<0||pending.strength>1||typeof pending.hadThread!=='boolean'||typeof pending.isManual!=='boolean'||!pending.signals||Object.keys(pending.signals).some(kind=>!['textual','visual','behavioral'].includes(kind))||Object.values(pending.signals).some(value=>!Number.isFinite(value)||value<0||value>1)))throw Error('Invalid pending Rediscovery baseline.');
  threads[key]={...(pending?{pendingBaseline:{strength:pending.strength,hadThread:pending.hadThread,isManual:pending.isManual,signals:{...pending.signals}}}:{}),armed:record.armed,highWater:record.highWater,updatedAt:record.updatedAt,signals:{...signals},...(record.eventAt!==undefined?{eventAt:record.eventAt}:{}),...(record.causeId?{causeId:record.causeId}:{})};
 }return {version:1,threads};
}
function eventIdentity(cause,key){let hash=2166136261;for(const char of key)hash=Math.imul(hash^char.charCodeAt(0),16777619);return 'rediscovery:'+cause.id.slice(0,145)+':'+(hash>>>0).toString(16);}
const signals=thread=>Object.fromEntries(['textual','visual','behavioral'].map(kind=>[kind,thread?.[kind]||0]));
function supportedEvidence(thread,prior,record,cause,newEndpoint,config){
 if(cause.kind==='manual')return thread.isManual&&!prior?.isManual?thread.evidence.filter(text=>text==='Connected by you'):[];
 const dimensions=cause.dimensions||(cause.kind==='context'?['text']:cause.kind==='visit'?['behavioral']:newEndpoint?['text','visual','behavioral']:[]);
 const thresholds={text:.55,visual:.65,behavioral:.6},fields={text:'textual',visual:'visual',behavioral:'behavioral'},patterns={text:/text embeddings|Shared words/,visual:/visual embeddings|image colors/,behavioral:/Revisited/};
 return dimensions.flatMap(kind=>{const field=fields[kind];if(!field||thread[field]<thresholds[kind])return [];const baseline=record.armed&&(prior?.strength||0)<config.rediscoveryReleaseThreshold?(prior?.[field]||0):(record.signals?.[field]??prior?.[field]??0);if(!newEndpoint&&thread[field]-baseline<config.materialStrengthening-1e-9)return [];return thread.evidence.filter(text=>patterns[kind].test(text));});
}
// This function only produces presentation metadata. It never changes a Thread,
// significance, a saved coordinate or Garden weight. A missing cause is quiet.
export function applyRediscoveries(before,after,beforeThreads,afterThreads,causes=[],now=Date.now(),config=STELLAR){
 const ids=new Map(after.sparks.map(spark=>[spark.id,spark])),previous=new Map(beforeThreads.map(thread=>[thread.key,thread])),current=new Map(afterThreads.map(thread=>[thread.key,thread])),beforeIds=new Set(before.sparks.map(spark=>spark.id)),beforeById=new Map(before.sparks.map(spark=>[spark.id,spark]));
 const pendingPair=(thread,map)=>[thread.source,thread.target].some(id=>Object.keys(map.get(id)?.discoveryIntents||{}).length>0),baseline=prior=>({hadThread:!!prior,strength:prior?.strength||0,signals:signals(prior),isManual:!!prior?.isManual});
 const records={...after.rediscoveryLedger?.threads},events=new Map(),activeCauses=causes.filter(cause=>cause&&identity(cause.id)&&causeKind(cause.kind)&&finiteDate(cause.at)&&cause.at<=now&&now-cause.at<=config.discoveryIntentLifetimeMs&&Array.isArray(cause.sparkIds)&&cause.sparkIds.some(id=>ids.has(id)));
 const touched=new Set();
 // Keep the last stable comparison even if lexical fallback temporarily hides a
 // previously embedded Thread while a user edit is being processed.
 for(const cause of activeCauses)for(const prior of beforeThreads){
  if(!cause.sparkIds.includes(prior.source)&&!cause.sparkIds.includes(prior.target))continue;
  if(pendingPair(prior,ids)&&!pendingPair(prior,beforeById)){
   const record=records[prior.key]||{armed:prior.strength<config.rediscoveryReleaseThreshold,highWater:prior.strength,signals:signals(prior),updatedAt:now};
   records[prior.key]={...record,pendingBaseline:record.pendingBaseline||baseline(prior)};
  }
 }
 for(const cause of activeCauses){
  const affected=new Set(cause.sparkIds),ranked=afterThreads.filter(thread=>(affected.has(thread.source)||affected.has(thread.target))&&ids.has(thread.source)&&ids.has(thread.target)).sort((a,b)=>b.strength-a.strength||a.key.localeCompare(b.key));let activated=0;
  for(const thread of ranked){
   touched.add(thread.key);const observed=previous.get(thread.key),wasPending=pendingPair(thread,beforeById),isPending=pendingPair(thread,ids),existing=records[thread.key];
   const pending=existing?.pendingBaseline||(isPending&&!wasPending?baseline(observed):null);
   const prior=pending?(pending.hadThread?{...observed,strength:pending.strength,...pending.signals,isManual:pending.isManual}:undefined):observed;
   const oldStrength=prior?.strength||0,uncertain=wasPending&&!pending&&beforeIds.has(thread.source)&&beforeIds.has(thread.target),record=existing||{armed:oldStrength<config.rediscoveryReleaseThreshold,highWater:oldStrength,updatedAt:now,signals:signals(prior)};
   const armed=record.armed||oldStrength<config.rediscoveryReleaseThreshold,newThread=!prior&&record.eventAt===undefined,strengthened=thread.strength-record.highWater>=config.materialStrengthening-1e-9,regained=armed&&oldStrength<config.rediscoveryReleaseThreshold&&thread.strength-oldStrength>=config.materialStrengthening-1e-9;
   const evidence=supportedEvidence(thread,prior,{...record,armed},cause,!beforeIds.has(thread.source)||!beforeIds.has(thread.target),config);
   const cooled=record.eventAt===undefined||now-record.eventAt>=config.rediscoveryCooldownMs,meaningful=!uncertain&&thread.strength>=config.rediscoveryThreshold&&evidence.length&&(newThread||strengthened||regained)&&(armed||strengthened),qualifies=meaningful&&cooled&&record.causeId!==cause.id;
   let next={...record,armed:isPending?armed:thread.strength<config.rediscoveryReleaseThreshold?true:armed,updatedAt:now};if(isPending&&pending)next.pendingBaseline=pending;else delete next.pendingBaseline;
   if(uncertain){next.highWater=Math.max(record.highWater,thread.strength);next.signals=signals(thread);next.armed=false;}
   if(meaningful){
    const older=qualifies?[thread.source,thread.target].filter(id=>now-ids.get(id).created>=config.rediscoveryMinimumAgeMs&&!events.has(id)&&(ids.get(id).stellarActivity?.type!=='rediscovery'||now-ids.get(id).stellarActivity.at>=config.rediscoveryCooldownMs)):[];
    for(const id of older){if(activated>=config.maximumRediscoveriesPerCause)break;const event={version:1,type:'rediscovery',eventId:eventIdentity(cause,thread.key),at:now,initial:Math.min(1,thread.strength),threadKey:thread.key,evidence:[...new Set(evidence)].slice(0,8),separationDays:Math.abs(ids.get(thread.source).created-ids.get(thread.target).created)/86400000,cause:cause.kind};events.set(id,event);activated++;}
    // The strongest supported matches receive visible events. Other matches
    // remain real Threads, with a quiet baseline instead of an activity storm.
    const surfaced=older.some(id=>events.get(id)?.threadKey===thread.key);next={...next,armed:false,highWater:surfaced?thread.strength:Math.max(record.highWater,thread.strength),signals:signals(thread),causeId:cause.id,...(surfaced?{eventAt:now}:{})};
   }
   records[thread.key]=next;
  }
 }
 // Routine updates/migrations advance baselines quietly, preventing a later tiny
 // user edit from claiming a model-induced increase as a fresh discovery.
 for(const [key,record] of Object.entries(records)){
  if(!key.split('|').every(id=>ids.has(id))){delete records[key];continue;}
  if(touched.has(key))continue;
  const thread=current.get(key)||{source:key.split('|')[0],target:key.split('|')[1]},strength=thread.strength||0;
  if(pendingPair(thread,ids))continue;
  const next={...record,armed:strength<config.rediscoveryReleaseThreshold?true:record.armed,highWater:Math.max(record.highWater,strength),signals:Object.fromEntries(Object.entries(signals(thread)).map(([kind,value])=>[kind,Math.max(record.signals?.[kind]||0,value)])),updatedAt:record.updatedAt};delete next.pendingBaseline;records[key]=next;
 }
 const entries=Object.entries(records).sort((a,b)=>(b[1].eventAt??b[1].updatedAt)-(a[1].eventAt??a[1].updatedAt)||a[0].localeCompare(b[0])).slice(0,config.maximumRediscoveryRecords);
 let changed=events.size>0;const sparks=after.sparks.map(spark=>{
  if(events.has(spark.id))return {...spark,stellarActivity:events.get(spark.id)};
  const event=spark.stellarActivity;if(event?.type==='rediscovery'&&!event.suppressed&&(!current.has(event.threadKey)||current.get(event.threadKey).strength<config.rediscoveryReleaseThreshold)){changed=true;return {...spark,stellarActivity:{...event,suppressed:true}};}
  return spark;
 });
 if(!entries.length&&!after.rediscoveryLedger)return changed?{...after,sparks}:after;
 return {...after,rediscoveryLedger:{version:1,threads:Object.fromEntries(entries)},sparks:changed?sparks:after.sparks};
}
