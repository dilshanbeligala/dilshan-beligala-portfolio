"use client";

import { useEffect, useRef } from "react";
import { advance, characterAt, chapterAt, frames, figureScale, startMotion } from "@/lib/digital-twin/choreography";
import "./digital-twin.css";

// Remove only the near-white area connected to the edge of the studio set.
// Enclosed details such as the white shirt stay opaque.
function prepare(image: HTMLImageElement) {
  const sheet = document.createElement("canvas");
  const w = sheet.width = image.naturalWidth;
  const h = sheet.height = image.naturalHeight;
  const ctx = sheet.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, w, h);
  const data = pixels.data;
  const stack = new Int32Array(w * h);
  let count = 0;
  function visit(i: number) {
    const k = i * 4;
    if (!data[k+3] || Math.min(data[k], data[k+1], data[k+2]) < 234) return;
    data[k+3] = 0;
    stack[count++] = i;
  }
  visit(0);
  while (count) {
    const i = stack[--count];
    if (i % w) visit(i - 1);
    if (i % w < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < w * (h - 1)) visit(i + w);
  }
  ctx.putImageData(pixels, 0, 0);
  return sheet;
}

export function DigitalTwin() {
  const container = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = container.current;
    if (!section) return;
    const panel = section.querySelector<HTMLElement>(".twin-panel")!;
    const canvas = section.querySelector("canvas")!;
    const ctx = canvas.getContext("2d");
    const strip = section.querySelector<HTMLElement>(".twin-strip")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    const network = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (!ctx || network.connection?.saveData) return;
    const controller = new AbortController();
    const { signal } = controller;
    let sprites: HTMLCanvasElement[] = [];
    let raf = 0;
    let active = false;
    let loading = false;
    let motion: ReturnType<typeof startMotion> | undefined;
    let previousTime = 0;
    const draw = (now: number) => {
      raf = 0;
      if (!active || !sprites.length || reduced.matches) return;
      const rect = section.getBoundingClientRect();
      const w = panel.clientWidth, h = panel.clientHeight;
      if (!w || !h) return;
      const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - h)));
      // Switch both layers in one paint when the second panel reaches the top.
      section.toggleAttribute("data-walking", progress > 0);
      canvas.hidden = progress === 0;
      if (!progress) previousTime = 0;
      motion ??= startMotion(progress);
      advance(motion, progress, previousTime ? (now - previousTime) / 1000 : 1 / 60, w, h);
      previousTime = now;
      if (!motion.resting) raf = requestAnimationFrame(draw);
      const pose = { ...chapterAt(motion.progress, w < 700), ...characterAt(motion) };
      for (const key of ["intro", "outro", "words", "steps"] as const) {
        panel.style.setProperty("--" + key, String(pose[key]));
      }
      strip.style.transform = `translate3d(${-2*w*pose.track}px,0,0)`;
      const [index, left, width, pivot, top, sole] = frames[pose.frame];
      const startHeight = Math.min(.24*w, .4*h, 410) * 1.47;
      const height = startHeight + (pose.height*h - startHeight) * pose.approach;
      const scale = figureScale({ ...pose, height: height/h }, w, h);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const pixels = Math.round(width * scale * ratio);
      const rows = Math.round((sole - top + 12) * scale * ratio);
      if (canvas.width !== pixels || canvas.height !== rows) {
        canvas.width = pixels;
        canvas.height = rows;
      }
      canvas.style.width = pixels / ratio + "px";
      canvas.style.height = rows / ratio + "px";
      const anchor = pose.mirror ? width - (pivot - left) : pivot - left;
      canvas.style.transform = `translate3d(${w*pose.x-anchor*scale}px,${h*pose.floor-(sole-top+6)*scale}px,0)`;
      ctx.clearRect(0, 0, pixels, rows);
      ctx.imageSmoothingQuality = "high";
      ctx.save();
      if (pose.mirror) {
        ctx.translate(pixels, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(sprites[index], left, top - 6, width, sole - top + 12, 0, 0, pixels, rows);
      ctx.restore();
    };
    const schedule = () => {
      if (active && !raf && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const load = async () => {
      if (loading || reduced.matches || signal.aborted) return;
      loading = true;
      try {
        const images = await Promise.all(["dilshan", "stride", "turn"].map(async name => {
          const img = new Image();
          img.src = "/character/" + name + ".webp";
          await img.decode();
          return img;
        }));
        if (signal.aborted) return;
        sprites = images.map(prepare);

        schedule();
      } catch {
        section.hidden = true;
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      if (!active) motion = undefined;
      if (active) { void load(); schedule(); }
      else if (entry.boundingClientRect.top > 0) section.removeAttribute("data-walking");
    }, { rootMargin: "500px 0px" });
    const refresh = () => {
      section.hidden = reduced.matches;
      if (!reduced.matches && active) { void load(); schedule(); }
    };
    refresh();
    observer.observe(section);
    reduced.addEventListener("change", refresh, { signal });
    window.addEventListener("scroll", schedule, { passive: true, signal });
    window.addEventListener("resize", schedule, { signal });
    document.addEventListener("visibilitychange", schedule, { signal });
    const layout = new ResizeObserver(schedule);
    layout.observe(panel);
    layout.observe(document.body);
    return () => {
      controller.abort();
      observer.disconnect();
      layout.disconnect();
      cancelAnimationFrame(raf);
      sprites = [];
    };
  }, []);
  return <section ref={container} hidden className="twin-chapter" aria-label="Engineering journey">
    <div className="twin-panel">
      <a className="twin-skip" href="#about">Skip to About ↓</a>
      <div className="twin-copy twin-intro">I’m Dilshan.<small>AI-assisted full-stack engineer</small></div>
      <div className="twin-strip"><span>Flutter</span><span>React</span><span>Next.js</span></div>
      <div className="twin-stairs">{["Mobile", "Web", "Backend", "AI"].map(label => <span key={label}>{label}</span>)}</div>
      <div className="twin-copy twin-outro">Let’s talk.</div>
      <canvas aria-hidden="true" width="1" height="1" />
    </div>
  </section>;
}
