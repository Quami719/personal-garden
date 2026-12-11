import {STELLAR} from './stellar-activity.js';
import {atlasPreferences} from './atlas-preferences.js';
export const ATLAS_ACTIVITY=Object.freeze({ranges:[{untilHours:1,seconds:[10,16]},{untilHours:6,seconds:[16,24]},{untilHours:24,seconds:[24,38]},{untilHours:48,seconds:[38,65]},{untilHours:72,seconds:[65,120]}],timingEdgeFraction:.05,timingTransitionHours:.25,cutoffHours:96,immediateWindowMs:30000,quietGapSeconds:.8,haloIntensityGain:1.8,haloRadiusGain:1.35});
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function notificationTiming(ageMs){
 const hours=Math.max(0,ageMs/3600000);let previous=0;
 for(const range of ATLAS_ACTIVITY.ranges){
  if(hours<range.untilHours){
   const [minimum,maximum]=range.seconds,span=range.untilHours-previous,progress=(hours-previous)/span,edge=Math.min(ATLAS_ACTIVITY.timingEdgeFraction,ATLAS_ACTIVITY.timingTransitionHours/span),middle=(minimum+maximum)/2;
   // Keep useful random variation from birth, rather than spending the first
   // minutes almost exactly at the lower bound. Brief transitions at the age
   // boundaries keep the mean continuous without leaving the specified band.
   const emergence=previous===0?1:smooth(progress/edge),departure=smooth((progress-(1-edge))/edge),mean=minimum+(middle-minimum)*emergence+(maximum-middle)*departure,jitter=Math.min(.2,Math.max(0,Math.min(mean-minimum,maximum-mean)/mean));
   return {meanSeconds:mean,jitter,cutoff:false};
  }
  previous=range.untilHours;
 }
 return {meanSeconds:120*2**((hours-72)/6),jitter:.2,cutoff:hours>=ATLAS_ACTIVITY.cutoffHours};
}
export function notificationConcurrency(visiblePopulation,{capabilityScale=1,performanceScale=1}={}){const n=Math.max(0,visiblePopulation),steps=[[25,1],[100,3],[500,5],[2000,8],[10000,12]];let lowN=0,low=1,target=12;for(const [highN,high] of steps){if(n<=highN){target=low+(high-low)*smooth((n-lowN)/Math.max(1,highN-lowN));break;}lowN=highN;low=high;}return Math.max(1,Math.min(12,Math.ceil(target*Math.min(1,Math.max(.25,capabilityScale))*Math.min(1,Math.max(.25,performanceScale)))));}
const configurations=new Map();
export function atlasStellarConfig(settings={}){const level=atlasPreferences(settings).stellarActivity;if(configurations.has(level))return configurations.get(level);const gain=level==='enhanced'?1:level==='standard'?.65:.35,config=Object.freeze({...STELLAR,notificationRecurrence:true,dynamicConcurrency:true,maximumSimultaneous:12,maximumSceneRate:1,sceneBurstCapacity:1,activityCutoffMs:ATLAS_ACTIVITY.cutoffHours*3600000,baselineHaloRadiusPx:STELLAR.haloRadiusPx,notificationHaloGain:1+(ATLAS_ACTIVITY.haloIntensityGain-1)*gain,haloRadiusPx:STELLAR.haloRadiusPx*(1+(ATLAS_ACTIVITY.haloRadiusGain-1)*gain),transientHaloRadiusPx:STELLAR.transientHaloRadiusPx*(1+(ATLAS_ACTIVITY.haloRadiusGain-1)*gain),maximumTransientLuminosity:STELLAR.maximumTransientLuminosity+.04*gain,notificationImmediateWindowMs:ATLAS_ACTIVITY.immediateWindowMs,notificationQuietGapSeconds:ATLAS_ACTIVITY.quietGapSeconds,farHalo:STELLAR.farHalo+.12*gain});configurations.set(level,config);return config;}
