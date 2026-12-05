import {inspectImage,MAX_IMAGE_BYTES} from './image-policy.js';
const SIGNATURE=[137,80,78,71,13,10,26,10],KEEP=new Set(['IHDR','PLTE','tRNS','IDAT','IEND']);
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export function pngCRC(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
// Only raster structure/pixel chunks survive. Text, EXIF, profiles, timestamps,
// unknown chunks and trailing bytes cannot ride along in the local derivative.
export function stripPNGMetadata(bytes){
 if(!(bytes instanceof Uint8Array)||!SIGNATURE.every((n,i)=>bytes[i]===n))throw Error('Invalid sanitized PNG.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),parts=[bytes.subarray(0,8)];let offset=8,header=false,pixels=false,ended=false;
 while(offset+12<=bytes.length){
  const length=view.getUint32(offset),end=offset+12+length;if(end>bytes.length)throw Error('Invalid sanitized PNG.');
  const type=String.fromCharCode(...bytes.subarray(offset+4,offset+8));if(!/^[A-Za-z]{4}$/.test(type)||pngCRC(bytes.subarray(offset+4,end-4))!==view.getUint32(end-4))throw Error('Invalid sanitized PNG.');
  if(!header&&type!=='IHDR')throw Error('Invalid sanitized PNG.');
  if(type==='IHDR'){if(header||length!==13)throw Error('Invalid sanitized PNG.');header=true;}
  if(type==='IDAT')pixels=true;
  if(!KEEP.has(type)&&type[0]===type[0].toUpperCase())throw Error('Unsupported sanitized PNG.');
  if(KEEP.has(type))parts.push(bytes.subarray(offset,end));offset=end;
  if(type==='IEND'){if(length||!pixels||offset!==bytes.length)throw Error('Invalid sanitized PNG.');ended=true;break;}
 }
 if(!ended)throw Error('Incomplete sanitized PNG.');
 const result=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const part of parts){result.set(part,at);at+=part.length;}return result;
}
function dataURL(bytes){let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return 'data:image/png;base64,'+btoa(binary);}
export async function sanitizeAssetDerivative(value){
 // Documents, SVG and external asset addresses have no disclosure path. The
 // owner keeps the original; unsupported assets are omitted, never serialized.
 if(typeof value!=='string'||!/^data:image\/(png|jpeg|webp|gif);base64,/.test(value))return null;
 if(value.length>180000000)throw Error('Image exceeds the local sanitization limit.');
 let bytes;try{bytes=Uint8Array.from(atob(value.slice(value.indexOf(',')+1)),c=>c.charCodeAt(0));}catch{throw Error('Image could not be sanitized locally.');}
 if(bytes.length>MAX_IMAGE_BYTES)throw Error('Image exceeds the local sanitization limit.');
 const header=inspectImage(bytes.subarray(0,1024*1024));if(header.width*header.height>40000000||Math.max(header.width,header.height)>32768)throw Error('Image exceeds the local sanitization limit.');
 const blob=new Blob([bytes]),url=URL.createObjectURL(blob);let image;
 try{
  image=new Image();image.src=url;await image.decode();
  const scale=Math.min(1,2560/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const context=canvas.getContext('2d');if(!context)throw Error('Image could not be sanitized locally.');context.drawImage(image,0,0,canvas.width,canvas.height);
  const derivative=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error('Image could not be sanitized locally.')),'image/png'));
  const sanitized=stripPNGMetadata(new Uint8Array(await derivative.arrayBuffer()));canvas.width=canvas.height=1;return dataURL(sanitized);
 }catch{throw Error('Image could not be sanitized locally.');}finally{if(image)image.src='';URL.revokeObjectURL(url);}
}
