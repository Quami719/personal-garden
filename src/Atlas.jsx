import {createActivityWake} from './activity-wake.js';
import {createDemandLoop} from './render-loop.js';
import {atlasOverviewDistance} from './spatial-layout.js';
import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {createAtlasScene,updateAtlasScene,updateSpatialLabels,updateStellarAppearance,disposeAtlasScene} from "./atlas-scene.js";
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
  },
  ref,
) {
  const host = useRef(),
    runtime = useRef(),
    latest = useRef({}),
    [hover, setHover] = useState(null),
    [centeredId, setCenteredId] = useState(null);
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
  };
  useImperativeHandle(
    ref,
    () => ({
      reset() {
        setCenteredId(null);
        const r = runtime.current;
        if (r) {
          r.destination = {
            camera: new THREE.Vector3(0, 0, r.overviewDistance || 255),
            target: new THREE.Vector3(),
          };
          r.invalidate?.();
        }
      },
      focus(position) {
        setCenteredId(null);
        const r = runtime.current;
        if (r) {
          const p = new THREE.Vector3(...position);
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
        const target = new THREE.Vector3(...spark.position);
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
        const v = new THREE.Vector3(...spark.position).project(r.camera),
          rect = host.current.getBoundingClientRect();
        const depth=-new THREE.Vector3(...spark.position).applyMatrix4(r.camera.matrixWorldInverse).z;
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
      "Interactive 3D Atlas. Drag to rotate, scroll to zoom, right-drag to pan. Use Garden for keyboard browsing.",
    );
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
    camera.position.set(0, 0, 255);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.addEventListener("start", () => latest.current.onExplore?.());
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
    runtime.current = r;
    const raycaster = new THREE.Raycaster(),
      pointer = new THREE.Vector2();
    let down = null,
      lastHover = null,
      emptyClicks = [];
    const locate = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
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
      down = null;
      emptyClicks = [];
    };
    const onMove = (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) >= 5)
        down.moved = true;
      if (e.pointerType === "touch") return;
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
    renderer.domElement.addEventListener("pointercancel", onCancel);
    renderer.domElement.addEventListener("dblclick", onDoubleClick);
    let sized = false;
    const observer = new ResizeObserver(() => {
      const { width, height } = element.getBoundingClientRect();
      if (width && height) {
        const drawingSize=renderer.getSize(new THREE.Vector2());
        if(drawingSize.x!==Math.floor(width)||drawingSize.y!==Math.floor(height))renderer.setSize(width,height);
        camera.aspect = width / height;
        r.overviewDistance = atlasOverviewDistance(latest.current.sparks,camera.aspect,camera.fov);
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
      if (scene.fog) {
        scene.fog.near = Math.max(10, distance * 0.8);
        scene.fog.far = distance + 350;
      }
      // Luminosity does not move labels. Recompute typography only for camera,
      // layout/selection changes or a fade that has not settled yet.
      if(props.active&&(moved||hadDestination||r.labelsPending))r.labelsPending=updateSpatialLabels(r.content,camera,element.clientHeight,dt);
      if(props.active&&needsDraw){const activity=updateStellarAppearance(r.content,camera,element.clientHeight,r.overviewDistance/255);r.activityAnimating=activity.animating;activityWake.schedule(activity);renderer.render(scene,camera);}
      return props.active&&(!!r.destination||moved||r.labelsPending||r.activityAnimating);
    });
    r.invalidate=()=>{r.dirty=true;r.labelsPending=true;if(latest.current.active&&!document.hidden)loop.wake();};
    r.invalidateActivity=()=>{r.dirty=true;if(latest.current.active&&!document.hidden)loop.wake();};
    r.suspendActivity=()=>{r.content.activityScheduler?.suspend();loop.pause();activityWake.pause();r.activityAnimating=false;};
    const onControlsChange=()=>r.invalidate();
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
      document.removeEventListener('visibilitychange',onVisibility);
      observer.disconnect();
      controls.dispose();
      disposeAtlasScene(r.content);
      renderer.dispose();
      renderer.domElement.remove();
      runtime.current = null;
    };
  }, []);
  useEffect(()=>{
    const r=runtime.current;if(!r)return;
    updateAtlasScene(r.content,latest.current,hover,centeredId);
    r.objects=r.content.objects;r.labels=r.content.labels;r.centeredId=centeredId;
    r.overviewDistance=atlasOverviewDistance(sparks,r.camera.aspect,r.camera.fov);
    if(latest.current.active){updateStellarAppearance(r.content,r.camera,r.content.host.clientHeight,r.overviewDistance/255);r.renderer.render(r.scene,r.camera);}
    r.invalidate?.();
  },[sparks,threads,constellations,selected,focusedIds,theme,hover,centeredId,reducedMotion]);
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
