"use client";

import { useEffect, useId, useState, type RefObject } from "react";
import { buildNavigationRoad, roadProgress, ROAD_HEIGHT, type NavigationRoad } from "@/lib/navigation-road";

const PIN = "M0 1 C-2 -3 -8 -7 -8 -12 A8 8 0 1 1 8 -12 C8 -7 2 -3 0 1 Z";
const layers = ["edge", "fill", "marking"] as const;

export function DesktopNavigationRoad({ navRef, current }: {
  navRef: RefObject<HTMLElement | null>;
  current?: string;
}) {
  const [road, setRoad] = useState<NavigationRoad | null>(null);
  const id = useId().replace(/:/g, "");

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>(":scope > a[data-road-id]"));
    let frame = 0;
    let stopped = false;
    const measure = () => {
      frame = 0;
      if (stopped) return;
      const bounds = nav.getBoundingClientRect();
      const next = buildNavigationRoad(bounds.width, links.map(link => {
        const rect = link.getBoundingClientRect();
        return { id: link.dataset.roadId ?? "", x: rect.left + rect.width / 2 - bounds.left };
      }));
      // The absolutely positioned SVG cannot change the links' layout.
      // Avoid state updates when resizing doesn't change the geometry.
      setRoad(previous => previous?.width === next?.width && previous?.path === next?.path ? previous : next);
    };
    const scheduleMeasure = () => {
      if (!stopped && !frame) frame = requestAnimationFrame(measure);
    };
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(scheduleMeasure);
    observer?.observe(nav);
    links.forEach(link => observer?.observe(link));
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    document.fonts?.ready.then(scheduleMeasure);
    scheduleMeasure();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [navRef]);

  if (!road) return null;
  const progress = roadProgress(road, current);
  const gradient = (layer: typeof layers[number]) => `url(#${id}-${layer})`;

  return <svg className="trail-route" viewBox={`0 0 ${road.width} ${ROAD_HEIGHT}`}
    preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      {layers.map(layer => <linearGradient key={layer} id={`${id}-${layer}`}
        x1="0" y1="0" x2={road.width} y2="0" gradientUnits="userSpaceOnUse">
        <stop offset={0} stopColor={`var(--map-travelled-${layer})`} />
        <stop offset={progress.offset} stopColor={`var(--map-travelled-${layer})`} />
        <stop offset={progress.offset} stopColor={`var(--map-ahead-${layer})`} />
        <stop offset={1} stopColor={`var(--map-ahead-${layer})`} />
      </linearGradient>)}
    </defs>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path className="trail-casing" d={road.path} stroke={gradient("edge")} strokeWidth={16} />
      <path className="trail-edge-lines" d={road.path} stroke="var(--nav-canvas)" strokeWidth={13.6} />
      <path className="trail-pavement" d={road.path} stroke={gradient("fill")} strokeWidth={11.4} />
      <path className="trail-lane-marking" d={road.path} stroke={gradient("marking")} strokeWidth={1.5}
        strokeDasharray="6 6" />
    </g>
    {road.points.map((point, index) => {
      const state = progress.state(index);
      return <g key={point.id} className={`trail-pin trail-pin--${state}`}
        transform={`translate(${point.x} ${point.y}) scale(${state === "current" ? 1.18 : state === "travelled" ? .82 : .88})`}>
        <path className="trail-pin-body" d={PIN} />
        <circle className="trail-pin-dot" cx={0} cy={-12} r={3.25} />
      </g>;
    })}
  </svg>;
}
