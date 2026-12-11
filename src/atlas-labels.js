import {spatialLabel} from './spatial-labels.js';
export const ATLAS_LABELS=Object.freeze({desktop:{overview:9,exploration:14,close:18,moving:6},mobile:{overview:4,exploration:7,close:9,moving:3},fadeOutMs:275,settlingMs:450,fadeInMs:450,persistenceMs:1500,padding:6});
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function atlasLabelBudget({width,distance=255,sceneScale=1,moving=false,density='adaptive',fontScale=1}){const set=width<700?ATLAS_LABELS.mobile:ATLAS_LABELS.desktop,d=distance/Math.max(.01,sceneScale);let n=moving?set.moving:d>160?set.exploration+(set.overview-set.exploration)*smooth(160,255,d):set.close+(set.exploration-set.close)*smooth(55,160,d);n*=density==='minimal'?.65:density==='expanded'?1.3:1;return Math.max(1,Math.round(n/Math.max(1,fontScale**.7)));}
export function contextualLabelAppearance({depth,distance,height,x,y,constellation=false,emphasis=false,fontScale=1,sceneScale=1}){
 if(depth<=0||!Number.isFinite(depth))return {opacity:0,fontSize:12*fontScale,proximity:0};const d=constellation?distance/Math.max(.01,sceneScale):distance,proximity=1-smooth(60,150,d),fontSize=(emphasis?16+2*proximity:constellation?13+2*proximity:12+4*proximity)*fontScale;
 // Every ordinary Spark follows the same original camera-distance envelope.
 // Activity, weight, discovery status and collection size cannot bypass it.
 if(!constellation&&!emphasis)return {opacity:spatialLabel({depth,distance,x,y,height}).opacity,fontSize,proximity};
 const near=smooth(10,40,depth),far=1-smooth(380,850,d),edge=(1-smooth(1,1.1,Math.abs(x)))*(1-smooth(1,1.1,Math.abs(y)));return {opacity:near*far*edge*(constellation?.74:1),fontSize,proximity};
}
export function atlasLabelPriority({emphasis=false,constellation=false,distance=Infinity,keyboardFocus=false,selected=false}){return emphasis?1e9+(keyboardFocus?2e6:selected?1e6:0):constellation?1e6:-distance;}
export function rectOverlap(a,b,padding=ATLAS_LABELS.padding){return a.x<b.x+b.width+padding&&a.x+a.width+padding>b.x&&a.y<b.y+b.height+padding&&a.y+a.height+padding>b.y;}
// Nearest-first ordinary titles, independent of significance or activity.
// Only bounded screen-space rectangles enter the collision index.
export function createAtlasLabelPolicy(){const previous=new Map();return {select(candidates,{width,height,budget,moving=false,now=0}={}){
 const valid=candidates.filter(c=>c.opacity>.05&&c.width>0&&c.height>0&&c.x>=4&&c.y>=4&&c.x+c.width<=width-4&&c.y+c.height<=height-4),chosen=[],bins=new Map(),cell=128;
 const keys=c=>{const result=[];for(let x=Math.floor((c.x-6)/cell);x<=Math.floor((c.x+c.width+6)/cell);x++)for(let y=Math.floor((c.y-6)/cell);y<=Math.floor((c.y+c.height+6)/cell);y++)result.push(x+':'+y);return result;};
 const held=c=>!moving&&previous.has(c.id)&&now-previous.get(c.id)<ATLAS_LABELS.persistenceMs,sort=list=>list.sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id)),nearest=list=>list.sort((a,b)=>{const ad=Number.isFinite(a.distance)?a.distance:Infinity,bd=Number.isFinite(b.distance)?b.distance:Infinity,band=Math.floor(ad/8)-Math.floor(bd/8);return (Number.isFinite(band)?band:0)||Number(held(b))-Number(held(a))||ad-bd||b.priority-a.priority||a.id.localeCompare(b.id);});
 const add=c=>{if(chosen.length>=budget||chosen.some(e=>e.id===c.id))return false;const cells=keys(c),neighbors=new Set(cells.flatMap(key=>bins.get(key)||[]));if([...neighbors].some(other=>rectOverlap(c,other)))return false;chosen.push(c);for(const key of cells){if(!bins.has(key))bins.set(key,[]);bins.get(key).push(c);}return true;};
 for(const c of sort(valid.filter(c=>c.emphasis)))add(c);
 const regions=sort(valid.filter(c=>c.constellation&&!c.emphasis)),individuals=nearest(valid.filter(c=>!c.constellation&&!c.emphasis));
 for(const c of regions)add(c);
 for(const c of individuals)add(c);
 const ids=new Set(chosen.map(c=>c.id));for(const c of chosen)if(!previous.has(c.id))previous.set(c.id,now);for(const id of previous.keys())if(!ids.has(id))previous.delete(id);return {chosen,ids,budget,discoveryCount:chosen.filter(c=>!c.constellation&&c.discovery>0).length};
 },reset(){previous.clear();}};}
