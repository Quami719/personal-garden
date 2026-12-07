// Local-only test fixture server: model bytes stream over HTTP, not browser-automation IPC.
import {createServer} from 'vite';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import {MODELS} from '../src/model-registry.js';
const root=process.cwd();
const server=await createServer({cacheDir:'node_modules/.vite-lumari-model-tests',server:{host:'127.0.0.1',port:5187,strictPort:true},plugins:[{name:'pinned-test-artifacts',configureServer(server){server.middlewares.use(async(req,res,next)=>{
 if(!req.url.startsWith('/__model-fixtures/'))return next();
 try{const [key,revision,...segments]=new URL(req.url,'http://127.0.0.1').pathname.slice('/__model-fixtures/'.length).split('/'),model=MODELS[key],file=segments.join('/');
  if(!model||revision!==model.revision||![model.artifact,model.reference.artifact,...Object.keys(model.componentChecksums)].includes(file)){res.statusCode=403;return res.end('Unknown pinned component');}
  const local=path.join(root,'.test-data/models',key,revision,file),stat=await fsp.stat(local);res.setHeader('Content-Length',stat.size);res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Content-Type',file.endsWith('.json')?'application/json':'application/octet-stream');fs.createReadStream(local).pipe(res);
 }catch{res.statusCode=404;res.end('Run the pinned artifact download first.');}
});}}]});await server.listen();server.printUrls();
