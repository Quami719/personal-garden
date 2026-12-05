import {discoveryCause} from './discovery-intents.js';
import {chartActivity} from './stellar-events.js';
import {useEffect,useRef} from 'react';
import {CHART_CHANNEL,CHART_VERSION,CHUNK_BYTES,validateChart} from "../shared/chart-protocol.js";
import {nativeStorage,chartReceipt} from './storage.js';
import {sha256} from './preservation.js';
import {optimizeImage} from './images.js';
import {placeSpark,buildThreads} from './engine.js';
export function createChartReceiver({receipt=chartReceipt,commit,current,optimize=optimizeImage,threadsForCollection=buildThreads}){
 const active=new Map();
 async function persist(input,blob){
  const chart=validateChart(input);
  if(active.has(chart.id))return active.get(chart.id);
  const operation=(async()=>{
   const seen=await receipt(chart.id);if(seen)return {version:2,kind:'preserved',chartId:chart.id,sparkId:seen.sparkId};
   const previous=current().sparks.find(i=>i.chartId===chart.id);
   if(previous){await commit(g=>g,{chart:{id:chart.id,sparkId:previous.id}});return {version:2,kind:'preserved',chartId:chart.id,sparkId:previous.id};}
   let asset={};if(chart.kind==='image'){
    if(!blob || blob.size!==chart.asset.bytes || await sha256(await blob.arrayBuffer())!==chart.asset.checksum)throw new Error('Chart image transfer failed integrity validation.');
    asset=await optimize(new File([blob],'charted-image',{type:chart.asset.mime}),{keepOriginal:!!current().settings.keepOriginal});
   }
   const spark={id:'spark-'+chart.id,chartId:chart.id,type:chart.kind==='website'?'link':chart.kind==='text'?'note':'image',
    title:chart.kind==='text'?chart.selection.split('\n')[0].slice(0,80):chart.title||new URL(chart.url).hostname,
    body:(chart.kind==='text'?chart.selection:[chart.description,chart.selection].filter(Boolean).join('\n\n')).slice(0,20000),
    url:chart.kind==='website'?chart.url:'',sourceURL:chart.url,imageSourceURL:chart.imageSourceURL,source:new URL(chart.url).hostname,
    created:chart.created,visits:[],position:[0,0,0],...asset};
   spark.stellarActivity=chartActivity(spark);
   try{await commit(g=>{if(g.sparks.length>=1000)throw new Error('This collection is full. Chart keeps the chart queued until there is room.');const next={...g,sparks:[...g.sparks,spark]};spark.position=placeSpark(spark,g.sparks,threadsForCollection(next));return next;},{chart:{id:chart.id,sparkId:spark.id},discovery:discoveryCause('chart',[spark.id],'chart:'+chart.id)});}
   catch(e){if(e.name==='DuplicateChart')return {version:2,kind:'preserved',chartId:chart.id,sparkId:e.receipt.sparkId};throw e;}
   return {version:2,kind:'preserved',chartId:chart.id,sparkId:spark.id};
  })();active.set(chart.id,operation);try{return await operation;}finally{active.delete(chart.id);}
 }return {persist};
}
export function useChartDelivery({ready,current,commit,onError,threadsForCollection=buildThreads}){
 const latest=useRef();latest.current={current,commit,onError,threadsForCollection};
 useEffect(()=>{
  if(!ready||!nativeStorage)return;let live=true,running=false,lastError='';
  const receiver=createChartReceiver({current:()=>latest.current.current(),commit:(...args)=>latest.current.commit(...args),threadsForCollection:g=>latest.current.threadsForCollection(g)});
  const call=message=>window.webkit.messageHandlers.lumariStorage.postMessage({version:3,...message}).then(result=>{if(result?.error)throw new Error(result.error);return result;});
  const inbox=message=>call({action:'inbox',message:{version:2,...message}});
  async function drain(){
   if(!live||running||document.visibilityState!=='visible')return;running=true;
   try{while(live){const chart=await inbox({action:'next'});if(!chart)break;let blob;
    if(chart.kind==='image'){validateChart(chart);const chunks=[];for(let offset=0;offset<chart.asset.bytes;offset+=CHUNK_BYTES){const result=await inbox({action:'read-chunk',id:chart.id,offset});const binary=atob(result.data);if(binary.length!==Math.min(CHUNK_BYTES,chart.asset.bytes-offset))throw new Error('Native Chart image is incomplete.');chunks.push(Uint8Array.from(binary,c=>c.charCodeAt(0)));}blob=new Blob(chunks,{type:chart.asset.mime});}
    await receiver.persist(chart,blob);await call({action:'inbox-ack',id:chart.id});lastError='';
   }}catch(e){if(e.message!==lastError){lastError=e.message;latest.current.onError?.('Chart remains queued: '+e.message);}}finally{running=false;}
  }
  void drain();const timer=setInterval(drain,5000);document.addEventListener('visibilitychange',drain);
  return()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',drain);};
 },[ready]);
 useEffect(()=>{
  if(!ready||nativeStorage)return;let nonce=null,transfer=null;
  const receiver=createChartReceiver({current:()=>latest.current.current(),commit:(...args)=>latest.current.commit(...args),threadsForCollection:g=>latest.current.threadsForCollection(g)});
  const post=(request,result)=>window.postMessage({channel:CHART_CHANNEL,version:CHART_VERSION,kind:'lumari-response',nonce,requestId:request.requestId,result},location.origin);
  const listener=async event=>{
   if(event.source!==window||event.origin!==location.origin)return;const message=event.data;
   if(message?.channel!==CHART_CHANNEL||message.version!==2)return;
   if(message.kind==='chart-hello' && typeof message.nonce==='string'&&/^[a-zA-Z0-9-]{16,100}$/.test(message.nonce)){nonce=message.nonce;window.postMessage({channel:CHART_CHANNEL,version:2,kind:'lumari-ready',nonce},location.origin);return;}
   if(!nonce||message.nonce!==nonce||message.kind!=='chart-request'||typeof message.requestId!=='string'||message.requestId.length>100)return;
   try{
    if(message.action==='chart'){post(message,await receiver.persist(message.chart));return;}
    if(message.action==='image-start'){
     if(typeof message.transferId!=='string'||!/^[a-zA-Z0-9-]{16,100}$/.test(message.transferId))throw new Error('Invalid Chart transfer identifier.');
     const chart=validateChart(message.chart),seen=await chartReceipt(chart.id);
     if(seen){post(message,{version:2,kind:'preserved',chartId:chart.id,sparkId:seen.sparkId});return;}
     if(transfer && Date.now()-transfer.started<120000 && transfer.id!==message.transferId)throw new Error('Another Chart image is being received. It remains queued for retry.');
     transfer={id:message.transferId,chart,chunks:[],bytes:0,started:Date.now()};post(message,{kind:'ready'});return;
    }
    if(!transfer||message.transferId!==transfer.id)throw new Error('Chart transfer expired; the chart remains queued.');
    if(message.action==='image-chunk'){
     if(message.index!==transfer.chunks.length||typeof message.data!=='string'||message.data.length>Math.ceil(CHUNK_BYTES/3)*4+4)throw new Error('Invalid Chart image chunk.');
     const binary=atob(message.data);if(binary.length>CHUNK_BYTES||transfer.bytes+binary.length>transfer.chart.asset.bytes)throw new Error('Chart image exceeds its declared length.');
     transfer.chunks.push(Uint8Array.from(binary,c=>c.charCodeAt(0)));transfer.bytes+=binary.length;post(message,{kind:'chunk',index:message.index});return;
    }
    if(message.action==='image-finish'){
     const incoming=transfer;transfer=null;if(incoming.bytes!==incoming.chart.asset.bytes)throw new Error('Chart image transfer is incomplete.');
     post(message,await receiver.persist(incoming.chart,new Blob(incoming.chunks,{type:incoming.chart.asset.mime})));return;
    }
    throw new Error('Unknown Chart delivery action.');
   }catch(e){if(message.action==='image-chunk')transfer=null;post(message,{kind:'error',error:e.message});}
  };
  window.addEventListener('message',listener);window.postMessage({channel:CHART_CHANNEL,version:2,kind:'lumari-ready'},location.origin);
  return()=>{window.removeEventListener('message',listener);transfer=null;};
 },[ready]);
}
