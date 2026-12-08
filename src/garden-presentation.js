// Geometry stays complete. This index selects presentation, never significance.
const indexes=new WeakMap();
export function gardenWindow(plan,top,height,overscan=height,pinned=[]){
 let index=indexes.get(plan);if(!index){index=new Map(plan.rectangles.map((r,i)=>[r.id,i]));indexes.set(plan,index);}
 const groups=plan.groups||[],low=top-overscan,high=top+height+overscan,chosen=new Set(pinned.map(id=>index.get(id)).filter(i=>i!==undefined));let a=0,b=groups.length;
 while(a<b){const middle=(a+b)>>1,g=groups[middle];if(g.y+g.height<low)a=middle+1;else b=middle;}
 for(let i=a;i<groups.length&&groups[i].y<=high;i++){const g=groups[i];for(let j=g.start;j<g.start+g.count;j++){const r=plan.rectangles[j];if(r.y+r.height>=low&&r.y<=high)chosen.add(j);}}
 return [...chosen].sort((a,b)=>a-b).map(i=>plan.rectangles[i].id);
}
export function createGardenPlanCache(limit=3){
 const entries=[];return {
  get(width,font,inputs){const index=entries.findIndex(e=>Math.abs(e.width-width)<.01&&e.font===font&&e.inputs.length===inputs.length&&e.inputs.every((row,i)=>row.length===inputs[i].length&&row.every((v,k)=>v===inputs[i][k])));if(index<0)return null;const [entry]=entries.splice(index,1);entries.unshift(entry);return entry.plan;},
  put(width,font,inputs,plan){entries.unshift({width,font,inputs,plan});entries.splice(limit);},clear(){entries.length=0;},
 };
}
