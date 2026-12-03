import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { prominence } from "./engine";

const Garden = forwardRef(function Garden(
  {
    items,
    edges,
    clusters,
    selected,
    focusedIds,
    theme,
    reducedMotion,
    active,
    panMode,
    onSelect,
    onDismiss,
    onCluster,
    onError,
  },
  ref,
) {
  const host = useRef(),
    runtime = useRef(),
    latest = useRef({}),
    [hover, setHover] = useState(null),
    [centeredId, setCenteredId] = useState(null);
  latest.current = {
    items,
    edges,
    clusters,
    selected,
    focusedIds,
    theme,
    reducedMotion,
    active,
    panMode,
    onSelect,
    onDismiss,
    onCluster,
    onError,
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
        }
      },
      centerOn(id) {
        const r = runtime.current;
        const item = latest.current.items.find((item) => item.id === id);
        if (!r || !item) return;
        const target = new THREE.Vector3(...item.position);
        // Translate camera and pivot together to retain viewing angle and zoom.
        r.destination = {
          camera: r.camera.position.clone().add(target.clone().sub(r.controls.target)),
          target,
          centerOn: true,
        };
        setCenteredId(id);
      },
      project(id) {
        const r = runtime.current,
          item = latest.current.items.find((i) => i.id === id);
        if (!r || !item) return null;
        const v = new THREE.Vector3(...item.position).project(r.camera),
          rect = host.current.getBoundingClientRect();
        return {
          x: rect.left + ((v.x + 1) * rect.width) / 2,
          y: rect.top + ((-v.y + 1) * rect.height) / 2,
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
        "3D is unavailable in this browser. Your garden is available in the gallery.",
      );
      return;
    }
    const element = host.current;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    element.prepend(renderer.domElement);
    renderer.domElement.setAttribute(
      "aria-label",
      "Interactive 3D garden. Drag to rotate, scroll to zoom, right-drag to pan. Use the gallery for keyboard browsing.",
    );
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
    camera.position.set(0, 0, 255);
    const controls = new OrbitControls(camera, renderer.domElement);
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
    runtime.current = r;
    const raycaster = new THREE.Raycaster(),
      pointer = new THREE.Vector2();
    let down = null,
      lastHover = null,
      emptyClicks = [],
      frame;
    const locate = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        (-(e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      return raycaster
        .intersectObjects(r.objects)
        .find((hit) => hit.object.userData.item)?.object.userData.item;
    };
    const onDown = (e) => {
      if (!e.isPrimary) {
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
      // An immediate drag must orbit the chosen node, not a halfway pivot.
      if (r.destination?.centerOn) {
        camera.position.copy(r.destination.camera);
        controls.target.copy(r.destination.target);
        controls.update();
      }
      r.destination = null;
    };
    const onUp = (e) => {
      if (
        down &&
        down.pointerId === e.pointerId &&
        !down.moved &&
        Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5 &&
        e.button === 0
      ) {
        const item = locate(e);
        if (item) {
          emptyClicks = [];
          latest.current.onSelect(item.id);
        } else {
          emptyClicks = [...emptyClicks.slice(-1), { panelOpen: down.panelOpen }];
          latest.current.onDismiss();
        }
      } else {
        emptyClicks = [];
      }
      down = null;
    };
    const onDoubleClick = (e) => {
      // Both clicks must start with details closed. A double-click that begins
      // by dismissing details only dismisses them; it does not clear the pivot.
      if (
        e.button !== 0 ||
        latest.current.selected ||
        !r.centeredId ||
        emptyClicks.length !== 2 ||
        emptyClicks.some((click) => click.panelOpen) ||
        locate(e)
      ) return;
      setCenteredId(null);
      r.destination = {
        camera: camera.position.clone().sub(controls.target),
        target: new THREE.Vector3(),
        centerOn: true,
      };
      emptyClicks = [];
    };
    const onCancel = () => { down = null; emptyClicks = []; };
    const onMove = (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) >= 5)
        down.moved = true;
      if (e.pointerType === "touch") return;
      const item = locate(e),
        id = item?.id || null;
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
        renderer.setSize(width, height);
        camera.aspect = width / height;
        r.overviewDistance = Math.max(255, 235 / camera.aspect);
        if (!sized) {
          camera.position.z = r.overviewDistance;
          sized = true;
        }
        camera.updateProjectionMatrix();
      }
    });
    observer.observe(element);
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const props = latest.current;
      controls.enabled = props.active;
      controls.enableDamping = !props.reducedMotion;
      controls.mouseButtons.LEFT = props.panMode
        ? THREE.MOUSE.PAN
        : THREE.MOUSE.ROTATE;
      controls.touches.ONE = props.panMode
        ? THREE.TOUCH.PAN
        : THREE.TOUCH.ROTATE;
      if (r.destination) {
        const t = props.reducedMotion ? 1 : 0.11;
        camera.position.lerp(r.destination.camera, t);
        controls.target.lerp(r.destination.target, t);
        if (camera.position.distanceTo(r.destination.camera) < 0.05) {
          camera.position.copy(r.destination.camera);
          controls.target.copy(r.destination.target);
          r.destination = null;
        }
      }
      controls.update();
      const distance = camera.position.distanceTo(controls.target);
      for (const { element: label, position, isCluster, id } of r.labels) {
        const v = position.clone().project(camera);
        const visible =
          v.z < 1 &&
          v.z > -1 &&
          Math.abs(v.x) < 0.94 &&
          Math.abs(v.y) < 0.93 &&
          (isCluster ||
            distance < 175 ||
            id === props.selected ||
            id === r.centeredId ||
            id === lastHover);
        label.style.display = visible ? "" : "none";
        label.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) * element.clientWidth) / 2}px,${((-v.y + 1) * element.clientHeight) / 2}px)`;
      }
      if (props.active) renderer.render(scene, camera);
    };
    tick();
    const lost = (e) => {
      e.preventDefault();
      latest.current.onError(
        "The 3D view was interrupted. You can continue in the gallery.",
      );
    };
    renderer.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      r.labels.forEach((l) => l.element.remove());
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
        o.material?.map?.dispose();
      });
      runtime.current = null;
    };
  }, []);
  useEffect(() => {
    const r = runtime.current;
    if (!r) return;
    for (const o of [...r.scene.children]) {
      r.scene.remove(o);
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    }
    r.labels.forEach((l) => l.element.remove());
    r.labels = [];
    r.objects = [];
    const dark = theme === "dark",
      color = dark ? 0xf2f3f5 : 0x17191b;
    const hasFocus = focusedIds !== null && focusedIds !== undefined;
    const focus = new Set(focusedIds || []),
      related = new Set([selected]);
    if (selected)
      edges
        .filter((e) => e.source === selected || e.target === selected)
        .slice(0, 10)
        .forEach((e) => {
          related.add(e.source);
          related.add(e.target);
        });
    const emphasized = (id) =>
      selected ? related.has(id) : hasFocus ? focus.has(id) : true;
    const label = (text, position, isCluster, id, fn) => {
      const el = document.createElement(isCluster ? "button" : "span");
      el.className = isCluster ? "cluster-label" : "node-label";
      el.textContent = text;
      if (isCluster) {
        el.type = "button";
        el.setAttribute("aria-label", `Explore cluster: ${text}`);
        el.onclick = fn;
      }
      host.current.append(el);
      r.labels.push({
        element: el,
        position: new THREE.Vector3(...position),
        isCluster,
        id,
      });
    };
    const glow = document.createElement("canvas");
    glow.width = 64;
    glow.height = 64;
    const ctx = glow.getContext("2d"),
      gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,255,.6)");
    gradient.addColorStop(0.2, "rgba(255,255,255,.12)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    for (const item of items) {
      const weight = prominence(item, edges),
        isSelected = item.id === selected || item.id === centeredId,
        bright = emphasized(item.id);
      const radius = (dark ? 0.75 : 0.85 * weight) * (isSelected ? 1.8 : 1);
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 12, 8),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: bright ? (dark ? 0.62 + weight * 0.13 : 1) : 0.12,
        }),
      );
      sphere.position.set(...item.position);
      sphere.userData.item = item;
      r.scene.add(sphere);
      r.objects.push(sphere);
      // A larger invisible hit target keeps small points usable on touchscreens.
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(3.4, 8, 6),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hit.position.copy(sphere.position);
      hit.userData.item = item;
      r.scene.add(hit);
      r.objects.push(hit);
      if (dark && bright && weight > 1.3) {
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: new THREE.CanvasTexture(glow),
            transparent: true,
            opacity: isSelected ? 0.9 : 0.34,
            depthWrite: false,
          }),
        );
        sprite.position.copy(sphere.position);
        sprite.scale.setScalar(weight * (isSelected ? 11 : 6));
        r.scene.add(sprite);
      }
      if (isSelected || hover === item.id || (!selected && weight > 1.95))
        label(
          item.title,
          item.position.map((v, k) => v + (k === 1 ? 5 : 0)),
          false,
          item.id,
        );
    }
    const byId = new Map(items.map((i) => [i.id, i])),
      positions = [],
      colors = [];
    // Bound the visual edge density; all relationships remain inspectable in the detail view.
    const counts = new Map();
    for (const edge of edges) {
      const isRelated =
        selected && (edge.source === selected || edge.target === selected);
      if (
        !isRelated &&
        ((counts.get(edge.source) || 0) >= 6 ||
          (counts.get(edge.target) || 0) >= 6)
      )
        continue;
      counts.set(edge.source, (counts.get(edge.source) || 0) + 1);
      counts.set(edge.target, (counts.get(edge.target) || 0) + 1);
      const a = byId.get(edge.source),
        b = byId.get(edge.target);
      if (!a || !b) continue;
      let alpha = 0.035 + edge.strength * 0.16;
      if (selected) alpha = isRelated ? 0.22 + edge.strength * 0.3 : 0.015;
      else if (hasFocus && !focus.has(a.id)) alpha = 0.015;
      positions.push(...a.position, ...b.position);
      const shade = dark ? alpha : 1 - alpha,
        col = new THREE.Color().setRGB(
          shade,
          shade,
          shade,
          THREE.SRGBColorSpace,
        );
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    r.scene.add(
      new THREE.LineSegments(
        geometry,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: dark ? 0.65 : 0.7,
          depthWrite: false,
        }),
      ),
    );
    for (const group of clusters) {
      if (selected && !group.ids.includes(selected)) continue;
      if (hasFocus && !group.ids.some((id) => focus.has(id))) continue;
      label(
        group.label,
        group.position.map((v, k) => v + (k === 1 ? -30 : 0)),
        true,
        group.id,
        () => latest.current.onCluster(group),
      );
    }
    r.centeredId = centeredId;
  }, [items, edges, clusters, selected, focusedIds, theme, hover, centeredId]);
  return (
    <div
      className="garden-canvas"
      ref={host}
      style={{ visibility: active ? "visible" : "hidden" }}
    />
  );
});
export default Garden;
