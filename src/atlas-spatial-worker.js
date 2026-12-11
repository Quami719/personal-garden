import {refineAtlasPositions} from './atlas-spatial.js';
self.onmessage=({data})=>{try{const result=refineAtlasPositions(data.nodes,data.links,{referenceRadius:data.referenceRadius});self.postMessage({job:data.job,positions:[...result.positions],diagnostic:result.diagnostic});}catch(e){self.postMessage({job:data.job,error:e.message});}};
