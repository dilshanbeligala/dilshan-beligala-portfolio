export interface BlogPost {
  id: string;
  title: string;
  summary: string;
  href: string;
  category?: string;
  publishedAt?: string;
  publishedLabel?: string;
  readingMinutes?: number;
  platform?: string;
  cover?: { src: string; alt: string };
}

export const blogPosts: readonly BlogPost[] = [
  {
    id: "ai-tokens",
    title: "What Are AI Tokens? A Practical Guide for Developers",
    summary: "Understanding tokenization, large language models, context windows, API costs and efficient AI-assisted development.",
    href: "https://dilshanbeligala.medium.com/what-are-ai-tokens-a-practical-guide-for-developers-66571c2efa6a",
    category: "Artificial Intelligence",
    publishedAt: "2026-12-04",
    publishedLabel: "December 4, 2026",
    readingMinutes: 6,
    platform: "Medium",
    cover: { src: "/images/blogs/ai-tokens.svg", alt: "Illustrative tokenization of the sentence I love programming." },
  },
];
