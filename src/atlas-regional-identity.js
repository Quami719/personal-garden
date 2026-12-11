import {semanticAffinity} from './atlas-chromatic.js';

// A regional rendering adjustment, never a replacement semantic identity.
// Existing constellation membership and authoritative positions remain inputs.
export const REGIONAL_DISTINCTION=Object.freeze({maximumHueShift:24*Math.PI/180,minimumHueSeparation:50*Math.PI/180,weakAffinity:.25,relatedAffinity:.55});
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function differentiateRegionalColors(sparks,threads,constellations,identities,config=REGIONAL_DISTINCTION){
 const byId=new Map(sparks.map(s=>[s.id,s])),groups=[],membership=new Map(),result=new Map([...identities].map(([id,c])=>[id,{lab:c.lab,hueOffset:0}]));
 for(const region of [...constellations].sort((a,b)=>a.id.localeCompare(b.id))){
  const ids=[...new Set(region.ids)].filter(id=>byId.has(id)&&identities.has(id)).sort();if(ids.length<2)continue;
  const center=[0,1,2].map(k=>ids.reduce((s,id)=>s+byId.get(id).position[k],0)/ids.length),radius=Math.max(6,Math.sqrt(ids.reduce((s,id)=>s+byId.get(id).position.reduce((n,v,k)=>n+(v-center[k])**2,0),0)/ids.length));
  const weight=id=>identities.get(id).confidence*identities.get(id).coherence,total=ids.reduce((s,id)=>s+weight(id),0);if(total/ids.length<.25)continue;
  const lab=[0,1,2].map(k=>ids.reduce((s,id)=>s+identities.get(id).lab[k]*weight(id),0)/total);if(Math.hypot(lab[1],lab[2])<.008)continue;
  const group={id:region.id,ids,center,radius,hue:Math.atan2(lab[2],lab[1]),quality:smooth(.25,.7,total/ids.length),force:0,mass:0};for(const id of ids)membership.set(id,groups.length);groups.push(group);
 }
 const affinity=new Map();for(const thread of threads){const a=membership.get(thread.source),b=membership.get(thread.target);if(a===undefined||b===undefined||a===b)continue;const key=Math.min(a,b)+':'+Math.max(a,b);affinity.set(key,Math.max(affinity.get(key)||0,semanticAffinity(thread)));}
 for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){
  const a=groups[i],b=groups[j],delta=wrap(a.hue-b.hue),difference=Math.abs(delta);if(difference>=config.minimumHueSeparation)continue;
  const gap=Math.max(0,Math.hypot(...a.center.map((v,k)=>v-b.center[k]))-a.radius-b.radius),reach=2*(a.radius+b.radius),proximity=1-smooth(0,reach,gap),weakness=1-smooth(config.weakAffinity,config.relatedAffinity,affinity.get(i+':'+j)||0),similarity=1-smooth(0,config.minimumHueSeparation,difference),weight=proximity*weakness*similarity*a.quality*b.quality;
  // Equal hues break ties by stable regional identity, never by camera order.
  const direction=Math.abs(delta)>1e-9?Math.sign(delta):-1;a.force+=direction*weight;b.force-=direction*weight;a.mass+=weight;b.mass+=weight;
 }
 for(const group of groups){const offset=config.maximumHueShift*group.force/Math.max(1,group.mass);if(Math.abs(offset)<1e-9)continue;for(const id of group.ids){const base=identities.get(id),angle=offset*smooth(.1,.6,base.confidence),cos=Math.cos(angle),sin=Math.sin(angle);result.set(id,{lab:[base.lab[0],base.lab[1]*cos-base.lab[2]*sin,base.lab[1]*sin+base.lab[2]*cos],hueOffset:angle});}}
 return result;
}
