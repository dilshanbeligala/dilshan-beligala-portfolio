export type BlogPlatform = "Medium" | "DEV Community";

export interface BlogPost {
  id: string;
  title: string;
  summary: string;
  href: string;
  category?: string;
  publishedAt?: string;
  publishedLabel?: string;
  readingMinutes?: number;
  platform: BlogPlatform;
  cover?: { src: string; alt: string };
}

export const blogPosts: readonly BlogPost[] = [
  {
    id: "flutter-code-obfuscation",
    title: "Flutter Code Obfuscation Explained: A Complete Guide to Protecting Production Mobile Applications",
    summary: "Understand Dart AOT compilation, code obfuscation, Android R8, debug symbol management, Firebase Crashlytics, CI/CD automation and layered mobile application security.",
    href: "https://dilshanbeligala.medium.com/flutter-code-obfuscation-explained-a-complete-guide-to-protecting-production-mobile-applications-fb079b39a7be",
    category: "Mobile Security",
    publishedAt: "2026-12-21",
    publishedLabel: "December 21, 2026",
    readingMinutes: 16,
    platform: "Medium",
    cover: { src: "/images/blogs/flutter-code-obfuscation.webp", alt: "Flutter code obfuscation guide comparing original and obfuscated Dart identifiers, AOT compilation and debug symbols." },
  },
  {
    id: "amazon-s3-buckets-explained",
    title: "Amazon S3 Buckets Explained: A Complete Guide for Software Engineers",
    summary: "Learn how Amazon S3 object storage works, from buckets, storage classes and IAM policies to presigned URLs, encryption, lifecycle management, cost optimization and production file upload architecture using Flutter, React, Node.js and ASP.NET Core.",
    href: "https://dilshanbeligala.medium.com/amazon-s3-buckets-explained-a-complete-guide-for-software-engineers-53bf74320341",
    category: "Cloud Computing",
    publishedAt: "2026-12-21",
    publishedLabel: "December 21, 2026",
    platform: "Medium",
    cover: { src: "/images/blogs/amazon-s3-buckets.webp", alt: "Amazon S3 illustrated with a storage bucket, file types, security, storage classes, presigned URLs and application integration." },
  },
  {
    id: "offline-databases-mobile-development",
    title: "The Ultimate Guide to Offline Databases for Mobile App Development: How to Choose the Right One",
    summary: "Compare relational, object, document and key-value databases across mobile platforms. Explore database selection criteria, offline-first architecture, synchronization, conflict resolution, security and practical application use cases.",
    href: "https://dev.to/dilshanbeligala/the-ultimate-guide-to-offline-databases-for-mobile-app-development-how-to-choose-the-right-one-50j1",
    category: "Mobile Architecture",
    publishedAt: "2026-12-18",
    publishedLabel: "December 18, 2026",
    platform: "DEV Community",
    cover: { src: "/images/blogs/offline-databases.svg", alt: "Offline database guide comparing relational, object, document and key-value storage with local-first synchronization." },
  },
  {
    id: "flutter-vs-react-native-security",
    title: "Flutter vs. React Native: Which Is More Secure for Mobile App Development?",
    summary: "Compare native compilation, Hermes bytecode, code obfuscation, secure storage, biometrics, API security and OWASP mobile security practices for enterprise and FinTech apps.",
    href: "https://dev.to/dilshanbeligala/flutter-vs-react-native-which-is-more-secure-for-mobile-app-development-1625",
    category: "Mobile Security",
    publishedAt: "2026-12-15",
    publishedLabel: "December 15, 2026",
    platform: "DEV Community",
    cover: { src: "/images/blogs/flutter-vs-react-native-security.svg", alt: "Flutter and React Native security comparison: native code versus Hermes bytecode, code protection and shared mobile security controls." },
  },
  {
    id: "whats-new-in-flutter-350",
    title: "What's New in Flutter 3.50: A Complete Developer's Guide to Dart 3.14, Breaking Changes and Production Migration",
    summary: "Explore Flutter 3.50 and Dart 3.14, standalone design libraries, platform compatibility, breaking changes, regression testing and CI/CD for safe production upgrades.",
    href: "https://dilshanbeligala.medium.com/whats-new-in-flutter-3-50-83b84356beaf",
    category: "Mobile Development",
    publishedAt: "2026-12-15",
    publishedLabel: "December 15, 2026",
    platform: "Medium",
    cover: { src: "/images/blogs/flutter-350.svg", alt: "Flutter 3.50 release guide with standalone design libraries, Android and iOS integration, migration and CI/CD." },
  },
  {
    id: "how-bank-accounts-work",
    title: "How Bank Accounts Work Behind the Scenes: A Software Engineer’s Guide to Balances, Ledgers and Transactions",
    summary: "Explore ledger and available balances, authorization holds, double-entry accounting, financial database design, banking APIs, concurrency and reliable transaction processing.",
    href: "https://dilshanbeligala.medium.com/how-bank-accounts-work-behind-the-scenes-a-software-engineers-guide-to-balances-ledgers-and-02bcd07c0aeb",
    category: "Financial Technology",
    publishedAt: "2026-12-09",
    publishedLabel: "December 9, 2026",
    platform: "Medium",
    cover: { src: "/images/blogs/how-bank-accounts-work.svg", alt: "Illustration of a bank account with a 1,000 dollar ledger balance, a 150 dollar authorization hold and an 850 dollar available balance, supported by financial ledgers and secure APIs." },
  },
  {
    id: "core-banking-vs-digital-banking",
    title: "Core Banking vs. Digital Banking: A Software Engineer’s Guide to Modern Banking Systems",
    summary: "Understand how digital banking channels connect to core financial systems, from secure APIs and transaction processing to double-entry accounting, idempotency and resilient banking architecture.",
    href: "https://dilshanbeligala.medium.com/core-banking-vs-digital-banking-a-software-engineers-guide-to-modern-banking-systems-22b75ebaa62b",
    category: "Financial Technology",
    publishedAt: "2026-12-08",
    publishedLabel: "December 8, 2026",
    platform: "Medium",
    cover: { src: "/images/blogs/core-banking-vs-digital-banking.svg", alt: "Conceptual comparison of digital banking channels and core financial systems connected through secure banking services and APIs." },
  },
  {
    id: "what-is-fintech",
    title: "What Is FinTech? A Software Engineer's Guide to Financial Technology",
    summary: "Explore financial technology, digital banking, payments, financial software architecture, transaction integrity, security and essential engineering skills.",
    href: "https://dilshanbeligala.medium.com/what-is-fintech-a-software-engineers-guide-to-financial-technology-8a63b85c0abb",
    category: "Financial Technology",
    publishedAt: "2026-12-07",
    publishedLabel: "December 7, 2026",
    platform: "Medium",
    cover: { src: "/images/blogs/what-is-fintech.svg", alt: "FinTech ecosystem covering banking, payments, lending, wealth management, insurance, compliance, open banking and digital assets." },
  },
  {
    id: "ai-coding-vs-engineering",
    title: "AI Coding vs. AI-Assisted Software Engineering: What's the Difference?",
    summary: "Explore AI-assisted engineering across requirements, architecture, implementation, testing, security, deployment and maintenance.",
    href: "https://dilshanbeligala.medium.com/ai-coding-vs-ai-assisted-software-engineering-whats-the-difference-94607f9eb512",
    category: "Software Engineering",
    publishedAt: "2026-12-05",
    publishedLabel: "December 5, 2026",
    platform: "Medium",
    cover: { src: "/images/blogs/ai-coding-vs-engineering.svg", alt: "Comparison of AI code generation and AI assistance throughout the software development lifecycle." },
  },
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
