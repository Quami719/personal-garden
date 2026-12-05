import {mkdir,writeFile} from 'node:fs/promises';
import {STELLAR} from '../src/stellar-activity.js';
import {createStellarScheduler,activityRates} from '../src/stellar-scheduler.js';
const epoch=1800000000000,seconds=1800,rows=[];
for(const count of [1,3,5,13,20,50])for(const ageHours of [0,24,48,72,168]){
 const candidates=Array.from({length:count},(_,i)=>({id:'synthetic-'+i,eventId:'chart:synthetic-'+i,at:epoch-ageHours*3600000,initial:1,distance:55,x:i%10*100,y:Math.floor(i/10)*100,visible:true}));
 const scheduler=createStellarScheduler(),counts=new Map();let events=0,peak=0;
 for(let t=0;t<=seconds*1000;t+=100){const result=scheduler.update(candidates,epoch+t);peak=Math.max(peak,result.activeCount);events+=result.started.length;for(const event of result.started)counts.set(event.id,(counts.get(event.id)||0)+1);}
 const nominal=activityRates(candidates,epoch);
 rows.push({visibleEligible:count,ageHours,seconds,expectedMaximumPerMinute:nominal.sceneRate*60,observedEvents:events,observedPerMinute:events*60/seconds,peakSimultaneous:peak,sparksReceivingEvents:counts.size,minEventsPerSpark:Math.min(...candidates.map(c=>counts.get(c.id)||0)),maxEventsPerSpark:Math.max(...candidates.map(c=>counts.get(c.id)||0))});
 if(peak>2||events*60/seconds>STELLAR.maximumSceneRate*60+.3)throw Error('Stellar scheduling budget exceeded');
}
const evidence={configuration:{freshIntervalMs:STELLAR.freshIntervalMs,maximumSceneRate:STELLAR.maximumSceneRate},method:'Deterministic 100 ms steps; 30 simulated minutes per scenario; synthetic dispersed screen positions; actual accepted event starts; reference camera distance 55. Not a device or resource benchmark.',rows};
await mkdir('docs/evidence',{recursive:true});await writeFile('docs/evidence/stellar-adaptive-scheduling.json',JSON.stringify(evidence,null,2)+'\n');
const keys=Object.keys(rows[0]);await writeFile('docs/evidence/stellar-adaptive-scheduling.csv',keys.join(',')+'\n'+rows.map(row=>keys.map(key=>row[key]).join(',')).join('\n')+'\n');
console.log(JSON.stringify({scenarios:rows.length,simulatedHours:rows.length*seconds/3600,fresh:rows.filter(r=>r.ageHours===0).map(({visibleEligible,observedPerMinute,peakSimultaneous})=>({visibleEligible,observedPerMinute,peakSimultaneous}))}));
