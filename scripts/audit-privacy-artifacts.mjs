import fs from 'node:fs/promises';import path from 'node:path';
import {assertDeploymentPrivacy} from './privacy-artifact-policy.mjs';
const root=path.resolve(process.argv[2]||'dist'),entries=[];
async function visit(directory){for(const entry of await fs.readdir(directory,{withFileTypes:true})){const file=path.join(directory,entry.name);if(entry.isDirectory())await visit(file);else{const name=path.relative(root,file).replaceAll('\\','/'),text=/\.(js|mjs|css|html|json|webmanifest|svg)$/.test(name)?await fs.readFile(file,'utf8'):undefined;entries.push({name,text});}}}
await visit(root);const report=assertDeploymentPrivacy(entries);if(!entries.some(e=>e.name==='index.html'))throw Error('App entry is missing.');console.log(JSON.stringify({check:'deployment-privacy',...report}));
