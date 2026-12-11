import React,{useEffect,useMemo,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import * as adaptive from '../atlas-scene.js';
import {activitySignal as legacySignal} from './stellar-legacy.js';
import {activityPhaseId} from '../stellar-events.js';
import * as legacy from './atlas-legacy.js';
import {STELLAR} from '../stellar-activity.js';
import {stellarSeed} from '../stellar-scheduler.js';
import './stellar-lab.css';

export const LAB_EPOCH=1800000000000;
export const PRESETS={
 'One active':{count:40,eligible:1,age:0,concentration:.2},
 'Three active':{count:40,eligible:3,age:0,concentration:.3},
 'Dispersed thirteen':{count:80,eligible:13,age:0,concentration:0},
 'Dense twenty':{count:80,eligible:20,age:0,concentration:.85},
 'Fifty active':{count:200,eligible:50,age:0,concentration:.2},
 'Aged 24 hours':{count:40,eligible:3,age:24,concentration:.2},
 'Aged 48 hours':{count:40,eligible:3,age:48,concentration:.2},
 'Aged 72 hours':{count:40,eligible:3,age:72,concentration:.2},
 'Rediscovery':{count:40,eligible:3,age:0,rediscovery:1,concentration:.2},
 'Overlapping depths':{count:80,eligible:20,age:0,concentration:.95,depths:true},
 'Bulk Chart':{count:100,eligible:100,age:0,concentration:.4},
 'Quiet import':{count:100,eligible:0,age:0,concentration:.4},
};
export function laboratoryCollection({count,eligible,age,concentration,rediscovery=0,depths=false}){
 const spread=95*(1-concentration)+5;
 const sparks=Array.from({length:count},(_,i)=>{
  const id=`lab-${i}`,created=LAB_EPOCH-age*3600000;
  const spark={id,title:`Synthetic Spark ${i+1}`,type:'note',body:'Synthetic stellar laboratory fixture.',created,visits:[],position:[(stellarSeed(id+':x')-.5)*spread,(stellarSeed(id+':y')-.5)*spread,(stellarSeed(id+':z')-.5)*(depths?100:25)]};
  if(i<eligible)spark.stellarActivity=i<Math.round(eligible*rediscovery)?{version:1,type:'rediscovery',eventId:'lab-rediscovery:'+id,at:created,initial:1,threadKey:`${id}|lab-${(i+1)%count}`,evidence:['Synthetic qualifying Thread'],cause:'chart'}:{version:1,type:'chart',eventId:'lab-chart:'+id,at:created,initial:1};
  return spark;
 });
 const threads=sparks.slice(0,-1).filter((_,i)=>i%3!==2).map(s=>{const i=Number(s.id.slice(4));return {key:`${s.id}|lab-${i+1}`,source:s.id,target:`lab-${i+1}`,strength:.75,evidence:['Synthetic relationship']};});
 return {sparks,threads};
}

const defaults={...PRESETS['Three active'],rediscovery:0,depths:false,distance:160,duration:3.2,fresh:STELLAR.freshIntervalMs/1000,halfLife:24,halo:.85,radius:22,ambient:.03,rate:STELLAR.maximumSceneRate*60,simultaneous:2,density:.35,theme:'dark',reduced:false,playing:true};
const inputs=[['count','Visible Sparks',1,1000,1],['eligible','Eligible Sparks',0,1000,1],['age','Activity age (hours)',0,192,1],['rediscovery','Rediscovery fraction',0,1,.1],['concentration','Spatial concentration',0,1,.05],['distance','Camera distance',35,380,5],['duration','Mean duration (seconds)',1,6,.1],['fresh','Fresh interval (seconds)',6,40,1],['halfLife','Half-life (hours)',1,72,1],['halo','Halo intensity',0,1,.05],['radius','Halo radius (pixels)',5,22,1],['ambient','Ambient variation',0,.04,.005],['rate','Scene events per minute',0,30,1],['simultaneous','Simultaneous events',1,4,1],['density','Density attenuation',0,1,.05]];

function Comparison({collection,config,options,playing,clock,report}){
 const host=useRef(),runtime=useRef(),clockRef=useRef(clock),playingRef=useRef(playing);
 clockRef.current=clock;playingRef.current=playing;
 useEffect(()=>{
  const entries=[['Previous 28-second schedule',legacy],['Adaptive schedule',adaptive]].map(([name,api],index)=>{
   const panel=host.current.children[index],canvasHost=panel.querySelector('.lab-canvas'),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,.1,2000),renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   renderer.setPixelRatio(Math.min(devicePixelRatio,2));canvasHost.append(renderer.domElement);const cache=api.createAtlasScene(scene,canvasHost,collection.sparks.length);
   api.updateAtlasScene(cache,{...collection,constellations:[],theme:options.theme,reducedMotion:options.reduced,stellarConfig:config,refinementConfig:{spatial:false},settings:{chromaticAffinity:false}},null,null);
   camera.position.set(0,0,options.distance);camera.lookAt(0,0,0);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=20;controls.maxDistance=450;
   renderer.setClearColor(options.theme==='dark'?0x0b0c0e:0xf9f9f7);scene.fog.near=options.distance*.8;scene.fog.far=options.distance+350;
   return {name,api,scene,camera,renderer,cache,controls,canvasHost,starts:[],frames:[],peak:0,nextAt:0,animating:false,dirty:true,previousActive:new Set()};
  });
  runtime.current=entries;let synchronizing=false;
  for(const entry of entries)entry.controls.addEventListener('change',()=>{if(synchronizing)return;synchronizing=true;for(const other of entries){other.dirty=true;if(other!==entry){other.camera.position.copy(entry.camera.position);other.camera.quaternion.copy(entry.camera.quaternion);other.controls.target.copy(entry.controls.target);}}synchronizing=false;});
  const observer=new ResizeObserver(()=>{for(const e of entries){const w=e.canvasHost.clientWidth,h=e.canvasHost.clientHeight;e.renderer.setSize(w,h);e.camera.aspect=w/h;e.camera.updateProjectionMatrix();e.dirty=true;}});for(const e of entries)observer.observe(e.canvasHost);
  let frame,last=performance.now(),elapsed=0,lastReport=0,previousClock=clockRef.current;
  function tick(stamp){
   if(document.hidden){last=stamp;for(const e of entries)e.cache.activityScheduler?.suspend();frame=requestAnimationFrame(tick);return;}
   const dt=Math.max(0,stamp-last);last=stamp;if(playingRef.current)elapsed+=dt;
   if(previousClock!==clockRef.current){
    const delta=clockRef.current-previousClock;previousClock=clockRef.current;
    if(delta<0){elapsed=0;for(const e of entries){e.cache.activityScheduler?.reset();e.starts=[];e.frames=[];e.peak=0;e.previousActive.clear();e.dirty=true;}}
    else {for(let step=100;step<=delta;step+=100)for(const e of entries){e.api.updateStellarAppearance(e.cache,e.camera,e.canvasHost.clientHeight,1,LAB_EPOCH+elapsed+step);for(const s of e.cache.stellarDiagnostic?.started||[])e.starts.push(s.at);}elapsed+=delta;for(const e of entries)e.dirty=true;}
   }
   const now=LAB_EPOCH+elapsed;
   for(const e of entries){const moved=e.controls.update();if(e.dirty||moved||e.animating||now>=e.nextAt){
    const start=performance.now(),state=e.api.updateStellarAppearance(e.cache,e.camera,e.canvasHost.clientHeight,1,now);e.renderer.render(e.scene,e.camera);e.frames.push(performance.now()-start);if(e.frames.length>1200)e.frames.shift();e.dirty=false;e.animating=playingRef.current&&state.animating;e.nextAt=state.nextAt??Infinity;
    if(e.cache.stellarDiagnostic){for(const s of e.cache.stellarDiagnostic.started)e.starts.push(s.at);e.peak=Math.max(e.peak,e.cache.stellarDiagnostic.activeCount);}
    else {const active=new Set([...e.cache.renderedSparks.values()].filter(n=>n.sphere.userData.spark.stellarActivity&&legacySignal({id:activityPhaseId(n.sphere.userData.spark),...n.sphere.userData.spark.stellarActivity,now}).animating&&n.sprite.visible).map(n=>n.label.id));for(const id of active)if(!e.previousActive.has(id))e.starts.push(now);e.previousActive=active;e.peak=Math.max(e.peak,active.size);}
   }}
   if(stamp-lastReport>500){lastReport=stamp;const stats=entries.map(e=>{const sorted=e.frames.slice().sort((a,b)=>a-b);return {name:e.name,events:e.starts.length,peak:e.peak,elapsedSeconds:elapsed/1000,eventsPerMinute:elapsed>0?e.starts.length*60000/elapsed:0,cpuFrameP50Ms:sorted[Math.floor(sorted.length*.5)]||0,cpuFrameP95Ms:sorted[Math.floor(sorted.length*.95)]||0};});report(stats);window.__stellarLabStats=stats;}
   frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();for(const e of entries){e.controls.dispose();e.api.disposeAtlasScene(e.cache);e.renderer.dispose();e.renderer.domElement.remove();}runtime.current=null;};
 },[collection,config,options.distance,options.theme,options.reduced]);
 return <div className="lab-comparison" ref={host}>{['Previous 28-second schedule','Adaptive schedule'].map(name=><section key={name}><h2>{name}</h2><div className="lab-canvas" aria-label={name}/></section>)}</div>;
}

export default function StellarLab(){
 const [options,setOptions]=useState(()=>({...defaults,reduced:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false})),[clock,setClock]=useState(0),[stats,setStats]=useState([]),[preset,setPreset]=useState('Three active');
 const change=(key,value)=>setOptions(o=>({...o,[key]:value}));
 const collection=useMemo(()=>laboratoryCollection({...options,eligible:Math.min(options.eligible,options.count)}),[options.count,options.eligible,options.age,options.concentration,options.rediscovery,options.depths]);
 const config=useMemo(()=>({...STELLAR,twinkleDurationMs:options.duration*1000,freshIntervalMs:options.fresh*1000,halfLifeHours:options.halfLife,haloOpacity:options.halo,haloRadiusPx:options.radius,ambientVariation:options.ambient,maximumSceneRate:options.rate/60,maximumSimultaneous:options.simultaneous,localDensityAttenuation:options.density}),[options.duration,options.fresh,options.halfLife,options.halo,options.radius,options.ambient,options.rate,options.simultaneous,options.density]);
 return <main data-stellar-lab="SYNTHETIC_STELLAR_LAB_ONLY" className={'stellar-lab '+(options.theme==='light'?'lab-light':'')}><header><h1>Stellar activity laboratory</h1><p>Development only · Synthetic Sparks · No collection or history is read or saved.</p></header><div className="lab-body"><aside>
  <label>Preset<select aria-label="Preset" value={preset} onChange={e=>{setPreset(e.target.value);setOptions(o=>({...o,...PRESETS[e.target.value]}));setClock(0);}}>{Object.keys(PRESETS).map(name=><option key={name}>{name}</option>)}</select></label>
  {inputs.map(([key,label,min,max,step])=><label key={key}>{label}<input type="number" min={min} max={max} step={step} value={options[key]} onChange={e=>{if(e.target.value!=='')change(key,Math.min(max,Math.max(min,Number(e.target.value))));}}/></label>)}
  <label>Theme<select aria-label="Theme" value={options.theme} onChange={e=>change('theme',e.target.value)}><option value="dark">Night Sky</option><option value="light">Ink</option></select></label>
  <label><input type="checkbox" checked={options.reduced} onChange={e=>change('reduced',e.target.checked)}/>Reduced motion</label>
  <label><input type="checkbox" checked={options.depths} onChange={e=>change('depths',e.target.checked)}/>Overlapping depths</label>
  <label><input type="checkbox" checked={options.playing} onChange={e=>change('playing',e.target.checked)}/>Play real time</label>
  <button onClick={()=>setClock(c=>c+4000)}>Advance 4 seconds</button><button onClick={()=>setClock(0)}>Reset simulated time</button>
 </aside><div className="lab-main"><Comparison collection={collection} config={config} options={options} playing={options.playing} clock={clock} report={setStats}/><div className="lab-readouts">{stats.map(s=><p key={s.name}><strong>{s.name}</strong> · {s.events} event starts · {s.eventsPerMinute.toFixed(1)}/minute observed · peak {s.peak} simultaneous · CPU frame p50/p95 {s.cpuFrameP50Ms.toFixed(2)}/{s.cpuFrameP95Ms.toFixed(2)} ms · {s.elapsedSeconds.toFixed(0)} seconds observed</p>)}</div><p>Side-by-side cameras stay linked. Measurements cover browser render submissions, not GPU completion, power or physical-phone performance. Short runs have startup variance; deterministic sustained simulations validate the rate budget separately. Editing parameters restarts only this synthetic scene.</p></div></div></main>;
}
