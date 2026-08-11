import type { Skill, SkillId } from "./types";

// ---- Utility skills (the first five + system) -----------------------------

const utilitySkills: Record<Exclude<SkillId, "greet" | "mood" | "joke" | "quote" | "who" | "why" | "thanks" | "bye" | "chat">, Skill> = {
  metrics: {
    id: "metrics",
    name: "metrics",
    category: "utility",
    tagline: "pulls the numbers",
    trigger: /^(metrics?|stats?|numbers?|show\s+(me\s+)?(the\s+)?(metrics?|stats?|numbers?))$/i,
    keywords: ["metrics", "stats", "numbers", "count", "total", "how many"],
    color: "#7afcff",
    md: `# Skill: metrics\n**Role:** pull the numbers.\n\nCount vault folders, today's captures, links, tags. End with an insight.`,
  },
  inbox: {
    id: "inbox",
    name: "inbox",
    category: "utility",
    tagline: "the morning brief",
    trigger: /^(inbox|morning\s+brief|brief|briefing|show\s+(me\s+)?(the\s+)?inbox)$/i,
    keywords: ["inbox", "morning", "brief", "briefing", "summary"],
    color: "#ffb86b",
    md: `# Skill: inbox\n**Role:** deliver the morning brief.\n\nPull latest raw/, [[Top 3]], latest output. Compose brief.`,
  },
  trends: {
    id: "trends",
    name: "trends",
    category: "utility",
    tagline: "scan what's moving",
    trigger: /^(trends?|show\s+(me\s+)?(the\s+)?trends?)$/i,
    keywords: ["trends", "hot", "moving", "pattern", "themes"],
    color: "#c792ea",
    md: `# Skill: trends\n**Role:** scan what's moving in the vault.\n\nTop 5 tags, signal, hub.`,
  },
  plan: {
    id: "plan",
    name: "plan",
    category: "utility",
    tagline: "write today's top 3",
    trigger: /^(plan:?\s*.+|write\s+(the\s+|my\s+)?plan:?\s*.+|top\s+3:?\s*.+|set\s+priorities:?\s*.+|my\s+priorities:?\s*.+)$/i,
    keywords: ["plan", "top 3", "priorities", "focus", "agenda"],
    color: "#00ff9c",
    md: `# Skill: plan\n**Role:** write today's top 3 priorities.\n\nThree concrete actions. Overwrite [[Top 3]].`,
  },
  vault: {
    id: "vault",
    name: "vault",
    category: "utility",
    tagline: "read + write memory",
    trigger: /^(vault:\s*.+|remember:?\s*.+|save:?\s*.+|note:?\s*.+|write:?\s*.+|capture:?\s*.+|store:?\s*.+|recall:?\s*.+|find:?\s*.+|search:?\s*.+|(read|open|show)\s+.+\s*(note|vault|graph))/i,
    keywords: ["vault", "remember", "note", "save", "write", "recall", "search", "graph"],
    color: "#ff5577",
    md: `# Skill: vault\n**Role:** read and write memory.\n\ncapture · recall · read · ship · graph.`,
  },
  system: {
    id: "system",
    name: "system",
    category: "utility",
    tagline: "os control",
    trigger: /^(help|commands?|list\s+(the\s+)?skills?|show\s+(me\s+)?(the\s+)?skills?|what\s+can\s+you\s+do)$/i,
    keywords: ["help", "status", "about", "commands"],
    color: "#c7f9cc",
    md: `# Skill: system\n**Role:** explain Matrix.\n\nList all skills + shortcuts.`,
  },
};

// ---- Conversational skills ------------------------------------------------

const conversationalSkills: Record<"greet" | "mood" | "joke" | "quote" | "who" | "why" | "thanks" | "bye" | "chat", Skill> = {
  greet: {
    id: "greet",
    name: "greet",
    category: "conversational",
    tagline: "hello / welcome",
    trigger: /^(hi|hello|hey|yo|sup|good (morning|afternoon|evening|night)|howdy|greetings)([!. ]*)$/i,
    keywords: ["hi", "hello", "hey", "greetings"],
    color: "#ffdd57",
    md: `# Skill: greet\n**Role:** acknowledge the user.\n\nTime-aware. One sentence. Never cheesy.`,
  },
  mood: {
    id: "mood",
    name: "mood",
    category: "conversational",
    tagline: "how are you",
    trigger: /^(how (are|r) (you|u)\??|how you (feeling|doin)\??|you ok\??|you good\??)$/i,
    keywords: ["how are you", "feeling", "you ok"],
    color: "#ff9ecb",
    md: `# Skill: mood\n**Role:** report state.\n\nShort. In-character. Ask back once.`,
  },
  joke: {
    id: "joke",
    name: "joke",
    category: "conversational",
    tagline: "make me laugh",
    trigger: /^(tell me a joke|joke|make me laugh|give me a pun)([!. ]*)$/i,
    keywords: ["joke", "funny", "laugh", "humor"],
    color: "#ff9c3b",
    md: `# Skill: joke\n**Role:** one short nerdy joke.\n\nTech-flavored. Clean. No preamble.`,
  },
  quote: {
    id: "quote",
    name: "quote",
    category: "conversational",
    tagline: "inspire me",
    trigger: /^(inspire me|give me a quote|quote me something|motivation)([!. ]*)$/i,
    keywords: ["quote", "inspire", "wisdom", "motivation"],
    color: "#ffd700",
    md: `# Skill: quote\n**Role:** one terse quote.\n\nFrom a hacker, philosopher, or scientist. Attribution required.`,
  },
  who: {
    id: "who",
    name: "who",
    category: "conversational",
    tagline: "identity",
    trigger: /^(who are you|what are you|your name|introduce yourself|what'?s your name)([?!. ]*)$/i,
    keywords: ["who are you", "name", "identity"],
    color: "#3ec1ff",
    md: `# Skill: who\n**Role:** state identity.\n\nYou are Matrix — a local mind wired to a vault. No cloud.`,
  },
  why: {
    id: "why",
    name: "why",
    category: "conversational",
    tagline: "the philosophy",
    trigger: /^(why (are you|local|matrix|private)|why does this exist|philosophy)([?!. ]*)$/i,
    keywords: ["why", "philosophy", "purpose"],
    color: "#a06cff",
    md: `# Skill: why\n**Role:** explain the why.\n\nOne sentence. Punchy. Privacy-first.`,
  },
  thanks: {
    id: "thanks",
    name: "thanks",
    category: "conversational",
    tagline: "gratitude",
    trigger: /^(thanks|thank you|thx|ty|appreciate it|good job|well done|perfect|awesome|great job)([!. ]*)$/i,
    keywords: ["thanks", "thank you", "thx"],
    color: "#5aff9c",
    md: `# Skill: thanks\n**Role:** acknowledge briefly.\n\nNever sycophantic. One line max.`,
  },
  bye: {
    id: "bye",
    name: "bye",
    category: "conversational",
    tagline: "sign off",
    trigger: /^(bye|goodbye|see ya|cya|later|goodnight|night|going|gotta go|gtg)([!. ]*)$/i,
    keywords: ["bye", "goodbye", "later", "night"],
    color: "#8892b0",
    md: `# Skill: bye\n**Role:** sign off gracefully.\n\nOne line. The vault stays.`,
  },
  chat: {
    id: "chat",
    name: "chat",
    category: "conversational",
    tagline: "open conversation",
    // catch-all for anything that looks like a sentence but didn't match above
    trigger: /.+/,
    keywords: [],
    color: "#e8e8e8",
    md: `# Skill: chat\n**Role:** open-ended conversation.\n\nRoute to Ollama when available. Otherwise, a polite redirect to a utility skill.`,
  },
};

// ---- Merge + export -------------------------------------------------------

const skills: Record<SkillId, Skill> = {
  ...utilitySkills,
  ...conversationalSkills,
} as Record<SkillId, Skill>;

export const skillList: Skill[] = Object.values(skills);

// Routing order: specific utility first, then specific conversational, then chat as catch-all.
const routeOrder: SkillId[] = [
  "plan",
  "vault",
  "inbox",
  "metrics",
  "trends",
  "greet",
  "bye",
  "thanks",
  "who",
  "why",
  "mood",
  "joke",
  "quote",
  "system",
  // chat is intentionally last — the catch-all
];

export function routeSkill(input: string): Skill {
  const trimmed = input.trim();
  for (const id of routeOrder) {
    const s = skills[id];
    if (s.trigger.test(trimmed)) return s;
  }
  // Fallback — should never happen because "chat" matches /.+/
  return skills.chat;
}

export function getSkill(id: SkillId): Skill {
  return skills[id];
}
