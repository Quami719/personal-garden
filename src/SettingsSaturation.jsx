import {useEffect,useRef} from 'react';

export default function SettingsSaturation({value,disabled,onPreview,onSave}){
 const pending=useRef(null),timer=useRef(null),latest=useRef();latest.current={onPreview,onSave};
 function flush(){clearTimeout(timer.current);if(pending.current===null)return;const next=pending.current;pending.current=null;latest.current.onSave(next);}
 useEffect(()=>()=>flush(),[]);
 const percent=Math.round(value*100),hint=disabled?'Turn on chromatic affinity to adjust':'Regional color intensity';
 return <div className="settings-row settings-saturation-row">
  <label className="settings-label" htmlFor="atlas-saturation-preference"><span id="atlas-saturation-label">Chromatic saturation</span><small id="atlas-saturation-hint">{hint}</small></label>
  <div className="settings-range" style={{'--range-fill':percent/2+'%'}}>
   <output htmlFor="atlas-saturation-preference" aria-hidden="true">{percent}%</output>
   <input id="atlas-saturation-preference" type="range" min="0" max="200" step="5" value={percent} disabled={disabled} aria-labelledby="atlas-saturation-label" aria-valuetext={percent+'%'} aria-describedby="atlas-saturation-hint" onChange={event=>{const next=Number(event.target.value)/100;pending.current=next;latest.current.onPreview(next);clearTimeout(timer.current);timer.current=setTimeout(flush,300);}} onPointerUp={flush} onPointerCancel={flush} onKeyUp={flush} onBlur={flush}/>
  </div>
 </div>;
}
