// Only regional color uses this continuous kernel. Stellar luminosity and
// activity keep their existing calculations and screen-space budgets.
export function regionalDensities(candidates,radius=96,maximum=64){
 const valid=candidates.filter(c=>c.visible&&Number.isFinite(c.x)&&Number.isFinite(c.y)),bins=new Map(),result=new Map(),r2=radius*radius;
 for(const c of valid){const key=Math.floor(c.x/radius)+':'+Math.floor(c.y/radius);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(c);}
 for(const c of valid){const x=Math.floor(c.x/radius),y=Math.floor(c.y/radius);let density=1;
  scan:for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const other of bins.get((x+dx)+':'+(y+dy))||[]){if(other.id===c.id)continue;const d2=(c.x-other.x)**2+(c.y-other.y)**2;if(d2>=r2)continue;const t=1-d2/r2;density+=t*t*Math.max(0,Math.min(1,other.weight??1));if(density>=maximum){density=maximum;break scan;}}
  result.set(c.id,density);
 }return result;
}
export function regionalDensityScale(density){return Math.min(1,2/Math.max(1,density))/Math.sqrt(Math.max(1,density));}
export function regionalDepthFade(depth,near=.1){const t=Math.max(0,Math.min(1,(depth-near)/8));return t*t*(3-2*t);}
