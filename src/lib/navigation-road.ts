/** A compact mountain-road profile, shared by the SVG and its layout tests. */
export const ROAD_HEIGHT = 68;
const roadLevels = [51, 12, 56, 17, 50, 12, 55, 18, 48] as const;
const round = (n: number) => Math.round(n * 100) / 100;

export type RoadPoint = { id: string; x: number; y: number };
export type RoadSegment = { start: RoadPoint; end: RoadPoint; c1: { x: number; y: number }; c2: { x: number; y: number } };
export type NavigationRoad = { width: number; points: RoadPoint[]; segments: RoadSegment[]; path: string };

export function buildNavigationRoad(width: number, stops: { id: string; x: number }[]): NavigationRoad | null {
  if (!Number.isFinite(width) || width <= 0 || stops.length < 2) return null;
  if (stops.some((stop, index) => !Number.isFinite(stop.x) || stop.x < 0 || stop.x > width ||
    (index > 0 && stop.x <= stops[index - 1].x))) return null;

  const points = stops.map(({ id, x }, index) => ({
    id, x: round(x), y: roadLevels[index % roadLevels.length],
  }));
  const segments = points.slice(1).map((end, index) => {
    const start = points[index];
    const distance = end.x - start.x;
    // Steeper middle portions and horizontal tangents at the hairpin crests.
    // The small variance gives the route a less mechanical, map-like profile.
    const bend = [.72, .76, .69, .74][index % 4];
    return {
      start, end,
      c1: { x: round(start.x + distance * bend), y: start.y },
      c2: { x: round(end.x - distance * bend), y: end.y },
    };
  });
  const path = `M ${points[0].x} ${points[0].y} ` + segments.map(({ c1, c2, end }) =>
    `C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${end.x} ${end.y}`).join(" ");
  return { width: round(width), points, segments, path };
}

export function roadProgress(road: NavigationRoad, current?: string) {
  // Resume is a real section but intentionally has no desktop navigation link.
  const reached = road.points.findIndex(point => point.id === (current === "resume" ? "blogs" : current));
  const offset = reached <= 0 ? 0 : reached === road.points.length - 1 ? 1 :
    road.points[reached].x / road.width;
  return {
    offset,
    state: (index: number) => road.points[index].id === current ? "current" :
      index <= reached ? "travelled" : "ahead",
  };
}
