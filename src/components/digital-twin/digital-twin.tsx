"use client";

import { useEffect, useRef } from "react";
import { scenes, resolvePose, visibleRegions, type Anchor, type Rect } from "@/lib/digital-twin/choreography";
import "./digital-twin.css";

const preferenceKey = "digital-twin-enabled";
const protectedSelectors = "header, footer, h1, h2, h3, h4, p, a, button, input, textarea, select, label, img, video, .home-project-card, .blog-card, .hologram-container, .hologram-art, .ai-panel, .service-row, .resume-card, blockquote";
const assetUrl = "/models/dilshan-character.glb";

/** This component is mounted only once an approved GLB exists and the release flag is enabled. */
export function DigitalTwin() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const surface = canvasRef.current;
    const button = controlRef.current;
    if (!surface || !button) return;
    const canvas = surface;
    const control = button;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const forced = matchMedia("(forced-colors: active)");
    const controller = new AbortController();
    const { signal } = controller;
    let dispose: (() => void) | undefined;
    let generation = 0;
    let enabled = true;
    let failed = false;
    let started = false;
    const hero = document.getElementById("home");
    const heroVisible = () => !!hero && hero.getBoundingClientRect().bottom > 0;
    try { enabled = localStorage.getItem(preferenceKey) !== "off"; } catch { /* preference optional */ }
    const connection = "connection" in navigator ? navigator.connection : null;
    const saveData = !!connection && typeof connection === "object" && "saveData" in connection && connection.saveData === true;
    function stop() { started = false; generation++; dispose?.(); dispose = undefined; canvas!.hidden = true; }
    function refreshControl() {
      control!.hidden = failed || reduced.matches || forced.matches || saveData;
      control!.setAttribute("aria-pressed", String(enabled));
      control!.textContent = enabled ? "Pause 3D character" : "Enable 3D character";
    }
    async function start() {
      stop();
      refreshControl();
      if (!enabled || reduced.matches || forced.matches || saveData || failed || heroVisible()) return;
      started = true;
      const token = generation;
      try {
        const [THREE, { GLTFLoader }] = await Promise.all([
          import("three"), import("three/addons/loaders/GLTFLoader.js"),
        ]);
        if (signal.aborted || token !== generation) return;
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100);
        camera.position.z = 10;
        const root = new THREE.Group();
        scene.add(root, new THREE.HemisphereLight(0xe3f5ff, 0x27354b, 2));
        const key = new THREE.DirectionalLight(0xffffff, 2.2);
        key.position.set(3, 5, 6);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0x22d3ee, 1.4);
        rim.position.set(-3, 2, -3);
        scene.add(rim);
        const local = new AbortController();
        let raf = 0;
        const cleanupModel = (object: InstanceType<typeof THREE.Object3D>) => {
          const materials = new Set<InstanceType<typeof THREE.Material>>();
          const textures = new Set<InstanceType<typeof THREE.Texture>>();
          object.traverse(node => {
            if (!(node instanceof THREE.Mesh)) return;
            node.geometry.dispose();
            if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose();
            for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
              materials.add(material);
              for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
            }
          });
          textures.forEach(texture => texture.dispose());
          materials.forEach(material => material.dispose());
        };
        dispose = () => {
          local.abort(); cancelAnimationFrame(raf);
          renderer.setScissorTest(false);
          renderer.clear();
          renderer.dispose();
        };
        const gltf = await new GLTFLoader().loadAsync(assetUrl);
        if (signal.aborted || token !== generation) { cleanupModel(gltf.scene); return; }
        const model = gltf.scene;
        const mixer = new THREE.AnimationMixer(model);
        local.signal.addEventListener("abort", () => {
          mixer.stopAllAction();
          mixer.uncacheRoot(model);
          cleanupModel(model);
        }, { once: true });
        let skinned = false;
        model.traverse(node => { if (node instanceof THREE.SkinnedMesh) skinned = true; });
        const clips = new Map(gltf.animations.map(clip => [clip.name, clip]));
        if (!skinned || !clips.has("Idle") || !clips.has("Walk")) throw new Error("Approved model must include skinned geometry and Idle/Walk clips");
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        if (!Number.isFinite(size.y) || size.y <= 0) throw new Error("Invalid character dimensions");
        model.position.set(-center.x, -bounds.min.y, -center.z);
        root.add(model);
        let active: InstanceType<typeof THREE.AnimationAction> | undefined;
        let activeName = "";
        let anchors: Anchor[] = [];
        let blocked: Rect[] = [];
        let w = 1, h = 1, height = 120;
        let painted = false;
        let dirty = true, direction: 1 | -1 = 1;
        let previousScroll = window.scrollY, lastScroll = -Infinity, previousTime = 0;
        const invalidate = () => { dirty = true; };
        function measure() {
          w = document.documentElement.clientWidth; h = window.innerHeight;
          height = Math.min(w < 768 ? 92 : 190, h * .26);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 768 ? 1 : 1.5));
          renderer.setSize(w, h, false);
          camera.left = -w / 2; camera.right = w / 2; camera.top = h / 2; camera.bottom = -h / 2;
          camera.updateProjectionMatrix();
          root.scale.setScalar(height / size.y);
          const scroll = window.scrollY;
          anchors = scenes.flatMap(config => {
            const element = document.getElementById(config.id);
            if (!element) return [];
            const rect = element.getBoundingClientRect();
            return [{ ...config, top: rect.top + scroll, bottom: rect.bottom + scroll }];
          }).sort((a, b) => a.top - b.top);
          blocked = Array.from(document.querySelectorAll(protectedSelectors), element => {
            const r = element.getBoundingClientRect();
            return { left: r.left - 8, right: r.right + 8, top: r.top + scroll - 8, bottom: r.bottom + scroll + 8 };
          }).filter(r => r.right - r.left > 16 && r.bottom - r.top > 16);
          dirty = false;
        }
        function draw(now: number) {
          raf = requestAnimationFrame(draw);
          if (document.hidden || now - previousTime < (w < 768 ? 32 : 15)) return;
          const delta = Math.min((now - (previousTime || now)) / 1000, .1);
          previousTime = now;
          if (heroVisible()) {
            if (painted) renderer.clear();
            painted = false;
            canvas.hidden = true;
            return;
          }
          if (canvas.hidden) { canvas.hidden = false; dirty = true; }
          if (dirty) measure();
          const scroll = window.scrollY;
          if (scroll !== previousScroll) { direction = scroll > previousScroll ? 1 : -1; lastScroll = now; previousScroll = scroll; }
          const pose = resolvePose(anchors, scroll + h * .64, direction);
          renderer.setScissorTest(false);
          renderer.clear();
          painted = false;
          if (!pose || pose.visibleFraction < .01) return;
          const centerX = w / 2 + pose.x * (w / 2 - height * .38);
          const floorY = h * .81;
          const halfWidth = Math.max(height * .34, size.x * height / size.y / 2) + 12;
          const rect = { left: centerX - halfWidth, right: centerX + halfWidth, top: floorY - height - 12 + scroll, bottom: floorY + 12 + scroll };
          // Clip the miniature behind protected DOM surfaces instead of painting over them.
          // The actual hologram is never part of this renderer.
          const left = Math.max(0, Math.floor(rect.left));
          const right = Math.min(w, Math.ceil(rect.right));
          const width = Math.floor((right - left) * pose.visibleFraction);
          if (width <= 0) return;
          const reveal = {
            left: pose.x > 0 ? left : right - width,
            right: pose.x > 0 ? left + width : right,
            top: Math.max(scroll, rect.top),
            bottom: Math.min(scroll + h, rect.bottom),
          };
          const regions = visibleRegions(reveal, blocked, 6);
          if (!regions.length) return;
          root.position.set(centerX - w / 2, h / 2 - floorY, 0);
          root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, pose.direction * (pose.x > 0 ? -.28 : .28), Math.min(1, delta * 8));
          const clipName = now - lastScroll > 180 && pose.clip === "Walk" ? "Idle" : pose.clip;
          const actualName = clips.has(clipName) ? clipName : "Idle";
          if (activeName !== actualName) {
            const clip = clips.get(actualName);
            if (clip) {
              const next = mixer.clipAction(clip);
              if (active) active.fadeOut(.25);
              next.reset().fadeIn(.25).play();
              active = next; activeName = actualName;
            }
          }
          mixer.update(delta);
          renderer.setScissorTest(true);
          for (const region of regions) {
            renderer.setScissor(region.left, h - (region.bottom - scroll), region.right - region.left, region.bottom - region.top);
            renderer.render(scene, camera);
          }
          renderer.setScissorTest(false);
          painted = true;
        }
        const layout = new ResizeObserver(invalidate);
        local.signal.addEventListener("abort", () => layout.disconnect(), { once: true });
        layout.observe(document.documentElement);
        const main = document.querySelector("main");
        if (main) layout.observe(main);
        window.addEventListener("resize", invalidate, { signal: local.signal });
        document.addEventListener("toggle", invalidate, { capture: true, signal: local.signal });
        document.addEventListener("load", invalidate, { capture: true, signal: local.signal });
        document.addEventListener("visibilitychange", invalidate, { signal: local.signal });
        canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); failed = true; stop(); refreshControl(); }, { signal: local.signal });
        canvas.hidden = heroVisible();
        raf = requestAnimationFrame(draw);
      } catch {
        if (token !== generation || signal.aborted) return;
        failed = true; stop(); refreshControl();
      }
    }
    control.addEventListener("click", () => {
      enabled = !enabled;
      try { localStorage.setItem(preferenceKey, enabled ? "on" : "off"); } catch { /* preference optional */ }
      void start();
    }, { signal });
    reduced.addEventListener("change", start, { signal });
    forced.addEventListener("change", start, { signal });
    const maybeStart = () => {
      if (!started && enabled && !failed && !heroVisible() && !reduced.matches && !forced.matches && !saveData) void start();
    };
    window.addEventListener("scroll", maybeStart, { passive: true, signal });
    refreshControl();
    const idle = window.setTimeout(maybeStart, 1200);
    return () => { window.clearTimeout(idle); controller.abort(); stop(); };
  }, []);
  return <>
    <button ref={controlRef} type="button" className="digital-twin-control" aria-pressed="true" hidden>Pause 3D character</button>
    <canvas ref={canvasRef} className="digital-twin-canvas" aria-hidden="true" hidden />
  </>;
}
