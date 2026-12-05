import test from 'node:test';import assert from 'node:assert/strict';
import {applyRediscoveries} from '../src/rediscovery-state.js';
import {emptyCollection,validateCollection} from '../src/engine.js';
import {chartActivity,quietCollectionActivity,activityPhaseId} from '../src/stellar-events.js';
import {activitySignal,STELLAR} from '../src/stellar-activity.js';
import {prepareDiscoveryIntents,finishDiscoveryIntents} from '../src/discovery-intents.js';
import {embeddingKey,stageEmbedding,finalizeEmbeddings} from '../src/embedding-state.js';
import {descriptorMetadata} from '../src/embedding-metadata.js';import {PRODUCTION_MODELS} from '../src/model-registry.js';
const now=1700000000000,day=86400000;
const spark=(id,created)=>({id,type:'note',title:id,body:'Original content',created,position:[1,2,3],visits:[]});
const a=spark('a-old',now-30*day),b=spark('b-new',now),key='a-old|b-new';
const collection=(sparks=[a,b])=>({...emptyCollection(),sparks});
const thread=(strength=.85,changes={})=>({key,source:a.id,target:b.id,strength,textual:Math.min(1,strength/.95),visual:0,behavioral:0,isManual:false,evidence:['Shared words in titles or notes'],...changes});
const cause=(kind='chart',at=now,id='action-one',sparkIds=[b.id])=>({kind,at,id,sparkIds});
const event=value=>value.sparks.find(s=>s.id===a.id).stellarActivity;
const discover=()=>applyRediscoveries(collection([a]),collection(),[],[thread()],[cause()],now);

test('a genuinely new supported Thread revives an older Spark without altering scores, content or position',()=>{
 const before=collection([a]),after=collection([a,{...b,stellarActivity:chartActivity(b)}]),edges=[thread()],input=JSON.stringify({before,after,edges}),result=applyRediscoveries(before,after,[],edges,[cause()],now);
 assert.equal(JSON.stringify({before,after,edges}),input);assert.equal(event(result).type,'rediscovery');assert.equal(event(result).threadKey,key);assert.equal(event(result).at,now);assert.deepEqual(event(result).evidence,thread().evidence);assert.equal(event(result).separationDays,30);assert.deepEqual(result.sparks[0].position,a.position);assert.equal(result.sparks[0].body,a.body);assert.equal(result.sparks[1],after.sparks[1]);assert.deepEqual(validateCollection(result).rediscoveryLedger,result.rediscoveryLedger);
});

test('startup, imports, routine recalculation, invalid causes and weak unsupported changes do not create discoveries',()=>{
 for(const causes of [[],[cause('migration')],[cause('chart',now+1)],[cause('chart',now-2*day)]])assert.equal(event(applyRediscoveries(collection([a]),collection(),[],[thread()],causes,now)),undefined);
 for(const value of [thread(.6),thread(.9,{textual:.1,visual:.1,behavioral:0}),thread(.9,{evidence:[]})])assert.equal(event(applyRediscoveries(collection([a]),collection(),[],[value],[cause()],now)),undefined);
 const recent=collection([{...a,created:now},b]);assert.equal(event(applyRediscoveries(collection([recent.sparks[0]]),recent,[],[thread()],[cause()],now)),undefined);
});

test('threshold noise is rejected while cumulative meaningful strengthening can qualify',()=>{
 let value=collection();let prior=thread(.70);for(const strength of [.71,.72,.71,.73,.72]){const next=thread(strength);value=applyRediscoveries(value,value,[prior],[next],[cause('context',now,'context-'+strength,[a.id])],now);assert.equal(event(value),undefined);prior=next;}
 value=collection();prior=thread(.2);for(const strength of [.3,.4,.5,.6,.7,.8]){const next=thread(strength);value=applyRediscoveries(value,value,[prior],[next],[cause('context',now,'step-'+strength,[a.id])],now);prior=next;}
 assert.equal(event(value).type,'rediscovery');
});

test('Thread and Spark cooldowns prevent repeated events, including different newly related Sparks',()=>{
 const first=discover(),saved=event(first),c=spark('c-new',now+1000),secondThread=thread(.95,{key:'a-old|c-new',target:c.id});
 const next=applyRediscoveries(first,{...first,sparks:[...first.sparks,c]},[thread()],[thread(),secondThread],[cause('chart',now+1000,'another-chart',[c.id])],now+1000);assert.deepEqual(event(next),saved);assert.equal(next.rediscoveryLedger.threads['a-old|c-new'].highWater,.95);
 const duplicate=applyRediscoveries(first,first,[],[thread()],[cause()],now);assert.deepEqual(event(duplicate),saved);
});

test('hysteresis requires a meaningful recovery below release, after cooldown, with a new cause',()=>{
 const first=discover(),low=thread(.3),quiet=applyRediscoveries(first,first,[thread()],[low],[],now+day);assert.equal(quiet.rediscoveryLedger.threads[key].armed,true);assert.equal(event(quiet).suppressed,true);
 const restored=applyRediscoveries(quiet,quiet,[low],[thread(.86)],[cause('context',now+2*day,'new-context',[a.id])],now+2*day);assert.equal(event(restored).at,now+2*day);assert.notEqual(event(restored).eventId,event(first).eventId);
 const repeated=applyRediscoveries(quiet,quiet,[low],[thread(.86)],[cause('context',now+2*day,'action-one',[a.id])],now+2*day);assert.equal(event(repeated).at,now);
});

test('routine model changes advance quiet baselines and cannot be claimed by a later tiny Context edit',()=>{
 const first=discover(),migrated=applyRediscoveries(first,first,[thread()],[thread(.97)],[],now+2*day);assert.equal(migrated.rediscoveryLedger.threads[key].highWater,.97);
 const small=applyRediscoveries(migrated,migrated,[thread(.97)],[thread(.98)],[cause('context',now+2*day,'tiny-edit',[a.id])],now+2*day);assert.equal(event(small).at,now);
 const visual=thread(.9,{textual:.2,visual:.99,evidence:['Similar visual embeddings (local model)']});const unrelated=applyRediscoveries(collection(),collection(),[thread(.4,{textual:.2,visual:.4})],[visual],[cause('context',now,'text-edit',[a.id])],now);assert.equal(event(unrelated),undefined);
});

test('discovery creation is bounded by strongest matches and never removes actual Sparks or Threads',()=>{
 const old=Array.from({length:100},(_,i)=>spark('old-'+i,now-40*day)),fresh=spark('new',now),before=collection(old),after=collection([...old,fresh]),edges=old.map((s,i)=>thread(.99-i*.001,{key:'new|'+s.id,source:'new',target:s.id,textual:1}));const result=applyRediscoveries(before,after,[],edges,[cause('chart',now,'bulk-safe',['new'])],now);assert.equal(result.sparks.length,101);assert.equal(result.sparks.filter(s=>s.stellarActivity?.type==='rediscovery').length,STELLAR.maximumRediscoveriesPerCause);assert.equal(edges.length,100);assert.ok(Object.keys(result.rediscoveryLedger.threads).length<=STELLAR.maximumRediscoveryRecords);
});

test('imports cancel pending causal work and preserve cooldown history without replay',()=>{
 const first=discover(),withPending={...first,sparks:first.sparks.map(s=>({...s,discoveryIntents:{text:{id:'pending',kind:'chart',at:now,key:'x',space:'x'}}}))},quiet=quietCollectionActivity(withPending);assert.equal(event(quiet).suppressed,true);assert.ok(quiet.sparks.every(s=>!s.discoveryIntents));assert.deepEqual(quiet.rediscoveryLedger,first.rediscoveryLedger);
});

test('two older Sparks sharing one discovery event retain independent twinkle phases',()=>{
 const shared=event(discover()),olderB={...b,created:now-20*day,stellarActivity:shared},olderA={...a,stellarActivity:shared};const phases=[olderA,olderB].map(s=>activitySignal({id:activityPhaseId(s),at:now,now,initial:1}).nextAt);assert.notEqual(phases[0],phases[1]);
});

const model=PRODUCTION_MODELS.text,meta=descriptorMetadata(model,'a'.repeat(64));
const enriched=s=>({...s,textVector:Array.from({length:384},(_,i)=>i?0:1),textEmbedding:meta,textEmbeddingKey:embeddingKey(s,'text')});

test('only a user-caused pending embedding can qualify after restart, and completion consumes its intent',()=>{
 const old=enriched(a),value={...collection([old,b]),settings:{textModelEnabled:true}},prepared=prepareDiscoveryIntents(value,cause(),now);assert.ok(prepared.sparks[1].discoveryIntents?.text);const restarted=validateCollection(JSON.parse(JSON.stringify(prepared))),staged=stageEmbedding(restarted,b.id,'text',embeddingKey(b,'text'),old.textVector,meta,`${b.title}\n${b.body}`),final=finalizeEmbeddings(staged,'text',model),result=finishDiscoveryIntents(restarted,final,now+1000);assert.equal(result.causes.length,1);assert.deepEqual(result.causes[0].dimensions,['text']);assert.equal(result.collection.sparks[1].discoveryIntents,undefined);assert.equal(finishDiscoveryIntents(result.collection,result.collection,now+2000).causes.length,0);
});

test('bulk initialization, model migration, expired and stale-input intents remain quiet',()=>{
 const unstable={...collection(),settings:{textModelEnabled:true}};assert.equal(prepareDiscoveryIntents(unstable,cause(),now).sparks[1].discoveryIntents,undefined);
 const stable={...collection([enriched(a),b]),settings:{textModelEnabled:true}},prepared=prepareDiscoveryIntents(stable,cause(),now),changed={...prepared,sparks:prepared.sparks.map(s=>s.id===b.id?{...s,body:'Different input'}:s)};assert.equal(finishDiscoveryIntents(prepared,changed,now+1000).collection.sparks[1].discoveryIntents,undefined);
 const expired=finishDiscoveryIntents(prepared,prepared,now+2*day);assert.equal(expired.causes.length,0);assert.equal(expired.collection.sparks[1].discoveryIntents,undefined);
});


test('temporary lexical fallback during Context embedding cannot rediscover an already stronger Thread',()=>{
 const intent={text:{id:'context-pending',kind:'context',at:now,key:'pending',space:'pending'}},pending={...collection(),sparks:collection().sparks.map(s=>s.id===a.id?{...s,discoveryIntents:intent}:s)},strong=thread(.9),weak=thread(.2);
 const waiting=applyRediscoveries(collection(),pending,[strong],[weak],[cause('context',now,'edit',[a.id])],now);assert.equal(waiting.rediscoveryLedger.threads[key].pendingBaseline.strength,.9);assert.equal(waiting.rediscoveryLedger.threads[key].armed,false);
 const completed={...waiting,sparks:waiting.sparks.map(({discoveryIntents,...spark})=>spark)},result=applyRediscoveries(waiting,completed,[weak],[thread(.85)],[{...cause('context',now+1000,'context-pending',[a.id]),dimensions:['text']}],now+1000);assert.equal(event(result),undefined);assert.equal(result.rediscoveryLedger.threads[key].pendingBaseline,undefined);
 const hidden=applyRediscoveries(collection(),pending,[strong],[],[cause('context',now,'hide-edit',[a.id])],now);const returned={...hidden,sparks:hidden.sparks.map(({discoveryIntents,...spark})=>spark)},unchanged=applyRediscoveries(hidden,returned,[],[thread(.85)],[{...cause('context',now+1000,'context-pending',[a.id]),dimensions:['text']}],now+1000);assert.equal(event(unchanged),undefined);
});

test('a genuinely stronger completed Context embedding compares with the stable pre-edit baseline',()=>{
 const intent={text:{id:'context-genuine',kind:'context',at:now,key:'pending',space:'pending'}},pending={...collection(),sparks:collection().sparks.map(s=>s.id===a.id?{...s,discoveryIntents:intent}:s)},before=thread(.4),weak=thread(.2),waiting=applyRediscoveries(collection(),pending,[before],[weak],[cause('context',now,'edit',[a.id])],now),completed={...waiting,sparks:waiting.sparks.map(({discoveryIntents,...spark})=>spark)};
 const result=applyRediscoveries(waiting,completed,[weak],[thread(.85)],[{...cause('context',now+1000,'context-genuine',[a.id]),dimensions:['text']}],now+1000);assert.equal(event(result).type,'rediscovery');assert.equal(event(result).at,now+1000);
});


test('Context edits during a model-space migration cannot authorize deferred rediscoveries',()=>{
 const current=enriched(a),old={...current,textEmbedding:{...meta,modelRevision:'1'.repeat(40)}},peer=enriched(b),before={...collection([old,peer]),settings:{textModelEnabled:true}},changed={...before,sparks:[{...a,context:'Meaningful text'},peer]};
 assert.equal(prepareDiscoveryIntents(changed,cause('context',now,'context-migration',[a.id]),now,before).sparks[0].discoveryIntents,undefined);
 const known={...before,sparks:[current,peer]};assert.ok(prepareDiscoveryIntents(changed,cause('context',now,'context-known',[a.id]),now,known).sparks[0].discoveryIntents?.text);
});
