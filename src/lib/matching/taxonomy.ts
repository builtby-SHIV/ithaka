export type TagKind = "tech" | "domain" | "work";

const TECH: Record<string, string[]> = {
  javascript: ["js", "ecmascript", "es6"],
  typescript: ["ts"],
  python: ["py", "python3"],
  go: ["golang"],
  rust: [],
  java: [],
  kotlin: [],
  swift: [],
  "c-cpp": ["c", "c++", "cpp"],
  csharp: ["c#", ".net", "dotnet", "asp.net"],
  ruby: ["rails", "ruby on rails", "ror"],
  php: ["laravel"],
  elixir: ["phoenix"],
  scala: [],
  react: ["react.js", "reactjs"],
  nextjs: ["next.js", "next"],
  vue: ["vue.js", "vuejs", "nuxt", "nuxt.js"],
  angular: ["angularjs"],
  svelte: ["sveltekit"],
  "react-native": ["react native"],
  flutter: ["dart"],
  nodejs: ["node", "node.js", "express", "express.js", "nestjs", "nest.js", "fastify"],
  django: [],
  fastapi: [],
  flask: [],
  spring: ["spring boot", "springboot"],
  graphql: ["apollo"],
  postgresql: ["postgres", "psql", "pg"],
  mysql: ["mariadb"],
  mongodb: ["mongo", "mongoose"],
  redis: [],
  sqlite: [],
  elasticsearch: ["elastic", "opensearch"],
  kafka: ["apache kafka"],
  rabbitmq: [],
  "vector-db": ["pgvector", "pinecone", "weaviate", "qdrant", "milvus", "chroma", "chromadb"],
  docker: [],
  kubernetes: ["k8s", "helm"],
  terraform: ["pulumi"],
  aws: ["amazon web services", "ec2", "s3", "lambda", "sqs", "amazon sqs", "dynamodb"],
  gcp: ["google cloud", "google cloud platform", "firebase"],
  azure: [],
  linux: [],
  pytorch: ["torch"],
  tensorflow: ["keras"],
  "llm-apis": ["openai", "gpt", "langchain", "llamaindex", "ollama", "hugging face", "huggingface", "transformers", "llm"],
  "scikit-learn": ["sklearn", "scikit learn"],
  pandas: ["numpy"],
  spark: ["pyspark", "apache spark"],
  tailwind: ["tailwindcss", "tailwind css"],
  webrtc: [],
  websockets: ["websocket", "socket.io", "socketio"],
  grpc: ["protobuf"],
  git: ["github", "gitlab"],
  solidity: ["ethereum", "web3", "hardhat"],
  unity: [],
};

const DOMAIN = [
  "fintech",
  "payments",
  "crypto-web3",
  "healthtech",
  "edtech",
  "devtools",
  "ai-ml",
  "generative-ai",
  "ai-agents",
  "data-infrastructure",
  "analytics",
  "cloud-infrastructure",
  "cybersecurity",
  "open-source",
  "saas-b2b",
  "ecommerce",
  "marketplace",
  "consumer-social",
  "communication",
  "productivity",
  "hr-recruiting",
  "legaltech",
  "proptech",
  "logistics",
  "mobility",
  "climate-energy",
  "agritech",
  "gaming",
  "media-content",
  "travel",
  "foodtech",
  "robotics-hardware",
  "iot",
  "computer-vision",
  "voice-speech",
  "nlp",
  "search",
  "biotech",
  "govtech",
  "nonprofit-education",
];

const WORK = [
  "backend",
  "frontend",
  "fullstack",
  "mobile",
  "infrastructure-devops",
  "data-engineering",
  "machine-learning",
  "ml-infrastructure",
  "llm-applications",
  "research",
  "distributed-systems",
  "realtime-systems",
  "api-design",
  "databases",
  "security-engineering",
  "embedded-systems",
  "ui-ux-design",
  "product-management",
  "growth-marketing",
  "developer-relations",
  "open-source-maintainer",
  "founding-engineer",
  "technical-leadership",
];

const SIGNALS: Record<string, string[]> = {
  fintech: [
    "fintech",
    "finance",
    "financial",
    "bank",
    "banking",
    "payment",
    "lending",
    "ledger",
    "accounting",
    "invoice",
    "credit",
  ],
  payments: ["payment", "checkout", "upi", "billing", "invoice", "payout"],
  "crypto-web3": ["crypto", "blockchain", "web3", "ethereum", "defi", "nft", "solana", "token"],
  healthtech: ["health", "medical", "clinic", "patient", "hospital", "doctor", "healthcare"],
  edtech: ["education", "learning", "student", "teacher", "school", "course", "edtech", "children"],
  devtools: ["developer", "devtools", "sdk", "api", "cli", "ide", "debug", "deploy", "code"],
  "ai-ml": ["ai", "artificial intelligence", "ml", "machine learning", "ai/ml", "llm", "neural"],
  "generative-ai": ["generative", "genai", "llm", "gpt", "diffusion", "generate", "text-to"],
  "ai-agents": ["agent", "agentic"],
  "data-infrastructure": [
    "data pipeline",
    "warehouse",
    "etl",
    "data infrastructure",
    "data platform",
    "database",
    "key-value",
    "storage engine",
  ],
  analytics: ["analytics", "metrics", "dashboard", "insight", "tracking"],
  "cloud-infrastructure": [
    "cloud",
    "aws",
    "gcp",
    "azure",
    "kubernetes",
    "serverless",
    "infrastructure",
    "hosting",
    "object storage",
    "sqs",
    "s3",
    "r2",
  ],
  cybersecurity: ["security", "secure", "identity", "fraud", "verification", "authentication", "threat"],
  "open-source": ["open source", "open-source", "self-hosted", "self hosted", "mit license", "apache license"],
  "saas-b2b": ["saas", "b2b", "enterprise", "for teams", "businesses"],
  ecommerce: ["ecommerce", "e-commerce", "shop", "store", "retail", "checkout"],
  marketplace: ["marketplace"],
  "consumer-social": ["social", "consumer", "community", "friends", "creator"],
  communication: ["chat", "messaging", "email", "voice call", "video call", "communication", "calls"],
  productivity: ["productivity", "workflow", "automation", "task", "notes"],
  "hr-recruiting": ["hiring", "recruit", "hr", "talent", "candidate", "interview"],
  legaltech: ["legal", "law", "contract", "compliance"],
  proptech: ["real estate", "property", "rent"],
  logistics: ["logistics", "delivery", "shipping", "supply chain", "fleet"],
  mobility: ["mobility", "transport", "ride", "vehicle", "ev"],
  "climate-energy": ["climate", "energy", "carbon", "solar", "battery"],
  agritech: ["agriculture", "agritech", "farm", "crop"],
  gaming: ["game", "gaming", "gamer", "esports"],
  "media-content": ["media", "video", "podcast", "audio", "content", "creator", "recording", "editing", "editor"],
  travel: ["travel", "booking", "hotel", "flight"],
  foodtech: ["food", "restaurant", "recipe"],
  "robotics-hardware": ["robot", "robotics", "hardware", "drone"],
  iot: ["iot", "sensor", "device", "embedded"],
  "computer-vision": ["vision", "image", "camera", "video understanding", "object detection", "footage"],
  "voice-speech": ["voice", "speech", "transcription", "tts", "stt", "text to speech", "speech to text"],
  nlp: ["language", "nlp", "text", "translation"],
  search: ["search", "retrieval"],
  biotech: ["biotech", "biology", "protein", "drug", "genomic"],
  govtech: ["government", "public sector", "citizen"],
  "nonprofit-education": ["nonprofit", "non-profit", "foundation", "free software", "charity"],
  backend: ["backend", "back-end", "server", "api", "service", "database"],
  frontend: ["frontend", "front-end", "ui", "react", "css", "browser"],
  fullstack: ["full stack", "full-stack", "fullstack", "end-to-end", "end to end"],
  mobile: ["mobile", "ios", "android", "app store"],
  "infrastructure-devops": ["devops", "infrastructure", "deploy", "ci/cd", "kubernetes", "docker"],
  "data-engineering": ["data pipeline", "etl", "warehouse", "ingestion", "data engineering", "spark", "batch processing"],
  "machine-learning": [
    "machine learning",
    "ml",
    "ai/ml",
    "model training",
    "trained",
    "neural",
    "deep learning",
    "inference",
    "classifier",
  ],
  "ml-infrastructure": ["inference", "model serving", "gpu", "mlops", "training pipeline"],
  "llm-applications": ["llm", "gpt", "prompt", "rag", "language model", "agent"],
  research: ["research", "paper", "benchmark", "experiment"],
  "distributed-systems": ["distributed", "replicated", "replication", "consensus", "sharding", "cluster"],
  "realtime-systems": ["real-time", "realtime", "real time", "live", "websocket", "socket", "streaming"],
  "api-design": ["api", "rest", "graphql", "grpc", "endpoint"],
  databases: ["database", "sql", "key-value", "key value", "storage engine", "lsm", "sstable", "query"],
  "security-engineering": ["security", "encryption", "auth", "vulnerability"],
  "embedded-systems": ["embedded", "firmware", "microcontroller"],
  "ui-ux-design": ["design", "ux", "ui", "figma", "interface"],
  "product-management": ["product manager", "roadmap", "product management"],
  "growth-marketing": ["growth", "marketing", "seo", "acquisition"],
  "developer-relations": ["developer relations", "devrel", "documentation"],
  "open-source-maintainer": ["maintainer", "open source", "open-source", "contributor"],
  "founding-engineer": ["founding engineer", "first engineer", "founding"],
  "technical-leadership": ["lead", "led", "managed", "mentored", "architect"],
};

function mentions(text: string, word: string): boolean {
  const flat = ` ${text.toLowerCase().replace(/\s+/g, " ")} `;
  const w = word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![a-z0-9])${w}(?:s|es|ing|ed|d)?(?![a-z0-9])`).test(flat);
}

export function evidenceSupports(tag: string, evidence: string): boolean {
  const words = TECH[tag] !== undefined ? [tag, ...TECH[tag]] : (SIGNALS[tag] ?? tag.split("-"));
  return words.some((w) => mentions(evidence, w));
}

export const TECH_TAGS = Object.keys(TECH);
export const DOMAIN_TAGS = DOMAIN;
export const WORK_TAGS = WORK;

export const ALL_TAGS = [...TECH_TAGS, ...DOMAIN_TAGS, ...WORK_TAGS] as [string, ...string[]];

const KIND = new Map<string, TagKind>([
  ...TECH_TAGS.map((t) => [t, "tech"] as const),
  ...DOMAIN_TAGS.map((t) => [t, "domain"] as const),
  ...WORK_TAGS.map((t) => [t, "work"] as const),
]);

export function tagKind(tag: string): TagKind | undefined {
  return KIND.get(tag);
}

function key(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

const LOOKUP = new Map<string, string>();
for (const [tag, aliases] of Object.entries(TECH)) {
  LOOKUP.set(key(tag), tag);
  for (const alias of aliases) LOOKUP.set(key(alias), tag);
}
for (const tag of [...DOMAIN_TAGS, ...WORK_TAGS]) {
  LOOKUP.set(key(tag), tag);
  LOOKUP.set(key(tag.replace(/-/g, " ")), tag);
}

const compact = (value: string) => value.replace(/[\s-]+/g, "");
const COMPACT = new Map([...LOOKUP].map(([k, tag]) => [compact(k), tag]));

export function normalizeTag(value: string): string | undefined {
  const k = key(value);
  return LOOKUP.get(k) ?? LOOKUP.get(k.replace(/\.js$/, "")) ?? LOOKUP.get(k.replace(/-/g, " ")) ?? COMPACT.get(compact(k));
}

const AMBIGUOUS_IN_PROSE = new Set([
  "go",
  "next",
  "c",
  "pg",
  "ts",
  "js",
  "py",
  "express",
  "rails",
  "elastic",
  "phoenix",
  "torch",
  "apollo",
  "lambda",
  "spring",
  "unity",
  "dart",
  "chroma",
  "swift",
  "rust",
  "spark",
  "flask",
  "azure",
  "redis",
  "llm",
]);

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const PROSE_PATTERNS: { tag: string; pattern: RegExp }[] = Object.entries(TECH).flatMap(([tag, aliases]) =>
  [tag, ...aliases]
    .filter((name) => name.length >= 3 && !AMBIGUOUS_IN_PROSE.has(name))
    .map((name) => ({ tag, pattern: new RegExp(`(^|[^a-z0-9])${escape(name)}($|[^a-z0-9])`, "i") })),
);

export function techTagsFromText(text: string | null): string[] {
  if (!text) return [];
  const flat = text.replace(/\s+/g, " ");
  return [...new Set(PROSE_PATTERNS.filter((p) => p.pattern.test(flat)).map((p) => p.tag))];
}

const MENTION_PATTERNS = new Map<string, RegExp[]>();

function mentionPatterns(tag: string): RegExp[] {
  let patterns = MENTION_PATTERNS.get(tag);
  if (!patterns) {
    const words =
      TECH[tag] !== undefined
        ? [tag, ...TECH[tag]].filter((n) => n.length >= 3 && !AMBIGUOUS_IN_PROSE.has(n))
        : (SIGNALS[tag] ?? tag.split("-"));
    patterns = [...new Set(words)].map(
      (w) => new RegExp(`(?<![a-z0-9])${escape(w.toLowerCase())}(?:s|es|ing|ed|d)?(?![a-z0-9])`, "g"),
    );
    MENTION_PATTERNS.set(tag, patterns);
  }
  return patterns;
}

export function tagMentions(tag: string, text: string): number {
  const flat = ` ${text.toLowerCase().replace(/\s+/g, " ")} `;
  return mentionPatterns(tag).reduce((n, p) => n + (flat.match(p)?.length ?? 0), 0);
}

export function techTagsFromStack(stack: string | null): string[] {
  if (!stack) return [];
  const found = stack
    .replace(/[()[\]]/g, ",")
    .split(/[,;/|\n]+|\s+and\s+/i)
    .map((s) => normalizeTag(s))
    .filter((t): t is string => t !== undefined && tagKind(t) === "tech");
  return [...new Set(found)];
}
