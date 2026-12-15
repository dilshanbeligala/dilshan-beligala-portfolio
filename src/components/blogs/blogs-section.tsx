"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { blogPosts, type BlogPost, type BlogPlatform } from "@/data/blogs";
import { ARTICLE_PAGE_SIZE, articlePage, type ArticleFilter } from "@/data/article-filter";
import { portfolio } from "@/lib/portfolio";
import "../editorial-sections.css";
import "./blogs.css";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;
const filters: readonly ArticleFilter[] = ["all", "Medium", "DEV Community"];

function PlatformLogo({ platform }: { platform: BlogPlatform }) {
  return platform === "Medium" ? (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 36 24" className="blog-platform-logo" fill="currentColor">
      <circle cx="10" cy="12" r="9" /><ellipse cx="24" cy="12" rx="5" ry="9" /><ellipse cx="34" cy="12" rx="2" ry="8" />
    </svg>
  ) : (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 36 24" className="blog-platform-logo">
      <rect width="36" height="24" rx="3" fill="currentColor" />
      <path d="M5 6h4q5 0 5 6t-5 6H5zm3 3v6h1q2 0 2-3t-2-3zM16 6h7v3h-4v2h3v3h-3v1h4v3h-7zM25 6h3l2 8 2-8h3l-3.5 12h-3z" fill="var(--blog-logo-ink)" />
    </svg>
  );
}

function ArticleCard({ post }: { post: BlogPost }) {
  return <article className="blog-card">
    {post.cover && <Image className="blog-cover" src={post.cover.src} alt={post.cover.alt} width={1200} height={675} unoptimized={post.cover.src.endsWith(".svg")} />}
    <div className="blog-card-content">
      {post.category && <p className="editorial-post-category">{post.category}</p>}
      <h3>{post.title}</h3>
      <p className="blog-summary">{post.summary}</p>
      <div className="blog-meta">
        <span className="blog-platform"><PlatformLogo platform={post.platform} />{post.platform}</span>
        {post.publishedAt && <time dateTime={post.publishedAt}>{post.publishedLabel ?? post.publishedAt}</time>}
        {post.readingMinutes && <span>{post.readingMinutes} min read</span>}
      </div>
      <a className="blog-action" href={post.href} {...external}>Read article on {post.platform} <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only">: {post.title} (opens in a new tab)</span></a>
    </div>
  </article>;
}

export function BlogsSection({ posts = blogPosts }: { posts?: readonly BlogPost[] }) {
  const [platform, setPlatform] = useState<ArticleFilter>("all");
  const [limit, setLimit] = useState(ARTICLE_PAGE_SIZE);
  const page = articlePage(posts, platform, limit);

  function selectPlatform(next: ArticleFilter) {
    setPlatform(next);
    setLimit(ARTICLE_PAGE_SIZE);
  }

  return <section id="blogs" className="editorial-section blogs-section" aria-labelledby="blogs-heading">
    <header className="editorial-section-heading">
      <p>08 / INSIGHTS &amp; WRITING</p>
      <h2 id="blogs-heading">Thoughts, Code &amp; Beyond.</h2>
    </header>
    <p className="blogs-intro">Practical insights into AI, software architecture and modern engineering.</p>
    <div className="blog-toolbar">
      <div className="blog-filters" role="group" aria-label="Filter articles by platform">
        {filters.map(filter => <button key={filter} type="button" className="blog-filter" aria-pressed={platform === filter} aria-controls="blog-results" onClick={() => selectPlatform(filter)}>
          {filter !== "all" && <PlatformLogo platform={filter} />}
          <span>{filter === "all" ? "All articles" : filter}</span>
        </button>)}
      </div>
      <p className="blog-count" role="status" aria-atomic="true">Showing {page.visible.length} of {page.total} {page.total === 1 ? "article" : "articles"}</p>
    </div>
    <div id="blog-results">
      {page.visible.length ? <ul className="editorial-section-grid blogs-grid" role="list">
        {page.visible.map(post => <li key={post.id}><ArticleCard post={post} /></li>)}
      </ul> : <p className="blog-empty">No articles on this platform yet.</p>}
    </div>
    <div className="blog-pagination">
      {page.hasMore && <button type="button" className="blog-filter" aria-controls="blog-results" onClick={() => setLimit(current => current + ARTICLE_PAGE_SIZE)}>Show more</button>}
      {page.hasLess && <button type="button" className="blog-filter" aria-controls="blog-results" onClick={() => {
        setLimit(ARTICLE_PAGE_SIZE);
        document.querySelector<HTMLButtonElement>('.blog-filters button[aria-pressed="true"]')?.focus();
      }}>Show less</button>}
    </div>
    <div className="blogs-all blog-profile-links">
      <a className="blog-action" href={portfolio.medium} {...external}><PlatformLogo platform="Medium" />View Medium profile <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
      <a className="blog-action" href={portfolio.dev} {...external}><PlatformLogo platform="DEV Community" />View DEV profile <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
    </div>
  </section>;
}
