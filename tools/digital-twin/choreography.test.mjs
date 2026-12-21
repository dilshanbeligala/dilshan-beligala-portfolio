import test from "node:test";
import assert from "node:assert/strict";
import { chapterAt, frames, figureScale } from "../../src/lib/digital-twin/choreography.ts";

test("the original three poses open, stride and close the chapter", () => {
  assert.deepEqual([0,.17,1].map(p => chapterAt(p).frame), [0,1,2]);
});
test("scroll reverses deterministically across all poses", () => {
  const journey = Array.from({ length: 1001 }, (_, i) => chapterAt(i / 1000));
  assert.equal(new Set(journey.map(p => p.frame)).size, frames.length);
  journey.reverse().forEach((pose,i) => assert.deepEqual(pose, chapterAt((1000-i)/1000)));
});
test("each stair landing lines up with its CSS platform", () => {
  for (let i=0; i<4; i++) {
    const pose=chapterAt(.62+.25*i/3);
    assert.ok(Math.abs(pose.x-(.125+.25*i)) < .00001);
    assert.ok(Math.abs(pose.floor-(.875-.065*i)) < .00001);
  }
});
test("pose bounds stay inside desktop and mobile panels", () => {
  for(const [w,h] of [[320,740],[390,844],[768,1024],[1440,900],[1920,1080]]) {
    for(let i=0;i<=1000;i++) {
      const pose=chapterAt(i/1000,w<700);
      const [,left,width,pivot]=frames[pose.frame];
      const scale=figureScale(pose,w,h);
      const x=w*pose.x-(pivot-left)*scale;
      assert.ok(x>=-1 && x+width*scale<=w+1 && pose.floor>pose.height, [w,h,i,x,x+width*scale].join(" "));
    }
  }
});
