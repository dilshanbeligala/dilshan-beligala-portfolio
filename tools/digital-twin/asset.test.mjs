import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { atlases, frames } from "../../src/lib/digital-twin/choreography.ts";

test("Alpine Explorer assets have transparency, safe crops and a bounded transfer size", () => {
  let total = 0;
  for (const [index, name] of [...atlases, "explorer-greeting"].entries()) {
    const data = readFileSync(new URL("../../public/character/" + name + ".webp", import.meta.url));
    assert.equal(data.toString("ascii", 8, 16), "WEBPVP8X");
    assert.ok(data[20] & 0x10, "alpha channel");
    const w = data.readUIntLE(24, 3) + 1;
    const h = data.readUIntLE(27, 3) + 1;
    total += data.length;
    if (name === "explorer-greeting") {
      assert.deepEqual([w, h], [768, 1152]);
      assert.ok(data.length < 110000);
      continue;
    }
    const crops = frames.filter(([sheet]) => sheet === index);
    assert.ok(crops.length > 0);
    for (const [, left, width, pivot, top, sole] of crops) {
      assert.ok(left >= 0 && left + width <= w && pivot > left && pivot < left + width);
      assert.ok(top >= 6 && sole > top && sole + 6 <= h);
    }
  }
  assert.ok(total < 700000);
  assert.ok(frames.every(([sheet]) => sheet < atlases.length));
});
