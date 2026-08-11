import type { VaultFile } from "./types";
import { eventBus } from "./events";

const VAULT_KEY = "matrix.vault.v1";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function extractLinks(content: string): string[] {
  const re = /\[\[([^\]]+)\]\]/g;
  const out = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(content))) {
    out.add(m[1].trim());
  }
  return [...out];
}

function extractTags(content: string): string[] {
  const re = /#([\w-]+)/g;
  const out = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(content))) out.add(m[1]);
  return [...out];
}

function extractTitle(content: string, fallback: string): string {
  const first = content.split("\n").find((l) => l.startsWith("# "));
  if (first) return first.replace(/^#\s+/, "").trim();
  return fallback;
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}

export class Vault {
  private files: VaultFile[] = [];
  private listeners = new Set<() => void>();

  constructor() {
    this.load();
    if (this.files.length === 0) this.seed();
  }

  private load() {
    try {
      const raw = localStorage.getItem(VAULT_KEY);
      if (raw) this.files = JSON.parse(raw);
    } catch {
      this.files = [];
    }
  }

  private save() {
    localStorage.setItem(VAULT_KEY, JSON.stringify(this.files));
    this.listeners.forEach((l) => l());
    eventBus.emit("vault:changed", {});
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  all(): VaultFile[] {
    return [...this.files].sort((a, b) => b.updated - a.updated);
  }

  byFolder(folder: VaultFile["folder"]): VaultFile[] {
    return this.files.filter((f) => f.folder === folder).sort((a, b) => b.updated - a.updated);
  }

  get(id: string) {
    return this.files.find((f) => f.id === id);
  }

  getByPath(path: string) {
    return this.files.find((f) => f.path === path);
  }

  getByTitle(title: string) {
    const t = title.trim().toLowerCase();
    return this.files.find((f) => f.title.toLowerCase() === t);
  }

  write(
    folder: VaultFile["folder"],
    title: string,
    content: string,
    opts: { id?: string; path?: string } = {},
  ): VaultFile {
    const now = Date.now();
    const path = opts.path ?? `${folder}/${new Date(now).toISOString().slice(0, 10)}-${slugify(title) || uid()}.md`;
    const existing = opts.id ? this.get(opts.id) : this.getByPath(path);
    const file: VaultFile = {
      id: existing?.id ?? uid(),
      path,
      folder,
      title: extractTitle(content, title),
      content,
      tags: extractTags(content),
      links: extractLinks(content),
      created: existing?.created ?? now,
      updated: now,
    };
    if (existing) {
      this.files = this.files.map((f) => (f.id === existing.id ? file : f));
    } else {
      this.files.push(file);
    }
    this.save();
    return file;
  }

  remove(id: string) {
    this.files = this.files.filter((f) => f.id !== id);
    this.save();
  }

  update(id: string, content: string): VaultFile | null {
    const existing = this.get(id);
    if (!existing) return null;
    return this.write(existing.folder, existing.title, content, {
      id: existing.id,
      path: existing.path,
    });
  }

  /** Export all notes as a single concatenated markdown string */
  exportMarkdown(): string {
    return this.all()
      .map((f) => `---\n# ${f.title}\npath: ${f.path}\n---\n\n${f.content}`)
      .join("\n\n");
  }

  /** Trigger a browser download of the vault as a .md file */
  downloadMarkdown() {
    const md = this.exportMarkdown();
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `matrix-vault-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  search(q: string): VaultFile[] {
    const s = q.toLowerCase();
    return this.files
      .filter(
        (f) =>
          f.title.toLowerCase().includes(s) ||
          f.content.toLowerCase().includes(s) ||
          f.tags.some((t) => t.toLowerCase().includes(s)),
      )
      .slice(0, 20);
  }

  private seed() {
    this.write("wiki", "Matrix Index", `# Matrix Index

Welcome to **Matrix** — your local agentic OS.

- [[Morning Brief]] — your daily inbox
- [[Top 3]] — today's plan
- [[Metrics]] — live numbers
- [[Trends]] — what's moving
- [[Vault Graph]] — how knowledge connects

> Everything here is markdown. Nothing leaves this device.
`);

    this.write("wiki", "Morning Brief", `# Morning Brief

Generated each time you ask **Matrix** for the *inbox*.

Pulls from [[Top 3]], [[Vault Graph]], and recent [[raw/]] captures.

#inbox #morning
`);

    this.write("wiki", "Top 3", `# Top 3

Today's three priorities, written by **Matrix** and stored here for the graph.

1. Ship the HUD
2. Wire the voice loop
3. Seed the vault with 5 notes

#plan #focus
`);

    this.write("raw", "first boot", `# first boot

Matrix came online. Local brain. Local memory. Local voice.

- engine: open-source (Ollama fallback: rule router)
- memory: obsidian-style vault
- voice: push-to-talk, local STT + TTS

See [[Matrix Index]].

#boot #raw
`);

    this.write("outputs", "hello world", `# hello world

First artifact shipped by Matrix.

Linked to [[first boot]] and [[Matrix Index]].

#shipped
`);
  }
}

export const vault = new Vault();
