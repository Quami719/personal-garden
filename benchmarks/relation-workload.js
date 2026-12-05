import {buildThreads,deleteSpark} from '../src/engine.js';import {createThreadCache} from "../src/thread-cache.js";
export function measureRelationUpdates(collection){
 const cache=createThreadCache();cache(collection);const rows=[];let next=collection;
 for(const operation of ['settings','visit','content','delete','capture']){
  if(operation==='settings')next={...next,settings:{...next.settings,theme:'light'},sparks:next.sparks.map(spark=>({...spark,textVector:spark.textVector?.slice(),imageVector:spark.imageVector?.slice(),visits:spark.visits?.slice()}))};
  if(operation==='visit')next={...next,sparks:next.sparks.map((spark,n)=>n?spark:{...spark,visits:[...spark.visits,1700000000000]})};
  if(operation==='content')next={...next,sparks:next.sparks.map((spark,n)=>n?spark:{...spark,body:spark.body+' workload edit',...(spark.textVector?.length?{textVector:spark.textVector.map((value,n)=>n?value:value+.001)}:{})})};
  if(operation==='delete')next=deleteSpark(next,next.sparks.at(-1).id);
  if(operation==='capture')next={...next,sparks:[...next.sparks,{...collection.sparks[0],id:'incremental-capture',visits:[]}]};
  let start=performance.now();const actual=cache(next),incrementalMs=performance.now()-start;start=performance.now();const expected=buildThreads(next),fullMs=performance.now()-start;
  const identical=JSON.stringify(actual)===JSON.stringify(expected);if(!identical)throw Error('Incremental relationship mismatch: '+operation);
  rows.push({operation,actualCount:next.sparks.length,incrementalMs,fullMs,edgeCount:actual.length,identical});
 }return rows;
}
