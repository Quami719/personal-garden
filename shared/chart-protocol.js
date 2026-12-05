export const CHART_CHANNEL='lumari.chart';
export const CHART_VERSION=2;
export const MAX_CHART_BYTES=128*1024*1024;
export const CHUNK_BYTES=64*1024;
const text=(value,max)=>typeof value==='string'?value.slice(0,max):'';
const http=value=>{try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}};
export function validateChart(input,{allowUnresolvedImage=false}={}){
 if(!input||input.version!==CHART_VERSION||!['website','text','image'].includes(input.kind)||typeof input.id!=='string'||!/^[a-zA-Z0-9-]{16,100}$/.test(input.id))throw new Error('Unsupported Chart request.');
 const url=http(input.url);if(!url||url.length>4000)throw new Error('This page cannot be charted. Open an HTTP or HTTPS page.');
 if(!Number.isFinite(input.created)||Math.abs(input.created)>8.64e15)throw new Error('Invalid chart timestamp.');
 const chart={version:2,id:input.id,kind:input.kind,url,title:text(input.title,300),description:text(input.description,20000),selection:text(input.selection,20000),created:input.created,imageSourceURL:http(input.imageSourceURL)};
 if(input.kind==='text'&&!chart.selection.trim())throw new Error('Select some text before charting it.');
 if(input.kind==='image'){
  const asset=input.asset;
  if(!asset && allowUnresolvedImage && chart.imageSourceURL)return chart;
  if(!asset||!Number.isSafeInteger(asset.bytes)||asset.bytes<1||asset.bytes>MAX_CHART_BYTES||!/^image\/(png|jpeg|webp|gif)$/.test(asset.mime)||!/^[a-f0-9]{64}$/.test(asset.checksum))throw new Error('Invalid or unsupported Chart image.');
  chart.asset={bytes:asset.bytes,mime:asset.mime,checksum:asset.checksum};
 }return chart;
}
export function validChartReceipt(receipt,id){return receipt?.version===2&&receipt.kind==='preserved'&&receipt.chartId===id&&typeof receipt.sparkId==='string'&&receipt.sparkId.length>0&&receipt.sparkId.length<=100;}
export function allowedLumariURL(value,allowed){try{const target=new URL(value);return allowed.some(base=>{const app=new URL(base);return target.origin===app.origin && target.pathname===app.pathname;});}catch{return false;}}
