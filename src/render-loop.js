// Schedule only while the scene, camera or typography still needs a frame.
export function createDemandLoop(draw,{request=callback=>requestAnimationFrame(callback),cancel=id=>cancelAnimationFrame(id),visible=()=>!globalThis.document?.hidden}={}){
 let frame=null,last=null,drawing=false,disposed=false;
 function schedule(reset){if(disposed||frame!==null||!visible())return;if(reset&&!drawing)last=null;frame=request(tick);}
 function tick(now){frame=null;if(disposed||!visible())return;const dt=last===null?1/60:Math.max(0,Math.min(.1,(now-last)/1000));last=now;drawing=true;let again;try{again=draw(dt);}finally{drawing=false;}if(again)schedule(false);}
 return {wake(){schedule(true);},pause(){if(frame!==null)cancel(frame);frame=null;last=null;},dispose(){disposed=true;if(frame!==null)cancel(frame);frame=null;}};
}
