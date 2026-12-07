import assert from "node:assert/strict";
import { test } from "node:test";
import { hologramWords, hologramFrame } from "../../src/lib/hologram/word-cycle.ts";

test("FinTech appears in the existing hologram cycle", () => {
  const index = hologramWords.indexOf("FinTech");
  assert.ok(index >= 0);
  assert.equal(new Set(hologramWords).size, hologramWords.length);
  const frame = hologramFrame(1.2 + index * 9.9 + 7);
  assert.equal(frame.index, index);
  assert.equal(frame.word, 1);
});
