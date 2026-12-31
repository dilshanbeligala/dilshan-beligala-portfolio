export type CompanyId = "efito" | "nova" | "epic";
export type ProjectGroup = CompanyId | "independent";

type Company = {
  id: CompanyId;
  name: string;
  shortName: string;
  role: string;
  period: "Current" | "Previous" | "Earlier";
};

export const professionalHistory = [
  { id: "efito", name: "Efito Solutions (Pvt) Ltd", shortName: "Efito Solutions", role: "Software Engineer", period: "Current" },
  { id: "nova", name: "Nova Solutions (Pvt) Ltd", shortName: "Nova Solutions", role: "Associate Software Engineer / Software Engineer", period: "Previous" },
  { id: "epic", name: "Epic Lanka (Pvt) Ltd", shortName: "Epic Lanka", role: "Software Engineer Intern", period: "Earlier" },
] as const satisfies readonly Company[];

type Project = {
  group: ProjectGroup;
  name: string;
  description: string;
  contribution?: string;
  category?: string;
  url?: string;
  sourceUrl?: string;
  image?: { src: string; alt: string; width: number; height: number };
};

export const leadershipRole = "Mobile Team Lead";

export const applications: Readonly<Record<string, Project>> = {
  zulu: {
    group: "efito", name: "Zulu",
    description: "Mobile software for delivery-driver workflows, route handling, and location-related functionality.",
    contribution: "Mobile application development", category: "Software development / Mobile application",
  },
  "toner-connect": {
    group: "efito", name: "Toner Connect",
    description: "A mobile application project. My work focuses on coordinating mobile implementation and maintaining engineering quality.",
    contribution: leadershipRole, category: "Mobile development / Technical leadership",
  },
  jss: { group: "nova", name: "JSS Mobile App", description: "Location-based check-in and check-out for cleaning operations, with progress and earnings tracking." },
  "nova-elite": { group: "nova", name: "Nova Elite Mobile App", description: "Business management and point-of-sale functionality." },
  "posha-crunch": { group: "nova", name: "Posha Crunch Mobile App", description: "Stock and order management for a biscuit company." },
  "mind-engineers": { group: "nova", name: "Mind Engineers Mobile App", description: "A platform for personal wellbeing and related services." },
  grip: { group: "nova", name: "GRIP Mobile App", description: "Gym management with scheduling, attendance, payments, and QR-based access." },
  dlb: { group: "epic", name: "Development Lotteries Board (DLB) App", description: "Lottery purchasing and results functionality." },
  "union-bank": { group: "epic", name: "Union Bank Mobile Banking App", description: "Transfers, recurring payments, transaction history, and branch and ATM discovery." },
  "boc-smart-pay": { group: "epic", name: "BOC Smart Pay Mobile Banking App", description: "School payments and biller management." },
  lankaloan: {
    group: "independent", name: "LankaLoan",
    description: "A Sri Lankan loan planning web application with EMI and flat-rate calculations, repayment schedules, bank product comparisons, affordability estimates, and PDF/CSV exports.",
    contribution: "Full-stack development with C#, .NET 11, Blazor, ASP.NET Core and SQLite",
    category: "FinTech / Web application",
    url: "https://lankaloan.vercel.app",
    sourceUrl: "https://github.com/dilshanbeligala/fintech-loan-calculator-csharp",
    image: { src: "/projects/lankaloan-dashboard.jpg", alt: "LankaLoan web application showing its loan calculator, estimated repayment and cost breakdown with illustrative values.", width: 1348, height: 926 },
  },
  scamguard: {
    group: "independent", name: "ScamGuard",
    description: "A bilingual cybersecurity toolkit for suspicious messages, links, QR codes and screenshots. On-demand threat intelligence combines Cloudflare and Quad9 DNS reputation with Phishing.Database URL matching, alongside explainable local analysis, scan history and an offline browser extension.",
    contribution: "Full-stack React/Vite development, Vercel serverless API, live DNS-over-HTTPS checks, SHA-256 URL hash matching, cached threat feeds, browser OCR, QR decoding and automated testing",
    category: "Cybersecurity / Web application",
    url: "https://scamguard-dilshan.vercel.app",
    sourceUrl: "https://github.com/dilshanbeligala/scamguard",
    image: { src: "/projects/scamguard-live-intelligence.jpg", alt: "ScamGuard live threat intelligence scan showing Cloudflare and Quad9 diagnostic domain blocks and the Phishing.Database URL match result.", width: 1348, height: 926 },
  },
  privacyshield: {
    group: "independent", name: "PrivacyShield",
    description: "A local-first Chrome and Edge extension that detects and redacts sensitive text and faces in screenshots and images before sharing. Offers automatic and manual masks, before/after review, offline processing and metadata-free raster exports.",
    contribution: "Browser extension engineering with Manifest V3, React, Vite, Tesseract.js, TensorFlow.js face detection and Canvas redaction",
    category: "Privacy / Browser extension",
    sourceUrl: "https://github.com/dilshanbeligala/privacyshield",
    image: { src: "/projects/privacyshield-editor.jpg", alt: "PrivacyShield editor displaying redacted fictional account data and six detected sensitive regions.", width: 1440, height: 1080 },
  },
  helatalk: {
    group: "independent", name: "HelaTalk",
    description: "A privacy-first Chrome and Edge extension for Sinhala, Singlish and English translation in WhatsApp Web. Developer preview with inline message controls, an editable reply translation preview, an offline phrasebook and optional local or consent-based online translation engines. Live WhatsApp validation is pending.",
    contribution: "Browser extension development with Manifest V3, JavaScript, CSS, localization, Python, M2M100 integration and automated testing",
    category: "Language technology / Browser extension · Developer preview",
    sourceUrl: "https://github.com/dilshanbeligala/helatalk",
  },
  ticketsog: { group: "independent", name: "TicketsOG QR Scan Application", description: "Mobile ticket scanning and management, with QR scanning, scan summaries, tracking, and scan history." },
  dating: { group: "independent", name: "Dating Application", description: "A mobile project with location-based discovery, matching, and real-time chat." },
};

export const currentEmployer = professionalHistory[0];
export const zulu = applications.zulu;
export const tonerConnect = applications["toner-connect"];

export const projectGroups = [
  ...professionalHistory.map(company => ({ id: company.id, label: company.shortName, name: company.name })),
  { id: "independent", label: "Independent", name: "Independent projects" },
].map(group => ({
  ...group, projects: Object.entries(applications).filter(([, project]) => project.group === group.id),
}));

// Each stable project ID contributes once, including the independent projects.
export const projectCount = Object.keys(applications).length;
export const experienceStart = { year: 2023, month: 3, label: "March 2023" } as const;

export function completedExperienceYears(date: Date) {
  const beforeAnniversaryMonth = date.getUTCMonth() + 1 < experienceStart.month;
  return Math.max(0, date.getUTCFullYear() - experienceStart.year - Number(beforeAnniversaryMonth));
}

export const professionalDescription = `Dilshan Beligala, ${currentEmployer.role} at ${currentEmployer.name} and ${leadershipRole} on ${tonerConnect.name}, an AI-assisted full-stack engineer working across mobile and web development.`;
