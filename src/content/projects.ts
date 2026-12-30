import { z } from "zod";
import type { projectSchema } from "./schema";

/** Input type, not output: `featured` has a schema default, so it is optional here. */
export const projects: z.input<typeof projectSchema>[] = [
  {
    slug: "aim2balance-chat",
    name: "aim2balance chat",
    summary:
      "The chat itself: pick a model, ask a question, and see the energy and water that answer cost underneath it.",
    domain: "AI product",
    year: 2026,
    role: "AI Engineer & Full-Stack Developer",
    stack: ["TypeScript", "React", "NestJS", "MongoDB", "LiteLLM"],
    href: "https://platform.aim2balance.ai",
    featured: true,
  },
  {
    slug: "aim2balance-ios",
    name: "aim2balance for iOS",
    summary:
      "The platform as a native iOS app, wrapped with Capacitor and shipped through App Store review.",
    domain: "Mobile app",
    year: 2026,
    role: "Full-Stack Developer",
    stack: ["Capacitor", "TypeScript", "React", "Xcode"],
    links: [
      { label: "App Store", href: "https://apps.apple.com/de/app/aim2balance-ai/id6765865070" },
    ],
    featured: false,
  },
  {
    slug: "aim2balance-android",
    name: "aim2balance for Android",
    summary:
      "The same build for Android, through Play Store review, sharing one codebase with the web platform.",
    domain: "Mobile app",
    year: 2026,
    role: "Full-Stack Developer",
    stack: ["Capacitor", "TypeScript", "React", "Gradle"],
    links: [
      { label: "Google Play", href: "https://play.google.com/store/apps/details?id=ai.aim2balance.app" },
    ],
    featured: false,
  },
  {
    slug: "aim2balance",
    name: "aim2balance.ai",
    summary:
      "The public site that explains the service, and the automation workflows behind sign-up and reporting.",
    domain: "Website",
    year: 2026,
    role: "Full-Stack Developer",
    stack: ["TypeScript", "React", "Next.js", "Tailwind CSS"],
    // The store listings belong to the iOS and Android entries now, not here.
    href: "https://aim2balance.ai",
    featured: false,
  },
  {
    slug: "aim2balance-gateway",
    name: "aim2balance model gateway",
    summary:
      "One API in front of three EU model providers: it routes, guards and meters every request.",
    domain: "Infrastructure",
    year: 2026,
    role: "AI Engineer",
    stack: ["LiteLLM", "Python", "FastAPI", "PostgreSQL", "Docker"],
    featured: false,
  },
  {
    slug: "aim2balance-admin",
    name: "aim2balance admin panel",
    summary:
      "The operator console: users, organisations, model config, usage and the environmental ledger.",
    domain: "Internal tool",
    year: 2026,
    role: "Full-Stack Developer",
    stack: ["TypeScript", "React", "NestJS", "MongoDB", "Docker"],
    featured: false,
  },
  {
    slug: "ai-cost-extension",
    name: "AI cost extension",
    summary:
      "A Chrome extension that shows the energy, water and CO2 behind each chat on ChatGPT, Claude and Gemini.",
    domain: "Browser extension",
    year: 2026,
    role: "AI Engineer & Full-Stack Developer",
    stack: ["TypeScript", "Chrome Extensions", "EcoLogits"],
    featured: false,
  },
  {
    slug: "youtube-script-engine",
    name: "YouTube Script Engine",
    summary:
      "Finds facts in a library of books, then writes a video script from them and checks every claim.",
    domain: "AI product",
    year: 2026,
    role: "AI Engineer",
    stack: [
      "Python",
      "TypeScript",
      "FastAPI",
      "Next.js",
      "PostgreSQL",
      "pgvector",
      "Hugging Face",
      "Claude",
    ],
    // Private repo, so no public link.
    featured: true,
  },
  {
    slug: "ai-job-matching-engine",
    name: "AI Job-Matching Engine",
    summary:
      "Watches job boards around the clock, reads each new post next to a CV, and sends the good ones to Telegram.",
    domain: "Internal tool",
    year: 2026,
    role: "AI Engineer",
    stack: ["Node.js", "MongoDB", "RAG", "Telegram", "Docker", "GitHub Actions"],
    featured: false,
  },
  {
    slug: "jeofferte",
    name: "Jeofferte",
    summary:
      "A Dutch marketplace where you post a job without an account and nearby suppliers buy the lead and reply.",
    domain: "Marketplace",
    year: 2025,
    role: "Full-Stack Developer",
    stack: [
      "Next.js",
      "TypeScript",
      "NestJS",
      "PostgreSQL",
      "PostGIS",
      "Tailwind CSS",
      "Stripe",
    ],
    href: "https://jeofferte.nl",
    featured: true,
  },
  {
    slug: "roofcast",
    name: "Roofcast",
    summary:
      "A prediction market where people trade on where property values go, settled on-chain in USDC.",
    domain: "Prediction market",
    year: 2025,
    role: "Tech Lead",
    stack: [
      "Solidity",
      "Polygon",
      "Ethers.js",
      "React",
      "TypeScript",
      "NestJS",
      "PostgreSQL",
    ],
    // roofcast.io is registered but not serving yet — no `href` until it is.
    // A dead link on a portfolio is worse than no link.
    featured: true,
  },
  {
    slug: "meshi",
    name: "Meshi",
    summary:
      "A food-ordering site that finds the kitchens closest to you and shows what they can cook right now.",
    domain: "Food ordering",
    year: 2025,
    role: "Full-Stack Developer",
    stack: [
      "React",
      "TypeScript",
      "Tailwind CSS",
      "NestJS",
      "PostgreSQL",
      "PostGIS",
      "Figma",
    ],
    href: "https://meshi.nl",
    links: [
      { label: "App Store", href: "https://apps.apple.com/us/app/meshi-plan-mealie-client/id6754854918" },
      { label: "Google Play", href: "https://play.google.com/store/apps/details?id=nl.meshi.food" },
    ],
    featured: false,
  },
  {
    slug: "exmodules",
    name: "Exmodules property DApp",
    summary:
      "A property site where you buy or rent with crypto, and a contract holds the money until the papers check out.",
    domain: "Property and Web3",
    year: 2024,
    role: "Senior Frontend Developer",
    stack: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Solidity",
      "WalletConnect",
      "NestJS",
    ],
    featured: false,
  },
  {
    slug: "intex-exchange",
    name: "Intex exchange",
    summary:
      "A crypto exchange with live price charts and orders that update the moment the market moves.",
    domain: "Crypto exchange",
    year: 2023,
    role: "Senior Frontend Developer",
    stack: [
      "React",
      "Next.js",
      "TypeScript",
      "Redux Toolkit",
      "Socket.io",
      "MongoDB",
      "TradingView",
      "Service Worker",
    ],
    href: "https://intex.finance",
    featured: false,
  },
  {
    slug: "panikar-assessment",
    name: "Panikar assessment",
    summary:
      "A personality test for students that turns their answers into a career-direction report.",
    domain: "Ed-tech",
    year: 2021,
    role: "Frontend Developer",
    stack: ["React", "Next.js", "TypeScript", "GraphQL", "Webpack", "Sass"],
    featured: false,
  },
  {
    slug: "3gaam",
    name: "3gaam",
    summary:
      "A study-resource platform that helps students find the right material for what they are revising.",
    domain: "Ed-tech",
    year: 2019,
    role: "Frontend Developer",
    stack: ["React", "TypeScript", "GraphQL", "Sass"],
    featured: false,
  },
];
