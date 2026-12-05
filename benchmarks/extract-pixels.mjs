import {AutoProcessor,RawImage,env} from '@huggingface/transformers';
import fs from 'node:fs/promises';
import path from 'node:path';
import {MODELS} from '../src/model-registry.js';
env.allowRemoteModels=false;env.allowLocalModels=true;env.useFSCache=false;
const root=process.cwd(),out=path.join(root,'.test-data/pixel-comparison');await fs.mkdir(out,{recursive:true});const rows=[];
for(const key of ['clip','dino']){const model=MODELS[key],processor=await AutoProcessor.from_pretrained(path.join(root,'.test-data/models',key,model.revision),{local_files_only:true});
 for(const id of ['architecture-0-0','interiors-0-0','landscapes-3-0']){const image=await RawImage.read(path.join(root,'benchmarks/corpus/visual',id+'.jpg'));const result=await processor(image),tensor=result.pixel_values,file=key+'-'+id+'.f32';await fs.writeFile(path.join(out,file),Buffer.from(tensor.data.buffer,tensor.data.byteOffset,tensor.data.byteLength));rows.push({key,id,dims:tensor.dims,file});}}
await fs.writeFile(path.join(out,'manifest.json'),JSON.stringify(rows,null,2));console.log(rows);
