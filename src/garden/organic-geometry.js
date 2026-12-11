// Capacity-constrained power allocation, then an orthogonal shared-boundary
// refinement. Neither the partition nor the presentation changes engine scores.
export const ORGANIC_GEOMETRY_VERSION=4;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const key=(a,b)=>[a,b].sort().join('|');
const hash=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.codePointAt(0),16777619);return (n>>>0)/4294967296;};
export function polygonArea(points){let area=0;for(let i=0;i<points.length;i++)area+=cross(points[i],points[(i+1)%points.length]);return area/2;}
function centroid(points){let x=0,y=0,total=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],c=cross(a,b);x+=(a[0]+b[0])*c;y+=(a[1]+b[1])*c;total+=c;}return total?[x/(3*total),y/(3*total)]:[0,0];}
function clip(points,a,b,c){const out=[];for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length],u=a*p[0]+b*p[1]-c,v=a*q[0]+b*q[1]-c;if(u<=1e-8)out.push(p);if((u<0)!==(v<0)){const t=u/(u-v);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}}return out;}
function cellsFor(seeds,powers,width,height){return seeds.map((s,i)=>{let p=[[0,0],[width,0],[width,height],[0,height]];for(let j=0;j<seeds.length&&p.length;j++){if(i===j)continue;const q=seeds[j];p=clip(p,2*(q[0]-s[0]),2*(q[1]-s[1]),q[0]**2+q[1]**2-s[0]**2-s[1]**2+powers[i]-powers[j]);}return p;});}
function solve(matrix,vector){const a=matrix.map((row,i)=>[...row,vector[i]]),n=a.length;for(let c=0;c<n;c++){let pivot=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[pivot][c]))pivot=r;[a[c],a[pivot]]=[a[pivot],a[c]];if(Math.abs(a[c][c])<1e-10)return null;const divisor=a[c][c];for(let j=c;j<=n;j++)a[c][j]/=divisor;for(let r=0;r<n;r++)if(r!==c){const m=a[r][c];for(let j=c;j<=n;j++)a[r][j]-=m*a[c][j];}}return a.map(row=>row[n]);}
export function weightedPowerDiagram(seeds,targets,width,height){
 const n=seeds.length;if(!n)return {cells:[],powers:[],error:0};let powers=Array(n).fill(0),cells=cellsFor(seeds,powers,width,height);const total=width*height,desired=targets.map(t=>t*total),error=p=>p.reduce((sum,cell,i)=>sum+Math.abs(Math.abs(polygonArea(cell))-desired[i]),0)/total;
 for(let iteration=0;iteration<28&&error(cells)>.002;iteration++){
  const areas=cells.map(p=>Math.abs(polygonArea(p))),epsilon=total*1e-5,jacobian=Array.from({length:n-1},()=>Array(n-1).fill(0));
  for(let j=0;j<n-1;j++){const next=powers.slice();next[j]+=epsilon;const changed=cellsFor(seeds,next,width,height);for(let i=0;i<n-1;i++)jacobian[i][j]=(Math.abs(polygonArea(changed[i]))-areas[i])/epsilon;}
  let delta=solve(jacobian,desired.slice(0,-1).map((v,i)=>v-areas[i]));if(!delta)delta=desired.slice(0,-1).map((v,i)=>(v-areas[i])*.35);delta.push(0);let accepted=false;
  for(let scale=1;scale>=1/128;scale/=2){const next=powers.map((v,i)=>v+delta[i]*scale),candidate=cellsFor(seeds,next,width,height);if(error(candidate)<error(cells)){powers=next;cells=candidate;accepted=true;break;}}
  if(!accepted)break;
 }
 return {cells,powers,error:error(cells)};
}
function desiredAspect(card){return card.image?clamp(card.aspect||1.3,.6,2.3):card.type==='link'?1.5:1.15;}
function readingPenalty(card,box,minimumTextWidth){
 if(card.image)return Math.max(0,104-box.width)**2/250;
 // Preserve weighted area by changing orientation, rather than squeezing
 // prose into a tall ribbon or shrinking type to compensate for the shape.
 return Math.max(0,minimumTextWidth-box.width)**2/90+Math.max(0,110-box.height)**2/70+Math.max(0,box.height/box.width-2.8)**2*5;
}
function floorplan(items,box,seeds,factors,relationships,result,topology=null){
 if(items.length===1){const id=items[0],card=factors.cards[id],ratio=box.width/box.height/desiredAspect(card),crop=1-Math.min(ratio,1/ratio),fillPenalty=card.image&&crop>.22?8+(crop-.22)**2*50:0;result.set(id,{...box});return {leaf:id,cost:(Math.log(ratio)**2*(card.image?3:1)+fillPenalty)*factors[id]+readingPenalty(card,box,factors.minimumTextWidth)+Math.max(0,80-box.height)**2/250};}
 const total=items.reduce((s,i)=>s+factors[i],0),choices=[];let best;
 if(topology){const ratio=topology.partitions[0].reduce((s,i)=>s+factors[i],0)/total,A={...box},B={...box};if(topology.axis==='x'){A.width*=ratio;B.x+=A.width;B.width-=A.width;}else{A.height*=ratio;B.y+=A.height;B.height-=A.height;}best={axis:topology.axis,partitions:topology.partitions,boxes:[A,B]};}
 else for(const axis of ['x','y']){
  const ordered=items.slice().sort((a,b)=>seeds[a][axis==='x'?0:1]-seeds[b][axis==='x'?0:1]||a-b);let left=0;
  for(let k=1;k<ordered.length;k++){
   left+=factors[ordered[k-1]];const ratio=left/total,A={...box},B={...box};if(axis==='x'){A.width=box.width*ratio;B.x+=A.width;B.width-=A.width;}else{A.height=box.height*ratio;B.y+=A.height;B.height-=A.height;}
   const partitions=[ordered.slice(0,k),ordered.slice(k)],boxes=[A,B];let cost=.08*Math.abs(k-ordered.length/2)/ordered.length;
   for(let side=0;side<2;side++){const ids=partitions[side],r=boxes[side],aspect=r.width/r.height,ideal=ids.reduce((s,i)=>s+desiredAspect(factors.cards[i]),0)/ids.length;
    if(ids.length===1)cost+=Math.abs(Math.log(aspect/ideal))*.75+readingPenalty(factors.cards[ids[0]],r,factors.minimumTextWidth)*.25;
    else cost+=Math.max(0,Math.abs(Math.log(aspect/ideal))-.65)*.55;
    const minimum=Math.min(r.width,r.height);if(minimum<88)cost+=(88-minimum)/5;
   }
   const set=new Set(partitions[0]);for(const a of partitions[0])for(const b of partitions[1])cost+=(relationships.get(key(factors.cards[a].id,factors.cards[b].id))||0)*.22;
   // The power-cell centroids govern spatial order, while exact capacities
   // govern the areas of the subsequent rectilinear allocation.
   for(const i of ordered){const p=seeds[i],isLeft=set.has(i);cost+=Math.max(0,(isLeft?1:-1)*((axis==='x'?p[0]-box.x:p[1]-box.y)-(axis==='x'?A.width:A.height)))/(axis==='x'?box.width:box.height)*.2;}
   choices.push({axis,partitions,boxes,cost});
  }
 }
 if(topology)return {axis:best.axis,partitions:best.partitions,children:best.partitions.map((ids,i)=>floorplan(ids,best.boxes[i],seeds,factors,relationships,result,topology.children[i]))};
 // Compare complete candidate sub-compositions, not just an attractive first
 // split. This lets a panoramic photograph inherit a genuinely broad region.
 const beam=['x','y'].flatMap(axis=>choices.filter(c=>c.axis===axis).sort((a,b)=>a.cost-b.cost).slice(0,2));let winner;
 for(const candidate of beam){const map=new Map(),children=candidate.partitions.map((ids,i)=>floorplan(ids,candidate.boxes[i],seeds,factors,relationships,map)),cost=children.reduce((s,c)=>s+c.cost,0)+candidate.cost*.04;
  if(!winner||cost<winner.cost){winner={axis:candidate.axis,partitions:candidate.partitions,children,cost,map};}}
 for(const [id,rect] of winner.map)result.set(id,rect);return {axis:winner.axis,partitions:winner.partitions,children:winner.children,cost:winner.cost};
}
function orientPoint(point,width,height,turn){return turn===90?[point[1]/height*width,(1-point[0]/width)*height]:turn===270?[(1-point[1]/height)*width,point[0]/width*height]:point;}
function initialFloorplan(group,width,height,centers,capacities,relationships){
 const items=group.map((_,i)=>i),box={x:0,y:0,width,height},map=new Map();let tree=floorplan(items,box,centers,capacities,relationships,map),best={tree,map,orientation:0};
 // Only explore alternatives when the initial construction would make an
 // image mostly peripheral color or reduce its intact picture to a thumbnail.
 // These are orientations of this collection's allocation, not layout presets.
 const needsAlternative=group.length>1&&group.some((card,i)=>{
  if(!card.image)return false;const r=map.get(i),aspect=card.aspect||1.3,ratio=r.width/r.height/aspect,w=Math.min(Math.max(1,r.width-24),Math.max(1,r.height-24)*aspect),h=w/aspect;
  return 1-Math.min(ratio,1/ratio)>.55||Math.max(w,h)<112;
 });
 if(needsAlternative)for(const orientation of [90,270]){
  const candidate=new Map(),oriented=centers.map(p=>orientPoint(p,width,height,orientation)),proposal=floorplan(items,box,oriented,capacities,relationships,candidate);
  if(proposal.cost<best.tree.cost)best={tree:proposal,map:candidate,orientation};
 }
 return best;
}
function interfaces(rectangles,cards,relationships,styles=null){
 const edges=[];for(let a=0;a<rectangles.length;a++)for(let b=a+1;b<rectangles.length;b++){
  const A=rectangles[a],B=rectangles[b];let axis,at,from,to,negative,positive;
  if(Math.abs(A.x+A.width-B.x)<1e-5||Math.abs(B.x+B.width-A.x)<1e-5){axis='vertical';at=Math.max(A.x,B.x);from=Math.max(A.y,B.y);to=Math.min(A.y+A.height,B.y+B.height);negative=A.x<B.x?a:b;positive=negative===a?b:a;}
  else if(Math.abs(A.y+A.height-B.y)<1e-5||Math.abs(B.y+B.height-A.y)<1e-5){axis='horizontal';at=Math.max(A.y,B.y);from=Math.max(A.x,B.x);to=Math.min(A.x+A.width,B.x+B.width);negative=A.y<B.y?a:b;positive=negative===a?b:a;}
  if(axis&&to-from>1e-5)edges.push({id:'interface-'+a+'-'+b,axis,at,from,to,negative,positive,kind:'straight',points:[],strength:relationships.get(key(cards[a].id,cards[b].id))||0});
 }
 const busy=new Set(),junctions=new Map();let shaped=0;for(const edge of edges.slice().sort((a,b)=>(b.to-b.from)*(1+b.strength*.3)-(a.to-a.from)*(1+a.strength*.3))){
  const retainedStyle=styles?.find(s=>s.id===edge.id);if(styles&&!retainedStyle)continue;
  const A=rectangles[edge.negative],B=rectangles[edge.positive],length=edge.to-edge.from,depth=edge.axis==='vertical'?Math.min(A.width,B.width):Math.min(A.height,B.height);
  if(shaped>=Math.max(1,Math.floor(rectangles.length/3))||busy.has(edge.negative)||busy.has(edge.positive)||!retainedStyle&&(length<150||depth<100))continue;
  const vertical=edge.axis==='vertical',alignedStart=Math.abs((vertical?A.y:A.x)-edge.from)<1e-5&&Math.abs((vertical?B.y:B.x)-edge.from)<1e-5,alignedEnd=Math.abs((vertical?A.y+A.height:A.x+A.width)-edge.to)<1e-5&&Math.abs((vertical?B.y+B.height:B.x+B.width)-edge.to)<1e-5;
  const continuation=t=>edges.some(e=>e!==edge&&e.axis===edge.axis&&Math.abs(e.at-edge.at)<1e-5&&(Math.abs(e.from-t)<1e-5||Math.abs(e.to-t)<1e-5));
  const startEligible=alignedStart&&!continuation(edge.from),endEligible=alignedEnd&&!continuation(edge.to),atStart=retainedStyle?retainedStyle.atStart:startEligible,atEnd=retainedStyle?!retainedStyle.atStart:endEligible;if(atStart&&!startEligible||atEnd&&!endEligible||!atStart&&!atEnd)continue;
  const amplitude=Math.min(depth*.22,length*.17,86),radius=Math.min(amplitude*.92,length*.14);if(!retainedStyle&&amplitude<16)continue;
  edge.kind=retainedStyle?.kind||(length>235&&(cards[edge.negative].image||cards[edge.positive].image)?'curved':'stepped');edge.radius=edge.kind==='curved'?radius:0;edge.atStart=atStart;
  const along=atStart?[0,.48,.48,1]:[0,.52,.52,1],offset=atStart?[amplitude,amplitude,0,0]:[0,0,amplitude,amplitude];edge.points=along.map((t,i)=>vertical?[edge.at+offset[i],edge.from+t*length]:[edge.from+t*length,edge.at+offset[i]]);
  const original=vertical?[edge.at,atStart?edge.from:edge.to]:[atStart?edge.from:edge.to,edge.at];junctions.set(original.map(v=>v.toFixed(5)).join(','),atStart?edge.points[0]:edge.points.at(-1));
  busy.add(edge.negative);busy.add(edge.positive);shaped++;
 }
 edges.junctions=junctions;return edges;
}
function outline(rect,index,edges){
 const sides=[{axis:'horizontal',at:rect.y,from:rect.x,to:rect.x+rect.width,reverse:false},{axis:'vertical',at:rect.x+rect.width,from:rect.y,to:rect.y+rect.height,reverse:false},{axis:'horizontal',at:rect.y+rect.height,from:rect.x,to:rect.x+rect.width,reverse:true},{axis:'vertical',at:rect.x,from:rect.y,to:rect.y+rect.height,reverse:true}],points=[],radii=[];
 for(const side of sides){let segments=edges.filter(e=>e.axis===side.axis&&Math.abs(e.at-side.at)<1e-5&&(e.negative===index||e.positive===index)).sort((a,b)=>a.from-b.from),nodes=[];const p=t=>{const point=side.axis==='vertical'?[side.at,t]:[t,side.at];return edges.junctions.get(point.map(v=>v.toFixed(5)).join(','))||point;};nodes.push({p:p(side.from),r:0});for(const edge of segments){if(edge.kind==='straight')continue;for(let i=0;i<edge.points.length;i++)nodes.push({p:edge.points[i],r:i&&i<edge.points.length-1?edge.radius:0});}nodes.push({p:p(side.to),r:0});if(side.reverse)nodes.reverse();for(const node of nodes){if(points.length&&distance(points.at(-1),node.p)<1e-5){radii[radii.length-1]=Math.max(radii.at(-1),node.r);continue;}points.push(node.p);radii.push(node.r);}}
 if(distance(points[0],points.at(-1))<1e-5){points.pop();radii.pop();}
 // Remove collinear junctions, but retain every shared curved turn.
 let changed=true;while(changed&&points.length>4){changed=false;for(let i=0;i<points.length;i++){const a=points[(i+points.length-1)%points.length],p=points[i],b=points[(i+1)%points.length];if(Math.abs(cross([p[0]-a[0],p[1]-a[1]],[b[0]-p[0],b[1]-p[1]]))<1e-5){points.splice(i,1);radii.splice(i,1);changed=true;break;}}}
 return {points,radii};
}
function roundedInset(outline,inset){
 const base=outline.points,n=base.length,points=[],radii=[];
 for(let i=0;i<n;i++){const a=base[(i+n-1)%n],p=base[i],b=base[(i+1)%n],u=[(p[0]-a[0])/distance(p,a),(p[1]-a[1])/distance(p,a)],v=[(b[0]-p[0])/distance(p,b),(b[1]-p[1])/distance(p,b)];points.push([p[0]+(-u[1]-v[1])*inset,p[1]+(u[0]+v[0])*inset]);radii.push(outline.radii[i]?Math.max(0,outline.radii[i]-Math.sign(cross(u,v))*inset):0);}
 const box={x:Math.min(...points.map(p=>p[0])),y:Math.min(...points.map(p=>p[1]))};box.width=Math.max(...points.map(p=>p[0]))-box.x;box.height=Math.max(...points.map(p=>p[1]))-box.y;
 let path='',area=Math.abs(polygonArea(points));const samples=[];
 for(let i=0;i<n;i++){const p=points[i],a=points[(i+n-1)%n],b=points[(i+1)%n],u=[(p[0]-a[0])/distance(p,a),(p[1]-a[1])/distance(p,a)],v=[(b[0]-p[0])/distance(p,b),(b[1]-p[1])/distance(p,b)],sign=Math.sign(cross(u,v)),r=Math.min(radii[i],distance(p,a)*.45,distance(p,b)*.45),start=[p[0]-u[0]*r,p[1]-u[1]*r],end=[p[0]+v[0]*r,p[1]+v[1]*r],xy=q=>(q[0]-box.x).toFixed(3)+' '+(q[1]-box.y).toFixed(3);
  path+=(i?'L':'M')+xy(start);samples.push([start[0]-box.x,start[1]-box.y]);if(r>.01){path+='A'+r.toFixed(3)+' '+r.toFixed(3)+' 0 0 '+(sign>0?1:0)+' '+xy(end);const center=[start[0]+v[0]*r,start[1]+v[1]*r],theta=Math.atan2(start[1]-center[1],start[0]-center[0]),steps=Math.max(4,Math.ceil(r/5));for(let j=1;j<=steps;j++){const t=theta+sign*Math.PI/2*j/steps;samples.push([center[0]+Math.cos(t)*r-box.x,center[1]+Math.sin(t)*r-box.y]);}area-=sign*(1-Math.PI/4)*r*r;}
 }
 return {...box,path:path+'Z',points:samples,area,centerPoints:base,curved:radii.some(r=>r>0)};
}
export function containsPoint(points,x,y){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export function boundaryDistance(points,x,y){let minimum=Infinity;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);minimum=Math.min(minimum,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy));}return minimum;}
const interiorCache=new WeakMap();
export function usableInteriors(region,padding=16){
 let cache=interiorCache.get(region);if(!cache){cache=new Map();interiorCache.set(region,cache);}if(cache.has(padding))return cache.get(padding);
 const step=Math.max(8,Math.min(18,region.width/28,region.height/30)),nx=Math.floor(region.width/step),ny=Math.floor(region.height/step),heights=Array(nx).fill(0),candidates=[];
 for(let y=0;y<ny;y++){
  for(let x=0;x<nx;x++){const px=(x+.5)*step,py=(y+.5)*step;heights[x]=containsPoint(region.points,px,py)&&boundaryDistance(region.points,px,py)>=padding+step*.72?heights[x]+1:0;}
  const stack=[];for(let x=0;x<=nx;x++){const h=x===nx?0:heights[x];let start=x;while(stack.length&&stack.at(-1).h>h){const previous=stack.pop();start=previous.x;if(previous.h){const r={x:previous.x*step,y:(y-previous.h+1)*step,width:(x-previous.x)*step,height:previous.h*step};if(r.width>=48&&r.height>=32)candidates.push(r);}}if(!stack.length||stack.at(-1).h<h)stack.push({x:start,h});}
 }
 const result=[];for(const r of candidates.sort((a,b)=>b.width*b.height-a.width*a.height)){if(result.some(q=>r.x>=q.x&&r.y>=q.y&&r.x+r.width<=q.x+q.width&&r.y+r.height<=q.y+q.height))continue;result.push(r);if(result.length===10)break;}cache.set(padding,result);return result;
}
export function organicScale(cards,width){const groupSize=Math.min(cards.length,width<520?4:width<900?6:8)||1,meanFactor=cards.reduce((s,c)=>s+(.65+3.35*clamp(c.score||0,0,1)),0)/(cards.length||1),meanAspect=cards.reduce((s,c)=>s+desiredAspect(c),0)/(cards.length||1);return {groupSize,unitArea:width*(width<520?145:clamp(width*(.36+.1/(meanAspect||1)),310,760)/groupSize)/(meanFactor||1)};}
export function composeOrganic(cards,{width,gap=12,relationships=new Map(),referenceScale=null}={}){
 if(!cards.length||width<=0)return {rectangles:[],groups:[],height:0,interfaces:[],version:ORGANIC_GEOMETRY_VERSION};
 const {groupSize,unitArea}=referenceScale||organicScale(cards,width),rectangles=[],groups=[],allEdges=[],allFactors=cards.map(c=>.65+3.35*clamp(c.score||0,0,1));let offset=0;
 for(let start=0;start<cards.length;){let count=Math.min(groupSize,cards.length-start);if(cards.length-start-count===1)count++;const group=cards.slice(start,start+count),factors=allFactors.slice(start,start+count),sum=factors.reduce((a,b)=>a+b,0),height=sum*unitArea/width,target=factors.map(f=>f/sum);
  let seeds=group.map((c,i)=>{const angle=i*2.3999632297,rad=.16+.25*Math.sqrt((i+.5)/count);return [width*(.5+Math.cos(angle)*rad)+hash(c.id)*.5,height*(.5+Math.sin(angle)*rad)+hash(c.id+'y')*.5];});
  // Affinity influences spatial neighbors without touching relationship values.
  for(let pass=0;pass<3;pass++)seeds=seeds.map((p,i)=>{let x=p[0],y=p[1],mass=1;for(let j=0;j<count;j++){if(i===j)continue;const affinity=relationships.get(key(group[i].id,group[j].id))||0;x+=seeds[j][0]*affinity*.12;y+=seeds[j][1]*affinity*.12;mass+=affinity*.12;}return [x/mass+i*.001,y/mass+i*.001];});
  const power=weightedPowerDiagram(seeds,target,width,height),centers=power.cells.map((p,i)=>p.length?centroid(p):seeds[i]);let capacities=factors.slice(),regions,edges,raw,topology=null,styles=null,allocationOrientation=0;
  for(let refinement=0;refinement<9;refinement++){
   capacities.cards=group;capacities.minimumTextWidth=Math.min(224,width*.72);let map;
   if(!topology){const initial=initialFloorplan(group,width,height,centers,capacities,relationships);topology=initial.tree;map=initial.map;allocationOrientation=initial.orientation;}
   else {map=new Map();topology=floorplan(group.map((_,i)=>i),{x:0,y:0,width,height},centers,capacities,relationships,map,topology);}
   raw=group.map((_,i)=>map.get(i));edges=interfaces(raw,group,relationships,styles);if(!styles)styles=edges.filter(e=>e.kind!=='straight').map(e=>({id:e.id,kind:e.kind,atStart:e.atStart}));regions=raw.map((r,i)=>roundedInset(outline(r,i,edges),gap/2));
   const visible=regions.reduce((s,r)=>s+r.area,0);if(Math.max(...regions.map((r,i)=>Math.abs(r.area/visible/target[i]-1)))<.002)break;capacities=capacities.map((v,i)=>v*(target[i]*visible+(raw[i].width*raw[i].height-regions[i].area))/(raw[i].width*raw[i].height));
  }
  const visible=regions.reduce((s,r)=>s+r.area,0);regions.forEach((region,i)=>rectangles.push({...region,id:group[i].id,score:group[i].score||0,targetFraction:target[i],visibleFraction:region.area/visible,y:region.y+offset,group:groups.length}));allEdges.push(...edges.map(e=>({...e,group:groups.length,owners:[group[e.negative].id,group[e.positive].id],offsetY:offset})));groups.push({start,count,y:offset,height,power,allocationOrientation,allocationCells:power.cells.map(cell=>cell.map(p=>orientPoint(p,width,height,allocationOrientation))),raw,visibleArea:visible});offset+=height;start+=count;
 }
 const totalVisible=rectangles.reduce((s,r)=>s+r.area,0),totalFactor=allFactors.reduce((s,v)=>s+v,0);rectangles.forEach((r,i)=>r.targetVisibleArea=allFactors[i]/totalFactor*totalVisible);
 return {rectangles,groups,height:offset,interfaces:allEdges,width,gap,version:ORGANIC_GEOMETRY_VERSION};
}
const yieldComposition=()=>globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(resolve=>{const channel=new MessageChannel();channel.port1.onmessage=()=>{channel.port1.close();channel.port2.close();resolve();};channel.port2.postMessage(0);});
export async function composeOrganicAsync(cards,options,{signal,yieldTask=yieldComposition}={}){
 const {width,gap=12}=options;if(!cards.length||width<=0)return composeOrganic(cards,options);const referenceScale=organicScale(cards,width),rectangles=[],groups=[],interfaces=[];let y=0;
 for(let start=0;start<cards.length;){if(signal?.aborted)throw new DOMException('Cancelled','AbortError');let count=Math.min(referenceScale.groupSize,cards.length-start);if(cards.length-start-count===1)count++;
  const part=composeOrganic(cards.slice(start,start+count),{...options,referenceScale}),index=groups.length;rectangles.push(...part.rectangles.map(r=>({...r,y:r.y+y,group:index})));groups.push({...part.groups[0],start,y});interfaces.push(...part.interfaces.map(e=>({...e,group:index,offsetY:y})));y+=part.height;start+=count;await yieldTask();
 }
 if(signal?.aborted)throw new DOMException('Cancelled','AbortError');const totalVisible=rectangles.reduce((s,r)=>s+r.area,0),totalFactor=cards.reduce((s,c)=>s+(.65+3.35*clamp(c.score||0,0,1)),0);rectangles.forEach((r,i)=>r.targetVisibleArea=(.65+3.35*clamp(cards[i].score||0,0,1))/totalFactor*totalVisible);return {rectangles,groups,height:y,interfaces,width,gap,version:ORGANIC_GEOMETRY_VERSION};
}
