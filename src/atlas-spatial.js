import {spatialPrincipalAxes,atlasOverviewDistance} from './spatial-layout.js';
export const SPATIAL_REFINEMENT=Object.freeze({version:6,iterations:40,clearanceIterations:160,volumePerExclusionCube:1.05,neighbors:48,semanticNeighbors:8,minimumRelationship:.24,exclusionPadding:1.12,ordinaryDisplacement:.25,attraction:.07,restoration:.24,damping:.68,tolerance:.0008});
const norm=p=>Math.hypot(p[0],p[1],p[2]),dot=(a,b)=>a.reduce((n,x,k)=>n+x*b[k],0),delta=(a,b)=>a.map((x,k)=>x-b[k]),distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function fraction(n,base){let x=0,s=1/base;while(n>0){x+=(n%base)*s;n=Math.floor(n/base);s/=base;}return x;}
const hash=s=>{let x=2166136261;for(const c of s)x=Math.imul(x^c.charCodeAt(0),16777619);return x>>>0;};
function grid(points,size){const bins=new Map(),ordered=[];for(let i=0;i<points.length;i++){const p=points[i],x=Math.floor(p[0]/size),y=Math.floor(p[1]/size),z=Math.floor(p[2]/size);let plane=bins.get(x);if(!plane){plane=new Map();bins.set(x,plane);}let column=plane.get(y);if(!column){column=new Map();plane.set(y,column);}let list=column.get(z);if(!list){list=[];column.set(z,list);ordered.push(list);}list.push(i);}return {get:(x,y,z)=>bins.get(x)?.get(y)?.get(z),values:()=>ordered.values()};}
const offsets=Array.from({length:27},(_,i)=>[i%3-1,Math.floor(i/3)%3-1,Math.floor(i/9)-1]).sort((a,b)=>norm(a)-norm(b));
function nearby(point,bins,size,limit,self,seed=self){const x=Math.floor(point[0]/size),y=Math.floor(point[1]/size),z=Math.floor(point[2]/size),result=[],sample=hash(String(seed));for(const d of offsets){const bin=bins.get(x+d[0],y+d[1],z+d[2]);if(!bin)continue;const offset=sample%bin.length;for(let j=0;j<Math.min(bin.length,limit);j++){const i=bin[(offset+j)%bin.length];if(i!==self)result.push(i);if(result.length>=limit)return result;}}return result;}

export function spatialFingerprint(nodes,links){return SPATIAL_REFINEMENT.version+'#'+nodes.map(n=>n.id+':'+n.anchor.join(',')+':'+n.radius.toFixed(2)).join('|')+'#'+links.map(e=>e.source+':'+e.target+':'+Math.round(e.strength*50)).sort().join('|');}
// A finite deterministic construction, never an idle physics simulation. Inputs
// are authoritative anchors and existing strengths; outputs are disposable views.
function* spatialConstruction(input,relationships,{referenceRadius=1,config=SPATIAL_REFINEMENT}={}){
 const nodes=[...input].sort((a,b)=>a.id.localeCompare(b.id)),n=nodes.length,positions=new Map();if(!n)return {positions,diagnostic:{iterations:0,converged:true,anchorDisplacementMax:0,ordinaryDisplacementMax:0,regionalExpansionMax:1,componentCount:0}};
 if(!Number.isFinite(referenceRadius)||referenceRadius<=0||nodes.some(s=>!s.id||!Array.isArray(s.anchor)||s.anchor.length!==3||s.anchor.some(x=>!Number.isFinite(x))||!Number.isFinite(s.radius)||s.radius<=0))throw Error('Invalid authoritative spatial inputs.');
 const anchors=nodes.map(s=>s.anchor.slice()),indices=new Map(nodes.map((s,i)=>[s.id,i])),cell=referenceRadius*2*config.exclusionPadding,bins=grid(anchors,cell),parent=nodes.map((_,i)=>i),root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;},join=(a,b)=>{a=root(a);b=root(b);if(a!==b)parent[Math.max(a,b)]=Math.min(a,b);};
 // Whole-bin populations establish congestion components without all-pairs work.
 for(const list of bins.values())for(let j=1;j<list.length;j++)join(list[0],list[j]);
 for(let i=0;i<n;i++)for(const j of nearby(anchors[i],bins,cell,config.neighbors,i,nodes[i].id))if(j>i&&distance(anchors[i],anchors[j])<cell)join(i,j);
 const groups=new Map();for(let i=0;i<n;i++){const key=root(i);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i);}
 const nearestAnchor=anchors.map((p,i)=>{let nearest=Infinity;for(const j of nearby(p,bins,cell,config.neighbors,i,nodes[i].id)){const d=distance(p,anchors[j]);if(d>referenceRadius*.001)nearest=Math.min(nearest,d);}return nearest;}),base=anchors.map(p=>p.slice()),expansion=new Float64Array(n).fill(1);let regionalExpansionMax=1,degenerateExpansions=0,transverseExpansions=0;
 for(const list of groups.values()){
  if(list.length<2)continue;const center=[0,1,2].map(k=>list.reduce((s,i)=>s+anchors[i][k],0)/list.length),cov=Array.from({length:3},(_,a)=>Array.from({length:3},(_,b)=>list.reduce((s,i)=>s+(anchors[i][a]-center[a])*(anchors[i][b]-center[b]),0)/list.length)),basis=spatialPrincipalAxes(cov),projected=list.map(i=>basis.map(axis=>dot(delta(anchors[i],center),axis))),radius=list.reduce((s,i)=>s+nodes[i].radius,0)/list.length,separation=2*radius*config.exclusionPadding,spans=[0,1,2].map(k=>Math.max(...projected.map(p=>p[k]))-Math.min(...projected.map(p=>p[k]))),volume=spans.reduce((s,v)=>s*Math.max(separation,v),1),needed=list.length*separation**3*config.volumePerExclusionCube,nearest=list.map(i=>nearestAnchor[i]).filter(Number.isFinite).sort((a,b)=>a-b),typical=nearest[Math.floor(nearest.length/2)]||separation,thin=spans.some(span=>span<separation*.35),factor=Math.max(1,Math.cbrt(needed/volume),thin?1:separation/(typical*1.8));regionalExpansionMax=Math.max(regionalExpansionMax,factor);
  if(norm(spans)<separation*.35){
   // Coincident anchors have no authoritative orientation. A reproducible,
   // non-spherical low-discrepancy volume supplies only missing exclusion space.
   degenerateExpansions+=list.length;const length=separation*Math.cbrt(list.length)*1.32;
   list.forEach((i,j)=>{base[i]=center.map((v,k)=>v+(fraction(1+hash(nodes[i].id),[2,3,5][k])-.5)*length*[1.25,1,.8][k]);expansion[i]=factor;});
  }else if(factor>1){const total=spans.reduce((s,v)=>s+v,0)||1,rawScales=spans.map(span=>1+(factor-1)*3*span/total),capacity=Math.max(1,Math.cbrt(factor**3/rawScales.reduce((p,v)=>p*v,1))),scales=rawScales.map(s=>s*capacity);regionalExpansionMax=Math.max(regionalExpansionMax,...scales);list.forEach((i,j)=>{const local=projected[j].map((v,a)=>{const missing=spans[a]<separation*.35&&needed>volume*1.5;if(missing)transverseExpansions++;return v*scales[a]+(missing?(fraction(1+hash(nodes[i].id),[2,3,5][a])-.5)*separation*.7*factor:0);});base[i]=center.map((v,k)=>v+basis.reduce((s,axis,a)=>s+axis[k]*local[a],0));expansion[i]=Math.max(...scales);});}
 }
 const adjacency=nodes.map(()=>[]);for(const e of relationships){const a=indices.get(e.source),b=indices.get(e.target);if(a===undefined||b===undefined||a===b||!(e.strength>=config.minimumRelationship))continue;adjacency[a].push({i:b,strength:e.strength});adjacency[b].push({i:a,strength:e.strength});}
 adjacency.forEach(list=>{list.sort((a,b)=>b.strength-a.strength||nodes[a.i].id.localeCompare(nodes[b.i].id));list.splice(config.semanticNeighbors);});
 const spacing=nodes.map((node,i)=>{let nearest=nearestAnchor[i];for(const e of adjacency[i]){const d=distance(anchors[i],anchors[e.i]);if(d>referenceRadius*.001)nearest=Math.min(nearest,d);}return Number.isFinite(nearest)?nearest:referenceRadius*4;});
 let points=base.map(p=>p.slice()),velocities=nodes.map(()=>[0,0,0]),iterations=0,converged=false;const limits=spacing.map(d=>d*config.ordinaryDisplacement);let previousMovement=Infinity;
 yield;
 for(let step=0;step<config.iterations;step++){
  const local=grid(points,cell),next=[],nextVelocity=[];let movement=0;
  for(let i=0;i<n;i++){
   const force=delta(base[i],points[i]).map(x=>x*config.restoration),pressure=[0,0,0];let physical=0,total=adjacency[i].reduce((s,e)=>s+e.strength**2,0)||1;
   for(const e of adjacency[i]){const target=Math.max((nodes[i].radius+nodes[e.i].radius)*config.exclusionPadding,spacing[i]*(.72+.28*(1-e.strength))),d=distance(points[i],base[e.i]);if(d<.000001||d>Math.max(spacing[i]*4,cell*2))continue;const pull=(d-target)*e.strength**2/total*config.attraction;for(let k=0;k<3;k++)force[k]+=(base[e.i][k]-points[i][k])/d*pull;}
   for(const j of nearby(points[i],local,cell,config.neighbors,i,nodes[i].id)){let dx=points[i][0]-points[j][0],dy=points[i][1]-points[j][1],dz=points[i][2]-points[j][2],d=Math.hypot(dx,dy,dz),target=(nodes[i].radius+nodes[j].radius)*config.exclusionPadding;if(d>=target)continue;if(d<.000001){[dx,dy,dz]=[0,1,2].map(k=>fraction(1+hash(nodes[i].id+'|'+nodes[j].id),[2,3,5][k])-.5);d=Math.hypot(dx,dy,dz)||1;}const push=(target-d)*.55;physical=Math.max(physical,target-d);pressure[0]+=dx/d*push;pressure[1]+=dy/d*push;pressure[2]+=dz/d*push;}
   // Collision clearance takes precedence over semantic/restoring pressure.
   // Keeping the full spring force here creates a permanent penetrating
   // equilibrium even when the region has enough free volume to separate.
   const clearancePriority=Math.min(1,physical/(referenceRadius*.2));
   for(let k=0;k<3;k++)force[k]=force[k]*(1-.9*clearancePriority)+pressure[k];
   const velocity=velocities[i].map((v,k)=>(v+force[k])*config.damping),candidate=points[i].map((x,k)=>x+velocity[k]),displacement=delta(candidate,base[i]),length=norm(displacement),limit=Math.max(limits[i],physical*1.3+norm(delta(points[i],base[i]))*.9);
   if(length>limit)for(let k=0;k<3;k++)candidate[k]=base[i][k]+displacement[k]*limit/length;
   movement=Math.max(movement,distance(candidate,points[i]));next.push(candidate);nextVelocity.push(velocity);
  }
  points=next;velocities=nextVelocity;iterations=step+1;if(movement<referenceRadius*config.tolerance||Math.abs(movement-previousMovement)<referenceRadius*config.tolerance*.01&&movement<referenceRadius*.01){converged=true;break;}previousMovement=movement;yield;
 }
 // A finite feasibility projection follows the spring objective. Restoring
 // springs must not leave a permanently penetrating equilibrium. Only cores
 // requiring exclusion clearance move in this phase; no semantic inference,
 // coordinate persistence or continuing simulation is involved.
 let clearanceIterations=0,clearanceConverged=false,clearanceResidual=0,freePasses=0;const forceConverged=converged,maxRadius=Math.max(...nodes.map(n=>n.radius));
 for(let step=0;step<config.clearanceIterations;step++){
  const local=grid(points,cell);let residual=0;
  for(let i=0;i<n;i++){const p=points[i],center=p.map(x=>Math.floor(x/cell)),range=Math.ceil((nodes[i].radius+maxRadius)*1.015/cell),sampleSeed=hash(nodes[i].id+':'+step);let count=0;
   // The force sampler may omit a close pair in a populated bin. Exclusion
   // therefore tests local squared distances before applying the 48-contact
   // budget, rather than spending that budget on unrelated nearby candidates.
   scan:for(let x=-range;x<=range;x++)for(let y=-range;y<=range;y++)for(let z=-range;z<=range;z++){const bin=local.get(center[0]+x,center[1]+y,center[2]+z);if(!bin)continue;const offset=sampleSeed%bin.length;for(let j0=0;j0<bin.length;j0++){const j=bin[(j0+offset)%bin.length];if(j<=i)continue;const q=points[j],dx=p[0]-q[0],dy=p[1]-q[1],dz=p[2]-q[2],d2=dx*dx+dy*dy+dz*dz,target=(nodes[i].radius+nodes[j].radius)*1.015;if(d2>=target*target)continue;const d=Math.sqrt(d2),overlap=target-d;residual=Math.max(residual,target/1.015-d);if(d<.000001)continue;count++;const gain=overlap*.51/d,correction=[dx*gain,dy*gain,dz*gain];for(let k=0;k<3;k++){p[k]+=correction[k];q[k]-=correction[k];}if(count>=config.neighbors)break scan;}}
  }
  clearanceResidual=residual;clearanceIterations=step+1;freePasses=residual<referenceRadius*config.tolerance*.01?freePasses+1:0;if(freePasses>=2){clearanceConverged=true;break;}yield;
 }
 let anchorDisplacementMax=0,ordinaryDisplacementMax=0,exclusionDisplacementMax=0,physicalExceptionCount=0;for(let i=0;i<n;i++){positions.set(nodes[i].id,points[i]);anchorDisplacementMax=Math.max(anchorDisplacementMax,distance(points[i],anchors[i]));const ratio=distance(points[i],base[i])/Math.max(.001,spacing[i]);if(ratio>config.ordinaryDisplacement+.001){physicalExceptionCount++;exclusionDisplacementMax=Math.max(exclusionDisplacementMax,ratio);}else ordinaryDisplacementMax=Math.max(ordinaryDisplacementMax,ratio);}
 return {positions,diagnostic:{version:config.version,iterations,converged:clearanceConverged,forceConverged,clearanceIterations,clearanceResidual,anchorDisplacementMax,ordinaryDisplacementMax,exclusionDisplacementMax,physicalExceptionCount,regionalExpansionMax,componentCount:groups.size,degenerateExpansions,transverseExpansions,neighborLimit:config.neighbors,physicsSuspended:true}};
}
export function refineAtlasPositions(nodes,links,options){const construction=spatialConstruction(nodes,links,options);let step;do{step=construction.next();}while(!step.done);return step.value;}
export async function refineAtlasPositionsAsync(nodes,links,{signal,...options}={}){const construction=spatialConstruction(nodes,links,options);let step;do{if(signal?.aborted)throw new DOMException('Spatial refinement cancelled','AbortError');step=construction.next();if(!step.done)await new Promise(r=>setTimeout(r,0));}while(!step.done);return step.value;}
export function refinedOverviewDistance(sparks,aspect,fov=45){const tangent=Math.tan(fov*Math.PI/360);let required=atlasOverviewDistance(sparks,aspect,fov);for(const s of sparks)required=Math.max(required,1.06*(s.position[2]+Math.max(Math.abs(s.position[1])/tangent,Math.abs(s.position[0])/(tangent*aspect))));return required;}
