import {usableInteriors} from './organic-geometry.js';
import {presentationMetric,titleShade} from './image-analysis.js';
const graphemes=text=>typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(s=>s.segment):Array.from(text);
const wordSegmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'word'}):null;
function fitsWholeWords(text,width,measure){const words=wordSegmenter?[...wordSegmenter.segment(String(text))].filter(s=>s.isWordLike).map(s=>s.segment):String(text).split(/\s+/u);return words.every(word=>measure(word)<=width);}
export function wrapCompleteText(text,width,measure){
 const lines=[];for(const paragraph of String(text||'').split('\n')){let line='';for(const token of paragraph.split(/(\s+)/u).filter(Boolean)){
  if(measure(line+token)<=width){line+=token;continue;}if(line.trim()){lines.push(line.trimEnd());line='';}if(!token.trim())continue;
  if(measure(token)<=width){line=token;continue;}for(const glyph of graphemes(token)){if(line&&measure(line+glyph)>width){lines.push(line);line='';}line+=glyph;}
 }lines.push(line.trimEnd());}return lines;
}
export function bodyExcerpt(text,width,maxLines,measure){
 if(!text)return {text:'',lines:[],truncated:false};const lines=wrapCompleteText(text,width,measure);if(lines.length<=maxLines)return {text:lines.join('\n'),lines,truncated:false};if(maxLines<1)return {text:'…',lines:['…'],truncated:true};const visible=lines.slice(0,maxLines),last=graphemes(visible.at(-1).trimEnd());while(last.length&&measure(last.join('')+'…')>width)last.pop();visible[visible.length-1]=last.join('').trimEnd()+'…';return {text:visible.join('\n'),lines:visible,truncated:true};
}
// No ellipses or clipped lines in a header. An unsuitable interior produces an
// external presentation request, independently of the Spark's layout/weight.
export function layoutTextContent(region,{title,body='',measure,scale=1}={}){
 const interiors=usableInteriors(region,16),fallback=usableInteriors(region,7),candidates=interiors.length?interiors:fallback,bodySize=16*scale,bodyLine=bodySize*1.6;
 for(const font of [22,20,18,16].map(n=>n*scale))for(const interior of candidates){
  if(interior.width<Math.min(144*scale,region.width-32)||!fitsWholeWords(title,interior.width,t=>measure(t,font,'Georgia')))continue;
  const lines=wrapCompleteText(title,interior.width,t=>measure(t,font,'Georgia')),titleHeight=lines.length*font*1.2,gap=body?12*scale:0,reserve=body?bodyLine:0;
  if(titleHeight+gap+reserve>interior.height)continue;const excerpt=bodyExcerpt(body,interior.width,Math.floor((interior.height-titleHeight-gap)/bodyLine),t=>measure(t,bodySize,'Arial'));
  return {interior,header:{text:lines.join('\n'),lines,fontSize:font,lineHeight:font*1.2,height:titleHeight},body:excerpt,bodySize,bodyLine,external:false};
 }
 const interior=candidates[0]||{x:8,y:8,width:Math.max(24,region.width-16),height:Math.max(24,region.height-16)},excerpt=bodyExcerpt(body,interior.width,Math.floor(interior.height/bodyLine),t=>measure(t,bodySize,'Arial'));
 return {interior,header:null,body:excerpt,bodySize,bodyLine,external:true};
}
export function layoutImageHeader(region,{title,measure,scale=1,presentation=null,appearance='on-focus'}={}){
 const candidates=usableInteriors(region,16),placements=[];
 for(const font of [22,20,18,16].map(n=>n*scale))for(const interior of candidates){
  if(interior.width<144*scale||!fitsWholeWords(title,interior.width,t=>measure(t,font,'Georgia')))continue;
  const lines=wrapCompleteText(title,interior.width,t=>measure(t,font,'Georgia')),lineHeight=font*1.25,height=lines.length*lineHeight;
  // Stay on the image edge. Small thumbnails may use two readable lines;
  // longer content receives a bounded reading strip on the same card.
  if(lines.length>3||height>interior.height||height>region.height*(region.height<160?.4:.28))continue;
  const width=Math.min(interior.width,Math.ceil(Math.max(...lines.map(line=>measure(line,font,'Georgia'))))+2);
  for(const edge of ['bottom','top'])for(const align of ['left','right']){
   const x=align==='left'?interior.x:interior.x+interior.width-width,y=edge==='bottom'?interior.y+interior.height-height:interior.y;
   const distance=edge==='bottom'?region.height-y-height:y,side=align==='left'?x:region.width-x-width,metric=presentationMetric(presentation?.info,presentation?.treatment,{x,y,width,height}),imageCost=metric.subjectOverlap*200+metric.saliency*30+metric.detail*50;
   placements.push({kind:'integrated',x,y,width,height,lines,fontSize:font,lineHeight,edge,align,shade:titleShade(metric),subjectOverlap:metric.subjectOverlap,cost:imageCost+distance*.6+side*.2+height*.35+(edge==='top'?7:0)+(align==='right'?2:0)+(22*scale-font)*3});
  }
 }
 const best=placements.sort((a,b)=>a.cost-b.cost)[0];if(best){const {cost,subjectOverlap,...placement}=best;return placement;}
 {
  const fontSize=16*scale,lineHeight=fontSize*1.25,padding=4;
  for(const interior of candidates){
   if(interior.width<144*scale||interior.height<lineHeight+padding*2||!fitsWholeWords(title,interior.width-padding*2,t=>measure(t,fontSize,'Georgia')))continue;
   const height=lineHeight+padding*2,x=interior.x,y=interior.y+interior.height-height,width=interior.width,metric=presentationMetric(presentation?.info,presentation?.treatment,{x,y,width,height});
   return {kind:'integrated',scrollable:true,x,y,width,height,fontSize,lineHeight,padding,lines:wrapCompleteText(title,width-padding*2,t=>measure(t,fontSize,'Georgia')),shade:titleShade(metric),edge:'bottom',align:'left'};
  }
 }
 return {kind:'external',title};
}
// A focus fallback remains attached to its Spark, including when only part of
// the card is visible. It never searches unrelated free space on the screen.
export function attachedHeaderLayout({title,region,anchor,viewport,measure,scale=1,image=true,presentation=null}){
 const fontSize=16*scale,lineHeight=fontSize*1.25,padding=Math.min(4,Math.max(0,(viewport.height-lineHeight-8)/2)),marginX=Math.min(8,viewport.width/4),marginY=Math.min(4,Math.max(0,(viewport.height-lineHeight)/2)),v={left:Math.max(anchor.left,viewport.left),top:Math.max(anchor.top,viewport.top),right:Math.min(anchor.right??anchor.left+anchor.width,viewport.left+viewport.width),bottom:Math.min(anchor.bottom??anchor.top+anchor.height,viewport.top+viewport.height)};
 const interiors=usableInteriors(region,6).map(r=>({x:Math.max(anchor.left+r.x,v.left),y:Math.max(anchor.top+r.y,v.top),right:Math.min(anchor.left+r.x+r.width,v.right),bottom:Math.min(anchor.top+r.y+r.height,v.bottom)})).map(r=>({...r,width:r.right-r.x,height:r.bottom-r.y})).filter(r=>r.width>=144*scale&&r.height>=lineHeight+padding*2&&fitsWholeWords(title,r.width-padding*2,t=>measure(t,fontSize,'Georgia')));
 let box;
 if(interiors.length){const r=interiors.sort((a,b)=>b.width*b.height-a.width*a.height)[0],rows=Math.max(1,Math.min(2,Math.floor((r.height*.3-padding*2)/lineHeight))),height=rows*lineHeight+padding*2;box={x:r.x,y:r.bottom-height,width:r.width,height};}
 else{const width=Math.min(Math.max(1,viewport.width-marginX*2),Math.max(240*scale,Math.min(anchor.width-12,390*scale))),lines=wrapCompleteText(title,width-padding*2,t=>measure(t,fontSize,'Georgia')),rows=Math.max(1,Math.min(2,lines.length,Math.floor((v.bottom-v.top-padding*2)/lineHeight))),height=Math.min(viewport.height-marginY*2,rows*lineHeight+padding*2),gutter=Math.min(marginY,Math.max(0,v.bottom-v.top-height));box={x:Math.max(viewport.left+marginX,Math.min(v.left,viewport.left+viewport.width-width-marginX)),y:Math.max(viewport.top+marginY,Math.min(v.bottom-height-gutter,viewport.top+viewport.height-height-marginY)),width,height};}
 const lines=wrapCompleteText(title,box.width-padding*2,t=>measure(t,fontSize,'Georgia')),metric=presentationMetric(presentation?.info,presentation?.treatment,{x:box.x-anchor.left,y:box.y-anchor.top,width:box.width,height:box.height});
 return {...box,kind:image?'integrated attached':'attached text',fontSize,lineHeight,padding,lines,scrollable:lines.length*lineHeight>box.height-padding*2,hasAction:false,shade:titleShade(metric)};
}
