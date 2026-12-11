// A small, deterministic visual heuristic for presentation, not a semantic
// model. No source pixels, embeddings or collection fields are rewritten.
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const linear=Array.from({length:256},(_,n)=>{const v=n/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
const luminance=(r,g,b)=>linear[Math.round(clamp(r,0,255))]*.2126+linear[Math.round(clamp(g,0,255))]*.7152+linear[Math.round(clamp(b,0,255))]*.0722;
function median(histogram,total){let mass=0;for(let i=0;i<256;i++){mass+=histogram[i];if(mass>=total/2)return i;}return 0;}

export function analyzeImage(pixels,width,height){
 const columns=Math.min(12,Math.max(1,width)),rows=Math.min(12,Math.max(1,height)),cells=Array.from({length:columns*rows},()=>({luminance:0,alpha:0,detail:0,saliency:0,count:0})),histograms=Array.from({length:3},()=>new Float64Array(256));
 let opacity=0,minX=width,minY=height,maxX=-1,maxY=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,a=pixels[i+3]/255;opacity+=a;for(let c=0;c<3;c++)histograms[c][pixels[i+c]]+=a;
  if(a>.08){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 }
 const middle=histograms.map(h=>median(h,opacity));
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,a=pixels[i+3]/255,cell=cells[Math.min(rows-1,Math.floor(y*rows/height))*columns+Math.min(columns-1,Math.floor(x*columns/width))];
  const right=(y*width+Math.min(width-1,x+1))*4,below=(Math.min(height-1,y+1)*width+x)*4;
  let difference=0,detail=0;for(let c=0;c<3;c++){difference+=Math.abs(pixels[i+c]-middle[c])/765;detail+=(Math.abs(pixels[i+c]-pixels[right+c])+Math.abs(pixels[i+c]-pixels[below+c]))/1530;}
  const alphaEdge=(Math.abs(pixels[i+3]-pixels[right+3])+Math.abs(pixels[i+3]-pixels[below+3]))/510;
  cell.count++;cell.alpha+=a;cell.luminance+=luminance(pixels[i],pixels[i+1],pixels[i+2])*a;cell.detail+=detail*a;
  cell.saliency+=(difference*.7+detail*.8+alphaEdge*.4)**2*a;
 }
 for(const cell of cells){cell.luminance=cell.alpha?cell.luminance/cell.alpha:0;cell.alpha/=cell.count||1;cell.detail/=cell.count||1;cell.saliency/=cell.count||1;delete cell.count;}
 const total=cells.reduce((sum,c)=>sum+c.saliency,0),peak=Math.max(0,...cells.map(c=>c.saliency)),threshold=Math.max(total/cells.length*1.7,peak*.18,.0025),seen=new Set(),components=[];
 for(let i=0;i<cells.length;i++){
  if(seen.has(i)||cells[i].saliency<threshold)continue;const pending=[i];seen.add(i);let mass=0,left=columns,right=0,top=rows,bottom=0;
  while(pending.length){const at=pending.pop(),x=at%columns,y=Math.floor(at/columns);mass+=cells[at].saliency;left=Math.min(left,x);right=Math.max(right,x+1);top=Math.min(top,y);bottom=Math.max(bottom,y+1);
   for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){if(nx<0||nx>=columns||ny<0||ny>=rows)continue;const next=ny*columns+nx;if(!seen.has(next)&&cells[next].saliency>=threshold){seen.add(next);pending.push(next);}}
  }
  const x=clamp((left-.4)/columns),y=clamp((top-.4)/rows),w=clamp((right+.4)/columns)-x,h=clamp((bottom+.4)/rows)-y;
  if(w*h<=.58&&mass>total*.1)components.push({x,y,width:w,height:h,mass});
 }
 const top=components.sort((a,b)=>b.mass-a.mass).slice(0,3);let subjects=top.reduce((sum,s)=>sum+s.mass,0)>=total*.6&&total>0?top.map(({mass,...bounds})=>bounds):[];
 // Transparent artwork has explicit content bounds; preserve its opaque extent
 // even when a low-contrast silhouette does not produce strong texture edges.
 if(opacity>0&&opacity/(width*height)<.9&&maxX>=minX)subjects=[{x:Math.max(0,minX-1)/width,y:Math.max(0,minY-1)/height,width:(Math.min(width,maxX+2)-Math.max(0,minX-1))/width,height:(Math.min(height,maxY+2)-Math.max(0,minY-1))/height}];
 return {version:1,subjects,subject:subjects.length===1?subjects[0]:null,grid:{columns,rows,cells},saliencyPeak:peak,opacity:opacity/(width*height||1)};
}

export function presentationMetric(info,treatment,rect){
 if(!info?.grid||!treatment)return {detail:0,saliency:0,luminance:0,maximumLuminance:0,subjectOverlap:0};
 const p=treatment.primary,g=info.grid;let detail=0,saliency=0,light=0,maximumLuminance=0;
 for(let y=0;y<3;y++)for(let x=0;x<5;x++){
  const u=(rect.x+(x+.5)*rect.width/5-p.x)/p.width,v=(rect.y+(y+.5)*rect.height/3-p.y)/p.height;
  const cell=u>=0&&u<=1&&v>=0&&v<=1?g.cells[Math.min(g.rows-1,Math.floor(v*g.rows))*g.columns+Math.min(g.columns-1,Math.floor(u*g.columns))]:null;
  // Transparent content may sit over Ink's light paper. Use that conservative
  // contrast case without changing the actual source or its alpha channel.
  const palette=info.palette?.[4],l=cell?cell.luminance*cell.alpha+1-cell.alpha:palette?luminance(...palette)*palette[3]/255+1-palette[3]/255:0;detail+=cell?.detail||0;saliency+=cell?(cell.saliency/(info.saliencyPeak||1)):0;light+=l;maximumLuminance=Math.max(maximumLuminance,l);
 }
 let overlap=0;for(const s of info.subjects||[]){const left=p.x+s.x*p.width,top=p.y+s.y*p.height,right=left+s.width*p.width,bottom=top+s.height*p.height;overlap+=Math.max(0,Math.min(rect.x+rect.width,right)-Math.max(rect.x,left))*Math.max(0,Math.min(rect.y+rect.height,bottom)-Math.max(rect.y,top));}
 return {detail:detail/15,saliency:saliency/15,luminance:light/15,maximumLuminance,subjectOverlap:clamp(overlap/(rect.width*rect.height||1))};
}
export function titleShade(metric){
 const l=clamp(metric.maximumLuminance+metric.detail*.8),srgb=l<=.0031308?l*12.92:1.055*l**(1/2.4)-.055;
 return clamp(1-.4/Math.max(.01,srgb)+.06,.22,.7);
}
