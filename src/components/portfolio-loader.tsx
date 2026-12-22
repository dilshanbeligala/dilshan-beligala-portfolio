"use client";

import { useEffect, useRef, useState } from "react";
import "./portfolio-loader.css";

export function PortfolioLoader() {
  const ref = useRef<HTMLDialogElement>(null);
  const [percent, setPercent] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || done) return;
    const start = performance.now();
    if (!dialog.showModal || getComputedStyle(dialog).display === "none" || start >= 8000 || location.hash || getComputedStyle(dialog).visibility === "hidden") {
      const frame = requestAnimationFrame(() => setDone(true));
      return () => cancelAnimationFrame(frame);
    }
    const controller = new AbortController();
    const { signal } = controller;
    const finish = () => {
      controller.abort();
      dialog.close();
      setDone(true);
    };
    dialog.showModal();
    const deadline = window.setTimeout(finish, 8000 - start);
    let release = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const page = new Promise<void>(resolve => {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", () => resolve(), { once: true, signal });
    });
    const fonts = document.fonts.ready;
    const images = Array.from(document.images).filter(img =>
      img.loading !== "lazy" || img.closest(".hologram-art") || img.getBoundingClientRect().top < innerHeight
    );
    const hero = document.querySelector(".hologram-art");
    const portrait = new Promise<void>(resolve => {
      if (!hero || hero.getBoundingClientRect().top >= innerHeight ||
          hero.getBoundingClientRect().bottom <= 0 || hero.matches(".hologram-ready,[data-static]")) {
        resolve();
        return;
      }
      const watch = new MutationObserver(() => {
        if (hero.matches(".hologram-ready,[data-static]")) {
          watch.disconnect();
          resolve();
        }
      });
      watch.observe(hero, { attributes: true, attributeFilter: ["class","data-static"] });
      signal.addEventListener("abort", () => watch.disconnect(), { once: true });
    });
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const walk = !reduced && !connection?.saveData && document.querySelector(".twin-chapter")
      ? ["dilshan", "stride", "turn"].map(name => {
          const image = new Image();
          image.src = "/character/" + name + ".webp";
          return image.decode();
        }) : [];
    const jobs = [page, fonts, portrait, ...images.map(img => img.decode()), ...walk];
    let completed = 0;
    const tick = () => {
      if (signal.aborted) return;
      completed++;
      setPercent(Math.floor(100 * completed / jobs.length));
      if (completed === jobs.length) {
        release = window.setTimeout(finish, reduced ? 0 : 480);
      }
    };
    jobs.forEach(job => void job.then(tick, tick));
    return () => {
      controller.abort();
      clearTimeout(deadline);
      clearTimeout(release);
      dialog.close();
    };
  }, [done]);

  if (done) return null;
  return <dialog ref={ref} className="db-loader" aria-label="Loading Dilshan Beligala’s portfolio"
    data-ready={percent === 100} onCancel={() => setDone(true)}>
    <div className="db-console">
      <header><span>DB / PORTFOLIO</span><span role="status">{percent === 100 ? "READY" : "LOADING"}</span></header>
      <div className="db-core">
        <div className="db-orbit" aria-hidden="true" />
        <div className="db-name">DILSHAN<span>.</span></div>
        <div className="db-surname">BELIGALA</div>
        <div className="db-meter" role="progressbar" aria-label="Startup tasks" aria-valuenow={percent}>
          {String(percent).padStart(3,"0")}%
          <div><i style={{transform: "scaleX(" + percent/100 + ")"}} /></div>
        </div>
      </div>
      <button type="button" onClick={() => setDone(true)}>Skip intro ↗</button>
    </div>
  </dialog>;
}
