import test from 'node:test';import assert from 'node:assert/strict';import {IDBFactory} from 'fake-indexeddb';
import {createChartQueue} from '../extension/src/queue.js';import {validateChart,allowedLumariURL} from "../shared/chart-protocol.js";
const chart=(rest={})=>({version:2,id:'a1111111-1111-4111-8111-111111111111',kind:'website',url:'https://example.com/page',title:'A page',description:'',selection:'',created:12,...rest});
test('queue survives extension restart, refuses malformed acknowledgements and only removes acknowledged captures',async()=>{
 const factory=new IDBFactory(),a=createChartQueue({factory});await a.enqueue(chart());await a.fail(chart().id,'Garden closed');await a.close();const b=createChartQueue({factory});assert.equal((await b.list()).length,1);
 await assert.rejects(b.acknowledge(chart().id,{kind:'received'}),/acknowledgement/);assert.equal((await b.list()).length,1);
 await b.acknowledge(chart().id,{version:2,kind:'preserved',chartId:chart().id,sparkId:'spark-one'});assert.equal((await b.list()).length,0);await b.close();
});
test('duplicate delivery identifiers are stable and conflicting content cannot replace queued data',async()=>{
 const q=createChartQueue({factory:new IDBFactory()});await q.enqueue(chart());await q.enqueue(chart());assert.equal((await q.list()).length,1);await assert.rejects(q.enqueue(chart({title:'Changed without a new ID'})),/identifier/);assert.equal((await q.list())[0].chart.title,'A page');await q.close();
});
test('offline image requests remain pending and unsupported image metadata never reaches delivery',async()=>{
 const q=createChartQueue({factory:new IDBFactory()});await q.enqueue(chart({kind:'image',imageSourceURL:'https://example.com/image.png'}));await q.fail(chart().id,'Offline');await q.close();assert.throws(()=>validateChart(chart({kind:'image'})),/image/);
 assert.throws(()=>validateChart(chart({kind:'image',asset:{bytes:999999999,mime:'image/png',checksum:'a'.repeat(64)}})),/image/);
});
test('chart protocol rejects protected pages, unsafe URLs, empty selections and malformed IDs',()=>{
 for(const url of ['javascript:alert(1)','file:///private','chrome://history'])assert.throws(()=>validateChart(chart({url})),/page/);
 assert.throws(()=>validateChart(chart({kind:'text',selection:''})),/Select/);assert.throws(()=>validateChart(chart({id:'bad'})));
 const safe=validateChart(chart({title:'<script>alert(1)</script>',unknown:'ignored'}));assert.equal(safe.unknown,undefined);assert.equal(safe.title,'<script>alert(1)</script>');
});
test('bridge origins and application paths are exact, not lookalikes or sibling repositories',()=>{
 const allowed=['https://quami719.github.io/personal-garden/','http://127.0.0.1:5173/'];assert.equal(allowedLumariURL(allowed[0],allowed),true);assert.equal(allowedLumariURL(allowed[0]+'?view=gallery',allowed),true);
 for(const value of ['https://quami719.github.io.evil.test/personal-garden/','https://quami719.github.io/other/','http://127.0.0.1:9999/'])assert.equal(allowedLumariURL(value,allowed),false);
});
