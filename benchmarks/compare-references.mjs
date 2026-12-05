import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
const bench=fileURLToPath(new URL('./',import.meta.url)),runs=path.join(bench,'results/runs');
const records=[];for(const dir of await fs.readdir(runs)){try{records.push(await fs.readFile(path.join(runs,dir,'results.json'),'utf8').then(JSON.parse));}catch{}}
records.sort((a,b)=>b.timestamp.localeCompare(a.timestamp));
const cosine=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)/Math.sqrt(a.reduce((n,v)=>n+v*v,0)*b.reduce((n,v)=>n+v*v,0));
const rank=(vectors,ids,id)=>ids.filter(x=>x!==id).map(candidate=>({id:candidate,score:cosine(vectors[id],vectors[candidate])})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
const results=[];
for(const key of ['minilm','clip','dino']){
 const original=records.find(r=>r.runtime?.startsWith('PyTorch')&&r.models?.some(m=>m.key===key&&m.status==='REFERENCE_VERIFIED'));
 if(!original){results.push({key,status:'NOT_TESTED',reason:'No successful original implementation run.'});continue;}
 const ref=original.models.find(m=>m.key===key),ids=Object.keys(ref.vectors);
 for(const quantization of ['q8','fp32']){
  const run=records.find(r=>r.runtime==='Transformers.js'&&r.corpusChecksum===original.corpusChecksum&&r.models.some(m=>m.key===key&&m.quantization===quantization&&m.status==='INFERENCE_VERIFIED'));
  if(!run){results.push({key,quantization,status:'NOT_TESTED'});continue;}const model=run.models.find(m=>m.key===key&&m.quantization===quantization),overlaps=[],cosines=[];
  for(const id of ids){cosines.push(cosine(ref.vectors[id],model.vectors[id]));const expected=new Set(rank(ref.vectors,ids,id).slice(0,5).map(r=>r.id));overlaps.push(rank(model.vectors,ids,id).slice(0,5).filter(r=>expected.has(r.id)).length/5);}
  results.push({key,quantization,status:'MEASURED',referenceRun:original.runId,modelRun:run.runId,referenceIdentifier:ref.identifier,referenceRevision:ref.revision,referenceArtifactChecksum:ref.artifactChecksum,modelIdentifier:model.identifier,modelRevision:model.revision,modelArtifactChecksum:model.artifactChecksum,dimension:model.dimension,subsetIds:ids,samples:ids.length,meanCosineAgreement:cosines.reduce((a,b)=>a+b,0)/ids.length,minimumCosineAgreement:Math.min(...cosines),meanTop5Overlap:overlaps.reduce((a,b)=>a+b,0)/ids.length,perItemCosine:cosines,perQueryTop5Overlap:overlaps,qualityGate:'PENDING_HUMAN_REVIEW',physicalMobileGate:'NOT_TESTED'});
 }
}
const runId=new Date().toISOString().replace(/[:.]/g,'-')+'-reference-comparison-'+randomUUID().slice(0,8),out=path.join(runs,runId);await fs.mkdir(out);
const record={runId,timestamp:new Date().toISOString(),comparison:'Fixed-subset original PyTorch vs pinned ONNX exports; no temporal or behavioral contributions.',status:results.every(r=>r.status==='MEASURED')?'MEASURED_WITH_PENDING_ACCEPTANCE':'INCOMPLETE',results};await fs.writeFile(path.join(out,'results.json'),JSON.stringify(record,null,2));
const lines=['# Original implementation comparison','','These measurements validate numerical/retrieval agreement on a fixed subset, not human-judged association quality or mobile readiness.','','| Model | Format | Samples | Mean cosine | Minimum cosine | Top-five overlap |','|---|---|---:|---:|---:|---:|'];for(const r of results)lines.push(`| ${r.key} | ${r.quantization||'â€”'} | ${r.samples||'unavailable'} | ${r.meanCosineAgreement?.toFixed(6)||'unavailable'} | ${r.minimumCosineAgreement?.toFixed(6)||'unavailable'} | ${r.meanTop5Overlap?.toFixed(3)||'unavailable'} |`);await fs.writeFile(path.join(out,'SUMMARY.md'),lines.join('\n')+'\n');
await fs.writeFile(path.join(out,'comparison.csv'),['model,quantization,samples,mean_cosine,min_cosine,top5_overlap',...results.map(r=>[r.key,r.quantization,r.samples,r.meanCosineAgreement,r.minimumCosineAgreement,r.meanTop5Overlap].join(','))].join('\n')+'\n');console.log(out);console.log(results.map(r=>({key:r.key,q:r.quantization,cosine:r.meanCosineAgreement,overlap:r.meanTop5Overlap})));
