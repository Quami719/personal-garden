// Developer-facing tuning only. Rendering activity never changes relationship
// scores, prominence, saved coordinates or Garden weights.
export const STELLAR = Object.freeze({
  baselineLuminosity: .72,
  relationshipLuminosity: .20,
  engagementLuminosity: .08,
  minimumDistanceLuminosity: .9,
  selectedHaloOpacity: .95,
  selectedInkHaloOpacity: .55,
  selectedHaloRadiusPx: 20,
  haloInnerFalloff: .28,
  haloShoulderAlpha: .62,
  haloOuterFalloff: .68,
  haloOuterAlpha: .20,
  ambientDensityExponent: .5,
  activityRefreshMs: 60000,
  restingActivityEmphasis: .22,
  transientHaloRadiusPx: 20,
  halfLifeHours: 24,
  negligible: .005,
  twinkleDurationMs: 3200,
  intervalMs: 28000,
  maximumIntervalMs: 600000,
  maximumTransientLuminosity: .26,
  // Adaptive viewport scheduling and independently switchable atmosphere.
  meaningfulEnabled: true,
  freshIntervalMs: 8000,
  maximumSceneRate: 20/60,
  maximumSimultaneous: 2,
  durationVariation: .2,
  peakFraction: .28,
  peakVariation: .04,
  sceneBurstCapacity: 2,
  densityMaximum: 16,
  reducedMotionEmphasis: .35,
  midIntensity: .65,
  farIntensity: .25,
  midFrequency: .8,
  farFrequency: .5,
  midHalo: .5,
  farHalo: .15,
  midAmbient: .75,
  farAmbient: .2,
  ambientPeriodMinSeconds: 1,
  ambientPeriodMaxSeconds: 4,
  ambientSecondaryPeriodRatio: .73,
  waitMinimum: .5,
  waitMaximum: 1.5,
  activityCutoffMs: 7*86400000,
  activityNear: 55,
  activityMid: 160,
  activityFar: 300,
  localHaloSeparationPx: 52,
  localDensityAttenuation: .35,
  suspensionGapMs: 1500,
  overlapFadeMs: 350,
  deferredRetryMs: 250,
  ambientEnabled: true,
  ambientVariation: .03,
  ambientFrameMs: 50,
  haloOpacity: .85,
  ambientHaloOpacity: .46,
  haloRadiusPx: 22,
  distantHaloMultiplier: .8,
  novaNear: 110,
  novaFar: 220,
  novaRadiusPx: 16,
  novaOpacity: .95,
  novaBrightness: 2,
  maximumCoreRadiusPx: 9,
  distanceNear: 55,
  distanceFar: 360,
  densityCellPx: 96,
  maximumActive: 8,
  maximumPerCell: 2,
  rediscoveryMinimumAgeMs: 7*86400000,
  discoveryIntentLifetimeMs: 86400000,
  maximumRediscoveriesPerCause: 3,
  maximumRediscoveryRecords: 2048,
  maximumThreadEmphasis: .24,
  maximumActiveThreads: 4,
  threadOnsetMs: 1500,
  rediscoveryThreshold: .72,
  rediscoveryReleaseThreshold: .62,
  materialStrengthening: .16,
  rediscoveryCooldownMs: 86400000,
});
const clamp = (value, low=0, high=1) => Math.max(low, Math.min(high, value));
function seed(value) {
  let n=2166136261;
  for(const c of String(value)) n=Math.imul(n^c.charCodeAt(0),16777619);
  return (n>>>0)/4294967296;
}
export function activityDecay(at, now, initial=1, config=STELLAR) {
  if(!Number.isFinite(at)||!Number.isFinite(now)||!Number.isFinite(initial)||at>now) return 0;
  return clamp(initial)*2**(-(now-at)/(config.halfLifeHours*3600000));
}
// Compatibility clock used only by frozen examples and diagnostic fixtures.
// Production Atlas scheduling lives in stellar-scheduler.js.
// Each absolute-time slot has an independent deterministic offset. Reopening
// the app samples the same event, rather than starting a new animation.
export function activitySignal({id,at,initial=1,now,reducedMotion=false},config=STELLAR) {
  const strength=activityDecay(at,now,initial,config);
  if(strength<config.negligible) return {strength:0,pulse:0,nextAt:null,animating:false};
  if(reducedMotion) return {strength,pulse:0,nextAt:null,animating:false};
  const slot=Math.floor((now-at)/config.maximumIntervalMs);
  for(let s=Math.max(0,slot-1);s<=slot+1;s++) {
    const start=at+s*config.maximumIntervalMs;
    const localStrength=activityDecay(at,start,initial,config);
    const gap=Math.min(config.maximumIntervalMs,config.intervalMs/Math.max(.05,localStrength));
    for(let k=0;k*gap<config.maximumIntervalMs;k++) {
      const eventAt=start+k*gap+seed(`${id}:${s}:${k}`)*Math.max(0,gap-config.twinkleDurationMs);
      const elapsed=now-eventAt;
      if(elapsed>=0&&elapsed<config.twinkleDurationMs) {
        const pulse=Math.sin(Math.PI*elapsed/config.twinkleDurationMs)**2;
        return {strength,pulse:strength*pulse,nextAt:eventAt+config.twinkleDurationMs,animating:true};
      }
      if(eventAt>now) return {strength,pulse:0,nextAt:eventAt,animating:false};
    }
  }
  return {strength,pulse:0,nextAt:null,animating:false};
}
export function distanceAppearance({distance,depth,height,fov=45,worldRadius=1,sceneScale=1},config=STELLAR) {
  if(![distance,depth,height,fov,worldRadius,sceneScale].every(Number.isFinite)||depth<=0||height<=0||sceneScale<=0||fov<=0||fov>=180) return {visibility:0,coreRadiusPx:0,haloRadiusPx:0};
  const t=clamp((distance/sceneScale-config.distanceNear)/(config.distanceFar-config.distanceNear));
  const visibility=1-t*t*(3-2*t);
  const apparent=Math.max(0,worldRadius)*height/(2*Math.tan(fov*Math.PI/360)*depth);
  return {visibility,coreRadiusPx:Math.min(config.maximumCoreRadiusPx,apparent),haloRadiusPx:Math.min(config.haloRadiusPx,Math.max(apparent,apparent*4))*visibility};
}
// Screen-space bins are linear to build. Only effects compete; callers retain
// every actual node and edge. Stable IDs break ties independent of input order.
export function activityBudget(candidates,config=STELLAR) {
  const cells=new Map(),result=new Map();
  const eligible=candidates.filter(c=>c.visible&&Number.isFinite(c.x)&&Number.isFinite(c.y)&&c.strength>0);
  for(const c of eligible) {
    const key=`${Math.floor(c.x/config.densityCellPx)}:${Math.floor(c.y/config.densityCellPx)}`;
    const cell=cells.get(key)||[];cell.push(c);cells.set(key,cell);
  }
  const ranked=eligible.slice().sort((a,b)=>Number(!!b.selected)-Number(!!a.selected)||b.strength-a.strength||(a.id<b.id?-1:a.id>b.id?1:0));
  const occupied=new Map();let active=0;
  for(const c of ranked) {
    const key=`${Math.floor(c.x/config.densityCellPx)}:${Math.floor(c.y/config.densityCellPx)}`;
    const count=occupied.get(key)||0;
    const allowed=active<config.maximumActive&&count<config.maximumPerCell;
    result.set(c.id,allowed?1/Math.sqrt(cells.get(key).length):0);
    if(allowed){active++;occupied.set(key,count+1);}
  }
  return result;
}

// A quiet relevance halo identifies recent activity between irregular bursts.
// Reduced motion preserves its meaning at a steady level without a draw loop.
export function activityEmphasis(signal,reducedMotion=false,config=STELLAR){
 if(!signal)return 0;
 return reducedMotion?signal.strength:config.restingActivityEmphasis*signal.strength+(1-config.restingActivityEmphasis)*signal.pulse;
}

// Smoothly reveal the distant diffraction shape while lowering its round halo.
export function distantStellarTreatment(distance,sceneScale=1,config=STELLAR){
 const t=clamp((distance/sceneScale-config.novaNear)/(config.novaFar-config.novaNear)),nova=t*t*(3-2*t);
 return {nova,haloMultiplier:1-(1-config.distantHaloMultiplier)*nova};
}

// Intrinsic light is independent of physical significance and transient events.
export function intrinsicLuminosity({relationshipStrength=0,engagement=0}={},config=STELLAR){
 return clamp(config.baselineLuminosity+config.relationshipLuminosity*clamp(relationshipStrength)+config.engagementLuminosity*(1-Math.exp(-Math.max(0,engagement)/8)));
}
export function stellarAppearance({distance,depth,height,fov=45,worldRadius=1,sceneScale=1,intrinsic=STELLAR.baselineLuminosity,dark=true,selected=false,bright=true,density=1,ambient=false,ambientWorldRadius=worldRadius*4,activity=0,activityHalo=activity,activityHaloScale=1},config=STELLAR){
 const projected=distanceAppearance({distance,depth,height,fov,worldRadius,sceneScale},config);
 const distant=distantStellarTreatment(distance,sceneScale,config);
 const visible=depth>0&&height>0,falloff=projected.visibility;
 const pixelsPerWorld=visible?height/(2*Math.tan(fov*Math.PI/360)*depth):0;
 const densityScale=1/Math.sqrt(Math.max(1,density));
 const haloSignal=Number.isFinite(activityHalo)?clamp(activityHalo):0;
 const signal=Number.isFinite(activity)?clamp(activity):0,effectVisibility=Math.sqrt(falloff);
 const coreOpacity=bright?clamp((dark?intrinsic:.82+.18*intrinsic)*(config.minimumDistanceLuminosity+(1-config.minimumDistanceLuminosity)*falloff)+intrinsic*config.maximumTransientLuminosity*signal*effectVisibility):.12;
 const steadyHaloLimit=config.baselineHaloRadiusPx??config.haloRadiusPx;
 const ambientRadiusPx=ambient?Math.min(steadyHaloLimit,Math.max(0,ambientWorldRadius)*pixelsPerWorld)*(.75+.25*falloff):Math.min(steadyHaloLimit,projected.haloRadiusPx);
 const haloRadiusPx=visible?Math.min(selected?steadyHaloLimit:config.haloRadiusPx,selected?Math.max(projected.coreRadiusPx*2.6,config.selectedHaloRadiusPx*(.5+.5*effectVisibility)):Math.max(ambientRadiusPx,signal>0?Math.max(projected.coreRadiusPx*2.6,config.transientHaloRadiusPx*(.4+.6*effectVisibility)):0)):0;
 // Transient strength already includes the renderer's per-cell activity budget;
 // applying the ambient node-density factor again hid events in small fields.
 const ambientOpacity=dark&&ambient?config.ambientHaloOpacity*(.55+.45*falloff)/Math.max(1,density)**config.ambientDensityExponent:0;
 const baseHaloOpacity=visible&&bright?(selected?(dark?config.selectedHaloOpacity:config.selectedInkHaloOpacity)*(.5+.5*effectVisibility)*Math.sqrt(densityScale):Math.min(config.notificationHaloGain?1:config.haloOpacity,ambientOpacity+(1-ambientOpacity)*config.haloOpacity*haloSignal*effectVisibility*activityHaloScale*(config.notificationHaloGain||1))):0;
 return {coreWorldRadius:pixelsPerWorld?projected.coreRadiusPx/pixelsPerWorld:worldRadius,coreRadiusPx:projected.coreRadiusPx,coreOpacity,haloWorldDiameter:pixelsPerWorld?2*haloRadiusPx/pixelsPerWorld:0,haloRadiusPx,haloOpacity:baseHaloOpacity*distant.haloMultiplier};
}

// Keep event lookup/hash work off the per-frame path. Between absolute event
// boundaries only decay and the smooth envelope need evaluating.
export function createActivitySampler(config=STELLAR){
 let previous;
 return input=>{
  const {id,at,now,reducedMotion=false,initial=1}=input;
  const same=previous&&previous.id===id&&previous.at===at&&previous.initial===initial&&previous.reducedMotion===reducedMotion&&now>=previous.now;
  let signal;
  if(same&&(reducedMotion||(previous.signal.nextAt!==null&&now<previous.signal.nextAt))){
   const strength=activityDecay(at,now,initial,config);
   if(strength<config.negligible)signal={strength:0,pulse:0,nextAt:null,animating:false};
   else if(reducedMotion)signal={strength,pulse:0,nextAt:null,animating:false};
   else{const {animating,nextAt}=previous.signal,elapsed=now-(nextAt-config.twinkleDurationMs);signal={strength,pulse:animating?strength*Math.sin(Math.PI*elapsed/config.twinkleDurationMs)**2:0,nextAt,animating};}
  }else signal=activitySignal(input,config);
  previous={id,at,now,reducedMotion,initial,signal};return signal;
 };
}
