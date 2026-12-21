export type ClipName = "Idle" | "Walk" | "Wave" | "Point" | "Think" | "Type" | "Read";
export type Transition = "card" | "portal" | "screen";
export type Scene = { id: string; side: "left" | "right"; clip: ClipName; transition: Transition };
export const scenes: readonly Scene[] = [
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
  const lane = (a: Anchor) => a.side === "left" ? -.95 : .95;
  const current = lane(anchor);
  const previous = anchors[index - 1];
  const next = anchors[index + 1];
  const entry = previous ? (lane(previous) + current) / 2 : -1.45;
  const exit = next ? (lane(next) + current) / 2 : current;
  // Each side of the boundary shares a midpoint and a zero endpoint velocity.
  const x = progress < .32 ? entry + (current - entry) * ease(progress / .32)
    : current + (exit - current) * ease(clamp((progress - .55) / .45));
  const moving = progress < .32 || (!!next && progress > .55);
  return { index, progress, x, visibleFraction: 1, clip: moving ? "Walk" : anchor.clip, direction };
}

export type MotionState = { x: number; phase: number; weight: number; yaw: number };
export function advanceMotion(last: MotionState, target: number, height: number, dt: number,
  restingYaw: number): MotionState {
  const seconds = clamp(dt, 0, .1);
  const gap = target - last.x;
  const step = Math.abs(gap) < .05 ? gap : gap * (1 - Math.exp(-10 * seconds));
  const speed = Math.abs(step) / (height * Math.max(.001, seconds));
  const weight = last.weight + (clamp(speed * 5) - last.weight) * (1 - Math.exp(-15 * seconds));
  const facing = speed > .025 ? Math.sign(step) * 1.37 : restingYaw;
  return {
    x: last.x + step,
    phase: (last.phase + Math.abs(step) / (height * (1.12 / 1.90))) % 1,
    weight,
    yaw: last.yaw + (facing - last.yaw) * (1 - Math.exp(-11 * seconds)),
  };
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

// One reversible timeline drives the backdrop, platform heights and figure.
export function chapterAt(progress: number) {
  const p = clamp(progress);
  const ramp = (from: number, to: number) => ease(clamp((p - from) / (to - from)));
  const approach = ramp(0, .18);
  const wide = ramp(.44, .62);
  const travel = clamp((p - .62) / .32);
  const finish = ramp(.94, 1);
  const crossings = [.166667, .5, .833333];
  const rise = crossings.reduce((n, crossing) =>
    n + ease(clamp((travel - crossing + .05) / .1)), 0);
  return {
    x: .72 - .22 * approach - .375 * wide + .75 * travel,
    floor: .84 - .065 * rise,
    height: .61 - .34 * wide,
    intro: 1 - ramp(.04, .16),
    words: ramp(.10, .18) * (1 - ramp(.43, .53)),
    track: clamp((p - .18) / .25),
    steps: wide,
    exit: finish,
    facing: -.24 + 1.43 * ramp(.03,.15) - 1.43 * ramp(.41,.48),
  };
}

// Screen-space scene units are CSS pixels. Leave room for a fully extended
// arm rotating toward the camera on desktops and tall mobile displays.
export function cameraDepth(viewHeight: number) {
  const distance = Math.max(256, viewHeight * 1.5);
  return { distance, far: 2 * distance };
}
