const clamp = (n: number) => Math.min(1, Math.max(0, n));
function smooth(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

// Transparent atlases. [sheet, left edge, width, hip pivot, crown, planted sole] in pixels.
export const atlases = ["explorer-turn", "explorer-walk"] as const;
export const frames = [
  [0, 100, 330, 266, 19, 873], // front
  [1, 0, 360, 167, 17, 579],
  [1, 360, 360, 527, 17, 578],
  [1, 720, 360, 887, 18, 577],
  [1, 1080, 360, 1247, 18, 578],
  [1, 0, 360, 167, 619, 1182],
  [1, 360, 360, 527, 620, 1181],
  [1, 720, 360, 887, 620, 1182],
  [0, 1310, 330, 1511, 20, 873], // planted profile
  [0, 888, 340, 1090, 20, 874],
  [0, 480, 350, 677, 19, 874],
  [1, 1080, 360, 1247, 620, 1182],
] as const;

export function chapterAt(progress: number, narrow = false) {
  const p = clamp(progress);
  const ramp = (start: number, end: number) => smooth((p - start) / (end - start));
  const approach = ramp(0, .20);
  const track = ramp(.2, .67);
  const exit = ramp(.69, .99);
  const large = narrow ? .50 : .66;
  return {
    approach,
    x: .11 + .39 * approach + .9 * exit,
    floor: .875,
    height: large,
    intro: 1 - ramp(.07,.14),
    words: ramp(.14,.21) * (1 - ramp(.78,.9)),
    outro: ramp(.82,.93),
    track,
  };
}

export function figureScale(pose: ReturnType<typeof chapterAt> & {frame: number}, width: number, height: number) {
  const [,,,,top,sole] = frames[pose.frame];
  // Guard only the entrance so the walker exits at full scale.
  const edge = pose.x;
  return Math.min(pose.height * height, width * (width < 700 ? .99 : .78), width * (edge / .4)) / (sole - top);
}

export function startMotion(progress: number) {
  return {
    progress, extreme: progress, velocity: 0, direction: 1,
    facing: 1,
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
  if (target === 0) {
    Object.assign(m, startMotion(0));
    return;
  }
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
    const desired = m.direction;
    const turning = desired !== m.facing;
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
const cycle = [1, 6, 3, 4, 5, 2, 7, 11] as const;

export function characterAt(m: Motion) {
  const angle = Math.abs(m.facing);
  const mirror = m.facing < 0 && angle >= .18;
  if (angle < .18) return { frame: 0, mirror };
  if (angle < .52) return { frame: 10, mirror };
  if (angle < .88) return { frame: 9, mirror };
  if (m.effort < .16) return { frame: 8, mirror };
  return { frame: cycle[Math.floor(m.phase * cycle.length)], mirror };
}
