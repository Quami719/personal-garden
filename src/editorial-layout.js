const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
export const EDITORIAL_LAYOUT_VERSION=2;
export function editorialColumns(width){return width<520?1:width<760?2:width<1040?3:4;}
const templateCache=new Map();
// A spread is composed as a whole. Every rectangle meets a shared row or
// column edge; the next card always occupies the next reading-order opening.
function templates(columns,rows){
 const key=columns+':'+rows;if(templateCache.has(key))return templateCache.get(key);
 const result=[],occupied=Array(columns*rows).fill(false);
 function fill(slots=[]){
  const index=occupied.indexOf(false);if(index<0){result.push(slots);return;}
  const x=index%columns,y=Math.floor(index/columns);
  for(const height of [1,2])for(const width of [1,2]){
   if(x+width>columns||y+height>rows)continue;
   const cells=[];for(let r=y;r<y+height;r++)for(let c=x;c<x+width;c++)cells.push(r*columns+c);
   if(cells.some(cell=>occupied[cell]))continue;
   cells.forEach(cell=>occupied[cell]=true);fill([...slots,{column:x,row:y,span:width,rowSpan:height}]);cells.forEach(cell=>occupied[cell]=false);
  }
 }
 fill();templateCache.set(key,result);return result;
}
function evaluate(cards,index,slots,config){
 if(index+slots.length>cards.length)return null;
 const {unit,gap,cell}=config;
 let cost=0,height=cell,blank=0;
 for(let n=0;n<slots.length;n++){
  const slot=slots[n],card=cards[index+n],size=card.sizes[slot.span];if(!size)return null;
  height=Math.max(height,(size.minHeight-gap*(slot.rowSpan-1))/slot.rowSpan);
 }
 const rectangles=slots.map((slot,n)=>{
  const card=cards[index+n],width=unit*slot.span+gap*(slot.span-1),h=height*slot.rowSpan+gap*(slot.rowSpan-1),cells=slot.span*slot.rowSpan;
  const target=[0,1,1.25,2,3.5][card.tier]||1;
  cost+=Math.log(cells/target)**2*3;
  if(card.type==='image'){
   // Significant pictures need usable width, rather than a narrow poster
   // stretched alongside a stack of oversized text headings.
   if(card.tier>=3&&slot.span===1)cost+=1.4;
   const imageArea=Math.max(50,h-88),ratio=width/imageArea;
   cost+=Math.abs(Math.log(ratio/(card.aspect||1.45)))*.22;
  // Owner-approved compact text treatment: a strong note may be wide, while
  // additional vertical space must earn its place in the complete spread.
  }else if(slot.rowSpan>1)cost+=2.4;
  const natural=card.sizes[slot.span].height;blank+=Math.max(0,h-natural)*width;
  return {id:card.id,x:slot.column*(unit+gap),y:slot.row*(height+gap),width,height:h,area:width*h,tier:card.tier,score:card.score};
 });
 // Shared scale within a spread makes the difference between neighboring
 // weights visible without turning a single note into a full-width banner.
 for(let a=0;a<rectangles.length;a++)for(let b=a+1;b<rectangles.length;b++){
  const x=rectangles[a],y=rectangles[b];if(Math.abs(x.score-y.score)>.08&&(x.score-y.score)*(x.area-y.area)<0)cost+=2*Math.abs(x.score-y.score);
 }
 const rows=Math.max(...slots.map(slot=>slot.row+slot.rowSpan));
 return {rectangles,count:slots.length,height:height*rows+gap*(rows-1),cost:cost/slots.length,blankArea:blank,pattern:slots.map(slot=>`${slot.span}x${slot.rowSpan}`).join('-')};
}
export function composeEditorial(cards,{width,columns=editorialColumns(width),gap=20}={}){
 if(!cards.length)return {rectangles:[],height:0,groups:[],blankArea:0};
 const unit=(width-gap*(columns-1))/columns,cell=clamp(unit*.68,170,235),config={unit,gap,cell},cache=new Map();
 const choices=index=>{
  if(!cache.has(index)){
   const remaining=cards.length-index,result=[];
   for(const rows of [1,2])for(const slots of templates(columns,rows)){const choice=evaluate(cards,index,slots,config);if(choice)result.push(choice);}
   // Incomplete final rows keep supporting cards compact, with honest trailing
   // whitespace rather than inflating their content to fill the whole width.
   if(remaining>0&&remaining<columns)for(let used=remaining;used<columns;used++)for(const slots of templates(used,1).filter(slots=>slots.length===remaining)){const choice=evaluate(cards,index,slots,config);if(choice)result.push(choice);}
   cache.set(index,result);
  }return cache.get(index);
 };
 const rectangles=[],groups=[];let index=0,y=0,blankArea=0;
 while(index<cards.length){let best,value=Infinity;
  for(const candidate of choices(index)){
   const next=choices(index+candidate.count),future=next.length?Math.min(...next.map(option=>option.cost))*.35:0;
   // Favor a complete two-row spread when it expresses the same significance;
   // do not repeat one oversized feature beside a pile of unrelated slivers.
   const score=candidate.cost+future+(candidate.count===1&&columns>1?.25:0);
   if(score<value-1e-9){best=candidate;value=score;}
  }
  if(!best)throw Error('No readable editorial arrangement.');
  rectangles.push(...best.rectangles.map(rect=>({...rect,y:rect.y+y})));groups.push({start:index,count:best.count,y,height:best.height,pattern:best.pattern,cost:best.cost});blankArea+=best.blankArea;y+=best.height+gap;index+=best.count;
 }
 return {rectangles,height:y-gap,groups,blankArea,columns,gap};
}
export function measureEditorial(nodes,columns,unit,gap){
 const cards=nodes.map(node=>({id:node.dataset.id,type:node.classList.contains('image')?'image':node.classList.contains('link')?'link':'note',score:Number(node.dataset.score)||0,tier:Number(node.dataset.tier)||1,aspect:Number(node.dataset.aspect)||1.45,sizes:{}}));
 for(let span=1;span<=Math.min(columns,2);span++){
  const width=unit*span+gap*(span-1);
  nodes.forEach((node,n)=>{node.querySelector('p')?.style.removeProperty('display');node.style.width=width+'px';node.style.height='auto';node.style.setProperty('--excerpt-lines',cards[n].tier>=3?4:2);});
  nodes.forEach((node,n)=>{const copy=node.querySelector('.card-copy'),title=node.querySelector('h2'),body=node.querySelector('p'),style=getComputedStyle(copy),padding=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom),titleHeight=title.offsetHeight+parseFloat(getComputedStyle(title).marginBottom||0),bodyMin=body&&getComputedStyle(body).display!=='none'?Math.min(body.offsetHeight,parseFloat(getComputedStyle(body).lineHeight)*2):0;cards[n].sizes[span]={height:node.offsetHeight,minHeight:padding+titleHeight+bodyMin+(cards[n].type==='image'?80:0)};});
 }
 return cards;
}
export function fitEditorialExcerpts(nodes){
 const fits=[];
 for(const node of nodes){const body=node.querySelector('p'),copy=node.querySelector('.card-copy');if(!body||!copy||getComputedStyle(body).display==='none')continue;const style=getComputedStyle(copy),title=copy.querySelector('h2'),available=copy.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-title.offsetHeight-parseFloat(getComputedStyle(title).marginBottom||0),lineHeight=parseFloat(getComputedStyle(body).lineHeight),preferred=Number(node.style.getPropertyValue('--excerpt-lines'))||2;fits.push({node,body,lines:Math.max(0,Math.min(preferred,Math.floor((available+.25)/lineHeight)))});}
 for(const {node,body,lines} of fits){if(lines===0)body.style.display='none';else node.style.setProperty('--excerpt-lines',lines);}
}
