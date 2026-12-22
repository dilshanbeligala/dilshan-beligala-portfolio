import test from "node:test";
import assert from "node:assert/strict";
import { advance, startMotion, characterAt, chapterAt, frames, figureScale } from "../../src/lib/digital-twin/choreography.ts";

test("scroll reverses deterministically across all poses", () => {
  const journey = Array.from({ length: 1001 }, (_, i) => chapterAt(i / 1000));
  journey.reverse().forEach((pose,i) => assert.deepEqual(pose, chapterAt((1000-i)/1000)));
});
test("walk leads directly to the right exit on level ground", () => {
  for (const mobile of [true, false]) {
    let x = 0;
    for (let i=0; i<=1000; i++) {
      const pose = chapterAt(i/1000, mobile);
      assert.equal(pose.floor, .875);
      assert.ok(pose.x >= x);
      x = pose.x;
    }
  }
});
test("all poses stay in bounds before exit and clear the right edge at full scale", () => {
  for(const [w,h] of [[320,740],[390,844],[768,1024],[1440,900],[1920,1080]]) {
    for(let i=0;i<=1000;i++) {
      for(let frame=0; frame<frames.length; frame++) {
      const pose={...chapterAt(i/1000,w<700),frame};
      const [,left,width,pivot]=frames[pose.frame];
      const scale=figureScale(pose,w,h);
      const x=w*pose.x-(pivot-left)*scale;
      const mirrored=w*pose.x-(left+width-pivot)*scale;
      assert.ok(Math.min(x,mirrored)>=-1 && pose.floor>pose.height);
      if(i<=690) assert.ok(Math.max(x,mirrored)+width*scale<=w+1);
      else assert.equal(scale,figureScale({...pose,x:.5},w,h));
      if(i===1000) assert.ok(Math.min(x,mirrored)>w);
      }
    }
  }
});

test("turn through front before walking left and plant both feet at rest", () => {
  for (const hz of [30,60,120,144]) {
    const m = startMotion(.45);
    const seen = new Set();
    for (let i=0;i<2*hz;i++) {
      advance(m,.24,1/hz,1280,800);
      const {frame,mirror}=characterAt(m);
      seen.add(frame);
      if (m.velocity < -.01) assert.ok(mirror);
    }
    for(const id of [9,10,0,8]) assert.ok(seen.has(id));
    assert.ok(m.resting);
    assert.deepEqual(characterAt(m),{frame:8,mirror:true});
    assert.equal(m.progress,.24);
  }
});
test("fast flicks, direction changes and idle endpoints settle",()=>{
  const m=startMotion(0);
  assert.equal(characterAt(m).frame,8);
  for (const goal of [.7,.2,.85,.35,.9,.25,1,0,1]) {
    for(let i=0;i<120;i++) {
      advance(m,goal,1/60,390,844);
      assert.ok(m.progress>=0 && m.progress<=1);
      assert.ok(frames[characterAt(m).frame]);
    }
    assert.ok(m.resting);
    assert.equal(m.progress,goal);
  }
  assert.equal(m.facing,1);
});
test("recoil does not trigger an unwanted turn",()=>{
  const m=startMotion(.4);
  for(let i=0;i<60;i++) advance(m,.399,1/60,800,600);
  assert.equal(m.facing,1);
  assert.ok(m.resting);
});
test("mid-stride reversal brakes before pivoting, then resumes forward gait",()=>{
  const m=startMotion(.25);
  for(let i=0;i<10;i++) advance(m,.44,1/60,1280,800);
  assert.ok(m.velocity>.05 && m.effort>.1);
  const before=m.progress;
  let front=false, walking=false;
  for(let i=0;i<90;i++){
    advance(m,.22,1/60,1280,800);
    if(i===0) assert.ok(m.progress>before);
    if(characterAt(m).frame===0) front=true;
    if(m.velocity<-.02){
      assert.ok(front && m.facing===-1);
      if(m.effort>.25) walking=true;
    }
  }
  assert.ok(walking && m.resting);
});
test("slow continuous reverse input eventually crosses the turn threshold",()=>{
  const m=startMotion(.36);
  for(let i=0;i<120;i++) advance(m,.36-i*.0001,1/60,1280,800);
  assert.equal(m.facing,-1);
});
test("fast swipes and braking keep the walk at or below 90 steps per minute",()=>{
  for (const hz of [30,60,120,144]) {
    for(const [w,h] of [[390,844],[1440,900]]) {
      const m=startMotion(.22);
      let peak=0;
      for(let i=0;i<4*hz;i++) {
        const previous=m.phase;
        advance(m,i<hz ? .83 : .23,1/hz,w,h);
        peak=Math.max(peak,m.cadence);
        assert.ok(m.cadence>=0 && m.cadence<=.75);
        if(m.effort>0) assert.ok((m.phase-previous+1)%1 <= .75/hz+1e-8);
      }
      assert.ok(peak>.6 && m.resting && m.cadence===0);
    }
  }
});

test("second panel starts at the left edge and walks toward center",()=>{
  const m=startMotion(0);
  assert.equal(chapterAt(0).x,.11);
  for(let i=0;i<12;i++) advance(m,.12,1/60,1440,900);
  assert.ok(m.effort>0 && m.facing===1);
  assert.ok(chapterAt(m.progress).x>.11);
  assert.equal(chapterAt(.2).x,.5);
});

test("both directions use eight distinct walking poses with a stable hip anchor", () => {
  for (const facing of [1, -1]) {
    const selected = new Set();
    for (let i = 0; i < 8; i++) {
      const m = { ...startMotion(.5), facing, phase: i / 8, effort: 1 };
      const { frame, mirror } = characterAt(m);
      assert.equal(mirror, facing === -1);
      selected.add(frame);
      const [sheet, left, , pivot] = frames[frame];
      assert.equal(sheet, 1);
      assert.equal(pivot - left, 167);
    }
    assert.equal(selected.size, 8);
  }
});
