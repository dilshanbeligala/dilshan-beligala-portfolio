import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { aiCertifications } from "../../src/data/certifications.ts";
test("credential previews are present and bound to the corresponding issuer link", () => {
  assert.equal(new Set(aiCertifications.map(c => c.credentialId)).size, aiCertifications.length);
  for (const cert of aiCertifications) {
    assert.equal(cert.verificationUrl, "https://verify.skilljar.com/c/" + cert.credentialId);
    assert.equal(cert.image.src, "/images/certificates/" + cert.credentialId + ".webp");
    const bytes = readFileSync(new URL("../../public" + cert.image.src, import.meta.url));
    assert.equal(bytes.subarray(0, 4).toString(), "RIFF");
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
    assert.ok(cert.image.alt.includes(cert.title));
  }
});
