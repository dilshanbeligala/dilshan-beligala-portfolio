import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { frames } from "../../src/lib/digital-twin/choreography.ts";

test("all frame crops fit the shipped WebP assets", () => {
  for (const [index,name] of ["dilshan","stride","turn"].entries()) {
    const data=readFileSync(new URL("../../public/character/"+name+".webp",import.meta.url));
    assert.equal(data.toString("ascii",8,16),"WEBPVP8 ");
    const w=data.readUInt16LE(26)&16383, h=data.readUInt16LE(28)&16383;
    assert.ok(data.length<300000);
    for(const [sheet,left,width,pivot,top,sole] of frames) {
      if(sheet===index) assert.ok(left>=0 && left+width<=w && pivot>left && pivot<left+width && top>=6 && sole+6<=h);
    }
  }
});
