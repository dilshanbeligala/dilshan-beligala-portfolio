import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { blogPosts, type BlogPost } from "@/data/blogs";
import { portfolio } from "@/lib/portfolio";
import "../editorial-sections.css";
import "./blogs.css";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

function ArticleCard({ post }: { post: BlogPost }) {
  return <article className="blog-card">
    {post.cover && <Image className="blog-cover" src={post.cover.src} alt={post.cover.alt} width={1200} height={675} unoptimized={post.cover.src.endsWith(".svg")} />}
    <div className="blog-card-content">
      {post.category && <p className="editorial-post-category">{post.category}</p>}
      <h3>{post.title}</h3>
      <p className="blog-summary">{post.summary}</p>
      <div className="blog-meta">
        {post.platform && <span>{post.platform}</span>}
        {post.publishedAt && <time dateTime={post.publishedAt}>{post.publishedLabel ?? post.publishedAt}</time>}
        {post.readingMinutes && <span>{post.readingMinutes} min read</span>}
      </div>
      <a className="blog-action" href={post.href} {...external}>Read article on {post.platform ?? "external site"} <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only">: {post.title} (opens in a new tab)</span></a>
    </div>
  </article>;
}

export function BlogsSection({ posts = blogPosts }: { posts?: readonly BlogPost[] }) {
  return <section id="blogs" className="editorial-section blogs-section" aria-labelledby="blogs-heading">
    <header className="editorial-section-heading">
      <p>08 / INSIGHTS &amp; WRITING</p>
      <h2 id="blogs-heading">Thoughts, Code &amp; Beyond.</h2>
    </header>
    <p className="blogs-intro">Practical insights into AI, software architecture and modern engineering.</p>
    {posts.length > 0 && <ul className="editorial-section-grid blogs-grid" role="list">
      {posts.map(post => <li key={post.id}><ArticleCard post={post} /></li>)}
    </ul>}
    <a className="blog-action blogs-all" href={portfolio.medium} {...external}>View all articles on Medium <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
  </section>;
}
