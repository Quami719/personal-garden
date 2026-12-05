import test from 'node:test';import assert from 'node:assert/strict';import {IDBFactory} from 'fake-indexeddb';
import {nextRetryAt,scheduleRetry,RETRY_ALARM} from '../extension/src/retry.js';import {createChartQueue} from '../extension/src/queue.js';
test('automatic retries respect backoff, exclude attention-only entries and avoid rapid idle wakeups',()=>{
 const rows=[{nextAttempt:0},{nextAttempt:500000},{nextAttempt:null},{nextAttempt:NaN}],before=structuredClone(rows);assert.equal(nextRetryAt(rows,1000),61000);assert.equal(nextRetryAt([{nextAttempt:500000}],1000),500000);assert.equal(nextRetryAt([{nextAttempt:null}],1000),null);assert.equal(nextRetryAt([],1000),null);assert.deepEqual(rows,before);
});
test('retry wakeups can be reconstructed from the durable queue after background restart',async()=>{
 const factory=new IDBFactory(),first=createChartQueue({factory}),chart={version:2,id:'alarm-chart-000001',kind:'website',url:'https://example.org',title:'Queued',created:1};await first.enqueue(chart);await first.fail(chart.id,'Temporary delivery failure');const deadline=(await first.list())[0].nextAttempt;await first.close();
 const reopened=createChartQueue({factory}),calls=[],alarms={create:async(name,info)=>calls.push({name,...info}),clear:async name=>calls.push({clear:name})};assert.equal(await scheduleRetry(reopened,alarms,deadline-120000),deadline);assert.deepEqual(calls,[{name:RETRY_ALARM,when:deadline}]);
 await reopened.acknowledge(chart.id,{version:2,kind:'preserved',chartId:chart.id,sparkId:'memory'});await scheduleRetry(reopened,alarms);assert.deepEqual(calls.at(-1),{clear:RETRY_ALARM});await reopened.close();
});
test('browsers without alarm support retain the queue for manual or application-ready delivery',async()=>{let read=false;const queue={list:async()=>{read=true;return [{nextAttempt:0}];}};assert.equal(await scheduleRetry(queue,undefined),null);assert.equal(read,false);});
