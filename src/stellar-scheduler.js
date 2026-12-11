import {STELLAR,activityDecay} from './stellar-activity.js';
import {notificationTiming,notificationConcurrency} from './atlas-activity.js';

const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export function stellarSeed(value){let n=2166136261;for(const c of String(value))n=Math.imul(n^c.charCodeAt(0),16777619);n=Math.imul(n^(n>>>16),0x85ebca6b);n=Math.imul(n^(n>>>13),0xc2b2ae35);return ((n^(n>>>16))>>>0)/4294967296;}

// Actual per-node distance, normalized only for the existing scene scale.
export function activityDistance(distance,sceneScale=1,config=STELLAR){
 if(!Number.isFinite(distance)||!Number.isFinite(sceneScale)||sceneScale<=0)return {intensity:0,frequency:0,halo:0,ambient:0};
 const d=distance/sceneScale,near=config.activityNear,mid=config.activityMid,far=config.activityFar;
 const interpolate=(a,b,c)=>d<mid?a+(b-a)*smooth((d-near)/(mid-near)):b+(c-b)*smooth((d-mid)/(far-mid));
 const fade=1-smooth((d-far)/(config.distanceFar-far));
 return {intensity:interpolate(1,config.midIntensity,config.farIntensity)*fade,frequency:interpolate(1,config.midFrequency,config.farFrequency)*fade,halo:interpolate(1,config.midHalo,config.farHalo)*fade,ambient:interpolate(1,config.midAmbient,config.farAmbient)*fade};
}

export function activityRates(candidates,now,config=STELLAR){
 const rates=new Map();let combinedRate=0;
 for(const c of candidates){
  const strength=config.meaningfulEnabled!==false&&!c.acknowledged&&c.visible&&now-c.at<config.activityCutoffMs?activityDecay(c.at,now,c.initial??1,config):0;
  const timing=config.notificationRecurrence?notificationTiming(now-c.at):null;
  const nominalRate=strength>=config.negligible&&!c.selected&&!timing?.cutoff?(timing?(c.initial??1)/timing.meanSeconds:strength/(config.freshIntervalMs/1000))*activityDistance(c.distance,c.sceneScale??1,config).frequency:0;
  rates.set(c.id,{strength,nominalRate,effectiveRate:0});combinedRate+=nominalRate;
 }
 const budgetScale=combinedRate>0?Math.min(1,Math.max(0,config.maximumSceneRate)/combinedRate):1;
 for(const rate of rates.values())rate.effectiveRate=rate.nominalRate*budgetScale;
 return {rates,combinedRate,budgetScale,sceneRate:combinedRate*budgetScale};
}

export function twinkleEnvelope(elapsed,duration,peakFraction=STELLAR.peakFraction){
 if(!Number.isFinite(elapsed)||!Number.isFinite(duration)||duration<=0||elapsed<=0||elapsed>=duration)return 0;
 const t=elapsed/duration,peak=clamp(peakFraction,.2,.36);
 return t<peak?smooth(t/peak):1-smooth((t-peak)/(1-peak));
}

// A small bounded spatial hash covers neighboring bins as well as bin interiors.
export function projectedDensity(candidates,radius=STELLAR.localHaloSeparationPx,maximum=STELLAR.densityMaximum){
 const bins=new Map(),result=new Map(),valid=candidates.filter(c=>c.visible&&Number.isFinite(c.x)&&Number.isFinite(c.y));
 for(const c of valid){const key=`${Math.floor(c.x/radius)}:${Math.floor(c.y/radius)}`;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(c);}
 for(const c of valid){let count=0;const x=Math.floor(c.x/radius),y=Math.floor(c.y/radius);
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const other of bins.get(`${x+dx}:${y+dy}`)||[]){if(Math.hypot(other.x-c.x,other.y-c.y)<radius)count++;if(count>=maximum)break;}
  result.set(c.id,Math.min(maximum,count));
 }return result;
}

// One in-memory viewport clock, no per-Spark timers or persistent animation state.
// Integrate rate rather than replacing deadlines when the camera moves. A missed
// wake discards elapsed credit: background time ages events but never queues work.
export function createStellarScheduler(config=STELLAR){
 const states=new Map();let previousNow=null,previousNextAt=null,sceneTokens=1,rateConfig=config,previousMaximumRate=config.maximumSceneRate;
 const random=(state,label)=>stellarSeed(`${state.key}:${state.sequence}:${label}`);
 const waiting=(state,c,now)=>config.notificationRecurrence?1+notificationTiming(now-c.at).jitter*(2*random(state,'wait')-1):config.waitMinimum+(config.waitMaximum-config.waitMinimum)*random(state,'wait');
 function update(candidates,now,{reducedMotion=false,density:providedDensity,reservedHalos=[],visiblePopulation=candidates.filter(c=>c.visible).length,capabilityScale=1,performanceScale=1}={}){
  const maximumSimultaneous=config.dynamicConcurrency?notificationConcurrency(visiblePopulation,{capabilityScale,performanceScale}):config.maximumSimultaneous,maximumSceneRate=config.dynamicConcurrency?Math.min(config.maximumSceneRate,maximumSimultaneous/(config.twinkleDurationMs/1000+config.notificationQuietGapSeconds)):config.maximumSceneRate;
  const suspended=previousNow!==null&&(now<previousNow||(now-previousNow>config.suspensionGapMs&&(previousNextAt===null||now>previousNextAt+config.suspensionGapMs)));
  const dt=previousNow!==null&&!suspended?(now-previousNow)/1000:0;previousNow=now;
  sceneTokens=suspended?1:Math.min(config.sceneBurstCapacity,sceneTokens+dt*Math.max(0,maximumSceneRate));
  if(maximumSceneRate!==previousMaximumRate){rateConfig={...config,maximumSceneRate};previousMaximumRate=maximumSceneRate;}
  const {rates,combinedRate,budgetScale,sceneRate}=activityRates(candidates,now,rateConfig),byId=new Map(candidates.map(c=>[c.id,c])),density=providedDensity||projectedDensity(candidates,config.localHaloSeparationPx,config.densityMaximum);
  const signals=new Map(),started=[];let nextAt=null;
  const wake=at=>{if(Number.isFinite(at))nextAt=nextAt===null?at:Math.min(nextAt,at);};
  for(const [id,state] of states)if(!byId.has(id))states.delete(id);
  for(const c of candidates){
   const rate=rates.get(c.id);let state=states.get(c.id);
   if(!state||state.key!==c.eventId){state={key:c.eventId,sequence:0,credit:0,rate:0,readyAt:null,active:null};state.threshold=waiting(state,c,now);state.credit=config.notificationRecurrence&&now-c.at<=config.notificationImmediateWindowMs?state.threshold:state.threshold*stellarSeed(c.eventId+':phase');states.set(c.id,state);}
   if(suspended){state.active=null;state.readyAt=null;state.credit=0;}
   if(state.active&&now>=state.active.start+state.active.duration)state.active=null;
   if(!rate.effectiveRate||reducedMotion){state.active=null;state.readyAt=null;if(reducedMotion)state.credit=0;}
   else {
    state.credit=Math.min(state.threshold,state.credit+dt*state.rate);
    if(state.credit>=state.threshold-1e-9&&state.readyAt===null)state.readyAt=now;
   }
   state.rate=rate.effectiveRate;
  }
  // Camera motion can bring two existing halos together. Retire the newer one
  // through a short fade, without teleporting cores or starting another event.
  const occupied=reservedHalos.filter(c=>Number.isFinite(c.x)&&Number.isFinite(c.y));let keptActive=0;
  for(const c of candidates.filter(c=>states.get(c.id).active).sort((a,b)=>states.get(a.id).active.start-states.get(b.id).active.start||a.id.localeCompare(b.id))){
   const state=states.get(c.id),overlap=occupied.some(other=>Math.hypot(other.x-c.x,other.y-c.y)<config.localHaloSeparationPx);
   if(overlap||keptActive>=maximumSimultaneous){state.active.retireAt??=now;}else {occupied.push(c);keptActive++;}
  }
  const pending=candidates.filter(c=>{const s=states.get(c.id);return s.readyAt!==null&&!s.active;}).sort((a,b)=>states.get(a.id).readyAt-states.get(b.id).readyAt||stellarSeed(a.eventId)-stellarSeed(b.eventId));
  let activeCount=candidates.filter(c=>states.get(c.id).active).length;
  for(const c of pending){
   const state=states.get(c.id);
   if(sceneTokens<1-1e-9||activeCount>=maximumSimultaneous||occupied.some(other=>Math.hypot(other.x-c.x,other.y-c.y)<config.localHaloSeparationPx))continue;
   const duration=config.twinkleDurationMs*(1+config.durationVariation*(2*random(state,'duration')-1)),peakFraction=config.peakFraction+config.peakVariation*(2*random(state,'peak')-1);
   sceneTokens=Math.max(0,sceneTokens-1);state.active={start:now,duration,peakFraction};state.sequence++;state.threshold=waiting(state,c,now);state.credit=0;state.readyAt=null;activeCount++;occupied.push(c);started.push({id:c.id,eventId:c.eventId,at:now,duration,peakFraction});
  }
  const staticHalos=new Set(),staticOccupied=[];
  for(const c of candidates.filter(c=>c.visible&&!c.selected&&rates.get(c.id).strength>0).sort((a,b)=>Number(!!states.get(b.id).active)-Number(!!states.get(a.id).active)||b.at-a.at||stellarSeed(a.eventId)-stellarSeed(b.eventId))){
   if(staticOccupied.length>=maximumSimultaneous)break;
   if(staticOccupied.some(other=>Math.hypot(other.x-c.x,other.y-c.y)<config.localHaloSeparationPx))continue;
   staticOccupied.push(c);staticHalos.add(c.id);
  }
  let animating=false;
  for(const c of candidates){
   const state=states.get(c.id),rate=rates.get(c.id),distance=activityDistance(c.distance,c.sceneScale??1,config),localDensity=density.get(c.id)||1;
   let pulse=0;
   if(state.active){const active=state.active,retirement=active.retireAt===undefined?1:1-smooth((now-active.retireAt)/config.overlapFadeMs);
    pulse=twinkleEnvelope(now-active.start,active.duration,active.peakFraction)*retirement;
    if(retirement<=0)state.active=null;else {animating=true;wake(active.start+active.duration);}
   }
   const densityScale=config.notificationRecurrence?Math.max(.75,1/Math.sqrt(1+.08*(localDensity-1))):1/Math.sqrt(1+config.localDensityAttenuation*(localDensity-1));
   signals.set(c.id,{strength:rate.strength,pulse:rate.strength*pulse,intensity:distance.intensity,halo:distance.halo,densityScale,staticHalo:staticHalos.has(c.id),animating:!!state.active,nominalRate:rate.nominalRate,effectiveRate:rate.effectiveRate});
   if(reducedMotion&&rate.strength>0&&distance.intensity>0&&!c.selected)wake(now+config.activityRefreshMs);
   if(rate.effectiveRate>0&&!reducedMotion){wake(now+config.activityRefreshMs);if(state.readyAt===null)wake(now+Math.max(1,(state.threshold-state.credit)/rate.effectiveRate*1000));else wake(now+Math.max(config.deferredRetryMs,sceneTokens<1&&maximumSceneRate>0?(1-sceneTokens)/maximumSceneRate*1000:0));}
  }
  previousNextAt=nextAt;
  return {signals,started,animating,nextAt,combinedRate,budgetScale,sceneRate,maximumSimultaneous,activeCount:candidates.filter(c=>states.get(c.id).active&&states.get(c.id).active.retireAt===undefined).length};
 }
 return {update,suspend(){previousNow=null;previousNextAt=null;sceneTokens=1;for(const s of states.values()){s.active=null;s.credit=0;s.readyAt=null;}},reset(){states.clear();previousNow=null;previousNextAt=null;sceneTokens=1;}};
}

// Core-only experimental atmosphere. Smooth independent periods, no geometry,
// halo, event, relationship, or storage effects. Ink/reduced motion opt out.
export function ambientScintillation(id,now,{dark=true,reducedMotion=false,selected=false,meaningful=0,distance=100,sceneScale=1,density=1,cachedPhase,cachedPeriod}={},config=STELLAR){
 if(!config.ambientEnabled||!dark||reducedMotion||selected||meaningful>=1)return 0;
 const phase=cachedPhase??stellarSeed(id+':ambient')*Math.PI*2,period=cachedPeriod??(config.ambientPeriodMinSeconds+(config.ambientPeriodMaxSeconds-config.ambientPeriodMinSeconds)*stellarSeed(id+':period')),time=now/1000;
 const wave=.65*Math.sin(time*2*Math.PI/period+phase)+.35*Math.sin(time*2*Math.PI/(Math.max(1,period*config.ambientSecondaryPeriodRatio))+phase*1.7);
 return config.ambientVariation*wave*activityDistance(distance,sceneScale,config).ambient/Math.sqrt(Math.max(1,density))*(1-clamp(meaningful));
}
