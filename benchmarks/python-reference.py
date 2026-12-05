"""Original PyTorch reference comparison inputs; CPU only, no model code execution."""
from pathlib import Path
import os,json,csv,time,hashlib,platform,datetime,uuid,urllib.request,subprocess,sys
os.environ['HF_HUB_DISABLE_TELEMETRY']='1'
import torch,transformers
from transformers import AutoTokenizer,AutoModel,AutoImageProcessor,CLIPVisionModelWithProjection,AutoConfig
from huggingface_hub import hf_hub_download
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];BENCH=ROOT/'benchmarks';manifest=json.loads((BENCH/'corpus/manifest.json').read_text(encoding='utf-8'))
run_id=datetime.datetime.now(datetime.timezone.utc).isoformat().replace(':','-')+'-pytorch-'+uuid.uuid4().hex[:8];out=BENCH/'results/runs'/run_id;out.mkdir(parents=True)
torch.set_num_threads(4)
result={'runId':run_id,'timestamp':datetime.datetime.now(datetime.timezone.utc).isoformat(),'gitCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'corpusVersion':manifest['version'],'corpusChecksum':manifest['checksum'],'runtime':'PyTorch '+torch.__version__,'transformersVersion':transformers.__version__,'device':'CPU','platform':platform.platform(),'threadCount':4,'status':'RUNNING','models':[],'errors':[]}
references=json.loads((BENCH/'reference-registry.json').read_text(encoding='utf-8'))
result.update(applicationVersion=json.loads((ROOT/'package.json').read_text(encoding='utf-8'))['version'],workingTreeDirty=bool(subprocess.check_output(['git','status','--porcelain'],cwd=ROOT,text=True).strip()),browser=None,backend='PyTorch CPU',configuration={'fixedSubset':True,'compareJSPixels':'--compare-js-pixels' in sys.argv},groundTruthStatus='PENDING_HUMAN_REVIEW',physicalMobile='NOT_TESTED')
result['sourceSnapshot']=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {captureSourceSnapshot} from './benchmarks/provenance.mjs';console.log(JSON.stringify(await captureSourceSnapshot(process.cwd())));"],cwd=ROOT,text=True))
configs=[(key,value['identifier']) for key,value in references.items()]
selected=next((a.split('=',1)[1].split(',') for a in sys.argv[1:] if a.startswith('--models=')),None)
for key,identifier in configs:
 if selected and key not in selected:continue
 record={'key':key,'identifier':identifier,'status':'RUNNING','vectors':{},'perItemMs':[]};result['models'].append(record)
 try:
  reference=references[key];revision=reference['revision'];record['revision']=revision;record['reportedLicense']=reference['license'];record['quantization']='fp32';record['embeddingSchema']=1
  cache=str(ROOT/'.test-data/python-models');options={'revision':revision,'cache_dir':cache,'token':False,'trust_remote_code':False};start=time.perf_counter()
  if key=='minilm':processor=AutoTokenizer.from_pretrained(identifier,**options);model=AutoModel.from_pretrained(identifier,use_safetensors=True,**options)
  elif key=='clip':
   processor=AutoImageProcessor.from_pretrained(identifier,use_fast=False,**options)
   artifact=hf_hub_download(identifier,'pytorch_model.bin',revision=revision,cache_dir=cache,token=False)
   expected=reference['artifactChecksum']
   with open(artifact,'rb') as stream:actual=hashlib.file_digest(stream,'sha256').hexdigest()
   if actual!=expected:raise RuntimeError('Original CLIP weights failed checksum validation')
   weights=torch.load(artifact,map_location='cpu',weights_only=True);vision={k:v for k,v in weights.items() if k.startswith('vision_model.') or k.startswith('visual_projection.')};del weights
   model=CLIPVisionModelWithProjection(AutoConfig.from_pretrained(identifier,**options).vision_config)
   extra=set(vision)-set(model.state_dict())
   if extra-{'vision_model.embeddings.position_ids'}:raise RuntimeError('Unexpected reference tensors: '+str(extra))
   for name in extra:
    expected_positions=torch.arange(model.config.image_size//model.config.patch_size* (model.config.image_size//model.config.patch_size)+1).unsqueeze(0)
    if not torch.equal(vision[name],expected_positions):raise RuntimeError('Unexpected CLIP position buffer')
    del vision[name]
   record['nonLearnedBufferCompatibility']=list(extra);model.load_state_dict(vision,strict=True);del vision
   record['referenceHandling']='Official checkpoint bundles text weights, but only vision/projection tensors are instantiated for reference inference. Production ONNX is vision-only.'
  else:processor=AutoImageProcessor.from_pretrained(identifier,use_fast=False,**options);model=AutoModel.from_pretrained(identifier,use_safetensors=True,**options)
  model.to('cpu').eval();record['initializationIncludingDownloadMs']=(time.perf_counter()-start)*1000
  filename='pytorch_model.bin' if key=='clip' else 'model.safetensors'
  artifact=hf_hub_download(identifier,filename,revision=revision,cache_dir=cache,token=False)
  with open(artifact,'rb') as stream:actual=hashlib.file_digest(stream,'sha256').hexdigest()
  expected=reference['artifactChecksum']
  if actual!=expected:raise RuntimeError('Original weights failed checksum validation')
  record.update(artifactChecksum=actual,artifactBytes=Path(artifact).stat().st_size,preprocessing='Official AutoImageProcessor or AutoTokenizer from the pinned reference repository; CLIP image projection / DINO CLS / MiniLM attention-masked mean; L2 normalized.')
  subset=[i for i in manifest['items'] if i['kind']==('text' if key=='minilm' else 'image')]
  subset=subset[::5] if key=='minilm' else [i for i in subset if i['id'].rsplit('-',2)[1] in ['0','3'] and i['id'].endswith('-0')]
  for item in subset:
   start=time.perf_counter()
   with torch.no_grad():
    if key=='minilm':
     inputs=processor(item['text'],return_tensors='pt',padding=True,truncation=True);output=model(**inputs);mask=inputs['attention_mask'].unsqueeze(-1).expand(output.last_hidden_state.size()).float();vector=(output.last_hidden_state*mask).sum(1)/mask.sum(1).clamp(min=1e-9)
    else:
     inputs=processor(images=Image.open(BENCH/'corpus'/item['path']).convert('RGB'),return_tensors='pt');output=model(**inputs);vector=output.image_embeds if key=='clip' else output.last_hidden_state[:,0]
    vector=torch.nn.functional.normalize(vector,dim=-1).squeeze().tolist()
   if not all(isinstance(v,float) and abs(v)<float('inf') for v in vector):raise RuntimeError('Nonfinite vector')
   record['vectors'][item['id']]=vector;record['perItemMs'].append((time.perf_counter()-start)*1000)
  if '--compare-js-pixels' in sys.argv and key!='minilm':
   import numpy as np
   pixel_root=ROOT/'.test-data/pixel-comparison';pixel_records=json.loads((pixel_root/'manifest.json').read_text(encoding='utf-8'))
   record['pixelComparisons']=[]
   for pixel in [r for r in pixel_records if r['key']==key]:
    source=next(i for i in manifest['items'] if i['id']==pixel['id']);js_pixels=torch.from_numpy(np.fromfile(pixel_root/pixel['file'],dtype='<f4').reshape(pixel['dims']));native_pixels=processor(images=Image.open(BENCH/'corpus'/source['path']).convert('RGB'),return_tensors='pt')['pixel_values']
    with torch.no_grad():
     output=model(pixel_values=js_pixels);v=output.image_embeds if key=='clip' else output.last_hidden_state[:,0];v=torch.nn.functional.normalize(v,dim=-1).squeeze()
    original=torch.tensor(record['vectors'][pixel['id']]);difference=js_pixels-native_pixels
    record['pixelComparisons'].append({'id':pixel['id'],'pixelRMSE':float(torch.sqrt((difference*difference).mean())),'pixelMaxDifference':float(difference.abs().max()),'torchNativeVsTorchJSInputCosine':float(torch.dot(original,v)),'torchJSInputVector':v.tolist()})
  record['dimension']=len(next(iter(record['vectors'].values())));record['status']='REFERENCE_VERIFIED';print(key,len(record['vectors']),record['dimension'],flush=True)
  del model,processor
 except Exception as e:record['status']='FAILED';record['error']=str(e);result['errors'].append({'model':key,'error':str(e)});print(key,'FAILED',e,flush=True)
 (out/'results.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
result['status']='FAILED' if result['errors'] else 'REFERENCE_INFERENCE_VERIFIED';(out/'results.json').write_text(json.dumps(result,indent=2),encoding='utf-8');(out/'SUMMARY.md').write_text('# PyTorch reference run\n\n'+result['status']+'\n\nOriginal reference outputs are recorded for fixed corpus subsets. These are CPU measurements, not mobile or browser measurements. No human-reviewed retrieval acceptance is claimed.\n',encoding='utf-8');print('RESULTS',out,flush=True)
with (out/'inference.csv').open('w',encoding='utf-8',newline='') as stream:
 writer=csv.writer(stream);writer.writerow(['model','revision','artifact_checksum','item','elapsed_ms','status'])
 for model in result['models']:
  for index,item_id in enumerate(model.get('vectors',{})):writer.writerow([model['key'],model.get('revision'),model.get('artifactChecksum'),item_id,model.get('perItemMs',[])[index],model['status']])
raise SystemExit(1 if result['errors'] else 0)
