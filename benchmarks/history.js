export function historyRows(run){
 const common={runId:run.runId,timestamp:run.timestamp,sourceSnapshot:run.sourceSnapshot?.checksum??null};
 const identity=[run.runtime,run.runtimeVersion,run.backend,run.browser,run.browserVersion,run.corpusChecksum,run.device?.os,run.device?.cpu,run.configuration?.proxy??false,run.configuration?.threads??null];
 const rows=[];
 for(const model of run.models||[]){
  if(!['INFERENCE_VERIFIED','INFERENCE_MEASURED'].includes(model.status))continue;
  const p=model.performance||model,key=JSON.stringify([...identity,model.key,model.identifier,model.revision,model.artifactChecksum,model.quantization??'q8',model.preprocessingVersion,model.dimension]);
  for(const metric of ['initializationMs','warmMedianMs','warmP95Ms'])if(Number.isFinite(p[metric]))rows.push({...common,key,subject:model.key,metric,value:p[metric],unit:'ms'});
 }
 for(const collection of run.collections||[]){
  const key=JSON.stringify([...identity,'collection',run.collectionBenchmarkVersion??(collection.profile?2:1),collection.profile??'legacy-lightweight',collection.count]);
  for(const metric of ['relationshipMedianMs','derivedGraphGalleryMs','persistenceMs','gallerySwitchMs','weightedComposeMs','portableJsonBytes'])if(Number.isFinite(collection[metric]))rows.push({...common,key,subject:`${collection.profile??'legacy-lightweight'} / ${collection.count}`,metric,value:collection[metric],unit:metric.endsWith('Bytes')?'bytes':'ms'});
 }
 return rows;
}
export function compareHistory(runs){
 const latest=new Map(),comparisons=[];
 for(const run of [...runs].sort((a,b)=>(a.timestamp||'').localeCompare(b.timestamp||'')))for(const row of historyRows(run)){
  const key=row.key+'|'+row.metric,previous=latest.get(key);
  comparisons.push({...row,previousRun:previous?.runId??null,previousValue:previous?.value??null,changePercent:previous?.value>0?(row.value/previous.value-1)*100:null,status:previous?'COMPARABLE_RECORDED_CONFIGURATION':'NO_COMPARABLE_PREVIOUS_RUN'});latest.set(key,row);
 }
 return comparisons;
}
