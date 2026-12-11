export default function SettingsSwitch({id,label,checked,disabled=false,hint,onChange}){
 return <label className="settings-row settings-switch-row" htmlFor={id}>
  <span className="settings-label"><span id={id+'-label'}>{label}</span>{hint&&<small id={id+'-hint'}>{hint}</small>}</span>
  <span className="settings-switch">
   <input id={id} type="checkbox" role="switch" aria-labelledby={id+'-label'} aria-describedby={hint?id+'-hint':undefined} checked={checked} disabled={disabled} onChange={event=>onChange(event.target.checked)}/>
   <span className="settings-switch-track" aria-hidden="true"><span className="settings-switch-state">{checked?'On':'Off'}</span><span className="settings-switch-thumb"/></span>
  </span>
 </label>;
}
