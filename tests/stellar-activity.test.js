import test from 'node:test';
import assert from 'node:assert/strict';
import {STELLAR,activityDecay,activitySignal,distanceAppearance,activityBudget,activityEmphasis,distantStellarTreatment,createActivitySampler,intrinsicLuminosity,stellarAppearance} from '../src/stellar-activity.js';
const at=1700000000000,day=86400000;
test('stellar decay follows real elapsed time, rejects future/invalid timestamps and does not mark legacy items recent',()=>{
 assert.equal(activityDecay(at,at),1);assert.equal(activityDecay(at,at+day),.5);assert.equal(activityDecay(at,at+3*day),.125);
 assert.equal(activityDecay(undefined,at),0);assert.equal(activityDecay(at+1,at),0);assert.equal(activityDecay(at,NaN),0);
 assert.equal(activitySignal({id:'old',at,now:at+20*day}).nextAt,null);
});
test('twinkle schedules survive restart, are independent, gradual and bounded',()=>{
 const signals=['a','b','c'].map(id=>activitySignal({id,at,now:at}));
 assert.equal(new Set(signals.map(s=>s.nextAt)).size,3);
 const start=signals[0].nextAt;
 assert.deepEqual(activitySignal({id:'a',at,now:start+1000}),activitySignal(JSON.parse(JSON.stringify({id:'a',at,now:start+1000}))));
 const opening=activitySignal({id:'a',at,now:start+1});assert.ok(opening.pulse<.00001);
 const peak=activitySignal({id:'a',at,now:start+STELLAR.twinkleDurationMs/2});assert.ok(peak.pulse>.99&&peak.pulse<=1);assert.equal(peak.animating,true);
 const ending=activitySignal({id:'a',at,now:start+STELLAR.twinkleDurationMs-1});assert.ok(ending.pulse<.00001);
 assert.equal(activitySignal({id:'a',at,now:start+STELLAR.twinkleDurationMs}).animating,false);
});
test('reduced motion retains static recency information without a running animation',()=>{
 const value=activitySignal({id:'a',at,now:at+day,reducedMotion:true});assert.deepEqual(value,{strength:.5,pulse:0,nextAt:null,animating:false});
});
test('actual camera distance attenuates effects continuously and projection bounds close sizes',()=>{
 const state=distance=>distanceAppearance({distance,depth:30,height:874,fov:45,worldRadius:2});
 assert.ok(state(55).visibility>state(200).visibility);assert.equal(state(360).visibility,0);
 assert.ok(Math.abs(state(150).visibility-state(150.001).visibility)<.0001);
 const close=distanceAppearance({distance:.001,depth:.001,height:2622,fov:45,worldRadius:10});assert.equal(close.coreRadiusPx,STELLAR.maximumCoreRadiusPx);assert.ok(close.haloRadiusPx<=STELLAR.haloRadiusPx);
 assert.equal(distanceAppearance({distance:50,depth:-10,height:874}).visibility,0);
 assert.deepEqual(state(100),distanceAppearance({distance:200,depth:30,height:874,fov:45,worldRadius:2,sceneScale:2}));
});
test('density budgets are bounded, deterministic and attenuate effects without changing observations',()=>{
 const nodes=Array.from({length:1000},(_,i)=>({id:`node-${i}`,x:i%5,y:i%3,visible:true,strength:1,selected:i===999})),before=JSON.stringify(nodes);
 const result=activityBudget(nodes),reverse=activityBudget(nodes.slice().reverse());assert.equal(JSON.stringify(nodes),before);
 assert.deepEqual([...result].sort(),[...reverse].sort());assert.equal([...result.values()].filter(Boolean).length,STELLAR.maximumPerCell);assert.ok(result.get('node-999')>0);assert.ok(result.get('node-999')<.04);
 const dispersed=nodes.slice(0,100).map((n,i)=>({...n,x:i*200}));assert.equal([...activityBudget(dispersed).values()].filter(Boolean).length,STELLAR.maximumActive);
 assert.equal(activityBudget([{id:'hidden',x:0,y:0,visible:false,strength:1}]).size,0);
});


test('stellar foundation bounds perspective growth, preserves independent light and attenuates dense halos',()=>{
 const input={distance:80,depth:70,height:874,fov:45,worldRadius:.75,intrinsic:.8,selected:true,dark:true};
 const near=stellarAppearance(input),far=stellarAppearance({...input,distance:300}),dense=stellarAppearance({...input,density:25});
 assert.ok(near.haloOpacity>far.haloOpacity);assert.ok(near.haloOpacity>dense.haloOpacity);assert.equal(near.coreOpacity,dense.coreOpacity);assert.equal(near.coreWorldRadius,dense.coreWorldRadius);
 const close=stellarAppearance({...input,distance:.1,depth:.1,worldRadius:30});assert.equal(close.coreRadiusPx,STELLAR.maximumCoreRadiusPx);assert.ok(close.haloRadiusPx<=STELLAR.haloRadiusPx);
 const ink=stellarAppearance({...input,dark:false});assert.equal(ink.haloRadiusPx,near.haloRadiusPx);assert.ok(ink.haloOpacity>0);assert.ok(near.haloOpacity>ink.haloOpacity);
 const quiet=stellarAppearance({...input,selected:false,dark:false});assert.equal(quiet.haloOpacity,0);
 const brighter=stellarAppearance({...input,intrinsic:.95});assert.ok(brighter.coreOpacity>near.coreOpacity);assert.equal(brighter.coreWorldRadius,near.coreWorldRadius);
 assert.ok(intrinsicLuminosity({relationshipStrength:.9,engagement:10})>intrinsicLuminosity({relationshipStrength:.1,engagement:0}));
 assert.equal(activityDecay(at,at,NaN),0);
});


test('cached activity sampling matches absolute-time evaluation across bursts, motion changes and clock jumps',()=>{
 const sample=createActivitySampler(),first=activitySignal({id:'cached',at,now:at}).nextAt;
 const times=[at,at+1,first-1,first,first+1,first+1000,first+STELLAR.twinkleDurationMs-1,first+STELLAR.twinkleDurationMs,first+STELLAR.twinkleDurationMs+1,at+day,at+3*day,at+20*day,at+100];
 for(const now of times){const input={id:'cached',at,now};assert.deepEqual(sample(input),activitySignal(input));}
 for(const reducedMotion of [true,true,false,false]){const input={id:'cached',at,now:first+1000,reducedMotion};assert.deepEqual(sample(input),activitySignal(input));}
});

test('ambient luminosity remains outside the stellar core at overview distance without unbounded halos',()=>{
 const input={distance:300,depth:300,height:720,worldRadius:.75,ambient:true,ambientWorldRadius:6};const value=stellarAppearance(input);assert.ok(value.haloRadiusPx>value.coreRadiusPx*2);assert.ok(value.haloOpacity>.05);assert.ok(value.haloRadiusPx<=STELLAR.haloRadiusPx);const dense=stellarAppearance({...input,density:20});assert.ok(dense.haloOpacity<value.haloOpacity);assert.equal(dense.coreWorldRadius,value.coreWorldRadius);
});


test('recent activity remains identifiable between pulses and gains clear emphasis without changing its core size',()=>{
 const signal={strength:1,pulse:0},rest=activityEmphasis(signal),peak=activityEmphasis({...signal,pulse:1});
 assert.ok(rest>0&&rest<.3);assert.equal(peak,1);assert.equal(activityEmphasis(signal,true),1);assert.equal(activityEmphasis(null),0);
 for(const dark of [true,false]){
  const input={distance:255,depth:255,height:700,worldRadius:.75,intrinsic:.9,dark,density:20};
  const quiet=stellarAppearance({...input,activity:0}),between=stellarAppearance({...input,activity:rest}),burst=stellarAppearance({...input,activity:peak});
  assert.ok(between.haloOpacity>.08*STELLAR.distantHaloMultiplier);assert.ok(burst.haloOpacity>between.haloOpacity*3);assert.ok(burst.haloRadiusPx>=12);assert.ok(burst.haloRadiusPx<=STELLAR.haloRadiusPx);
  assert.equal(burst.coreWorldRadius,quiet.coreWorldRadius);assert.equal(between.coreWorldRadius,quiet.coreWorldRadius);
  assert.equal(stellarAppearance({...input,distance:360,activity:peak}).haloOpacity,0);
 }
});


test('distant halos are twenty percent quieter, smoothly transitioning without changing nearby treatment',()=>{
 assert.deepEqual(distantStellarTreatment(80),{nova:0,haloMultiplier:1});assert.deepEqual(distantStellarTreatment(255),{nova:1,haloMultiplier:.8});
 assert.deepEqual(distantStellarTreatment(510,2),distantStellarTreatment(255));
 for(const distance of [80,160,255])for(const dark of [true,false]){
  const input={distance,depth:distance,height:700,worldRadius:.75,activity:.7,selected:true,dark};
  const previous=stellarAppearance(input,{...STELLAR,distantHaloMultiplier:1}),next=stellarAppearance(input);
  assert.equal(next.haloOpacity/previous.haloOpacity,distantStellarTreatment(distance).haloMultiplier);assert.equal(next.coreOpacity,previous.coreOpacity);assert.equal(next.haloRadiusPx,previous.haloRadiusPx);
 }
});
