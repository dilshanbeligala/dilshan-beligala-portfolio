import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { blogPosts } from "../../src/data/blogs.ts";

test("article metadata has unique IDs, secure URLs and valid local covers", () => {
  assert.ok(blogPosts.length > 0);
  assert.equal(new Set(blogPosts.map(post => post.id)).size, blogPosts.length);
  for (const post of blogPosts) {
    assert.equal(new URL(post.href).protocol, "https:");
    assert.ok(post.title && post.summary);
    if (post.cover) {
      assert.ok(post.cover.alt);
      assert.ok(existsSync(new URL("../../public" + post.cover.src, import.meta.url)));
    }
    if (post.publishedAt) assert.ok(Number.isFinite(Date.parse(post.publishedAt)));
    if (post.readingMinutes) assert.ok(post.readingMinutes > 0);
  }
});
