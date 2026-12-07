import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';import {MODELS} from '../src/model-registry.js';
const selected=(process.argv.find(a=>a.startsWith('--models='))?.split('=')[1]||'minilm,dino,clip').split(',');
const hash=data=>createHash('sha256').update(data).digest('hex');
for(const key of selected){const model=MODELS[key];if(!model)throw Error('Unknown model: '+key);for(const [file,checksum] of Object.entries({...model.componentChecksums,[model.artifact]:model.artifactChecksum})){
 const target=path.resolve('.test-data/models',key,model.revision,file);let cached;try{cached=await fs.readFile(target);}catch{}if(cached&&hash(cached)===checksum)continue;
 const response=await fetch(`https://huggingface.co/${model.id}/resolve/${model.revision}/${file}`);if(!response.ok)throw Error(`${response.status}: ${file}`);const bytes=Buffer.from(await response.arrayBuffer());if(hash(bytes)!==checksum)throw Error('Pinned component checksum mismatch: '+file);
 await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target+'.partial',bytes);await fs.rename(target+'.partial',target);console.log(key,file,bytes.length,'bytes verified');
}}
