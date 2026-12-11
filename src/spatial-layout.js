const dot=(a,b)=>a.reduce((sum,value,k)=>sum+value*b[k],0),length=a=>Math.hypot(...a),unit=a=>{const norm=length(a)||1;return a.map(value=>value/norm);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],distance=(a,b)=>Math.hypot(...a.map((value,k)=>value-b[k]));
function fraction(index,base){let result=0,scale=1/base;while(index>0){result+=(index%base)*scale;index=Math.floor(index/base);scale/=base;}return result;}
function direction(index){return unit([fraction(index,2)*2-1,fraction(index,3)*2-1,fraction(index,5)*2-1]);}
function axes(covariance){
 const multiply=(matrix,vector)=>matrix.map(row=>dot(row,vector));let first=unit([1,.63,.27]);for(let n=0;n<14;n++){const next=multiply(covariance,first);if(length(next)<1e-7)break;first=unit(next);}const lambda=Math.max(0,dot(first,multiply(covariance,first))),remainder=covariance.map((row,a)=>row.map((value,b)=>value-lambda*first[a]*first[b]));let second=unit(cross(first,Math.abs(first[1])<.8?[0,1,0]:[1,0,0]));for(let n=0;n<14;n++){const next=multiply(remainder,second),orthogonal=next.map((value,k)=>value-dot(next,first)*first[k]);if(length(orthogonal)<1e-7)break;second=unit(orthogonal);}return [first,second,unit(cross(first,second))];
}
export function placeSpatialSpark(spark,sparks,threads,seed,adjacency){
 if(!sparks.length)return [0,0,0];const byId=new Map(sparks.map(value=>[value.id,value])),neighbors=threads.filter(thread=>thread.source===spark.id||thread.target===spark.id).map(thread=>({thread,spark:byId.get(thread.source===spark.id?thread.target:thread.source),weight:Math.max(.001,thread.strength**3)*(thread.manualThreads?1.5:1)})).filter(value=>value.spark),offset=1+(seed%4093);
 if(!neighbors.length){
  const center=[0,1,2].map(k=>sparks.reduce((sum,value)=>sum+value.position[k],0)/sparks.length),extent=Math.max(20,...sparks.map(value=>distance(value.position,center)));let best,score=Infinity;
  for(let n=0;n<80;n++){const radius=Math.max(55,extent*.72+28)*(.86+.34*fraction(offset+n,7)),axis=direction(offset+n),candidate=center.map((value,k)=>value+axis[k]*radius),nearest=Math.min(...sparks.map(value=>distance(value.position,candidate))),cost=Math.max(0,38-nearest)**2+radius*.035;if(cost<score){best=candidate;score=cost;}}
  return best;
 }
 const total=neighbors.reduce((sum,value)=>sum+value.weight,0),center=[0,1,2].map(k=>neighbors.reduce((sum,value)=>sum+value.spark.position[k]*value.weight,0)/total),meanStrength=neighbors.reduce((sum,value)=>sum+value.thread.strength*value.weight,0)/total,spacing=10+38*(1-meanStrength)**2,covariance=Array.from({length:3},(_,a)=>Array.from({length:3},(_,b)=>neighbors.reduce((sum,value)=>sum+(value.spark.position[a]-center[a])*(value.spark.position[b]-center[b])*value.weight,0)/total)),basis=axes(covariance),spread=Math.max(12,Math.sqrt(covariance[0][0]+covariance[1][1]+covariance[2][2])),variances=basis.map(axis=>Math.sqrt(Math.max(0,dot(axis,covariance.map(row=>dot(row,axis)))))+spacing),geometric=Math.cbrt(variances.reduce((a,b)=>a*b,1)),scales=variances.map(value=>Math.max(.65,Math.min(1.65,value/geometric)));
 let continuation=null;
 if(neighbors.length===1){const parent=neighbors[0].spark,others=(adjacency?.get(parent.id)||threads).filter(thread=>thread.source===parent.id||thread.target===parent.id).map(thread=>byId.get(thread.source===parent.id?thread.target:thread.source)).filter(Boolean);if(others.length){const previous=[0,1,2].map(k=>others.reduce((sum,value)=>sum+value.position[k],0)/others.length);continuation=unit(parent.position.map((value,k)=>value-previous[k]));}}
 let best=center,minimum=Infinity;
 for(let n=0;n<96;n++){
  const axis=direction(offset+n),radius=n===0?0:spacing*(.35+2.25*fraction(offset+n,7)),candidate=center.map((value,k)=>value+basis.reduce((sum,b,j)=>sum+b[k]*axis[j]*scales[j]*radius,0));let cost=0;
  for(const neighbor of neighbors){const target=spacing+(1-neighbor.thread.strength)*spread*.6,error=(distance(candidate,neighbor.spark.position)-target)/spacing;cost+=neighbor.weight*error*error/total;}
  for(const existing of sparks){const separation=distance(candidate,existing.position);if(separation<7.4)cost+=(7.4-separation)**2*3;}
  if(continuation&&radius>0)cost+=.07*(1-dot(unit(candidate.map((value,k)=>value-center[k])),continuation));
  if(cost<minimum-1e-10){minimum=cost;best=candidate;}
 }
 return best;
}
export function freshSpatialLayout(sparks,threads,seedFor){
 // A bounded, deterministic solve for a NEW collection, never a running force
 // simulation. No constellation centers or equal-sized group volumes are prescribed.
 const ordered=[...sparks].sort((a,b)=>a.id.localeCompare(b.id)),n=ordered.length;
 if(!n)return new Map();
 const indices=new Map(ordered.map((spark,i)=>[spark.id,i])),degree=Array(n).fill(0),links=[];
 for(const thread of threads){const a=indices.get(thread.source),b=indices.get(thread.target);if(a===undefined||b===undefined)continue;const strength=thread.strength,weight=strength*strength*(1+4*(thread.behavioral||0));links.push({a,b,strength,weight});degree[a]+=weight;degree[b]+=weight;}
 const mean=degree.reduce((a,b)=>a+b,0)/n||1;
 let points=ordered.map(spark=>{const seed=1+seedFor(spark.id)%4093,axis=direction(seed),radius=25+30*fraction(seed,7);return axis.map(value=>value*radius);});
 const iterations=n>500?36:n>200?72:240;
 for(let step=0;step<iterations;step++){
  const forces=Array.from({length:n},()=>[0,0,0]);
  for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){
   const delta=points[a].map((value,k)=>value-points[b][k]),d=Math.max(.1,length(delta)),repel=22/(d*d)+Math.max(0,7-d)*.4;
   for(let k=0;k<3;k++){const f=delta[k]/d*repel;forces[a][k]+=f;forces[b][k]-=f;}
  }
  for(const {a,b,strength,weight} of links){
   const delta=points[b].map((value,k)=>value-points[a][k]),d=Math.max(.1,length(delta)),density=Math.sqrt((degree[a]+.2)*(degree[b]+.2))/mean;
   const target=(7+49*(1-strength)**1.7)/clampDensity(density),pull=(d-target)*weight*.07;
   for(let k=0;k<3;k++){const f=delta[k]/d*pull;forces[a][k]+=f;forces[b][k]-=f;}
  }
  const center=[0,1,2].map(k=>points.reduce((sum,p)=>sum+p[k],0)/n),cool=.8-.55*step/iterations;
  points=points.map((point,i)=>{const norm=length(forces[i]),limit=norm>2?2/norm:1;return point.map((value,k)=>value+forces[i][k]*limit*cool-(value-center[k])*.0008);});
 }
 const center=[0,1,2].map(k=>points.reduce((sum,p)=>sum+p[k],0)/n),covariance=Array.from({length:3},(_,a)=>Array.from({length:3},(_,b)=>points.reduce((sum,p)=>sum+(p[a]-center[a])*(p[b]-center[b]),0)/n)),basis=axes(covariance),aligned=points.map(p=>basis.map(axis=>dot(p.map((value,k)=>value-center[k]),axis))),extent=Math.max(1,...aligned.flatMap(p=>p.map(Math.abs))),scale=96/extent;
 return new Map(ordered.map((spark,i)=>[spark.id,aligned[i].map(value=>value*scale)]));
}
function clampDensity(value){return Math.max(.7,Math.min(1.5,value));}
export {axes as spatialPrincipalAxes};

export function atlasOverviewDistance(sparks,aspect,fov=45){
 const tangent=Math.tan(fov*Math.PI/360),required=Math.max(0,...sparks.map(spark=>spark.position[2]+Math.max(Math.abs(spark.position[1])/tangent,Math.abs(spark.position[0])/(tangent*aspect))));return Math.min(1400,Math.max(255,235/aspect,required*1.06));
}
