export const RETRY_ALARM='lumari-chart-retry';
// Browser alarms may run late. Persisted queue deadlines remain authoritative;
// an alarm is only a wake-up, never an acknowledgement or a reason to drop data.
export function nextRetryAt(rows,now=Date.now()){
 const deadlines=rows.filter(row=>Number.isFinite(row.nextAttempt)&&row.nextAttempt!==null).map(row=>row.nextAttempt);
 return deadlines.length?Math.max(now+60000,Math.min(...deadlines)):null;
}
export async function scheduleRetry(queue,alarms,now=Date.now()){
 if(!alarms?.create||!alarms?.clear)return null;
 const when=nextRetryAt(await queue.list(),now);
 if(when===null)await alarms.clear(RETRY_ALARM);else await alarms.create(RETRY_ALARM,{when});
 return when;
}
