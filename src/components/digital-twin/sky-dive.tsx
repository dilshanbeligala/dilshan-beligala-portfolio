"use client";

import { useEffect, useRef } from "react";

export function SkyDive() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const anchor = canvas?.parentElement;
    const portrait = anchor?.querySelector<HTMLElement>(".opening-pose");
    const skip = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active), (max-height:410px)");
    const network = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (!canvas || !anchor || !portrait || skip.matches || network.connection?.saveData ||
        location.hash || scrollY > 1 || document.hidden) return;
    const controller = new AbortController();
    const { signal } = controller;
    let scene: ReturnType<typeof import("./flight").flight> | undefined;
    let timeout = 0;
    const observer = new MutationObserver(start);
    function finish() {
      controller.abort();
      observer.disconnect();
      clearTimeout(timeout);
      scene?.dispose();
      scene = undefined;
      anchor?.removeAttribute("data-diving");
    }
    function start() {
      if (document.querySelector(".db-loader")) return;
      observer.disconnect();
      if (scene) scene.play();
      else timeout = window.setTimeout(finish, 900);
    }
    anchor.setAttribute("data-diving", "");
    observer.observe(document.body, { childList:true });
    for (const event of ["scroll", "pointerdown", "keydown", "pagehide"]) {
      window.addEventListener(event, finish, { signal, passive:true });
    }
    skip.addEventListener("change", finish, { signal });
    document.addEventListener("visibilitychange", finish, { signal });
    canvas.addEventListener("webglcontextlost", finish, { signal });
    start();
    void import("./flight").then(({ flight }) => {
      if (signal.aborted) return;
      clearTimeout(timeout);
      scene = flight(canvas, portrait, finish);
      start();
    }).catch(finish);
    return finish;
  }, []);
  return <canvas ref={ref} className="sky-dive" />;
}
