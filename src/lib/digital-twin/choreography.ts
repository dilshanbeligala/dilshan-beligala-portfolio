export type ClipName = "Idle" | "Walk" | "Wave" | "Point" | "Think" | "Type" | "Read";
export type Transition = "card" | "portal" | "screen";
export type Scene = { id: string; side: "left" | "right"; clip: ClipName; transition: Transition };
export const scenes: readonly Scene[] = [
  { id: "home", side: "right", clip: "Wave", transition: "portal" },
  { id: "about", side: "left", clip: "Point", transition: "card" },
  { id: "experience", side: "right", clip: "Think", transition: "card" },
  { id: "projects", side: "left", clip: "Point", transition: "screen" },
  { id: "ai-engineering", side: "right", clip: "Type", transition: "portal" },
  { id: "services", side: "left", clip: "Point", transition: "card" },
  { id: "testimonials", side: "right", clip: "Wave", transition: "card" },
  { id: "blogs", side: "left", clip: "Read", transition: "screen" },
  { id: "resume", side: "right", clip: "Point", transition: "card" },
  { id: "contact", side: "left", clip: "Wave", transition: "portal" },
];
export type Anchor = Scene & { top: number; bottom: number };
export type Pose = { index: number; progress: number; x: number; visibleFraction: number; clip: ClipName; direction: 1 | -1 };
export type Rect = { left: number; right: number; top: number; bottom: number };
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const ease = (n: number) => n * n * (3 - 2 * n);

/** Resolve from absolute page coordinates; reverse and direct jumps use the same path. */
export function resolvePose(anchors: readonly Anchor[], readingLine: number, direction: 1 | -1): Pose | null {
  if (!anchors.length) return null;
  const index = anchors.findLastIndex(a => a.top <= readingLine);
  if (index < 0) return null;
  const anchor = anchors[index];
  const end = anchors[index + 1]?.top ?? anchor.bottom;
  if (readingLine > end && index === anchors.length - 1) return null;
  const progress = clamp((readingLine - anchor.top) / Math.max(1, end - anchor.top));
  const side = anchor.side === "left" ? -1 : 1;
  const entering = ease(clamp(progress / .14));
  const leaving = 1 - ease(clamp((progress - .78) / .22));
  const visibleFraction = Math.min(entering, leaving);
  const x = side * (.77 + .21 * (1 - visibleFraction));
  const moving = progress < .14 || progress > .78;
  return { index, progress, x, visibleFraction, clip: moving ? "Walk" : anchor.clip, direction };
}

export function overlaps(a: Rect, b: Rect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/** Never render the figure over protected content. */
export function isSafe(rect: Rect, protectedRects: readonly Rect[]): boolean {
  return !protectedRects.some(other => overlaps(rect, other));
}

/** Subtract real DOM rectangles from the visible character area.
 * Bound the number of draw calls, dropping smaller fragments rather than
 * accidentally drawing over text/controls. Coordinates are in document pixels.
 */
export function visibleRegions(area: Rect, protectedRects: readonly Rect[], limit = 6): Rect[] {
  const valid = (r: Rect) => r.right - r.left >= 2 && r.bottom - r.top >= 2;
  const size = (r: Rect) => (r.right - r.left) * (r.bottom - r.top);
  let regions = valid(area) ? [area] : [];
  for (const obstacle of protectedRects) {
    regions = regions.flatMap(region => {
      if (!overlaps(region, obstacle)) return [region];
      const l = Math.max(region.left, obstacle.left);
      const r = Math.min(region.right, obstacle.right);
      const t = Math.max(region.top, obstacle.top);
      const b = Math.min(region.bottom, obstacle.bottom);
      return [
        { ...region, bottom: t },
        { ...region, top: b },
        { left: region.left, right: l, top: t, bottom: b },
        { left: r, right: region.right, top: t, bottom: b },
      ].filter(valid);
    }).sort((a, b) => size(b) - size(a)).slice(0, limit);
    if (!regions.length) break;
  }
  return regions;
}
