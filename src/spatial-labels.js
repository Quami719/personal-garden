const smooth=(a,b,value)=>{const t=Math.max(0,Math.min(1,(value-a)/(b-a)));return t*t*(3-2*t);};
export function spatialLabel({depth,distance=depth,x,y,height,fov=45,constellation=false,emphasis=false,weight=1,bright=true}){
 if(depth<=0||!Number.isFinite(depth))return {scale:0,opacity:0};
 const pixelsPerWorld=height/(2*Math.tan(fov*Math.PI/360)*depth),scale=pixelsPerWorld*(constellation?3.15:2.8)/(constellation?13:12);
 const near=smooth(14,64,depth),far=1-smooth(constellation?380:90,constellation?850:150,constellation?depth:distance);
 const viewportAttenuation=(1-smooth(.76,1.04,Math.abs(x)))*(1-smooth(.76,1.04,Math.abs(y)));
 const attention=constellation?.74:emphasis?1:.82;
 return {scale,opacity:Math.max(0,Math.min(1,near*far*viewportAttenuation*attention*(bright?1:.38)))};
}

// Occlusion changes opacity, never the spatial anchor. Stable priority prevents
// near-equal depths from swapping labels on small camera movements.
export function spatialLabelVisibility(labels,width,height){
 const grid=new Map(),result=new Map(),cell=160;
 const cells=rect=>{const keys=[];for(let y=Math.max(0,Math.floor(rect.y/cell));y<=Math.min(Math.ceil(height/cell),Math.floor((rect.y+rect.height)/cell));y++)for(let x=Math.max(0,Math.floor(rect.x/cell));x<=Math.min(Math.ceil(width/cell),Math.floor((rect.x+rect.width)/cell));x++)keys.push(x+':'+y);return keys;};
 for(const label of [...labels].sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id))){
  let opacity=label.opacity;const keys=cells(label),nearby=new Set(keys.flatMap(key=>grid.get(key)||[]));
  for(const other of nearby){const overlapX=Math.max(0,Math.min(label.x+label.width,other.x+other.width)-Math.max(label.x,other.x)),overlapY=Math.max(0,Math.min(label.y+label.height,other.y+other.height)-Math.max(label.y,other.y)),ratio=overlapX*overlapY/Math.max(1,Math.min(label.width*label.height,other.width*other.height));opacity*=1-smooth(.015,.32,ratio)*smooth(0,.35,other.visibleOpacity);}
  result.set(label.id,opacity);if(opacity>.002){const placed={...label,visibleOpacity:opacity};for(const key of keys){if(!grid.has(key))grid.set(key,[]);grid.get(key).push(placed);}}
 }
 return result;
}
