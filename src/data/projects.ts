export type ProjectCategory = "Agent Infrastructure" | "Typography" | "Onchain" | "AI";
export type ProjectStatus = "Flagship" | "Live" | "In development";

export interface Project {
  name: string;
  slug: string;
  category: ProjectCategory;
  status: ProjectStatus;
  index: string;
  tagline: string;
  description: string;
  value: string;
  repoUrl?: string;
  liveUrl: string;
  stack: string[];
  capabilities: string[];
  featured: boolean;
  showOnPersonal?: boolean;
  accent: "acid" | "coral" | "cyan";
  image: string;
  socialCard?: string;
}

export const projects: Project[] = [
  {
    name: "VibeFont",
    slug: "vibefont",
    category: "Typography",
    status: "Live",
    index: "01",
    tagline: "Find the right font. Know why it works.",
    description:
      "A reviewed font library with real previews, language coverage, and implementation guides. Designers, developers, and AI agents can find and download the right font files.",
    value:
      "VibeFont helps you choose a font with confidence and use it in a project, with guidance on where it fits, what it supports, and how to set it up.",
    liveUrl: "https://vibefont.dev/",
    stack: ["Next.js", "TypeScript", "MCP", "REST"],
    capabilities: ["Real font previews", "Implementation guides", "REST and MCP access"],
    featured: false,
    showOnPersonal: true,
    accent: "coral",
    image: "/projects/vibefont-icon.png",
    socialCard: "/projects/vibefont-social.jpg",
  },
  {
    name: "NexoraSwap",
    slug: "nexoraswap",
    category: "Onchain",
    status: "Live",
    index: "02",
    tagline: "Multi-router execution without the route hunting.",
    description:
      "A cross-chain DEX console that compares and executes routes across EVM networks and Solana through 1inch, LI.FI, and gas.zip.",
    value:
      "NexoraSwap makes complex swap routing legible by surfacing quotes, fees, balances, route choices, and minimum received before execution.",
    repoUrl: "https://github.com/0xmdrakib/NexoraSwap",
    liveUrl: "https://nexoraswap.rakibhq.xyz",
    stack: ["Next.js", "Wagmi", "viem", "LI.FI", "Solana", "1inch"],
    capabilities: [
      "Best-route comparison",
      "EVM + Solana",
      "Cross-chain execution",
      "Transparent fee detail",
    ],
    featured: false,
    showOnPersonal: true,
    accent: "cyan",
    image: "/projects/nexoraswap-icon.png",
    socialCard: "/projects/nexoraswap-social.jpg",
  },
  {
    name: "AtlasAssistant",
    slug: "atlasassistant",
    category: "AI",
    status: "Live",
    index: "03",
    tagline: "A calmer interface for understanding the world.",
    description:
      "A high-signal global news workspace with focused feeds, useful filters, AI digests, article summaries, listening mode, and broad language support.",
    value:
      "AtlasAssistant turns a noisy news cycle into a structured reading flow built around context, signal, and time saved.",
    repoUrl: "https://github.com/0xmdrakib/AtlasAssistant",
    liveUrl: "https://atlasassistant.rakibhq.xyz",
    stack: ["Next.js", "TypeScript", "Prisma", "AI summaries", "RSS"],
    capabilities: [
      "Focused global feeds",
      "AI daily digest",
      "Article key points",
      "Listen + translate",
    ],
    featured: false,
    showOnPersonal: true,
    accent: "coral",
    image: "/projects/atlasassistant-icon.png",
    socialCard: "/projects/atlasassistant-social.jpg",
  },
];

export type ProjectFilter = "All" | ProjectCategory;
export const projectCategories: ProjectFilter[] = [
  "All",
  ...new Set(projects.map((project) => project.category)),
];
