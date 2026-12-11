import {containsPoint,boundaryDistance,usableInteriors} from './organic-geometry.js';
import {createGardenImageCache} from './image-resources.js';
import {analyzeImage} from './image-analysis.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const IMAGE_TREATMENT_CONFIG={maximumNaturalCrop:.24,edgeSampleBand:.18,primaryFeather:8,desktopResolution:192,lightweightResolution:96};
export function chooseImageTreatment(region,{width,height,subject=null,subjects=null}={}){
 const aspect=width/height||1,cover=Math.max(region.width/width,region.height/height),crop=1-region.area/(width*height*cover*cover),position={x:.5,y:.5};
 if(subject){position.x=clamp((subject.x+subject.width/2),.15,.85);position.y=clamp((subject.y+subject.height/2),.15,.85);}
 const important=subjects?.length?subjects:[subject||{x:.3,y:.25,width:.4,height:.5}];
 // Try viable framing positions before considering the fallback. A curved
 // corner alone must not force an otherwise suitable photograph to refract.
 if(crop<=IMAGE_TREATMENT_CONFIG.maximumNaturalCrop)for(const x of [...new Set([position.x,.5,.25,.75,0,1])])for(const y of [...new Set([position.y,.5,.25,.75,0,1])]){
  const left=(region.width-width*cover)*x,top=(region.height-height*cover)*y;let safe=true;
  for(const bounds of important)for(let ix=0;ix<=4;ix++)for(let iy=0;iy<=4;iy++){const px=left+(bounds.x+bounds.width*ix/4)*width*cover,py=top+(bounds.y+bounds.height*iy/4)*height*cover;if(!containsPoint(region.points,px,py)&&boundaryDistance(region.points,px,py)>.01)safe=false;}
  if(safe)return {kind:'natural',position:{x,y},crop,primary:{x:left,y:top,width:width*cover,height:height*cover}};
 }
 const interiors=usableInteriors(region,2),interior=interiors.slice().sort((a,b)=>Math.min(a.width/aspect,a.height)**2*aspect-Math.min(b.width/aspect,b.height)**2*aspect).at(-1)||{x:region.width*.2,y:region.height*.2,width:region.width*.6,height:region.height*.6},w=Math.min(interior.width,interior.height*aspect),h=w/aspect;
 const margin=Math.min(...important.flatMap(s=>[s.x*w,s.y*h,(1-s.x-s.width)*w,(1-s.y-s.height)*h])),feather=clamp(margin*.7,1,IMAGE_TREATMENT_CONFIG.primaryFeather);
 return {kind:'refracted',crop,position,feather,primary:{x:interior.x+(interior.width-w)/2,y:interior.y+(interior.height-h)/2,width:w,height:h}};
}
// Owner refinement: the periphery carries image-derived COLOR ONLY. No source
// texture coordinates, mirrored imagery, reflected objects or duplicated detail.
export function imageEdgePalette(pixels,width,height){
 const sums=Array.from({length:5},()=>[0,0,0,0]),band=IMAGE_TREATMENT_CONFIG.edgeSampleBand;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=(y*width+x)*4,a=pixels[p+3]/255,groups=[4];if(x<width*band)groups.push(0);if(x>=width*(1-band))groups.push(1);if(y<height*band)groups.push(2);if(y>=height*(1-band))groups.push(3);for(const i of groups){for(let c=0;c<3;c++)sums[i][c]+=pixels[p+c]*a;sums[i][3]+=a;}}
 const average=s=>s[3]?[s[0]/s[3],s[1]/s[3],s[2]/s[3],255]:[0,0,0,0],all=average(sums[4]);return sums.map(s=>s[3]?average(s):all);
}
export function refractedColor(x,y,primary,palette,{lightweight=false}={}){
 const u=(x-primary.x)/primary.width,v=(y-primary.y)/primary.height,outside=[Math.max(0,-u),Math.max(0,u-1),Math.max(0,-v),Math.max(0,v-1)],outsideSum=outside.reduce((s,n)=>s+n,0),weights=outsideSum?outside.map(n=>Math.sqrt(n)):[1/(.08+Math.abs(u)),1/(.08+Math.abs(1-u)),1/(.08+Math.abs(v)),1/(.08+Math.abs(1-v))];
 // The image's overall color gradually joins its edge color farther from the
 // primary picture, producing a continuous chromatic field rather than bars.
 const base=weights.reduce((s,n)=>s+n,0);weights.push(base*(.12+.85*(1-Math.exp(-outsideSum*1.5))));const sum=weights.reduce((s,n)=>s+n,0),color=[0,0,0,0];for(let i=0;i<weights.length;i++)for(let c=0;c<4;c++)color[c]+=palette[i][c]*weights[i]/sum;
 // Very low-frequency luminance, applied equally to RGB, keeps monochrome
 // sources monochrome. Lightweight rendering retains the same color-only field.
 const gain=lightweight?1:1+.018*Math.sin((u-v)*1.4)/(1+outsideSum);for(let c=0;c<3;c++)color[c]=clamp(color[c]*gain,0,255);return color;
}
const cancelled=()=>new DOMException('Image presentation cancelled.','AbortError');
const check=signal=>{if(signal?.aborted)throw cancelled();};
const yieldTask=()=>globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(resolve=>{const channel=new MessageChannel();channel.port1.onmessage=()=>{channel.port1.close();channel.port2.close();resolve();};channel.port2.postMessage(0);});
async function decodeSource(source,{signal}){
 check(signal);const image=new Image(),canvas=document.createElement('canvas'),cancel=()=>{image.src='';};
 signal.addEventListener('abort',cancel,{once:true});
 try{
  image.src=source;await image.decode();check(signal);
  const width=image.naturalWidth,height=image.naturalHeight,scale=Math.min(1,96/Math.max(width,height));canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Image analysis unavailable.');ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data,palette=imageEdgePalette(pixels,canvas.width,canvas.height),analysis=analyzeImage(pixels,canvas.width,canvas.height);check(signal);return {width,height,palette,...analysis};
 }catch(error){if(signal.aborted)throw cancelled();throw error;}
 finally{signal.removeEventListener('abort',cancel);image.src='';canvas.width=canvas.height=1;}
}
function fieldDimensions(region,lightweight){const size=lightweight?IMAGE_TREATMENT_CONFIG.lightweightResolution:IMAGE_TREATMENT_CONFIG.desktopResolution,scale=Math.min(1,size/Math.max(region.width,region.height));return {scale,width:Math.max(1,Math.ceil(region.width*scale)),height:Math.max(1,Math.ceil(region.height*scale))};}
function fieldKey({info,region,treatment,lightweight}){const d=fieldDimensions(region,lightweight),p=treatment.primary;return info.id+'|color-only-v3|'+[d.width,d.height,p.x,p.y,p.width,p.height,lightweight].join('|');}
async function renderField({info,region,treatment,lightweight},{signal}){
 check(signal);const d=fieldDimensions(region,lightweight),output=document.createElement('canvas');output.width=d.width;output.height=d.height;
 try{
  const ctx=output.getContext('2d');if(!ctx)throw Error('Image presentation unavailable.');const result=ctx.createImageData(d.width,d.height);
  for(let y=0;y<d.height;y++){
   if(y%24===0){await yieldTask();check(signal);}
   for(let x=0;x<d.width;x++){const at=(y*d.width+x)*4,color=refractedColor((x+.5)/d.scale,(y+.5)/d.scale,treatment.primary,info.palette,{lightweight});for(let c=0;c<4;c++)result.data[at+c]=color[c];}
  }
  ctx.putImageData(result,0,0);const blob=await new Promise(resolve=>output.toBlob(resolve,'image/png'));check(signal);if(!blob)throw Error('Image presentation unavailable.');return {url:URL.createObjectURL(blob),bytes:d.width*d.height*4};
 }finally{output.width=output.height=1;}
}
const imageCache=createGardenImageCache({decodeSource,renderField,keyFor:fieldKey});
export const readImageAnalysis=(source,options)=>imageCache.readSource(source,options);
export const acquireRefractedImage=(source,region,treatment,options)=>imageCache.acquire(source,region,treatment,options);
export const retainRefractedImage=url=>imageCache.retainURL(url);
export const releaseRefractedImages=()=>imageCache.releaseAll();
export const retainGardenImages=()=>imageCache.retain();
export const gardenImageResources=()=>imageCache.resources();

export function colorFieldBackground(palette){const color=p=>`rgba(${p.slice(0,3).map(v=>Math.round(v)).join(',')},${p[3]/255})`;return `radial-gradient(ellipse at 50% 50%,transparent 10%,${color(palette[4])}),linear-gradient(135deg,${color(palette[2])},${color(palette[0])},${color(palette[3])})`;}
