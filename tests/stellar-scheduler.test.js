import test from 'node:test';
import assert from 'node:assert/strict';
import {STELLAR} from '../src/stellar-activity.js';
import {activityRates,activityDistance,twinkleEnvelope,createStellarScheduler,ambientScintillation,projectedDensity} from '../src/stellar-scheduler.js';

const epoch=1800000000000,day=86400000;
const candidates=(count,age=0)=>Array.from({length:count},(_,i)=>({id:'s'+i,eventId:'chart:s'+i,at:epoch-age,initial:1,distance:55,x:(i%10)*100,y:Math.floor(i/10)*100,visible:true}));
function simulate(list,seconds=1800,config=STELLAR){
 const scheduler=createStellarScheduler(config),counts=new Map(),events=[];let peak=0;
 for(let t=0;t<=seconds*1000;t+=100){const s=scheduler.update(list,epoch+t);peak=Math.max(peak,s.activeCount);for(const e of s.started){events.push(e);counts.set(e.id,(counts.get(e.id)||0)+1);}}
 return {perMinute:events.length*60/seconds,peak,counts,events};
}
test('rate targets use visible eligible activity, continuous age and a downward-only viewport cap',()=>{
 for(const [n,interval] of [[1,12],[3,12],[5,20],[10,40],[20,80],[50,200]]){
  const result=activityRates(candidates(n),epoch);assert.ok(Math.abs(1/result.rates.get('s0').effectiveRate-interval)<1e-9);assert.ok(result.sceneRate<=.25+1e-12);
 }
 for(const [days,interval] of [[1,24],[2,48],[3,96],[4,192]])assert.equal(1/activityRates(candidates(1,day*days),epoch).rates.get('s0').effectiveRate,interval);
 assert.equal(activityRates(candidates(1,7*day),epoch).sceneRate,0);
 assert.equal(activityRates(candidates(1),epoch,{...STELLAR,meaningfulEnabled:false}).sceneRate,0);
 assert.equal(activityRates([{...candidates(1)[0],visible:false}],epoch).sceneRate,0);
 assert.equal(activityRates([{...candidates(1)[0],initial:0}],epoch).sceneRate,0);
 assert.deepEqual(activityRates([],epoch),{rates:new Map(),combinedRate:0,budgetScale:1,sceneRate:0});
 const mixed=candidates(50).map((c,i)=>({...c,at:epoch-i*day}));for(const r of activityRates(mixed,epoch).rates.values())assert.ok(r.effectiveRate<=r.nominalRate);
});
test('actual per-node distances have smooth intensity/frequency/halo targets',()=>{
 assert.deepEqual(activityDistance(55),{intensity:1,frequency:1,halo:1,ambient:1});
 assert.deepEqual(activityDistance(160),{intensity:.65,frequency:.8,halo:.5,ambient:.75});
 const far=activityDistance(300);assert.ok(Math.abs(far.intensity-.25)<1e-12);assert.equal(far.frequency,.5);assert.ok(Math.abs(far.halo-.15)<1e-12);
 assert.deepEqual(activityDistance(160,2),activityDistance(80));
 for(const distance of [55,160,300,360])assert.ok(Math.abs(activityDistance(distance).intensity-activityDistance(distance+.0001).intensity)<.0001);
 assert.equal(activityDistance(500).frequency,0);assert.equal(activityDistance(NaN).frequency,0);
});
test('asymmetric envelopes emerge smoothly, peak early, and settle softly',()=>{
 assert.equal(twinkleEnvelope(0,3200),0);assert.equal(twinkleEnvelope(896,3200),1);assert.equal(twinkleEnvelope(3200,3200),0);
 assert.ok(twinkleEnvelope(400,3200)>twinkleEnvelope(2800,3200));
 let previous=0;for(let t=0;t<=3200;t+=5){const value=twinkleEnvelope(t,3200);assert.ok(value>=0&&value<=1);assert.ok(Math.abs(value-previous)<.015);previous=value;}
 assert.equal(twinkleEnvelope(1,0),0);
});
test('sustained deterministic scheduling stays within budget and gives dispersed Sparks fair independent opportunities',()=>{
 for(const n of [1,3,5,13,20,50]){
  const result=simulate(candidates(n));assert.ok(result.perMinute<=15.3,`${n}: ${result.perMinute}`);assert.ok(result.peak<=2);
  assert.equal(result.counts.size,n);assert.ok(result.perMinute>(n===1?4:10),`${n}: ${result.perMinute}`);
  for(const event of result.events){assert.ok(event.duration>=2560&&event.duration<=3840);assert.ok(event.peakFraction>=.24&&event.peakFraction<=.32);}
 }
 assert.deepEqual(simulate(candidates(3),120),simulate(candidates(3),120));
 const events=simulate(candidates(3),120).events;assert.ok(new Set(events.map(e=>e.duration)).size>5);assert.ok(events.every((e,i)=>!i||e.at!==events[i-1].at));
});
test('aged and distant activity decreases without normalization reactivation',()=>{
 const fresh=simulate(candidates(1)),aged=simulate(candidates(1,day)),older=simulate(candidates(1,2*day)),far=simulate(candidates(1).map(c=>({...c,distance:300})));
 assert.ok(aged.perMinute<fresh.perMinute*.6);assert.ok(older.perMinute<aged.perMinute*.65);assert.ok(far.perMinute<fresh.perMinute*.65);
 assert.equal(simulate(candidates(50,7*day),120).events.length,0);
});
test('neighboring screen bins and overlapping depths share one prominent halo with fair deferral',()=>{
 const list=candidates(8).map((c,i)=>({...c,x:51+i*.2,y:10,distance:55+i*10}));
 const density=projectedDensity(list);assert.equal(density.get('s0'),8);
 const scheduler=createStellarScheduler(),seen=new Set();
 for(let t=0;t<=600000;t+=50){const s=scheduler.update(list,epoch+t);assert.ok(s.activeCount<=1);for(const e of s.started)seen.add(e.id);}
 assert.equal(seen.size,8);
 const before=JSON.stringify(list);simulate(list,60);assert.equal(JSON.stringify(list),before);
});
test('camera changes preserve progress, suspension drops backlog, and a single deadline wakes correctly',()=>{
 const list=candidates(1),scheduler=createStellarScheduler();let s=scheduler.update(list,epoch);assert.equal(s.started.length,0);assert.ok(s.nextAt>epoch&&s.nextAt<=epoch+18000);
 s=scheduler.update(list,s.nextAt);assert.equal(s.started.length,1);
 scheduler.suspend();s=scheduler.update(list,epoch+3600000);assert.equal(s.started.length,0);assert.equal(s.animating,false);
 s=scheduler.update(list,epoch+7200000);assert.equal(s.started.length,0);
 const camera=createStellarScheduler(),control=createStellarScheduler();let seenA=[],seenB=[];
 for(let t=0;t<60000;t+=50){seenA.push(...camera.update(list.map(c=>({...c,x:c.x+Math.sin(t/3000),distance:55+Math.sin(t/1000)*.001})),epoch+t).started.map(e=>e.at));seenB.push(...control.update(list,epoch+t).started.map(e=>e.at));}
 assert.deepEqual(seenA,seenB);
 assert.equal(scheduler.update([],epoch+7200100).signals.size,0);
});
test('reduced motion and selected Sparks remain static; ambient is bounded, independent and core-only',()=>{
 const scheduler=createStellarScheduler(),list=candidates(3),s=scheduler.update(list,epoch,{reducedMotion:true});assert.equal(s.animating,false);assert.equal(s.nextAt,epoch+STELLAR.activityRefreshMs);assert.equal(s.started.length,0);assert.equal(s.signals.get('s0').strength,1);
 assert.equal(activityRates(list.map(c=>({...c,selected:true})),epoch).sceneRate,0);
 let low=1,high=-1;for(let i=0;i<400;i++){const v=ambientScintillation('a',epoch+i*50,{distance:55});low=Math.min(low,v);high=Math.max(high,v);assert.ok(Math.abs(v)<=.03);}
 assert.ok(low<-.02&&high>.02);assert.notEqual(ambientScintillation('a',epoch),ambientScintillation('b',epoch));
 for(const options of [{dark:false},{reducedMotion:true},{selected:true},{meaningful:1}])assert.equal(ambientScintillation('a',epoch,options),0);
 assert.equal(ambientScintillation('a',epoch,{}, {...STELLAR,ambientEnabled:false}),0);
});

test('stable selected halos reserve their local neighborhood without blocking separated events',()=>{
 const scheduler=createStellarScheduler(),list=candidates(2),started=new Set();
 for(let t=0;t<120000;t+=50){const result=scheduler.update(list,epoch+t,{reservedHalos:[{x:0,y:0}]});for(const event of result.started)started.add(event.id);}
 assert.equal(started.has('s0'),false);assert.equal(started.has('s1'),true);
});
