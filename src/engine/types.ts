export type SkillId =
  | "metrics"
  | "inbox"
  | "trends"
  | "plan"
  | "vault"
  | "system"
  // conversational
  | "greet"
  | "mood"
  | "joke"
  | "quote"
  | "who"
  | "why"
  | "thanks"
  | "bye"
  | "chat";

export type SkillCategory = "utility" | "conversational";

export interface Skill {
  id: SkillId;
  name: string;
  tagline: string;
  trigger: RegExp;
  keywords: string[];
  md: string;
  color: string;
  category?: "utility" | "conversational";
}

export interface VaultFile {
  id: string;
  path: string; // e.g. raw/2026-01-15-morning.md
  folder: "raw" | "wiki" | "outputs";
  title: string;
  content: string; // raw markdown
  tags: string[];
  links: string[]; // [[wikilinks]]
  created: number; // epoch ms
  updated: number;
}

export interface GraphEdge {
  from: string;
  to: string;
}

export interface Turn {
  id: string;
  role: "user" | "matrix" | "system";
  text: string;
  skill?: SkillId;
  ts: number;
  filesWritten?: string[];
}

export interface ScheduleItem {
  id: string;
  text: string;
  done: boolean;
  ts: number;
}

export interface Vitals {
  cpu: number;
  mem: number;
  net: number;
  vault: number;
  tokens: number;
  uptime: number;
}
