import type { BlogPlatform, BlogPost } from "./blogs";

export const ARTICLE_PAGE_SIZE = 10;
export type ArticleFilter = "all" | BlogPlatform;

export function filterArticles(posts: readonly BlogPost[], platform: ArticleFilter) {
  return posts.filter(post => platform === "all" || post.platform === platform)
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
}

export function articlePage(posts: readonly BlogPost[], platform: ArticleFilter, limit: number) {
  const filtered = filterArticles(posts, platform);
  const visible = filtered.slice(0, limit);
  return { visible, total: filtered.length, hasMore: visible.length < filtered.length,
    hasLess: visible.length > ARTICLE_PAGE_SIZE };
}
