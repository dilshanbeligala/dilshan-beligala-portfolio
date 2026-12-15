import assert from "node:assert/strict";
import { test } from "node:test";
import { blogPosts } from "../../src/data/blogs.ts";
import { ARTICLE_PAGE_SIZE, articlePage, filterArticles } from "../../src/data/article-filter.ts";

const fixture = Array.from({ length: 25 }, (_, i) => ({
  id: String(i), title: String(i), summary: "example", href: "https://example.com",
  platform: i % 2 ? "Medium" : "DEV Community",
  publishedAt: `2026-12-${String(i + 1).padStart(2, "0")}`,
}));

test("default shows latest ten without mutating input", () => {
  const page = articlePage(fixture, "all", ARTICLE_PAGE_SIZE);
  assert.equal(page.total, 25);
  assert.deepEqual(page.visible.map(p => p.id), ["24","23","22","21","20","19","18","17","16","15"]);
  assert.equal(fixture[0].id, "0");
  assert.equal(page.hasMore, true);
  assert.equal(page.hasLess, false);
});

test("platform filtering precedes pagination", () => {
  for (const platform of ["Medium", "DEV Community"]) {
    const page = articlePage(fixture, platform, ARTICLE_PAGE_SIZE);
    assert.equal(page.visible.length, 10);
    assert.ok(page.visible.every(p => p.platform === platform));
    assert.equal(page.total, platform === "Medium" ? 12 : 13);
    assert.equal(page.hasMore, true);
  }
});

test("show more in batches and show less reset", () => {
  const expanded = articlePage(fixture, "all", 20);
  assert.equal(expanded.visible.length, 20);
  assert.equal(expanded.hasMore, true);
  assert.equal(expanded.hasLess, true);
  const last = articlePage(fixture, "all", 30);
  assert.equal(last.visible.length, 25);
  assert.equal(last.hasMore, false);
  assert.equal(last.hasLess, true);
  assert.equal(articlePage(fixture, "all", 10).hasLess, false);
});

test("empty, exactly ten, and short lists have no redundant pagination", () => {
  for (const posts of [[], fixture.slice(0, 1), fixture.slice(0, 10)]) {
    const page = articlePage(posts, "all", 10);
    assert.equal(page.visible.length, posts.length);
    assert.equal(page.hasMore, false);
    assert.equal(page.hasLess, false);
  }
  assert.equal(articlePage(fixture.filter(p => p.platform === "Medium"), "DEV Community", 10).total, 0);
});

test("published article platform and domain are consistent", () => {
  const dev = filterArticles(blogPosts, "DEV Community");
  assert.ok(dev.some(p => p.href === "https://dev.to/dilshanbeligala/flutter-vs-react-native-which-is-more-secure-for-mobile-app-development-1625"));
  assert.equal(new Set(blogPosts.map(p => p.href)).size, blogPosts.length);
  for (const post of blogPosts) {
    const host = new URL(post.href).hostname;
    assert.ok(post.platform === "Medium" ? host === "medium.com" || host.endsWith(".medium.com") : post.platform === "DEV Community" && host === "dev.to");
  }
});
