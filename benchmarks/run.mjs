import {captureSourceSnapshot} from './provenance.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {MODELS} from '../src/model-registry.js';
import {cosine,lexical} from '../src/engine.js';
import {retrievalMetrics,aggregate,approvedGroundTruth,topFiveAgreement,pairedInterval} from './metrics.js';
const root=fileURLToPath(new URL('../',import.meta.url)),bench=path.join(root,'benchmarks'),args=process.argv.slice(2);
const selected=(args.find(a=>a.startsWith('--models='))?.split('=')[1]||'minilm,clip,dino').split(','),includeReference=args.includes('--reference');
const json=async p=>JSON.parse(await fs.readFile(p,'utf8')),manifest=await json(path.join(bench,'corpus/manifest.json')),gates=await json(path.join(bench,'gates.json'));
const pkg=await json(path.join(root,'package.json')),runtimePkg=await json(path.join(root,'node_modules/@huggingface/transformers/package.json'));
const runId=new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8),out=path.join(bench,'results/runs',runId);await fs.mkdir(out,{recursive:true});
let commit;try{commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();}catch{commit='unavailable';}
const result={sourceSnapshot:await captureSourceSnapshot(root),runId,timestamp:new Date().toISOString(),gitCommit:commit,workingTreeDirty:!!execFileSync('git',['status','--porcelain'],{cwd:root,encoding:'utf8'}).trim(),applicationVersion:pkg.version,corpusVersion:manifest.version,corpusChecksum:manifest.checksum,
 runtime:'Transformers.js',runtimeVersion:runtimePkg.version,device:{os:os.platform(),release:os.release(),architecture:os.arch(),cpu:os.cpus()[0]?.model,logicalCPUs:os.cpus().length,totalMemoryBytes:os.totalmem()},browser:null,backend:'onnxruntime-node CPU',configuration:{selected,includeReference,gates},models:[],errors:[],skipped:[]};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
async function download(url,target,expected){
 try{const bytes=await fs.readFile(target);if(!expected||sha(bytes)===expected)return {bytes:bytes.length,checksum:sha(bytes),downloadedBytes:0};}catch{}
 await fs.mkdir(path.dirname(target),{recursive:true});const response=await fetch(url);if(!response.ok)throw Error(`${response.status} ${url}`);const bytes=Buffer.from(await response.arrayBuffer());
 if(expected&&sha(bytes)!==expected)throw Error('Artifact checksum mismatch: '+url);await fs.writeFile(target+'.partial',bytes);await fs.rename(target+'.partial',target);return {bytes:bytes.length,checksum:sha(bytes),downloadedBytes:bytes.length};
}
async function prepare(descriptor,reference){
 const base=path.join(root,'.test-data/models',descriptor.key,descriptor.revision),art=reference?descriptor.reference.artifact:descriptor.artifact,expected=reference?descriptor.reference.artifactChecksum:descriptor.artifactChecksum;
 const files=descriptor.kind==='text'?['config.json','tokenizer.json','tokenizer_config.json','special_tokens_map.json','vocab.txt']:['config.json','preprocessor_config.json'];
 const components={};for(const file of [art,...files]){
  try{components[file]=await download(`https://huggingface.co/${descriptor.id}/resolve/${descriptor.revision}/${file}`,path.join(base,file),file===art?expected:descriptor.componentChecksums[file]);}catch(e){if(file==='special_tokens_map.json'||file==='vocab.txt'){components[file]={status:'optional file unavailable',reason:e.message};continue;}throw e;}
 }return {base,components,artifact:art,checksum:expected};
}
const {pipeline,env,RawImage}=await import('@huggingface/transformers');env.allowRemoteModels=false;env.allowLocalModels=true;env.useFSCache=false;
const percentile=(values,p)=>values.length?[...values].sort((a,b)=>a-b)[Math.min(values.length-1,Math.ceil(values.length*p)-1)]:null;
const colors=new Map();
async function histogram(item){if(colors.has(item.id))return colors.get(item.id);const img=await RawImage.read(path.join(bench,'corpus',item.path)),sample=await img.rgb().resize(32,32),bins=Array(64).fill(0);for(let n=0;n<sample.data.length;n+=3)bins[(sample.data[n]>>6)*16+(sample.data[n+1]>>6)*4+(sample.data[n+2]>>6)]++;colors.set(item.id,bins);return bins;}
function normalize(vector){const norm=Math.hypot(...vector);if(!norm||vector.some(v=>!Number.isFinite(v)))throw Error('Invalid/nonfinite embedding.');return {vector:vector.map(v=>v/norm),norm};}
const rawCosine=(a,b)=>{if(!a?.length||a.length!==b?.length)return 0;let dot=0,aa=0,bb=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];}return aa&&bb?Math.max(-1,Math.min(1,dot/Math.sqrt(aa*bb))):0;};
async function quality(model,vectors,mode){
 const labels=await json(path.join(bench,'ground-truth',`${model.kind==='text'?'text':'visual'}-relevance.json`)),labelSha=sha(await fs.readFile(path.join(bench,'ground-truth',`${model.kind==='text'?'text':'visual'}-relevance.json`)));
 let approved=true,reason;try{approvedGroundTruth(labels,manifest);if(labels.queries.length!==(model.kind==='text'?30:50))throw new Error('Complete fixed query coverage is required for acceptance.');}catch(e){approved=false;reason=e.message;}
 const rows=[];for(const query of labels.queries){const anchor=manifest.items.find(i=>i.id===query.anchor),candidates=manifest.items.filter(i=>i.kind===anchor.kind&&i.split===query.split&&i.id!==anchor.id),ranking=[];
  for(const item of candidates){let score=mode==='histogram'?cosine(await histogram(anchor),await histogram(item)):mode==='lexical'?lexical(anchor.text,item.text):mode==='model'?rawCosine(vectors[anchor.id],vectors[item.id]):cosine(vectors[anchor.id],vectors[item.id]);
   if(mode==='blend')score=score*gates.proposedHistogramBlend.model+cosine(await histogram(anchor),await histogram(item))*gates.proposedHistogramBlend.histogram;
   ranking.push({id:item.id,score});}
  ranking.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));rows.push({queryId:query.id,split:query.split,category:query.category,relationshipTypes:query.relationshipTypes,ranking,
    ...(approved?retrievalMetrics(ranking,query.judgments,{threshold:gates.baselineThresholds[model.kind==='text'?'textual':'visual'],hardNegatives:query.hardNegatives}):{})});
 }
 const groups={};if(approved)for(const split of ['calibration','held-out'])for(const category of [...new Set(rows.map(r=>r.category))]){const subset=rows.filter(r=>r.split===split&&r.category===category);groups[`${split}/${category}`]={count:subset.length,metrics:subset.length?aggregate(subset):null};}
 const relationshipTypes={};if(approved)for(const type of new Set(rows.flatMap(r=>r.relationshipTypes))){const subset=rows.filter(r=>r.relationshipTypes.includes(type));relationshipTypes[type]={count:subset.length,metrics:aggregate(subset)};}
 return {mode,status:approved?'MEASURED':'PENDING_HUMAN_REVIEW',reason,groundTruthVersion:labels.version,groundTruthChecksum:labelSha,overall:approved?aggregate(rows):null,byCategory:groups,byRelationshipType:relationshipTypes,queries:rows};
}
async function runModel(descriptor,reference=false){
 const run={key:descriptor.key,identifier:descriptor.id,revision:descriptor.revision,quantization:reference?'fp32':descriptor.quantization,preprocessingVersion:descriptor.kind==='visual'?descriptor.preprocessingVersion+'.node-sharp':descriptor.preprocessingVersion,dimension:descriptor.dimension,embeddingSchema:1,kind:descriptor.kind,status:'RUNNING',performance:{},vectors:{}};
 result.models.push(run);let model,timer,peak=process.memoryUsage().rss;
 try{
  console.log('Preparing '+descriptor.key+' '+run.quantization);const prepared=await prepare(descriptor,reference);run.artifactChecksum=prepared.checksum;run.components=prepared.components;
  run.performance.downloadedBytes=Object.values(prepared.components).reduce((n,c)=>n+(c.downloadedBytes||0),0);run.performance.requiredModelBytes=Object.values(prepared.components).reduce((n,c)=>n+(c.bytes||0),0);
  timer=setInterval(()=>{peak=Math.max(peak,process.memoryUsage().rss);},20);const start=performance.now();
  model=await pipeline(descriptor.kind==='text'?'feature-extraction':'image-feature-extraction',prepared.base,{dtype:run.quantization,device:'cpu',local_files_only:true});run.performance.initializationMs=performance.now()-start;
  const items=manifest.items.filter(i=>i.kind===(descriptor.kind==='text'?'text':'image')),latencies=[],norms=[];
  for(let i=0;i<items.length;i++){const item=items[i],begin=performance.now(),output=descriptor.kind==='text'?await model(item.text,{pooling:'mean',normalize:true}):await model(path.join(bench,'corpus',item.path),{});
    const {vector,norm}=normalize(Array.from(descriptor.key==='dino'?output.data.subarray(0,descriptor.dimension):output.data));if(vector.length!==descriptor.dimension)throw Error('Unexpected embedding dimension: '+vector.length);run.vectors[item.id]=vector;norms.push(norm);latencies.push(performance.now()-begin);
    if(i%20===0)console.log(`${descriptor.key} ${run.quantization}: ${i+1}/${items.length}`);
  }
  run.performance.firstInferenceMs=latencies[0];run.performance.warmMedianMs=percentile(latencies.slice(1),.5);run.performance.warmP95Ms=percentile(latencies.slice(1),.95);run.performance.perItemMs=latencies;run.performance.rawNormRange=[Math.min(...norms),Math.max(...norms)];run.performance.batches={};
  for(const size of [1,10,50,100]){const start=performance.now();for(let n=0;n<size;n++){const item=items[n%items.length];if(descriptor.kind==='text')await model(item.text,{pooling:'mean',normalize:true});else await model(path.join(bench,'corpus',item.path),{});}const ms=performance.now()-start;run.performance.batches[size]={items:size,elapsedMs:ms,itemsPerSecond:size/(ms/1000)};}
  run.performance.peakProcessRSSBytes=peak;run.performance.memoryScope='Whole Node benchmark process, including runtime and other retained run data; not isolated model allocation.';
  run.quality=await quality(descriptor,run.vectors,'model');run.productionClippedQuality=await quality(descriptor,run.vectors,'production-clipped');if(descriptor.kind==='visual')run.blendedQuality=await quality(descriptor,run.vectors,'blend');run.status='INFERENCE_VERIFIED';
 }catch(e){run.status='FAILED';run.error=e.stack;result.errors.push({model:descriptor.key,quantization:run.quantization,error:e.message});console.error(e.stack);}
 finally{clearInterval(timer);await model?.dispose?.();await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2));}
}
for(const key of selected){const descriptor=MODELS[key];if(!descriptor){result.errors.push({model:key,error:'Unknown registry entry'});continue;}await runModel(descriptor,false);if(includeReference)await runModel(descriptor,true);}
result.baselines={histogram:await quality({kind:'visual'},null,'histogram'),lexical:await quality({kind:'text'},null,'lexical')};
result.quantization=[];for(const key of selected){const q=result.models.find(m=>m.key===key&&m.quantization==='q8'&&m.status==='INFERENCE_VERIFIED'),r=result.models.find(m=>m.key===key&&m.quantization==='fp32'&&m.status==='INFERENCE_VERIFIED');if(!q||!r)continue;
 const agreement=q.quality.queries.map(a=>({queryId:a.queryId,top5Overlap:topFiveAgreement(a.ranking,r.quality.queries.find(b=>b.queryId===a.queryId).ranking)}));const similarities=Object.keys(q.vectors).map(id=>cosine(q.vectors[id],r.vectors[id]));
 result.quantization.push({key,reference:'FP32 ONNX export; original PyTorch comparison is recorded separately.',meanCosineAgreement:similarities.reduce((a,b)=>a+b,0)/similarities.length,minimumCosineAgreement:Math.min(...similarities),meanTop5Overlap:agreement.reduce((n,a)=>n+a.top5Overlap,0)/agreement.length,queries:agreement,pairedNDCG10:pairedInterval(r.quality.queries,q.quality.queries,'ndcg10')});
}
result.candidateComparisons=[];
const baseline=result.models.find(m=>m.key==='clip'&&m.quantization==='q8'&&m.status==='INFERENCE_VERIFIED');
if(baseline)for(const candidate of result.models.filter(m=>m.kind==='visual'&&m.quantization==='q8'&&m.key!=='clip'&&m.status==='INFERENCE_VERIFIED')){
 const base=baseline.quality.queries.filter(q=>q.split==='held-out'),next=candidate.quality.queries.filter(q=>q.split==='held-out'),reviewed=baseline.quality.status==='MEASURED'&&candidate.quality.status==='MEASURED',a=reviewed?aggregate(base):null,b=reviewed?aggregate(next):null;
 const checks=reviewed?{relativeNDCG10:a.ndcg10?b.ndcg10/a.ndcg10:null,relativePrecision5:a.precision5?b.precision5/a.precision5:null,hardNegativeFPRIncrease:Number.isFinite(a.hardNegativeFPR)&&Number.isFinite(b.hardNegativeFPR)?b.hardNegativeFPR-a.hardNegativeFPR:null}:null;
 result.candidateComparisons.push({baseline:'clip-q8',candidate:candidate.key,split:'held-out',counts:{baseline:base.length,candidate:next.length},status:reviewed?'MEASURED_REQUIRES_DECISION':'PENDING_HUMAN_REVIEW',metrics:checks,pairedNDCG10:pairedInterval(base,next,'ndcg10'),pairedPrecision5:pairedInterval(base,next,'precision5'),physicalIOS:'NOT_TESTED',selection:'No automatic production promotion.'});
}
result.skipped.push({candidate:'MobileCLIP2-S0 / MobileCLIP2-S2',reason:'Product-development license exclusion and no official ONNX artifact. See model-inventory.json.'},{environment:'Physical iPhone / packaged iOS',reason:'Hardware, Xcode and signing unavailable on this Windows environment.'},{metric:'Human-reviewed retrieval acceptance',reason:'Pending relevance review unless a reviewed label file was supplied.'},{metric:'Battery / thermals / native memory',reason:'Physical mobile instrumentation unavailable.'});
result.status=result.errors.length?'FAILED':'MEASURED_WITH_PENDING_ACCEPTANCE';await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2));
const csv=['model,quantization,query,split,category,precision5,recall5,ndcg10,mrr,hardNegativeFPR,thresholdPrecision,thresholdRecall'];for(const model of result.models)for(const q of model.quality?.queries||[])csv.push([model.key,model.quantization,q.queryId,q.split,q.category,...['precision5','recall5','ndcg10','mrr','hardNegativeFPR','thresholdPrecision','thresholdRecall'].map(k=>q[k]??'')].join(','));await fs.writeFile(path.join(out,'queries.csv'),csv.join('\n')+'\n');
const lines=[`# Benchmark ${runId}`,'',`Status: ${result.status}. Human-reviewed quality gates remain pending where labels are drafts.`,'','| Model | Format | Required bytes | Init ms | Warm median ms | Warm p95 ms | Quality |','|---|---|---:|---:|---:|---:|---|'];for(const m of result.models)lines.push(`| ${m.key} | ${m.quantization} | ${m.performance.requiredModelBytes??'unavailable'} | ${m.performance.initializationMs?.toFixed(1)??'unavailable'} | ${m.performance.warmMedianMs?.toFixed(1)??'unavailable'} | ${m.performance.warmP95Ms?.toFixed(1)??'unavailable'} | ${m.quality?.status||m.status} |`);lines.push('','CPU Node measurements are not browser or physical-iPhone measurements. Raw rankings, per-item times, artifact checksums and errors are in results.json.','',...result.skipped.map(s=>`- ${s.candidate||s.environment||s.metric}: ${s.reason}`));await fs.writeFile(path.join(out,'SUMMARY.md'),lines.join('\n')+'\n');
console.log('RESULTS '+out);if(result.errors.length)process.exitCode=1;
