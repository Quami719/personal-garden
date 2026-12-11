import {createActivityWake} from './activity-wake.js';
import {createDemandLoop} from './render-loop.js';
import {atlasOverviewDistance} from './spatial-layout.js';
import {refinedOverviewDistance} from './atlas-spatial.js';
import {spatialInputs,createSpatialRefinement} from './atlas-spatial-state.js';
import {pickAtlasSpark} from './atlas-batch.js';
import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useImperativeHandle,
  useRef,
  useState,
  useMemo,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {createAtlasScene,updateAtlasScene,updateSpatialLabels,updateStellarAppearance,updateSpatialPositions,disposeAtlasScene} from "./atlas-scene.js";
const Atlas = forwardRef(function Atlas(
  {
    sparks,
    threads,
    constellations,
    selected,
    focusedIds,
    theme,
    reducedMotion,
    active,
    panMode,
    onSelect,
    onDismiss,
    onClearSelection,
    onConstellation,
    onError,
    onExplore,
    settings,
  },
  ref,
) {
  const host = useRef(),
    runtime = useRef(),
    latest = useRef({}),
    [hover, setHover] = useState(null),
    [centeredId, setCenteredId] = useState(null),[keyboardFocusId,setKeyboardFocusId]=useState(null),[spatialState,setSpatialState]=useState(null),spatialModel=useRef();
  if(!spatialModel.current)spatialModel.current=createSpatialRefinement();
  const spatialInput=useMemo(()=>spatialInputs(sparks,threads),[sparks,threads]);
  latest.current = {
    sparks,
    threads,
    constellations,
    selected,
    focusedIds,
    theme,
    reducedMotion,
    active,
    panMode,
    onSelect,
    onDismiss,
    onClearSelection,
    onConstellation,
    onError,
    onExplore,
    settings,
    keyboardFocusId,
    spatialState,
    deferSpatial:true,
    animateSpatial:true,
  };
  useImperativeHandle(
    ref,
    () => ({
      reset() {
        setCenteredId(null);
        const r = runtime.current;
        if (r) {
          r.followSettledSelection=false;
          r.destination = {
            camera: new THREE.Vector3(0, 0, r.overviewDistance || 255),
            target: new THREE.Vector3(),
          };
          r.invalidate?.();
        }
      },
      focus(position,ids) {
        setCenteredId(null);
        const r = runtime.current;
        if (r) {
          const p = new THREE.Vector3(...position);
          if(ids?.length){const nodes=ids.map(id=>r.content.renderedSparks.get(id)).filter(Boolean);if(nodes.length){p.set(0,0,0);for(const n of nodes)p.add(n.sphere.position);p.multiplyScalar(1/nodes.length);}}
          const direction = r.camera.position
            .clone()
            .sub(r.controls.target)
            .normalize();
          r.destination = {
            camera: p.clone().add(direction.multiplyScalar(115)),
            target: p,
          };
          r.invalidate?.();
        }
      },
      centerOn(id,position) {
        const r = runtime.current;
        const spark = latest.current.sparks.find((spark) => spark.id === id)||(position?{position}:null);
        if (!r || !spark) return;
        r.followSettledSelection=true;
        const target = r.content.renderedSparks.get(id)?.sphere.position.clone()||new THREE.Vector3(...spark.position);
        // Translate camera and pivot together to retain viewing angle and zoom.
        r.destination = {
          camera: r.camera.position
            .clone()
            .add(target.clone().sub(r.controls.target)),
          target,
          centerOn: true,
        };
        r.invalidate?.();
        setCenteredId(id);
      },
      project(id) {
        const r = runtime.current,
          spark = latest.current.sparks.find((i) => i.id === id);
        if (!r || !spark) return null;
        const position=r.content.renderedSparks.get(id)?.sphere.position||new THREE.Vector3(...spark.position);
        const v = position.clone().project(r.camera),
          rect = host.current.getBoundingClientRect();
        const depth=-position.clone().applyMatrix4(r.camera.matrixWorldInverse).z;
        if(depth<=0||v.z>1||v.z<-1||Math.abs(v.x)>1.3||Math.abs(v.y)>1.3)return null;
        return {
          x: rect.left + ((v.x + 1) * rect.width) / 2,
          y: rect.top + ((-v.y + 1) * rect.height) / 2,
          radius: (r.content.renderedSparks.get(id)?.sphere.scale.x||1)*rect.height/(2*Math.tan(r.camera.fov*Math.PI/360)*Math.max(.1,depth)),
          opacity:r.content.renderedSparks.get(id)?.sphere.material.opacity,
        };
      },
    }),
    [],
  );
  useEffect(() => {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      latest.current.onError(
        "3D is unavailable in this browser. Your Sparks are available in Garden.",
      );
      return;
    }
    const element = host.current;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    element.prepend(renderer.domElement);
    renderer.domElement.setAttribute(
      "aria-label",
      "Interactive 3D Atlas. Drag to rotate, scroll to zoom, right-drag to pan. Arrow keys explore Sparks; Enter opens the focused Spark.",
    );
    renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('role','group');
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
    camera.position.set(0, 0, 255);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.addEventListener("start", () => {if(runtime.current){runtime.current.userNavigated=true;runtime.current.clearHover?.();}latest.current.onExplore?.();});
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 25;
    controls.maxDistance = 1400;
    controls.enablePan = true;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 0.7;
    const r = {
      renderer,
      scene,
      camera,
      controls,
      objects: [],
      labels: [],
      destination: null,
      overviewDistance: 255,
    };
    r.content=createAtlasScene(scene,element,latest.current.sparks.length);
    r.content.keyboardCanvas=renderer.domElement;
    runtime.current = r;
    const focusSpark=id=>{if(!id)return;r.userNavigated=true;setKeyboardFocusId(id);latest.current.onExplore?.();const node=r.content.renderedSparks.get(id),frame=r.content.stellarProjection?.frames.find(f=>f.node===node);if(node&&!frame?.visible){const target=node.sphere.position.clone();r.destination={camera:camera.position.clone().add(target.clone().sub(controls.target)),target,centerOn:true};}r.invalidate?.();};
    const keyboardFocus=()=>{if(!renderer.domElement.matches(':focus-visible'))return;const frames=r.content.stellarProjection?.frames.filter(f=>f.visible)||[],nearest=frames.sort((a,b)=>Math.hypot(a.x-element.clientWidth/2,a.y-element.clientHeight/2)-Math.hypot(b.x-element.clientWidth/2,b.y-element.clientHeight/2))[0];focusSpark(latest.current.selected||nearest?.node.label.id||latest.current.sparks[0]?.id);};
    const keyboardBlur=event=>{if(!event.relatedTarget?.closest?.('.spark-label'))setKeyboardFocusId(null);};
    const keyboard=event=>{if(event.altKey||event.ctrlKey||event.metaKey)return;const id=latest.current.keyboardFocusId||latest.current.selected;if(event.key==='Enter'||event.key===' '){if(id){event.preventDefault();latest.current.onSelect(id);}return;}if(event.key==='Escape'){setKeyboardFocusId(null);return;}if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;event.preventDefault();const frames=r.content.stellarProjection?.frames||[],current=frames.find(f=>f.node.label.id===id),direction=event.key==='ArrowLeft'?[-1,0]:event.key==='ArrowRight'?[1,0]:event.key==='ArrowUp'?[0,-1]:[0,1],ids=latest.current.sparks.map(s=>s.id);let next;
      if(event.key==='Home'||event.key==='End')next=event.key==='Home'?ids[0]:ids.at(-1);else if(current){let score=Infinity;for(const f of frames){if(!f.visible||f===current)continue;const dx=f.x-current.x,dy=f.y-current.y,forward=dx*direction[0]+dy*direction[1];if(forward<=1)continue;const value=Math.hypot(dx,dy)+Math.abs(dx*direction[1]-dy*direction[0])*1.6;if(value<score){score=value;next=f.node.label.id;}}}if(!next)next=ids[(Math.max(0,ids.indexOf(id))+(event.key==='ArrowLeft'||event.key==='ArrowUp'?ids.length-1:1))%ids.length];focusSpark(next);
    };
    renderer.domElement.addEventListener('focus',keyboardFocus);renderer.domElement.addEventListener('blur',keyboardBlur);renderer.domElement.addEventListener('keydown',keyboard);
    const raycaster = new THREE.Raycaster(),
      pointer = new THREE.Vector2();
    let down = null,
      lastHover = null,
      emptyClicks = [];
    const clearHover=()=>{lastHover=null;setHover(null);renderer.domElement.style.cursor="grab";};r.clearHover=clearHover;
    const locate = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if(r.content.useBatch)return pickAtlasSpark(r.content,e.clientX-rect.left,e.clientY-rect.top,{touch:e.pointerType==='touch'});
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        (-(e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      return raycaster
        .intersectObjects(r.objects)
        .find((hit) => hit.object.userData.spark)?.object.userData.spark;
    };
    const onDown = (e) => {
      if (!e.isPrimary) {
        r.destination=null;
        down = null;
        emptyClicks = [];
        return;
      }
      down = {
        x: e.clientX,
        y: e.clientY,
        pointerId: e.pointerId,
        panelOpen: !!latest.current.selected,
        moved: false,
      };
      // Selection centering translates camera and pivot together even during
      // rotation. Pan and overview/focus gestures interrupt from the current view.
      if(!r.destination?.centerOn||e.button===2||e.shiftKey||latest.current.panMode)r.destination=null;
      if(e.button===2||e.shiftKey||latest.current.panMode)r.followSettledSelection=false;
    };
    const onUp = (e) => {
      if (
        down &&
        down.pointerId === e.pointerId &&
        !down.moved &&
        Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5 &&
        e.button === 0
      ) {
        const spark = locate(e);
        if (spark) {
          emptyClicks = [];
          latest.current.onSelect(spark.id);
        } else {
          emptyClicks = [
            ...emptyClicks.slice(-1),
            { panelOpen: down.panelOpen },
          ];
          latest.current.onDismiss();
        }
      } else {
        emptyClicks = [];
      }
      down = null;
    };
    const onDoubleClick = (e) => {
      if(e.button!==0||emptyClicks.length!==2||locate(e))return;
      latest.current.onClearSelection?.();
      setCenteredId(null);setHover(null);lastHover=null;
      r.destination = {
        camera: camera.position.clone().sub(controls.target),
        target: new THREE.Vector3(),
        centerOn: true,
      };
      emptyClicks = [];
      r.invalidate?.();
    };
    const onCancel = () => {
      clearHover();
      down = null;
      emptyClicks = [];
    };
    const onMove = (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) >= 5)
        down.moved = true;
      if (e.pointerType === "touch") return;
      if(down?.moved){clearHover();return;}
      const spark = locate(e),
        id = spark?.id || null;
      if (id !== lastHover) {
        lastHover = id;
        setHover(id);
        renderer.domElement.style.cursor = id ? "pointer" : "grab";
      }
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerleave", clearHover);
    renderer.domElement.addEventListener("pointercancel", onCancel);
    renderer.domElement.addEventListener("dblclick", onDoubleClick);
    let sized = false;
    const observer = new ResizeObserver(() => {
      const { width, height } = element.getBoundingClientRect();
      if (width && height) {
        const drawingSize=renderer.getSize(new THREE.Vector2());
        if(drawingSize.x!==Math.floor(width)||drawingSize.y!==Math.floor(height))renderer.setSize(width,height);
        camera.aspect = width / height;
        const rendered=[...r.content.renderedSparks.values()].map(n=>({position:n.positionTarget?.toArray()||n.sphere.position.toArray()}));
        r.overviewDistance = refinedOverviewDistance(rendered.length?rendered:latest.current.sparks,camera.aspect,camera.fov);
        controls.maxDistance=Math.max(1400,r.overviewDistance*1.7);camera.far=Math.max(2000,r.overviewDistance*3);
        if (!sized) {
          camera.position.z = r.overviewDistance;
          sized = true;
        }
        camera.updateProjectionMatrix();
        // setSize clears the drawing buffer. Repaint in this same observer turn.
        if(latest.current.active){updateStellarAppearance(r.content,camera,element.clientHeight,r.overviewDistance/255);renderer.render(scene,camera);}
        r.invalidate?.();
      }
    });
    observer.observe(element);
    const translation=new THREE.Vector3();
    r.dirty=true;r.labelsPending=true;
    const activityWake=createActivityWake(()=>r.invalidateActivity?.(),{visible:()=>latest.current.active&&!document.hidden});
    r.activityWake=activityWake;
    const loop=createDemandLoop(dt=>{
      const props = latest.current;
      controls.enabled = props.active;
      controls.enableDamping = !props.reducedMotion;
      controls.mouseButtons.LEFT = props.panMode
        ? THREE.MOUSE.PAN
        : THREE.MOUSE.ROTATE;
      controls.touches.ONE = props.panMode
        ? THREE.TOUCH.PAN
        : THREE.TOUCH.ROTATE;
      const spatialMoved=updateSpatialPositions(r.content);r.spatialAnimating=!!r.content.positionTransition;if(spatialMoved){r.dirty=true;r.labelsPending=true;}
      const hadDestination=!!r.destination;
      if (r.destination) {
        const t = props.reducedMotion ? 1 : 0.11;
        if(r.destination.centerOn){translation.copy(r.destination.target).sub(controls.target).multiplyScalar(t);camera.position.add(translation);controls.target.add(translation);r.destination.camera.copy(camera.position).add(translation.copy(r.destination.target).sub(controls.target));}
        else {camera.position.lerp(r.destination.camera,t);controls.target.lerp(r.destination.target,t);}
        if (camera.position.distanceTo(r.destination.camera) < 0.05) {
          camera.position.copy(r.destination.camera);
          controls.target.copy(r.destination.target);
          r.destination = null;
        }
      }
      const moved=controls.update();
      const needsDraw=r.dirty||moved||hadDestination||r.activityAnimating;r.dirty=false;
      const distance = camera.position.distanceTo(controls.target);
      r.content.labelContextDistance=distance;
      if (scene.fog) {
        scene.fog.near = Math.max(10, distance * 0.8);
        scene.fog.far = distance + 350;
      }
      // Luminosity does not move labels. Recompute typography only for camera,
      // layout/selection changes or a fade that has not settled yet.
      if(props.active&&(moved||hadDestination||r.labelsPending))r.labelsPending=updateSpatialLabels(r.content,camera,element.clientHeight,dt);
      if(props.active&&needsDraw){const start=performance.now(),activity=updateStellarAppearance(r.content,camera,element.clientHeight,r.overviewDistance/255);r.activityAnimating=activity.animating;activityWake.schedule(activity);renderer.render(scene,camera);const cost=performance.now()-start;r.renderCost=r.renderCost===undefined?cost:r.renderCost*.9+cost*.1;r.content.performanceScale=Math.max(.35,Math.min(1,(matchMedia('(pointer:coarse)').matches?33:16.7)/Math.max(1,r.renderCost)));}
      return props.active&&(!!r.destination||moved||r.labelsPending||r.activityAnimating||r.spatialAnimating);
    });
    r.invalidate=()=>{r.dirty=true;r.labelsPending=true;if(latest.current.active&&!document.hidden)loop.wake();};
    r.invalidateActivity=()=>{r.dirty=true;if(latest.current.active&&!document.hidden)loop.wake();};
    r.suspendActivity=()=>{r.content.activityScheduler?.suspend();loop.pause();activityWake.pause();r.activityAnimating=false;};
    const onControlsChange=()=>r.invalidate();
    const typographyChanged=()=>r.invalidate();window.addEventListener('resize',typographyChanged);document.fonts?.addEventListener('loadingdone',typographyChanged);
    const onVisibility=()=>{if(document.hidden)r.suspendActivity();else r.invalidate();};
    controls.addEventListener('change',onControlsChange);
    document.addEventListener('visibilitychange',onVisibility);
    r.invalidate();
    const lost = (e) => {
      e.preventDefault();
      latest.current.onError(
        "The 3D view was interrupted. You can continue in the Garden.",
      );
    };
    renderer.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      loop.dispose();activityWake.dispose();r.invalidate=()=>{};r.invalidateActivity=()=>{};
      controls.removeEventListener('change',onControlsChange);
      window.removeEventListener('resize',typographyChanged);document.fonts?.removeEventListener('loadingdone',typographyChanged);
      document.removeEventListener('visibilitychange',onVisibility);
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerleave",clearHover);
      renderer.domElement.removeEventListener('focus',keyboardFocus);renderer.domElement.removeEventListener('blur',keyboardBlur);renderer.domElement.removeEventListener('keydown',keyboard);
      disposeAtlasScene(r.content);
      renderer.dispose();
      renderer.domElement.remove();
      runtime.current = null;
    };
  }, []);
  useEffect(()=>{
    let task,disposed=false;const run=()=>{task?.abort();if(document.hidden||disposed)return;const currentTask=new AbortController();task=currentTask;spatialModel.current.solve(spatialInput,{signal:currentTask.signal}).then(result=>{if(!disposed&&!currentTask.signal.aborted)setSpatialState({...result,key:spatialInput.key});}).catch(error=>{if(error.name!=='AbortError')latest.current.onError?.('The Atlas arrangement could not finish. Your Sparks remain available in Garden.');});};
    const visibility=()=>document.hidden?task?.abort():run();document.addEventListener('visibilitychange',visibility);run();return()=>{disposed=true;task?.abort();document.removeEventListener('visibilitychange',visibility);};
  },[spatialInput.key]);
  useEffect(()=>()=>spatialModel.current.dispose(),[]);
  useEffect(()=>{
    const r=runtime.current;if(!r)return;
    updateAtlasScene(r.content,latest.current,hover,centeredId);
    r.objects=r.content.objects;r.labels=r.content.labels;r.centeredId=centeredId;
    r.overviewDistance=refinedOverviewDistance([...r.content.renderedSparks.values()].map(n=>({position:n.positionTarget?.toArray()||n.sphere.position.toArray()})),r.camera.aspect,r.camera.fov);
    r.controls.maxDistance=Math.max(1400,r.overviewDistance*1.7);r.camera.far=Math.max(2000,r.overviewDistance*3);r.camera.updateProjectionMatrix();
    if(spatialState&&!r.spatialFramed){if(!r.userNavigated&&!selected&&!centeredId){r.camera.position.set(0,0,r.overviewDistance);r.controls.target.set(0,0,0);}r.spatialFramed=true;}
    if(spatialState!==r.centeredSettlement){r.centeredSettlement=spatialState;if(spatialState&&centeredId&&r.followSettledSelection){const position=spatialState.positions.get(centeredId);if(position){const target=new THREE.Vector3(...position);r.destination={camera:r.camera.position.clone().add(target.clone().sub(r.controls.target)),target,centerOn:true};}}}
    if(latest.current.active){updateStellarAppearance(r.content,r.camera,r.content.host.clientHeight,r.overviewDistance/255);r.renderer.render(r.scene,r.camera);}
    r.invalidate?.();
  },[sparks,threads,constellations,selected,focusedIds,theme,hover,centeredId,reducedMotion,settings,spatialState,keyboardFocusId]);
  useLayoutEffect(()=>{
    const r=runtime.current;if(!r)return;
    r.controls.enabled=active;r.controls.enableDamping=!reducedMotion;
    if(!active)r.suspendActivity?.();
    r.controls.mouseButtons.LEFT=panMode?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;
    r.controls.touches.ONE=panMode?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE;
    if(active){updateStellarAppearance(r.content,r.camera,r.content.host.clientHeight,r.overviewDistance/255);r.renderer.render(r.scene,r.camera);}
    r.invalidate?.();
  },[active,panMode,reducedMotion]);
  return (
    <div
      className="atlas-canvas"
      aria-hidden={!active}
      inert={active?undefined:true}
      ref={host}
      style={{ visibility: active ? "visible" : "hidden" }}
    />
  );
});
export default Atlas;
