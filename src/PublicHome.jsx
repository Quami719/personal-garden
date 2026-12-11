import React,{useEffect,useMemo,useRef,useState} from 'react';
import Atlas from './Atlas.jsx';
import Garden from './garden/OrganicGarden.jsx';
import {createGardenPlanCache} from './garden-presentation.js';
import {exampleCollection} from './examples.js';
import {buildThreads,buildConstellations} from './engine.js';
import {gardenWeights} from './garden-composition.js';
import './public-home.css';

function Arc({className=''}){return <span aria-hidden="true" className={'public-arc '+className}/>;}
function useReducedMotion(){
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{const query=matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setReduced(query.matches);query.addEventListener('change',change);return()=>query.removeEventListener('change',change);},[]);
 return reduced;
}

// Intentionally self-contained: this sample never imports persistence, Chart
// delivery, model installation or backup APIs, and never reads an owner Atlas.
function SampleCollection({theme}){
 const [collection]=useState(()=>exampleCollection()),[view,setView]=useState('atlas'),[selected,setSelected]=useState(null),[scope,setScope]=useState(null),[error,setError]=useState(''),[visible,setVisible]=useState(false);
 const atlas=useRef(),host=useRef(),lastSelected=useRef(),plans=useRef(),reducedMotion=useReducedMotion();if(!plans.current)plans.current=createGardenPlanCache();
 const threads=useMemo(()=>buildThreads(collection),[collection]),constellations=useMemo(()=>buildConstellations(collection.sparks,threads),[collection,threads]);
 const weights=useMemo(()=>gardenWeights(collection.sparks,threads),[collection,threads]);
 const sparks=scope?collection.sparks.filter(s=>scope.ids.includes(s.id)):collection.sparks,spark=collection.sparks.find(s=>s.id===selected);
 useEffect(()=>{const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.01});observer.observe(host.current);return()=>observer.disconnect();},[]);
 useEffect(()=>{if(selected)host.current.querySelector('.public-detail-top button')?.focus({preventScroll:true});else if(lastSelected.current)host.current.querySelector(`.organic-spark[data-id="${CSS.escape(lastSelected.current)}"]`)?.focus({preventScroll:true});lastSelected.current=selected;},[selected]);
 const reset=()=>{setSelected(null);setScope(null);atlas.current?.reset();};
 const select=id=>{setSelected(id);if(view==='atlas')atlas.current?.centerOn(id);};
 const selectConstellation=c=>{setSelected(null);setScope(c);atlas.current?.focus(c.position);};
 return <div className="public-preview" ref={host}>
  <div className="public-preview-bar"><span className="public-sample-label">{sparks.length} sample Sparks</span><div className="public-view-switch" role="group" aria-label="Sample collection view"><button aria-pressed={view==='atlas'} disabled={!!error} onClick={()=>setView('atlas')}>Atlas</button><button aria-pressed={view==='garden'} onClick={()=>setView('garden')}>Garden</button></div><button className="public-reset" onClick={reset} aria-label="Reset sample collection">Reset <span aria-hidden="true">↗</span></button></div>
  <div className="public-preview-stage">
   {!error&&<Atlas ref={atlas} sparks={collection.sparks} threads={threads} constellations={constellations} selected={selected} focusedIds={scope?.ids??null} theme={theme} reducedMotion={reducedMotion} active={view==='atlas'&&visible} panMode={false} onSelect={select} onDismiss={()=>setSelected(null)} onClearSelection={reset} onConstellation={selectConstellation} onError={message=>{setError(message);setView('garden');}}/>}
   {view==='garden'&&<div className="garden-content public-sample-garden"><Garden sparks={sparks} threads={threads} weights={weights} reducedMotion={reducedMotion} transition={false} selectedId={selected} planCache={plans.current} compositionKey={'sample|'+(scope?.label||'all')} project={()=>null} onOpen={select}/></div>}
   {scope&&!spark&&<div className="public-sample-scope"><span>{scope.label}</span><button onClick={reset} aria-label="Show all sample Sparks">Show all</button></div>}
   {spark&&<aside className="public-spark-detail" aria-label="Sample Spark details" onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();setSelected(null);}}}><div className="public-detail-top"><span>A sample Spark</span><button onClick={()=>setSelected(null)} aria-label="Close sample Spark details">×</button></div>{spark.image&&<img className="public-detail-image" src={spark.image} alt={spark.title}/>}<h3>{spark.title}</h3><p>{spark.body}</p><span className="public-detail-source">{spark.source}</span><p className="public-thread-note">Follow its illuminated Threads to see what it connects with.</p></aside>}
   {view==='atlas'&&!spark&&!scope&&<p className="public-orbit-hint">Drag to explore · Scroll or pinch to approach · Select a Spark</p>}
  </div>
  <div className="public-preview-caption"><span>This is an illustrative collection, separate from anything you save.</span>{error&&<span role="status">The Garden is available while 3D is unavailable.</span>}</div>
 </div>;
}

export default function PublicHome(){
 const [theme,setTheme]=useState('dark');
 useEffect(()=>{const previous=document.documentElement.dataset.theme;document.documentElement.dataset.theme=theme;return()=>{if(previous)document.documentElement.dataset.theme=previous;else delete document.documentElement.dataset.theme;};},[theme]);
 return <div className="public-home">
  <a className="public-skip" href="#explore">Skip to the interactive sample</a>
  <header className="public-header"><a href="#" className="public-wordmark" aria-label="Lumari home"><Arc/><span>Lumari</span></a><nav aria-label="Main navigation"><a className="public-philosophy-link" href="#philosophy">The philosophy</a><a className="public-open" href="?app=1">Open Lumari <span aria-hidden="true">↗</span></a></nav></header>
  <main>
   <section className="public-hero"><p className="public-eyebrow">A quiet place for your curiosity</p><h1>A constellation<br/>of you.</h1><div className="public-hero-bottom"><p>A thought, an image, a corner of the internet.<br/>Keep what catches your attention. Give its connections room to emerge.</p><a className="public-primary" href="#explore">Explore a sample <span aria-hidden="true">↓</span></a></div></section>
   <section className="public-explore" id="explore" aria-labelledby="public-explore-title"><div className="public-section-intro"><div><p className="public-eyebrow">Take a look around</p><h2 id="public-explore-title">One collection. Many ways to see.</h2></div><button className="public-theme" aria-label={theme==='dark'?'Switch sample to Ink':'Switch sample to Night Sky'} onClick={()=>setTheme(t=>t==='dark'?'light':'dark')}>{theme==='dark'?'Night Sky':'Ink'} <span aria-hidden="true">◐</span></button></div><SampleCollection theme={theme}/><div className="public-view-notes"><p><strong>Atlas</strong> lets you move through a living constellation of related Sparks.</p><p><strong>Garden</strong> brings the same collection into a composed, two-dimensional view.</p></div></section>
   <section className="public-philosophy" id="philosophy" aria-labelledby="public-philosophy-title"><p className="public-eyebrow">The philosophy</p><h2 id="public-philosophy-title">Meaning grows<br/>through attention.</h2><div className="public-philosophy-copy"><p>Some things stay with you before you know why. A line from a poem. The light in a photograph. An idea you keep returning to.</p><p>Lumari gives those things a place to gather. Each one becomes a Spark. Threads emerge between them, and Constellations take shape as your collection grows. An older Spark can find new meaning through a connection you hadn’t seen before.</p><p>You can add your own Context, or simply keep something because it moves you. There is room to explore at your own pace.</p></div></section>
   <section className="public-principles" aria-label="Lumari principles"><article><span>01</span><h3>Chart what moves you.</h3><p>A thought, an image, a page worth returning to. Collect deliberately, with a little room for the unexpected.</p></article><article><span>02</span><h3>Let connections emerge.</h3><p>Follow a Thread across ideas, images and moments. Rediscovery gives something familiar a new place in your thinking.</p></article><article><span>03</span><h3>Be entirely yourself.</h3><p>Your collection begins private and stays on your device. Local processing and personal Context leave space for your own thoughts.</p></article></section>
   <section className="public-invitation"><Arc/><h2>Make room for<br/>your next Spark.</h2><p>Start with what catches your attention.<br/>Connections will find their own way.</p><a className="public-primary" href="?app=1">Open Lumari <span aria-hidden="true">↗</span></a><p className="public-invitation-note">Local-first. Private by default. No account required.</p></section>
  </main>
  <footer className="public-footer"><span>Lumari · A constellation of you.</span><div><a href="https://github.com/Quami719/personal-garden">View source</a><a href="https://github.com/Quami719/personal-garden/blob/main/docs/PRIVACY.md">Privacy principles</a></div></footer>
 </div>;
}
