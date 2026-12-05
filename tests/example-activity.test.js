import test from 'node:test';
import assert from 'node:assert/strict';
import {exampleCollection,refreshExampleActivity} from '../src/examples.js';
import {buildThreads,validateCollection} from '../src/engine.js';
import {activitySignal,activityDecay} from '../src/stellar-activity.js';
import {activityPhaseId,quietCollectionActivity,stellarActivityDescription} from '../src/stellar-events.js';
const now=1800000000000;
const oldDemo=()=>{const c=exampleCollection(now);delete c.settings.exampleActivityVersion;c.sparks=c.sparks.map(({stellarActivity,...spark})=>spark);return c;};
test('the original forty demonstrate independent recent, fading and Rediscovery events, with a steady majority',()=>{
 const c=exampleCollection(now),events=c.sparks.filter(s=>s.stellarActivity),threads=buildThreads(c);
 assert.equal(c.sparks.length,40);assert.equal(events.length,3);assert.equal(c.settings.exampleActivityVersion,1);
 const recent=events.find(s=>s.id==='example-0-9'),fading=events.find(s=>s.id==='example-1-9'),rediscovered=events.find(s=>s.stellarActivity.type==='rediscovery');
 const next=s=>activitySignal({id:activityPhaseId(s),at:s.stellarActivity.at,now}).nextAt;
 assert.ok(next(recent)>now+2000&&next(recent)<=now+3000);assert.equal(next(rediscovered),now+9000);
 assert.equal(activityDecay(fading.stellarActivity.at,now),.5);
 assert.ok(threads.some(t=>t.key===rediscovered.stellarActivity.threadKey));
 assert.match(stellarActivityDescription(rediscovered,now),/Example of Rediscovery/);
 assert.deepEqual(JSON.parse(JSON.stringify(validateCollection(c))),JSON.parse(JSON.stringify(c)));
 const quiet=quietCollectionActivity(c);assert.equal(refreshExampleActivity(quiet,now+86400000),quiet);
});
test('upgrading an untouched old example preserves all content, scores and coordinates and never restarts on reopen',()=>{
 const old=oldDemo(),before=structuredClone(old),next=refreshExampleActivity(old,now);
 const restored=quietCollectionActivity(old);assert.equal(refreshExampleActivity(restored,now),restored);assert.ok(restored.sparks.every(s=>!s.stellarActivity));
 assert.notEqual(next,old);assert.deepEqual(old,before);assert.deepEqual(buildThreads(next),buildThreads(old));
 assert.deepEqual(next.sparks.map(({stellarActivity,...s})=>s),old.sparks);
 const reopened=validateCollection(next);assert.equal(refreshExampleActivity(reopened,now+10*86400000),reopened);
 const existing=oldDemo();existing.sparks[9].stellarActivity={version:1,type:'chart',eventId:'chart:existing',at:now-100000,initial:1};
 assert.deepEqual(refreshExampleActivity(existing,now).sparks[9].stellarActivity,existing.sparks[9].stellarActivity);
});
test('personal additions, notes, edits and relationship changes opt out of sample activity',()=>{
 const old=oldDemo();for(const c of [{...old,example:false},{...old,sparks:[...old.sparks,{...old.sparks[0],id:'personal'}]},{...old,sparks:old.sparks.map((s,n)=>n? s:{...s,context:'My thought'})},{...old,sparks:old.sparks.map((s,n)=>n? s:{...s,body:'My edited content'})},{...old,manualThreads:['example-0-0|example-1-0']},{...old,dismissedThreads:['example-0-0|example-0-1']}])assert.equal(refreshExampleActivity(c,now),c);
});
