import {clearLegacyChartAlarm} from '../../src/legacy/chart-queue-v1.js';
import {createChartQueue} from './queue.js';
import {RETRY_ALARM,scheduleRetry} from './retry.js';
import {validateChart,allowedLumariURL,CHART_VERSION,MAX_CHART_BYTES,CHUNK_BYTES,validChartReceipt} from "../../shared/chart-protocol.js";
const api=globalThis.browser||globalThis.chrome,allowed=LUMARI_URLS,queue=createChartQueue();let draining=false,drainAgain=false,readyAgain=false;const chartTabs=new Map(),noticeVersions=new Map();
const hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
async function notice(tab,text,state='chart'){
 const version=(noticeVersions.get(tab.id)||0)+1;noticeVersions.set(tab.id,version);
 let dark=false;try{const result=await api.scripting.executeScript({target:{tabId:tab.id},func:()=>matchMedia('(prefers-color-scheme: dark)').matches});dark=!!result[0]?.result;}catch{}
 const theme=dark?'dark':'light';await api.action.setIcon({tabId:tab.id,path:{16:`${state}-${theme}-16.png`,32:`${state}-${theme}-32.png`}}).catch(()=>{});
 await api.action.setTitle({tabId:tab.id,title:text}).catch(()=>{});
 setTimeout(()=>{if(noticeVersions.get(tab.id)!==version)return;noticeVersions.delete(tab.id);void api.action.setTitle({tabId:tab.id,title:'Chart this page'}).catch(()=>{});void api.action.setIcon({tabId:tab.id,path:{16:`chart-${theme}-16.png`,32:`chart-${theme}-32.png`}}).catch(()=>{});},4000);
 await api.scripting.executeScript({target:{tabId:tab.id},func:message=>{document.getElementById('__lumari_chart_status__')?.remove();const el=document.createElement('div');el.id='__lumari_chart_status__';el.textContent=message;el.setAttribute('role','status');const dark=matchMedia('(prefers-color-scheme: dark)').matches,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;Object.assign(el.style,{position:'fixed',bottom:'24px',right:'24px',zIndex:'2147483647',font:'14px Georgia, serif',color:dark?'#eee':'#222',textShadow:dark?'0 0 4px #111':'0 0 4px white',opacity:'0',transition:reduced?'none':'opacity .3s',pointerEvents:'none'});document.documentElement.append(el);requestAnimationFrame(()=>el.style.opacity='1');setTimeout(()=>{el.style.opacity='0';setTimeout(()=>el.remove(),400);},2600);},args:[text]}).catch(()=>{});
}
async function charted(row){const tab=chartTabs.get(row.chart.id);chartTabs.delete(row.chart.id);if(!tab)return;try{const current=await api.tabs.get(tab.id);if(current.url===tab.url)await notice(current,'Charted.','chart-saved');}catch{}}
async function imageBlob(url){
 if(!/^https?:|^data:image\/(png|jpeg|webp|gif);base64,/i.test(url))throw new Error('This image cannot be accessed. Chart supports PNG, JPEG, WebP and GIF.');
 const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok){const error=new Error('The image is inaccessible ('+response.status+').');error.retryable=response.status>=500||[408,425,429].includes(response.status);throw error;}
 const reader=response.body.getReader(),chunks=[];let size=0;try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_CHART_BYTES){const error=new Error('This image exceeds the 128 MB processing safeguard.');error.retryable=false;throw error;}chunks.push(value);}}finally{await reader.cancel();}
 const mime=response.headers.get('content-type')?.split(';')[0].toLowerCase(),blob=new Blob(chunks,{type:mime});if(!['image/png','image/jpeg','image/webp','image/gif'].includes(mime)){const error=new Error('This image format is not supported. It remains queued for review.');error.retryable=false;throw error;}
 return {blob,asset:{bytes:blob.size,mime,checksum:await hash(await blob.arrayBuffer())}};
}
export async function chartTab(tab,kind='website',info={}){
 if(!tab?.id||!/^https?:/.test(tab.url||''))throw new Error('Open a normal webpage before charting.');
 let metadata={title:tab.title||'',description:'',selection:info.selectionText||''};
 try{const result=await api.scripting.executeScript({target:{tabId:tab.id},func:()=>({title:document.title,description:document.querySelector('meta[name="description"],meta[property="og:description"]')?.content||'',selection:getSelection()?.toString()||''})});metadata={...metadata,...result[0]?.result};}catch{}
 await notice(tab,'Charting…');
 const base={version:CHART_VERSION,id:crypto.randomUUID(),kind,url:tab.url,title:metadata.title,description:metadata.description,selection:info.selectionText||metadata.selection,created:Date.now(),imageSourceURL:info.srcUrl||''};
 if(chartTabs.size>=200)chartTabs.delete(chartTabs.keys().next().value);
 chartTabs.set(base.id,{id:tab.id,url:tab.url});
 if(kind!=='image'){await queue.enqueue(validateChart(base));await notice(tab,'Chart queued.');void drain();return base.id;}
 // The request itself is durable before attempting an external image download.
 if(/^https?:/.test(base.imageSourceURL)){
  await queue.enqueue(validateChart(base,{allowUnresolvedImage:true}));
  try{const {blob,asset}=await imageBlob(base.imageSourceURL);await queue.attach(base.id,asset,blob);await notice(tab,'Chart queued.');}
  catch(e){await queue.fail(base.id,e.message,{retry:e.retryable!==false});await notice(tab,'Chart queued. '+e.message);}
 }else{const {blob,asset}=await imageBlob(base.imageSourceURL);await queue.enqueue(validateChart({...base,imageSourceURL:'',asset}),blob);await notice(tab,'Chart queued.');}
 void drain();return base.id;
}
function base64(bytes){let value='';for(let i=0;i<bytes.length;i+=8192)value+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(value);}
async function send(tab,message){const response=await api.tabs.sendMessage(tab.id,{kind:'chart-deliver',...message});if(response?.kind==='error')throw new Error(response.error);return response;}
async function deliver(tab,row){
 const ready=await api.tabs.sendMessage(tab.id,{kind:'chart-ping'});if(!ready?.nonce)throw new Error('Garden is not ready.');const common={nonce:ready.nonce};
 if(row.chart.kind!=='image')return send(tab,{...common,action:'chart',chart:row.chart});
 if(!row.blob||!row.chart.asset)throw new Error('Image asset is still pending.');
 const transferId=crypto.randomUUID(),start=await send(tab,{...common,action:'image-start',chart:row.chart,transferId});if(validChartReceipt(start,row.chart.id))return start;
 if(start?.kind!=='ready')throw new Error('Garden did not validate the image transfer.');
 for(let offset=0,index=0;offset<row.blob.size;offset+=CHUNK_BYTES,index++){
  const bytes=new Uint8Array(await row.blob.slice(offset,offset+CHUNK_BYTES).arrayBuffer()),reply=await send(tab,{...common,action:'image-chunk',transferId,index,data:base64(bytes)});
  if(reply?.kind!=='chunk'||reply.index!==index)throw new Error('Image transfer was interrupted.');
 }return send(tab,{...common,action:'image-finish',transferId});
}
async function nativeDeliver(row){
 const call=async message=>{const result=await api.runtime.sendNativeMessage('local.lumari',{version:2,id:row.chart.id,...message});if(result?.kind==='error')throw new Error(result.error);return result;};
 const existing=await call({action:'status'});if(validChartReceipt(existing,row.chart.id))return existing;
 await call({action:'submit',chart:row.chart});
 if(row.chart.kind==='image'){
  for(let offset=0;offset<row.blob.size;offset+=CHUNK_BYTES){const bytes=new Uint8Array(await row.blob.slice(offset,offset+CHUNK_BYTES).arrayBuffer());const reply=await call({action:'chunk',offset,data:base64(bytes)});if(reply?.kind!=='chunk'||reply.offset!==offset)throw new Error('Native image transfer was interrupted.');}
  await call({action:'finish'});
 }
 // Queued is deliberately not a receipt: the extension retains its own copy
 // until the native app has committed the chart and status returns preserved.
 return call({action:'status'});
}
export async function drain(lumariReady=false){
 if(draining){drainAgain=true;readyAgain=readyAgain||lumariReady;return;}draining=true;
 try{let tabs=[];try{tabs=(await api.tabs.query({url:allowed.map(value=>new URL(value).origin+'/*')})).filter(t=>allowedLumariURL(t.url,allowed));}catch(e){if(!NATIVE_CHART)throw e;}
  for(let row of await queue.list()){
   if(row.nextAttempt===null||(row.nextAttempt>Date.now()&&!(lumariReady&&(row.chart.kind!=='image'||row.blob))))continue;
   if(!tabs.length&&!NATIVE_CHART){await queue.fail(row.chart.id,'Open Lumari to preserve queued captures.');continue;}
   if(row.chart.kind==='image'&&!row.blob){try{const {blob,asset}=await imageBlob(row.chart.imageSourceURL);await queue.attach(row.chart.id,asset,blob);row={...row,blob,chart:validateChart({...row.chart,asset})};}catch(e){await queue.fail(row.chart.id,e.message,{retry:e.retryable!==false});continue;}}
   let delivered=false,error='Open Lumari to preserve queued captures.';if(NATIVE_CHART){try{const receipt=await nativeDeliver(row);if(validChartReceipt(receipt,row.chart.id)){await queue.acknowledge(row.chart.id,receipt);delivered=true;}}catch(e){error=e.message;}}
   if(!delivered)for(const tab of tabs){try{const receipt=await deliver(tab,row);await queue.acknowledge(row.chart.id,receipt);delivered=true;break;}catch(e){error=e.message;}}
   if(delivered)await charted(row);else await queue.fail(row.chart.id,error);
  }
 }finally{draining=false;if(drainAgain){const ready=readyAgain;drainAgain=false;readyAgain=false;void drain(ready);}else await scheduleRetry(queue,api.alarms);}
}
api.action.onClicked.addListener(tab=>chartTab(tab).catch(e=>notice(tab,e.message)));
api.contextMenus.onClicked.addListener((info,tab)=>{
 if(info.menuItemId==='open-atlas'){void api.tabs.create({url:allowed[0]});return;}
 const kind=info.menuItemId==='chart-image'?'image':info.menuItemId==='chart-text'?'text':'website';void chartTab(tab,kind,info).catch(e=>notice(tab,e.message));
});
api.runtime.onInstalled.addListener(()=>{void api.contextMenus.removeAll().then(()=>{api.contextMenus.create({id:'chart-page',title:'Chart this page',contexts:['page']});api.contextMenus.create({id:'chart-image',title:'Chart this image',contexts:['image']});api.contextMenus.create({id:'chart-text',title:'Chart selected text',contexts:['selection']});api.contextMenus.create({id:'open-atlas',title:'Open your Atlas',contexts:['all']});});});
api.runtime.onStartup.addListener(()=>void drain());
api.alarms?.onAlarm?.addListener(alarm=>{if(alarm.name===RETRY_ALARM)void drain();});
api.runtime.onMessage.addListener((message,sender,respond)=>{
 if(sender.id!==api.runtime.id)return;
 if(message?.kind==='chart-ready' && allowedLumariURL(sender.tab?.url,allowed)){void drain(true);respond({ok:true});return;}
 const optionsURL=api.runtime.getURL('options.html');if(sender.url!==optionsURL)return;
 if(message.kind==='chart-list'){queue.list().then(async rows=>respond({rows:rows.map(r=>({id:r.chart.id,title:r.chart.title,url:r.chart.url,created:r.chart.created,error:r.error,attempts:r.attempts,ready:r.chart.kind!=='image'||!!r.blob})),issues:await queue.migrationIssues()})).catch(error=>respond({error:error.message}));return true;}
 if(message.kind==='lumari-chart-retry'){queue.retry(message.id).then(()=>{void drain();respond({ok:true});}).catch(error=>respond({error:error.message}));return true;}
});
// Recreate the wake-up from durable deadlines whenever the browser starts this
// background context. Alarms are not assumed to survive browser restarts.
void clearLegacyChartAlarm(api.alarms).finally(()=>drain());
