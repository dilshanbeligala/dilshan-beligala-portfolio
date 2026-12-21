import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("character GLB is self-contained, budgeted, skinned and animated", () => {
  const asset = readFileSync(new URL("../../public/models/dilshan-character.glb", import.meta.url));
  assert.equal(asset.toString("ascii", 0, 4), "glTF");
  assert.equal(asset.readUInt32LE(4), 2);
  assert.equal(asset.readUInt32LE(8), asset.length);
  assert.ok(asset.length < 5 * 1024 * 1024);
  const jsonLength = asset.readUInt32LE(12);
  assert.equal(asset.toString("ascii", 16, 20), "JSON");
  const gltf = JSON.parse(asset.toString("utf8", 20, 20 + jsonLength));
  assert.ok(gltf.skins.some(s => s.joints.length >= 16));
  assert.ok(gltf.meshes.some(m => m.primitives.some(p => p.attributes.JOINTS_0 !== undefined && p.attributes.WEIGHTS_0 !== undefined)));
  for (const clip of ["Idle", "Walk", "Wave", "Point", "Think", "Type", "Read"]) {
    assert.ok(gltf.animations.some(a => a.name === clip && a.channels.length > 0));
  }
  assert.ok(gltf.buffers.every(b => !b.uri));
  assert.ok(gltf.images.every(i => i.bufferView !== undefined && !i.uri));
});

test("outfit materials are bound to skinned geometry", () => {
  const asset = readFileSync(new URL("../../public/models/dilshan-character.glb", import.meta.url));
  const model = JSON.parse(asset.toString("utf8", 20, 20 + asset.readUInt32LE(12)));
  const names = model.meshes.flatMap(mesh => mesh.primitives
    .filter(p => p.attributes.JOINTS_0 !== undefined)
    .map(p => model.materials[p.material].name));
  for (const name of ["Ink leather", "Cobalt mirror", "Black ripstop", "Ultramarine", "Brushed hardware"]) {
    assert.ok(names.includes(name), name);
  }
});
