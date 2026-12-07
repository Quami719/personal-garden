import {enrich} from './model-engine.js';

const origin=location.protocol==='file:'?'*':location.origin;
addEventListener('message',function connect(event){
  if(event.source!==parent||event.origin!==location.origin||event.data!=='lumari-model-connect'||event.ports.length!==1)return;
  removeEventListener('message',connect);
  const port=event.ports[0],pending=new Map(),files=new Map();let running=false,fileId=0;
  const modelCache={
    match:request=>new Promise((resolve,reject)=>{
      const id=++fileId;files.set(id,{resolve,reject});
      port.postMessage({type:'cache-match',id,url:typeof request==='string'?request:String(request.url||request)});
    }),
    put:async()=>{throw new Error('Runtime downloads are disabled; model installation is explicit.');},
  };
  port.onmessage=async({data})=>{
    if(data.type==='cache-result'){
      const file=files.get(data.id);files.delete(data.id);
      if(data.error)file?.reject(new Error(data.error));
      else file?.resolve(data.bytes?new Response(data.bytes,{status:data.status,headers:data.headers}):undefined);
      return;
    }
    if(data.type==='ack'){
      const ack=pending.get(data.id);pending.delete(data.id);
      if(data.error)ack?.reject(new Error(data.error));else ack?.resolve();
      return;
    }
    if(data.type!=='enrich'||running)return;
    running=true;
    try{
      await enrich(data.sparks,data.kind,message=>port.postMessage({type:'progress',message}),null,{
        modelCache,
        onResult:(id,key,vector,metadata,input)=>new Promise((resolve,reject)=>{
          pending.set(id,{resolve,reject});port.postMessage({type:'result',id,key,vector,metadata,input});
        }),
      });
      port.postMessage({type:'complete'});
    }catch(error){port.postMessage({type:'error',message:error.message});}
    finally{running=false;}
  };
  port.start();port.postMessage({type:'ready'});
});
parent.postMessage('lumari-model-ready',origin);
