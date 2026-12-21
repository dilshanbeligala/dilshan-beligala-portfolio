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
  [2, 150, 225, 260, 24, 705],
  [2, 530, 280, 665, 24, 703],
  [2, 930, 290, 1070, 24, 706],
  [2, 1280, 455, 1500, 24, 705],
  [2, 1780, 280, 1888, 24, 704],
] as const;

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
  return {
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

export function figureScale(pose: ReturnType<typeof chapterAt> & {frame: number}, width: number, height: number) {
  const [,,,,top,sole] = frames[pose.frame];
  // Reserve clearance for the longest stride even on tall, narrow phones.
  const edge = Math.min(pose.x, 1 - pose.x);
  return Math.min(pose.height * height, width * (width < 700 ? .99 : .78), width * Math.min(edge / .4, 1 - .69 * pose.steps)) / (sole - top);
}

export function startMotion(progress: number) {
  return {
    progress, extreme: progress, velocity: 0, direction: progress >= .9 ? -1 : 1,
    facing: progress <= .1 || progress >= .9 ? 0 : 1,
    phase: 0, cadence: 0, effort: 0, resting: true,
  };
}

export type Motion = ReturnType<typeof startMotion>;
const approach = (from: number, to: number, amount: number) =>
  from + Math.sign(to - from) * Math.min(Math.abs(to - from), amount);

// Each full cycle contains two steps. Limit even fast swipes to 90 steps/min.
const maxCadence = 90 / 120;
const maxTravel = .74;

// Integrate in small time steps so a 60 Hz display and a 120 Hz display
// see the same braking distance. The browser still owns native scrolling.
export function advance(m: Motion, target: number, seconds: number, w: number, h: number) {
  const narrow = w < 700;
  let remaining = Math.min(.064, seconds);
  while (remaining > 0) {
    const dt = Math.min(remaining, 1/120);
    remaining -= dt;
    const error = target - m.progress;
    const wasMoving = Math.abs(m.velocity) > .015;
    // Ignore sub-pixel reversals and trackpad recoil.
    const travel = (target - m.extreme) * m.direction;
    if (travel > 0) m.extreme = target;
    if (travel < -.004) {
      m.direction *= -1;
      m.extreme = target;
    }
    const opening = m.progress <= .105 && target <= .105;
    const closing = m.progress >= .91 && target >= .91;
    const desired = opening || closing ? 0 : m.direction;
    const turning = desired !== 0 && desired !== m.facing;
    if (!wasMoving || !turning) {
      m.facing = approach(m.facing, desired, dt * 6.4);
    }

    const before = chapterAt(m.progress, narrow);
    if (turning) {
      m.velocity = approach(m.velocity, 0, dt * 11);
      m.progress = clamp(m.progress + m.velocity * dt);
    } else {
      // Exact critically damped spring response to a fixed scroll target.
      const omega = 16;
      const decay = Math.exp(-omega * dt);
      const b = m.velocity - omega * error;
      m.velocity = Math.max(-maxTravel, Math.min(maxTravel, (m.velocity - omega * b * dt) * decay));
      m.progress = clamp(approach(m.progress, target + (b * dt - error) * decay, dt * maxTravel));
    }
    if (Math.abs(m.progress-target) < .00012 && Math.abs(m.velocity) < .006) {
      m.progress = target;
      m.velocity = 0;
    }
    const after = chapterAt(m.progress, narrow);
    const height = Math.min(h * after.height, w * (narrow ? .99 : .78));
    const distance = Math.hypot((after.x-before.x)*w, (after.floor-before.floor)*h)
      + Math.abs(after.track-before.track)*w*2;
    const cadence = maxCadence * Math.tanh(distance / (height * dt));
    const moving = !turning && Math.abs(m.facing) === 1 && cadence > .035;
    m.cadence = approach(m.cadence, moving ? cadence : 0, dt * (moving ? 3 : 2.5));
    m.effort = approach(m.effort, moving ? Math.min(1, .25 + cadence * 3) : 0, dt * (moving ? 6 : 3.5));
    if (moving) {
      m.phase = (m.phase + m.cadence * dt) % 1;
    } else if (m.effort) {
      // Coast toward the next contact without speeding up during braking.
      m.phase = approach(m.phase, Math.ceil(m.phase*2)/2, dt * m.cadence) % 1;
    } else {
      m.phase = 0;
    }
    m.resting = m.progress === target && !m.velocity && !m.cadence && !m.effort && m.facing === desired;
  }
}

// Contact, compression, passing and swing, then the opposite leg.
// The forward order is identical in both directions.
const cycle = [3, 4, 5, 12, 7, 11, 5, 6, 1, 3] as const;

export function characterAt(m: Motion) {
  const angle = Math.abs(m.facing);
  const mirror = m.facing < 0 && angle >= .18;
  if (angle < .18) return { frame: m.progress >= .91 ? 2 : 0, mirror };
  if (angle < .52) return { frame: 10, mirror };
  if (angle < .88) return { frame: 9, mirror };
  if (m.effort < .16) return { frame: 8, mirror };
  return { frame: cycle[Math.floor(m.phase * cycle.length)], mirror };
}
