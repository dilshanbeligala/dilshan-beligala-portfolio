import test from "node:test";
import assert from "node:assert/strict";
import { resolvePose, isSafe, scenes } from "../../src/lib/digital-twin/choreography.ts";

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
test("entry and exit clip to zero at the section boundary", () => {
  assert.equal(resolvePose(anchors, 100, 1).visibleFraction, 0);
  assert.equal(resolvePose(anchors, 500, 1).visibleFraction, 0);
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
