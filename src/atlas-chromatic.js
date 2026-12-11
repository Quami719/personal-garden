// Perceptual color identity is derived from the existing semantic adjacency.
// No clustering, scoring, content classification or inference is performed here.
export const CHROMATIC=Object.freeze({families:['#92A5C0','#A99ABF','#C5AC89','#91ACA3','#BE9CA1'],neighbors:8,diffusionSteps:2,prior:.16,transitionMs:1600,regionalOpacity:.03,regionalFocusedOpacity:.06,regionalMaximum:.12,regionalChromaGain:3.5,regionalRadiusPx:72,regionalRadiusScale:2.3,regionalGradient:Object.freeze([[0,.85],[.18,.74],[.45,.56],[.72,.27],[.9,.06],[1,0]].map(Object.freeze))});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const hash=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
export function srgbToLab(rgb){const [r,g,b]=rgb.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];}
export function labToSrgb([L,a,b]){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(c=>clamp(c<=.0031308?12.92*c:1.055*Math.max(0,c)**(1/2.4)-.055));}
export const mixLab=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*clamp(t));
export const palette=CHROMATIC.families.map(hex=>srgbToLab([1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)));
export function semanticAffinity(thread){return Math.max(thread.textual||0,thread.visual||0,thread.isManual?.8:0);}
export function semanticColors(sparks,threads,config=CHROMATIC){
 const ids=new Set(sparks.map(s=>s.id)),adj=new Map([...ids].map(id=>[id,[]]));
 for(const t of threads){const affinity=semanticAffinity(t);if(affinity<=.2||!ids.has(t.source)||!ids.has(t.target))continue;adj.get(t.source).push({id:t.target,weight:affinity**3});adj.get(t.target).push({id:t.source,weight:affinity**3});}
 for(const [id,list] of adj)adj.set(id,list.sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id)).slice(0,config.neighbors));
 // Shared semantic neighborhoods choose stable local landmarks. Family seeds
 // therefore congregate through actual affinity rather than random per-item hue.
 const priors=new Map([...ids].map(id=>{const list=adj.get(id),landmark=[{id,weight:list[0]?.weight||1},...list].reduce((best,e)=>hash(e.id)/Math.max(.01,e.weight**.35)<hash(best.id)/Math.max(.01,best.weight**.35)?e:best);return [id,palette[hash(landmark.id)%palette.length]];}));let values=new Map(priors);
 for(let step=0;step<config.diffusionSteps;step++){const next=new Map();for(const id of ids){const list=adj.get(id),total=list.reduce((n,e)=>n+e.weight,0);if(!total){next.set(id,priors.get(id));continue;}const mean=[0,1,2].map(k=>list.reduce((n,e)=>n+values.get(e.id)[k]*e.weight,0)/total);next.set(id,mixLab(mean,priors.get(id),config.prior));}values=next;}
 const result=new Map();for(const id of ids){const list=adj.get(id),total=list.reduce((n,e)=>n+e.weight,0),color=values.get(id),variance=total?list.reduce((n,e)=>n+e.weight*Math.hypot(...color.map((x,k)=>x-values.get(e.id)[k]))**2,0)/total:0,coherence=clamp(1-Math.sqrt(variance)/.12),strongest=list.length?Math.cbrt(list[0].weight):0,confidence=smooth(.25,.8,strongest)*(1-Math.exp(-total/1.2))*coherence;result.set(id,{lab:color,rgb:labToSrgb(color),confidence,coherence,neighbors:list.map(e=>e.id)});}return result;
}
export function chromaticInfluence({distance,sceneScale=1,confidence=0,coherence=0,density=1,focused=false,activity=0,enabled=true}){
 if(!enabled)return 0;const proximity=1-smooth(55,300,distance/Math.max(.01,sceneScale)),base=.07+.28*proximity,focus=focused?.42:0,pulse=.5*clamp(activity),identity=clamp(confidence)*(.65+.35*clamp(coherence));return clamp(Math.max(base,focus,pulse)*identity/Math.sqrt(1+.04*Math.max(0,density-1)),0,.6);
}
const neutralColors={dark:srgbToLab([242/255,243/255,245/255]),ink:srgbToLab([23/255,25/255,27/255])};
export function chromaticColor(identity,options){const neutral=options.dark?neutralColors.dark:neutralColors.ink;return labToSrgb(mixLab(neutral,identity?.lab||neutral,chromaticInfluence({...options,confidence:identity?.confidence||0,coherence:identity?.coherence||0})));}

// Expressive affects only regional pigment. Preserve the preview's exact
// lightness/hue and reduce chroma only when required by the display gamut.
export function regionalChroma(lab,gain=CHROMATIC.regionalChromaGain){
 const inGamut=g=>{const [L,a,b]=[lab[0],lab[1]*g,lab[2]*g],l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].every(v=>v>=0&&v<=1);};
 let g=gain;if(!inGamut(g)){let lo=0,hi=g;for(let i=0;i<20;i++){const mid=(lo+hi)/2;if(inGamut(mid))lo=mid;else hi=mid;}g=lo;}
 return [lab[0],lab[1]*g,lab[2]*g];
}
export function regionalColor(identity,{dark,gain=CHROMATIC.regionalChromaGain}){return labToSrgb(regionalChroma(dark?identity.lab:[.35,identity.lab[1],identity.lab[2]],gain));}
