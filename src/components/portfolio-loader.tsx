"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import "./portfolio-loader.css";

export function PortfolioLoader() {
  const ref = useRef<HTMLDialogElement>(null);
  const [percent, setPercent] = useState(0);
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || done) return;
    const start = performance.now();
    if (!dialog.showModal || getComputedStyle(dialog).display === "none" || start >= 5000 || location.hash || getComputedStyle(dialog).visibility === "hidden") {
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
    const deadline = window.setTimeout(finish, 5000 - start);
    let release = 0;
    let reveal = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Only block on the first viewport. The walking section already loads
    // its own sheets when it approaches the viewport.
    const fonts = document.fonts.ready;
    const images = Array.from(document.images).filter(img => {
      const bounds = img.getBoundingClientRect();
      return bounds.width > 0 && bounds.bottom > 0 && bounds.top < innerHeight;
    });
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
    const jobs = [fonts, portrait, ...images.map(img => img.decode())];
    let completed = 0;
    const tick = () => {
      if (signal.aborted) return;
      completed++;
      setPercent(Math.floor(100 * completed / jobs.length));
      if (completed === jobs.length) {
        // Let the signature finish only if the assets beat its first paint.
        const elapsed = dialog.getAnimations({ subtree: true })
          .find(animation => animation instanceof CSSAnimation && animation.animationName === "db-write")?.currentTime;
        const remaining = typeof elapsed === "number" ? Math.max(0, 620 - elapsed) : 0;
        if (reduced) return finish();
        reveal = window.setTimeout(() => setReady(true), remaining);
        release = window.setTimeout(finish, remaining + 290);
      }
    };
    jobs.forEach(job => void job.then(tick, tick));
    return () => {
      controller.abort();
      clearTimeout(deadline);
      clearTimeout(reveal);
      clearTimeout(release);
      dialog.close();
    };
  }, [done]);

  if (done) return null;
  return <dialog ref={ref} className="db-loader" aria-label="Loading Dilshan Beligala’s portfolio"
    data-ready={ready} onCancel={() => setDone(true)}>
    <button type="button" className="db-intro" aria-label="Skip intro" onClick={() => setDone(true)}>
      <Image src="/dilshan-signature.webp" width={868} height={289}
        unoptimized loading="eager" fetchPriority="high" alt="" />
    </button>
    <div className="db-meter" role="progressbar" aria-label="Portfolio loading progress" aria-valuenow={percent}>
      <div><i style={{ transform: "scaleX(" + percent / 100 + ")" }} /></div>
      <span>{percent}%</span>
    </div>
  </dialog>;
}
