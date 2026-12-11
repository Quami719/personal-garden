import {composeOrganicAsync} from './organic-geometry.js';
let current;
self.onmessage=async({data})=>{current?.abort();const task=new AbortController();current=task;try{const plan=await composeOrganicAsync(data.cards,{...data.options,relationships:new Map(data.relationships)},{signal:task.signal});if(!task.signal.aborted)self.postMessage({ticket:data.ticket,plan});}catch(error){if(error.name!=='AbortError')self.postMessage({ticket:data.ticket,error:'Garden composition could not be prepared.'});}};
