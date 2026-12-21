"use client";

import { useEffect, useRef } from "react";
import { scenes, cameraDepth, chapterAt, advanceMotion, type MotionState, resolvePose, visibleRegions, type Anchor, type Rect } from "@/lib/digital-twin/choreography";
import "./digital-twin.css";

const preferenceKey = "digital-twin-enabled";
const protectedSelectors = "header, footer, h1, h2, h3, h4, p, a, button, input, textarea, select, label, img, video, .home-project-card, .blog-card, .hologram-container, .hologram-art, .ai-panel, .service-row, .resume-card, blockquote";
const assetUrl = "/models/dilshan-character.glb";

/** This component is mounted only once an approved GLB exists and the release flag is enabled. */
export function DigitalTwin() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const surface = canvasRef.current;
    const button = controlRef.current;
    const stageElement = stageRef.current;
    if (!surface || !button || !stageElement) return;
    const stage = stageElement;
    const panel = stage.querySelector<HTMLElement>(".twin-panel")!;
    const strip = panel.querySelector<HTMLElement>(".twin-strip")!;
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
      stage.hidden = control.hidden || !enabled;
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
        const [THREE, { GLTFLoader }, { RoomEnvironment }] = await Promise.all([
          import("three"), import("three/addons/loaders/GLTFLoader.js"),
          import("three/addons/environments/RoomEnvironment.js"),
        ]);
        if (signal.aborted || token !== generation) return;
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100);

        const root = new THREE.Group();
        scene.add(root, new THREE.HemisphereLight(0xe3f5ff, 0x27354b, 2));
        const key = new THREE.DirectionalLight(0xfff6eb, 2.05);
        key.position.set(3, 5, 6);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0x84dbff, 2.4);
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
        // Reflections for the visor and leather stay local to this scene.
        if (window.innerWidth >= 768) {
          const environment = new RoomEnvironment();
          const generator = new THREE.PMREMGenerator(renderer);
          try {
            const reflections = generator.fromScene(environment, .04, .1, 100, { size: 128 });
            scene.environment = reflections.texture;
            scene.environmentIntensity = .48;
            local.signal.addEventListener("abort", () => reflections.dispose(), { once: true });
          } finally {
            environment.dispose();
            generator.dispose();
          }
        }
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
        const idleAction = mixer.clipAction(clips.get("Idle")!).play();
        const walk = mixer.clipAction(clips.get("Walk")!).play();
        walk.paused = true;
        const shade = document.createElement("canvas");
        shade.width = shade.height = 64;
        const ctx = shade.getContext("2d")!;
        const falloff = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        falloff.addColorStop(0, "rgba(0,7,17,.46)");
        falloff.addColorStop(1, "rgba(0,7,17,0)");
        ctx.fillStyle = falloff;
        ctx.fillRect(0, 0, 64, 64);
        const texture = new THREE.CanvasTexture(shade);
        const shadow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
        scene.add(shadow);
        local.signal.addEventListener("abort", () => {
          texture.dispose();
          shadow.material.dispose();
        }, { once: true });
        let gesture: InstanceType<typeof THREE.AnimationAction> | undefined;
        let performed = -1;
        let motion: MotionState | undefined;
        let anchors: Anchor[] = [];
        let blocked: Rect[] = [];
        let w = 1, h = 1, height = 120;
        let stageTop = 0, duration = 1, travel = 0;
        let painted = false;
        let dirty = true, direction: 1 | -1 = 1;
        let previousScroll = window.scrollY, lastScroll = -Infinity, previousTime = 0;
        const invalidate = () => { dirty = true; };
        function measure() {
          w = document.documentElement.clientWidth; h = window.innerHeight;
          height = Math.min(w < 768 ? 92 : 190, h * .26);
          stageTop = stage.getBoundingClientRect().top + window.scrollY;
          duration = Math.max(1, stage.offsetHeight - h);
          travel = Math.max(0, strip.scrollWidth - w);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 768 ? 1 : 1.5));
          renderer.setSize(w, h, false);
          camera.left = -w / 2; camera.right = w / 2; camera.top = h / 2; camera.bottom = -h / 2;
          const depth = cameraDepth(h);
          camera.position.z = depth.distance;
          camera.far = depth.far;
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
            panel.style.transform = "";
            panel.style.setProperty("--intro", "1");
            panel.style.setProperty("--words", "0");
            panel.style.setProperty("--steps", "0");
            motion = undefined;
            if (painted) renderer.clear();
            painted = false;
            canvas.hidden = true;
            return;
          }
          if (canvas.hidden) { canvas.hidden = false; dirty = true; }
          if (dirty) measure();
          const scroll = window.scrollY;
          if (scroll !== previousScroll) { direction = scroll > previousScroll ? 1 : -1; lastScroll = now; previousScroll = scroll; }
          const elapsed = scroll - stageTop;
          const inChapter = elapsed >= 0 && elapsed <= duration + h;
          const chapter = chapterAt(elapsed / duration);
          const release = Math.max(0, elapsed - duration);
          if (elapsed < 0) panel.style.transform = "";
          if (inChapter) {
            panel.style.transform = `translate3d(0,${Math.min(duration, elapsed)}px,0)`;
            panel.style.setProperty("--intro", String(chapter.intro));
            panel.style.setProperty("--words", String(chapter.words));
            panel.style.setProperty("--steps", String(chapter.steps));
            strip.style.transform = `translate3d(${-travel * chapter.track}px,0,0)`;
          }
          const first = anchors[0]?.top ?? 0;
          const pose = inChapter ? {
            x: chapter.x * 2 - 1, index: -2, clip: chapter.intro > .8 ? "Idle" : "Walk",
          } : resolvePose(anchors, scroll + Math.min(h * .55, Math.max(0, scroll - first) * .55), direction);
          renderer.setScissorTest(false);
          renderer.clear();
          painted = false;
          if (!pose || (inChapter && release > h * chapter.floor + 20)) { motion = undefined; return; }
          height = inChapter ? Math.min(h * chapter.height, w * (w < 700 ? .72 : .45)) : Math.min(w < 768 ? 92 : 190, h * .26);
          root.scale.setScalar(height / size.y);
          const target = inChapter ? w * chapter.x : w / 2 + pose.x * (w / 2 - height * .25);
          const restingYaw = inChapter ? chapter.facing : pose.x < 0 ? .35 : -.35;
          motion = advanceMotion(motion ?? { x: target, phase: 0, weight: 0, yaw: restingYaw },
            target, height, delta, restingYaw);
          if (inChapter && chapter.words > .01) {
            motion.phase = (chapter.track * 4) % 1;
            motion.weight = Math.sin(Math.PI * chapter.track) ** .45 * Math.exp(-Math.max(0, now - lastScroll - 110) / 170);
            motion.yaw = THREE.MathUtils.damp(motion.yaw, chapter.facing * direction * motion.weight, 12, delta);
          }
          const centerX = inChapter ? target : motion.x;
          const floorY = inChapter ? h * chapter.floor - release : h * .84;
          root.position.set(centerX - w / 2, h / 2 - floorY, 0);
          root.rotation.y = motion.yaw;
          shadow.position.set(root.position.x, root.position.y, -height);
          shadow.scale.set(height * .56, height * .066, 1);
          walk.time = motion.phase * walk.getClip().duration;
          walk.setEffectiveWeight(motion.weight);
          if (pose.clip !== "Walk" && performed !== pose.index && motion.weight < .08 && now - lastScroll > 140) {
            performed = pose.index;
            const clip = clips.get(pose.clip);
            if (clip && pose.clip !== "Idle") {
              gesture?.stop();
              gesture = mixer.clipAction(clip).reset().setLoop(THREE.LoopOnce, 1).play();
            }
          }
          const emphasis = gesture?.isRunning()
            ? Math.min(1, gesture.time * 5, (gesture.getClip().duration - gesture.time) * 5) : 0;
          gesture?.setEffectiveWeight(emphasis * (1 - motion.weight));
          idleAction.setEffectiveWeight((1 - emphasis) * (1 - motion.weight));
          mixer.update(delta);
          if (inChapter && release > h * chapter.floor) return;
          const halfWidth = height * .45 + 8;
          const rect = { left: centerX - halfWidth, right: centerX + halfWidth, top: floorY - height - 12 + scroll, bottom: floorY + 12 + scroll };
          // Clip the miniature behind protected DOM surfaces instead of painting over them.
          // The actual hologram is never part of this renderer.
          const left = Math.max(0, Math.floor(rect.left));
          const right = Math.min(w, Math.ceil(rect.right));
          const regions = visibleRegions({
            left, right, top: Math.max(scroll, rect.top), bottom: Math.min(scroll + h, rect.bottom),
          }, inChapter ? [] : blocked, 6);
          if (!regions.length) return;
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
    <div ref={stageRef} className="twin-chapter" hidden>
      <div className="twin-panel">
        <a className="twin-skip" href="#about">Skip to About ↓</a>
        <div className="twin-intro">I’m Dilshan.<small>AI-assisted full-stack engineer</small></div>
        <div className="twin-strip" aria-hidden="true"><span>Flutter</span><span>React</span><span>Next.js</span></div>
        <div className="twin-stairs">
          {["Mobile", "Web", "Backend", "AI"].map(label => <span key={label}>{label}</span>)}
        </div>
      </div>
    </div>
    <canvas ref={canvasRef} className="digital-twin-canvas" aria-hidden="true" hidden />
  </>;
}
