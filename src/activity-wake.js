// A single timeout between visible activity events; no polling RAF or interval.
export function createActivityWake(invalidate,{setTimer=setTimeout,clearTimer=clearTimeout,now=Date.now,visible=()=>!globalThis.document?.hidden}={}){
 let timer=null,disposed=false;
 const pause=()=>{if(timer!==null)clearTimer(timer);timer=null;};
 return {
  schedule({animating=false,nextAt=null}={}){pause();if(disposed||!visible()||animating||!Number.isFinite(nextAt))return;timer=setTimer(()=>{timer=null;if(!disposed&&visible())invalidate();},Math.min(2147483647,Math.max(1,nextAt-now())));},
  pause,
  dispose(){disposed=true;pause();},
 };
}
