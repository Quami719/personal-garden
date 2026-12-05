import {migrateLegacyScenario} from '../src/legacy/benchmark-fixture-v1.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {retrievalMetrics,aggregate,pairedInterval,topFiveAgreement,approvedGroundTruth} from '../benchmarks/metrics.js';
test('retrieval metrics use graded labels, binary relevance >=2, and isolated thresholds',()=>{
 const labels={a:3,b:2,c:1,d:0,e:0,f:2};const ranking=[{id:'d',score:.9},{id:'a',score:.8},{id:'c',score:.7},{id:'b',score:.6},{id:'e',score:.3},{id:'f',score:.2}];
 const m=retrievalMetrics(ranking,labels,{threshold:.65,hardNegatives:['d','e']});assert.equal(m.precision5,.4);assert.equal(m.recall5,2/3);assert.equal(m.mrr,.5);assert.equal(m.hardNegativeFPR,.5);assert.equal(m.thresholdPrecision,1/3);assert.equal(m.thresholdRecall,1/3);assert.ok(m.ndcg10>0&&m.ndcg10<1);
 const perfect=retrievalMetrics([{id:'a',score:1},{id:'b',score:1},{id:'f',score:1},{id:'c',score:1},{id:'d',score:0}],labels);assert.equal(perfect.ndcg10,1);
});
test('undefined denominators are unavailable rather than fabricated zero measurements',()=>{
 const m=retrievalMetrics([],{a:0});assert.equal(m.recall5,null);assert.equal(m.ndcg10,null);assert.equal(m.thresholdPrecision,null);assert.equal(m.hardNegativeFPR,null);assert.equal(aggregate([m]).ndcg10,null);
});
test('draft or stale human labels cannot pass the quality gate',()=>{
 const manifest={version:'1',checksum:'a',items:[{id:'anchor',kind:'text',split:'held-out'},{id:'candidate',kind:'text',split:'held-out'}]},labels={corpusVersion:'1',corpusChecksum:'a',status:'draft-ai-assisted',queries:[{reviewed:false}]};assert.throws(()=>approvedGroundTruth(labels,manifest),/Human relevance review/);
 assert.throws(()=>approvedGroundTruth({...labels,status:'human-reviewed',reviewedBy:'Reviewer',reviewedAt:'2026-12-03',queries:[{reviewed:true}],corpusChecksum:'wrong'},manifest),/checksum/);
 const reviewed={...labels,status:'human-reviewed',reviewedBy:'Reviewer',reviewedAt:'2026-12-03',queries:[{id:'query',anchor:'anchor',split:'held-out',reviewed:true,reviewedBy:'Reviewer',reviewedAt:'2026-12-03',judgments:{candidate:2},hardNegatives:[]}]};assert.equal(approvedGroundTruth(reviewed,manifest),true);assert.throws(()=>approvedGroundTruth({...reviewed,queries:[]},manifest),/required/);assert.throws(()=>approvedGroundTruth({...reviewed,queries:[{...reviewed.queries[0],judgments:{}}]},manifest),/Every eligible/);assert.throws(()=>approvedGroundTruth({...reviewed,queries:[{...reviewed.queries[0],hardNegatives:['candidate']}]},manifest),/Hard negatives/);
});
test('paired confidence intervals require sufficient judged pairs and are reproducible',()=>{
 assert.equal(pairedInterval([],[],'ndcg10').available,false);const a=Array.from({length:30},(_,i)=>({queryId:String(i),ndcg10:.5})),b=a.map(x=>({...x,ndcg10:.6}));
 const interval=pairedInterval(a,b,'ndcg10');assert.ok(Math.abs(interval.lower-.1)<1e-10);assert.deepEqual(interval,pairedInterval(a,b,'ndcg10'));
 assert.equal(topFiveAgreement(['a','b','c','d','e'].map(id=>({id})),['a','b','c','d','f'].map(id=>({id}))),.8);
});

import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {buildThreads,validateCollection} from '../src/engine.js';
const corpusRoot=new URL('../benchmarks/corpus/',import.meta.url);
const corpus=JSON.parse(readFileSync(new URL('manifest.json',corpusRoot),'utf8'));
test('permanent corpus has verified assets, review proposals and no subject/template leakage',()=>{
 assert.equal(corpus.items.filter(i=>i.kind==='image').length,100);assert.equal(corpus.items.filter(i=>i.kind==='text').length,60);
 const groups=new Map();for(const spark of corpus.items){assert.equal(createHash('sha256').update(readFileSync(new URL(spark.path,corpusRoot))).digest('hex'),spark.sha256);
  const group=spark.leakageGroup||spark.group;if(groups.has(group))assert.equal(groups.get(group),spark.split,group);groups.set(group,spark.split);assert.ok(spark.license.license);}
 const byId=new Map(corpus.items.map(i=>[i.id,i]));for(const kind of ['visual','text']){const labels=JSON.parse(readFileSync(new URL(`../benchmarks/ground-truth/${kind}-relevance.json`,import.meta.url),'utf8'));assert.equal(labels.corpusChecksum,corpus.checksum);
  assert.equal(labels.queries.length,kind==='visual'?50:30);for(const q of labels.queries){assert.equal(byId.get(q.anchor).split,q.split);assert.ok(Object.values(q.judgments).some(g=>g>=2));for(const [id,grade] of Object.entries(q.judgments)){assert.notEqual(id,q.anchor);assert.equal(byId.get(id).split,q.split);assert.ok([0,1,2,3].includes(grade));}}}
});
const fixtures=JSON.parse(readFileSync(new URL('scenarios/relationships.json',corpusRoot),'utf8')).scenarios.map(migrateLegacyScenario);
for(const scenario of fixtures)test(`deterministic relationship fixture ${scenario.id}`,()=>{
 const g=scenario.roundtrip?validateCollection(JSON.parse(JSON.stringify(scenario.collection))):scenario.collection;
 const threads=buildThreads(g),e=threads[0],expected=scenario.expected;
 if(expected.threadCount!==undefined)assert.equal(threads.length,expected.threadCount);
 if(expected.dimension){assert.ok(e);if(expected.equals!==undefined)assert.equal(e[expected.dimension],expected.equals);if(expected.min!==undefined)assert.ok(e[expected.dimension]>=expected.min);}
 if(expected.maxTemporal!==undefined)assert.ok(e.temporal<expected.maxTemporal);
 if(expected.thematic===false){assert.equal(e.textual,0);assert.equal(e.visual,0);}
 if(expected.isManual)assert.equal(e.isManual,true);if(expected.strength!==undefined)assert.equal(e.strength,expected.strength);
 assert.deepEqual(g.sparks.map(i=>i.position),scenario.collection.sparks.map(i=>i.position));
});
