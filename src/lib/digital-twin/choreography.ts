const clamp = (n: number) => Math.min(1, Math.max(0, n));
function smooth(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

// [sheet, left edge, width, horizontal pivot, top, sole] in source pixels.
export const frames = [
  [0, 48, 470, 290, 12, 924],
  [0, 555, 535, 800, 11, 914],
  [0, 1110, 460, 1310, 12, 923],
  [1, 50, 475, 265, 24, 703],
  [1, 540, 290, 686, 24, 702],
  [1, 950, 255, 1084, 24, 702],
  [1, 1350, 295, 1480, 24, 703],
  [1, 1720, 420, 1883, 29, 704],
] as const;
const stride = [3, 4, 5, 6, 7] as const;

export function chapterAt(progress: number, narrow = false) {
  const p = clamp(progress);
  const ramp = (start: number, end: number) => smooth((p - start) / (end - start));
  const approach = ramp(.09, .22);
  const track = ramp(.2, .48);
  const wide = ramp(.49, .62);
  const walk = clamp((p - .62) / .25);
  const exit = ramp(.88, .96);
  const rise = [1/6, .5, 5/6].reduce((n, t) => n + smooth((walk - t + .06) / .12), 0);
  const side = narrow ? .5 : .735;
  const large = narrow ? .50 : .66;
  const frame = p < .145 ? 0 : p >= .91 ? 2 :
    p < .21 || (p >= .47 && p < .56) ? 1 :
    stride[Math.floor((track * 7 + wide * 2 + walk * (narrow ? 3 : 7)) * stride.length) % stride.length];
  return {
    frame,
    x: side + (.5 - side) * approach - .375 * wide + .75 * walk + (side - .875) * exit,
    floor: .875 - .065 * rise * (1 - exit),
    height: large + ((narrow ? .22 : .285) - large) * (wide - exit),
    intro: 1 - ramp(.07,.14),
    words: ramp(.14,.21) * (1 - ramp(.46,.54)),
    steps: ramp(.54,.62) * (1 - ramp(.87,.93)),
    outro: ramp(.92,.98),
    track,
  };
}

export function figureScale(pose: ReturnType<typeof chapterAt>, width: number, height: number) {
  const [,,,,top,sole] = frames[pose.frame];
  // Reserve clearance for the longest stride even on tall, narrow phones.
  const edge = Math.min(pose.x, 1 - pose.x);
  return Math.min(pose.height * height, width * (width < 700 ? .99 : .78), width * edge / .4) / (sole - top);
}
