import test from "node:test";
import assert from "node:assert/strict";
import { resolvePose, isSafe, scenes, advanceMotion } from "../../src/lib/digital-twin/choreography.ts";

const anchors = [
  { ...scenes[0], top: 100, bottom: 500 },
  { ...scenes[1], top: 500, bottom: 900 },
];
test("direct anchors and reverse scrolling determine identical position", () => {
  const forward = resolvePose(anchors, 620, 1);
  const reverse = resolvePose(anchors, 620, -1);
  assert.equal(forward.index, 1);
  assert.equal(forward.x, reverse.x);
  assert.equal(forward.progress, reverse.progress);
  assert.equal(reverse.direction, -1);
});
test("continuous travel across a section boundary", () => {
  assert.ok(resolvePose(anchors, 100, 1).x < -1);
  assert.ok(Math.abs(resolvePose(anchors, 499.99, 1).x - resolvePose(anchors, 500, 1).x) < .0001);
  assert.ok(resolvePose(anchors, 300, 1).visibleFraction > .99);
});
test("outside the journey and missing sections resolve safely", () => {
  assert.equal(resolvePose([], 500, 1), null);
  assert.equal(resolvePose(anchors, 0, 1), null);
  assert.equal(resolvePose(anchors, 901, 1), null);
});
test("protected rectangles prevent content overlap", () => {
  const figure = { left: 0, right: 100, top: 0, bottom: 200 };
  assert.equal(isSafe(figure, [{ left: 40, right: 90, top: 40, bottom: 80 }]), false);
  assert.equal(isSafe(figure, [{ left: 100, right: 200, top: 0, bottom: 200 }]), true);
});

test("card clipping preserves only unobstructed regions", async () => {
  const { visibleRegions, overlaps } = await import("../../src/lib/digital-twin/choreography.ts");
  const figure = { left: 0, right: 100, top: 0, bottom: 200 };
  const obstacles = [{ left: 30, right: 90, top: 40, bottom: 150 }];
  const regions = visibleRegions(figure, obstacles);
  assert.equal(regions.length, 4);
  assert.ok(regions.every(r => obstacles.every(o => !overlaps(r,o))));
  assert.deepEqual(visibleRegions(figure, [figure]), []);
  assert.ok(visibleRegions(figure, obstacles, 2).length <= 2);
});

test("stride phase follows travel, remains still at rest and reverses facing", () => {
  const initial = { x: 0, phase: 0, weight: 0, yaw: 0 };
  const step = advanceMotion(initial, 90, 190, .06, 0);
  assert.ok(Math.abs(step.phase - step.x / 112) < 1e-6);
  assert.ok(step.yaw > 0);
  assert.equal(advanceMotion(step, step.x, 190, .06, 0).phase, step.phase);
  assert.ok(advanceMotion(step, 0, 190, .1, 0).yaw < 0);
});
test("frame rate does not change stride or path", () => {
  function run(fps) {
    let state = { x: 0, phase: 0, weight: 0, yaw: 0 };
    for (let i = 0; i < fps / 2; i++) state = advanceMotion(state, 800, 190, 1 / fps, 0);
    return state;
  }
  assert.ok(Math.abs(run(30).phase - run(120).phase) < 1e-6);
  assert.ok(!scenes.some(scene => scene.id === "home"));
});

test("chapter lands on all four platforms and retraces the same route", async () => {
  const { chapterAt } = await import("../../src/lib/digital-twin/choreography.ts");
  for (let i = 0; i < 4; i++) {
    const p = .62 + .32 * i / 3;
    assert.ok(Math.abs(chapterAt(p).floor - (.84 - i * .065)) < .0001);
    assert.ok(Math.abs(chapterAt(p).x - (.125 + .25 * i)) < .0001);
  }
  const positions = Array.from({length:101}, (_,i) => chapterAt(i/100));
  assert.deepEqual(positions.reverse(), Array.from({length:101}, (_,i) => chapterAt((100-i)/100)));
});

test("camera covers full-depth poses at mobile and desktop sizes", async () => {
  const { cameraDepth } = await import("../../src/lib/digital-twin/choreography.ts");
  for (const h of [320, 640, 900, 1440, 2160]) {
    const { distance, far } = cameraDepth(h);
    assert.ok(distance - h > .1 && distance + h < far);
  }
});
