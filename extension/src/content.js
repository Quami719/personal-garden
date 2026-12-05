import {CHART_CHANNEL,allowedLumariURL} from "../../shared/chart-protocol.js";
const api=globalThis.browser||globalThis.chrome;
if(window.top===window && allowedLumariURL(location.href,LUMARI_URLS)){
 const nonce=crypto.randomUUID(),pending=new Map();let ready=false,ping=[];
 const hello=()=>window.postMessage({channel:CHART_CHANNEL,version:2,kind:'chart-hello',nonce},location.origin);
 window.addEventListener('message',event=>{
  if(event.source!==window||event.origin!==location.origin)return;const message=event.data;if(message?.channel!==CHART_CHANNEL||message.version!==2)return;
  if(message.kind==='lumari-ready'){
   if(message.nonce!==nonce){hello();return;}ready=true;for(const respond of ping)respond({nonce});ping=[];void api.runtime.sendMessage({kind:'chart-ready'}).catch(()=>{});return;
  }
  if(message.kind==='lumari-response'&&message.nonce===nonce&&pending.has(message.requestId)){const {respond,timer}=pending.get(message.requestId);clearTimeout(timer);pending.delete(message.requestId);respond(message.result);}
 });
 api.runtime.onMessage.addListener((message,sender,respond)=>{
  if(sender.id!==api.runtime.id)return;
  if(message?.kind==='chart-ping'){if(ready){respond({nonce});return;}ping.push(respond);hello();setTimeout(()=>{if(ping.includes(respond)){ping=ping.filter(x=>x!==respond);respond({kind:'error',error:'Lumari is still opening.'});}},5000);return true;}
  if(message?.kind!=='chart-deliver'||message.nonce!==nonce)return;
  const requestId=crypto.randomUUID(),timer=setTimeout(()=>{pending.delete(requestId);respond({kind:'error',error:'Lumari did not acknowledge preservation; chart remains queued.'});},60000);
  pending.set(requestId,{respond,timer});window.postMessage({...message,channel:CHART_CHANNEL,version:2,kind:'chart-request',requestId},location.origin);return true;
 });
 hello();setInterval(()=>{if(document.visibilityState==='visible')void api.runtime.sendMessage({kind:'chart-ready'}).catch(()=>{});},30000);
}
