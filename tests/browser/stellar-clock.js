// Advance the real viewport scheduler in deterministic steps, rather than
// predicting peaks using the superseded per-Spark 28-second diagnostic clock.
export function advanceToTwinkle(update,cache,camera,height,scale,now,id){
 for(let t=now;t<now+180000;t+=50){
  const state=update(cache,camera,height,scale,t),signal=cache.stellarDiagnostic?.signals.get(id);
  if(signal?.animating&&signal.pulse/Math.max(.00001,signal.strength)>.96)return {now:t,state};
 }
 throw Error('No visible meaningful twinkle within deterministic observation window: '+id);
}
