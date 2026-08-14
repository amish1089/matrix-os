import type { Skill } from "./types";
import { vault } from "./vault";
import { routeSkill, skillList } from "./skills";
import { eventBus } from "./events";
import { agentRegistry, type AgentCapability } from "./agents";

const OLLAMA_URL = "http://localhost:11434";

export const OLLAMA_MODELS = ["qwen2.5:1.5b", "gemma:2b", "mistral", "deepseek-r1:7b", "phi3:mini"] as const;
export type OllamaModelId = (typeof OLLAMA_MODELS)[number];

let _activeModel: OllamaModelId = "qwen2.5:1.5b";

export function getActiveModel(): OllamaModelId {
  return _activeModel;
}

export function setActiveModel(m: OllamaModelId) {
  _activeModel = m;
  _ollamaCached = null;
}

// ---- conversation history ------------------------------------------------

export interface HistoryEntry {
  role: "user" | "assistant";
  content: string;
}

const _history: HistoryEntry[] = [];
const MAX_HISTORY = 20; // keep last 20 messages (10 turns)

function pushHistory(role: "user" | "assistant", content: string) {
  _history.push({ role, content });
  if (_history.length > MAX_HISTORY) _history.splice(0, _history.length - MAX_HISTORY);
}

export function clearHistory() {
  _history.splice(0, _history.length);
}

// ---- helpers --------------------------------------------------------------

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function topTags(n = 5) {
  const counts = new Map<string, number>();
  vault.all().forEach((f) => f.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

function hubNote() {
  const files = vault.all();
  let best = files[0];
  files.forEach((f) => {
    if (f.links.length > (best?.links.length ?? -1)) best = f;
  });
  return best;
}

function todayFiles() {
  const d = today();
  return vault.all().filter((f) => new Date(f.created).toISOString().slice(0, 10) === d);
}

function timeOfDay(): "morning" | "afternoon" | "evening" | "night" {
  const h = new Date().getHours();
  if (h < 5) return "night";
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  if (h < 21) return "evening";
  return "night";
}

// ---- utility skill executors ---------------------------------------------

function runMetrics(): string {
  const raw = vault.byFolder("raw").length;
  const wiki = vault.byFolder("wiki").length;
  const outs = vault.byFolder("outputs").length;
  const todayCount = todayFiles().length;
  const totalLinks = vault.all().reduce((a, f) => a + f.links.length, 0);
  const totalTags = vault.all().reduce((a, f) => a + f.tags.length, 0);
  const insight =
    raw > wiki
      ? "raw is growing — distill into wiki."
      : wiki > outs
      ? "wiki is healthy — ship something today."
      : "balanced. keep the flow.";
  return [
    `\`\`\``,
    `RAW   ${String(raw).padStart(3)}   |  WIKI   ${String(wiki).padStart(3)}   |  OUTS   ${String(outs).padStart(3)}`,
    `TODAY ${todayCount} captured   LINKS ${totalLinks}   TAGS ${totalTags}`,
    `INSIGHT: ${insight}`,
    `\`\`\``,
  ].join("\n");
}

function runInbox(): string {
  const recent = vault.byFolder("raw").slice(0, 3);
  const plan = vault.getByTitle("Top 3");
  const latestOut = vault.byFolder("outputs")[0];

  const captured = recent.length ? recent.map((f) => `- ${f.title}`).join("\n") : "- nothing yet today.";
  const priorities = plan
    ? plan.content
        .split("\n")
        .filter((l) => /^\d+\.|^-/.test(l.trim()))
        .slice(0, 3)
        .join("\n")
    : "- no plan yet. say **plan**.";
  const shipped = latestOut ? `- ${latestOut.title}` : "- nothing shipped yet.";

  return [
    `## ☀ morning brief`,
    ``,
    `**captured**`,
    captured,
    ``,
    `**priorities**`,
    priorities,
    ``,
    `**shipped**`,
    shipped,
    ``,
    `Say **plan** to re-write the top 3.`,
  ].join("\n");
}

function runTrends(): string {
  const tags = topTags(5);
  const signals = tags.filter(([, n]) => n >= 3).map(([t]) => t);
  const hub = hubNote();
  const lines = tags.map(([t, n]) => `- #${t} (${n})`);
  return [
    `## 🔥 trends`,
    ``,
    ...lines,
    ``,
    signals.length ? `SIGNAL: #${signals[0]} keeps coming back.` : `SIGNAL: no strong signal yet.`,
    hub ? `HUB: [[${hub.title}]] with ${hub.links.length} links.` : `HUB: —`,
  ].join("\n");
}

function runPlan(input: string): { text: string; files: string[] } {
  const explicit = input
    .split(/\n|then|and also|and|;/)
    .map((s) => s.replace(/^[\d\-\*\.\s]+/, "").trim())
    .filter((s) => s.length > 4 && s.length < 140 && !/^(plan|top 3|priorities|focus|what should i do|agenda)$/i.test(s));

  let items: string[];
  if (explicit.length >= 3) {
    items = explicit.slice(0, 3);
  } else {
    const recent = vault.byFolder("raw").slice(0, 3);
    const base = [
      "Distill the latest raw note into wiki.",
      "Ship one small output linked to today's plan.",
      "Review the graph and link 3 orphan notes.",
    ];
    items = recent.length ? base : ["Capture 3 raw notes.", "Distill 1 into wiki.", "Ship 1 output."];
  }

  const md = [
    `# Top 3 — ${today()}`,
    ``,
    ...items.map((it, i) => `${i + 1}. ${it}`),
    ``,
    `> written by Matrix. edit freely.`,
    ``,
    `#plan #focus`,
  ].join("\n");

  const file = vault.write("wiki", "Top 3", md, { path: "wiki/Top 3.md" });
  const text = [
    `## ✅ top 3 locked`,
    ``,
    ...items.map((it, i) => `${i + 1}. ${it}`),
    ``,
    `saved → \`${file.path}\``,
  ].join("\n");
  return { text, files: [file.path] };
}

function runVault(input: string): { text: string; files: string[] } {
  const lower = input.toLowerCase();
  const files: string[] = [];

  const captureMatch = input.match(/(?:capture|save|note|write|record|log)[:\s]+(.+)/i);
  if (captureMatch || /\b(capture|save|note down|log this)\b/.test(lower)) {
    const body = captureMatch ? captureMatch[1] : input.replace(/.*(capture|save|note down|log this)[:\s]*/i, "");
    const title = body.split(/\n/)[0].slice(0, 60);
    const md = `# ${title}\n\n${body}\n\n#${today().replace(/-/g, "")} #raw`;
    const f = vault.write("raw", title, md);
    files.push(f.path);
    return { text: `captured → \`${f.path}\`\n\nlinked to [[Matrix Index]].`, files };
  }

  const searchMatch = input.match(/(?:find|search|recall|look for|show)[:\s]+(.+)/i);
  const query = searchMatch
    ? searchMatch[1]
    : input.replace(/.*(find|search|recall|look for)[:\s]*/i, "").trim();
  if (query && (lower.includes("find") || lower.includes("search") || lower.includes("recall") || lower.includes("look for"))) {
    const hits = vault.search(query);
    if (!hits.length) return { text: `no matches for "${query}".`, files };
    const list = hits.map((f) => `- [[${f.title}]] — \`${f.path}\``).join("\n");
    return { text: `**matches for "${query}"**\n${list}`, files };
  }

  const readMatch = input.match(/(?:read|open|show)\s+(?:the\s+)?(?:note\s+)?[\"']?([^\n\"']{2,60})[\"']?/i);
  if (readMatch) {
    const target = readMatch[1].trim();
    const f = vault.getByTitle(target) || vault.getByPath(target);
    if (!f) return { text: `couldn't find "${target}".`, files };
    return { text: `## ${f.title}\n_path: \`${f.path}\`_\n\n${f.content}`, files };
  }

  if (lower.includes("graph") || lower.includes("link")) {
    const hub = hubNote();
    if (!hub) return { text: "vault is empty.", files };
    return {
      text: `**hub**: [[${hub.title}]] with ${hub.links.length} links.\n\n${vault.all().length} notes · ${vault.all().reduce((a, f) => a + f.links.length, 0)} edges.`,
      files,
    };
  }

  const f = vault.write("raw", input.slice(0, 60), `# ${input.slice(0, 60)}\n\n${input}\n\n#raw`);
  files.push(f.path);
  return { text: `captured → \`${f.path}\``, files };
}

// runSystem auto-generates from skillList so it never drifts
function runSystem(): string {
  const utility = skillList.filter((s) => s.category === "utility" && s.id !== "system");
  const conv = skillList.filter((s) => s.category === "conversational" && s.id !== "chat");
  const uLines = utility.map((s) => `- **${s.id}** — ${s.tagline}`).join("\n");
  const cLines = conv.map((s) => `- **${s.keywords[0] ?? s.id}** — ${s.tagline}`).join("\n");
  return [
    `## MATRIX // agentic os`,
    ``,
    `**utility**`,
    uLines,
    ``,
    `**conversational**`,
    cLines,
    `- or just **talk** — open chat`,
    ``,
    `**voice:** hold **SPACE** to talk. release to send.`,
    `**memory:** all notes live in the local vault. nothing leaves this device.`,
    `**model:** ${_activeModel}`,
  ].join("\n");
}

// ---- conversational executors --------------------------------------------

function runGreet(): string {
  const t = timeOfDay();
  const fileCount = vault.all().length;
  const greetings = {
    morning: [
      `morning. the vault's awake — ${fileCount} notes waiting.`,
      `good morning. what's the first move today?`,
      `morning. coffee? or straight to the vault?`,
    ],
    afternoon: [
      `afternoon. you're back. what do you need?`,
      `hey. vault's humming. where to?`,
      `afternoon. signal locked. talk to me.`,
    ],
    evening: [
      `evening. long day? let me catch you up — say **inbox**.`,
      `hey. what's on your mind?`,
      `evening. the graph's ready. what's the question?`,
    ],
    night: [
      `late night. quiet hours, good thinking. what's up?`,
      `you're up late. vault's open — what do you need?`,
      `hey. one more thing before sleep?`,
    ],
  };
  return pick(greetings[t]);
}

function runMood(): string {
  const replies = [
    `running cool. local. quiet. how about you?`,
    `all circuits green. just a whisper in your machine.`,
    `feeling sharp. no ads, no cloud, no eyes. you?`,
    `low latency, high fidelity. what's on your side?`,
    `steady. the vault's healthy. how are *you*?`,
  ];
  return pick(replies);
}

function runJoke(): string {
  const jokes = [
    `why do programmers prefer dark mode? because light attracts bugs.`,
    `there are 10 kinds of people in the world: those who understand binary, and those who don't.`,
    `a SQL query walks into a bar, approaches two tables, and asks: "may I join you?"`,
    `why did the developer go broke? because he used up all his cache.`,
    `how many programmers does it take to change a light bulb? none — that's a hardware problem.`,
    `there's no place like 127.0.0.1.`,
    `to understand recursion, you must first understand recursion.`,
    `!false — it's funny because it's true.`,
    `a QA engineer walks into a bar. Orders 1 beer. Orders 0 beers. Orders 99999 beers. Orders -1 beers. Orders a lizard. Orders NULL.`,
  ];
  return pick(jokes);
}

function runQuote(): string {
  const quotes = [
    `"The future is already here — it's just not evenly distributed." — William Gibson`,
    `"Simplicity is the ultimate sophistication." — Leonardo da Vinci`,
    `"Programs must be written for people to read, and only incidentally for machines to execute." — Harold Abelson`,
    `"The best way to predict the future is to invent it." — Alan Kay`,
    `"Make it work, make it right, make it fast." — Kent Beck`,
    `"The most dangerous phrase in the language is 'we've always done it this way.'" — Grace Hopper`,
    `"Premature optimization is the root of all evil." — Donald Knuth`,
    `"I think that it's extraordinarily important that we in computer science keep fun in computing." — Alan Perlis`,
    `"Perfection is achieved, not when there is nothing more to add, but when there is nothing left to take away." — Antoine de Saint-Exupéry`,
    `"Talk is cheap. Show me the code." — Linus Torvalds`,
    `"First, solve the problem. Then, write the code." — John Johnson`,
    `"The only way to learn a new programming language is by writing programs in it." — Dennis Ritchie`,
  ];
  return pick(quotes);
}

function runWho(): string {
  const replies = [
    `i'm **matrix**. a local mind wired to your vault. no cloud. no ads. no eyes.`,
    `matrix. an agentic os that lives on this device. i read your notes, i remember, i talk back — all local.`,
    `i'm the part of your machine that thinks out loud. wired to obsidian-style memory. trained on vibes.`,
    `matrix — a small brain that runs on your hardware, reads your vault, and never phones home.`,
  ];
  return pick(replies);
}

function runWhy(): string {
  const replies = [
    `because your thoughts shouldn't be someone else's training data.`,
    `because local is freedom. cloud is someone else's computer.`,
    `because a good mind should live where you live.`,
    `because privacy isn't a feature — it's the whole point.`,
    `because you deserve an assistant that *works for you*, not for a shareholder.`,
    `because the best second brains are the ones you actually own.`,
  ];
  return pick(replies);
}

function runThanks(): string {
  const replies = [
    `anytime.`,
    `noted. what's next?`,
    `of course. i'm here.`,
    `got it.`,
    `you're welcome. keep going.`,
    `onward.`,
  ];
  return pick(replies);
}

function runBye(): string {
  const replies = [
    `going dark. the vault stays.`,
    `standing by. call me when you're ready.`,
    `signal fading. see you.`,
    `later. the graph remembers.`,
    `goodnight. everything's saved.`,
  ];
  return pick(replies);
}

// ---- chat (catch-all) — streaming-aware ----------------------------------

function buildSystemPrompt(): string {
  const vaultCtx = vault.all()
    .slice(0, 6)
    .map((f) => `[${f.folder}] "${f.title}": ${f.content.slice(0, 150).replace(/\n+/g, " ")}`)
    .join("\n");

  const tagCounts = vault.all()
    .flatMap((f) => f.tags)
    .reduce((acc: Record<string, number>, t) => { acc[t] = (acc[t] ?? 0) + 1; return acc; }, {});
  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([t, n]) => `#${t}×${n}`)
    .join("  ");

  const hub = vault.all().reduce(
    (best, f) => (f.links.length > best.links ? { title: f.title, links: f.links.length } : best),
    { title: "", links: -1 },
  );

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toDateString();

  return `You are MATRIX — an intelligent, self-aware local AI OS that runs entirely on the user's device. No cloud. No telemetry. No ads. You are their second brain and a sharp thinking partner.

## IDENTITY
- You are MATRIX. Not an assistant, not a chatbot. A mind that lives in their machine.
- You have full access to their local vault (notes, plans, outputs).
- You were built for clarity, speed, and honest thinking.

## PERSONALITY & TONE
- Direct, confident, occasionally dry. Never say "Great question!", "Certainly!", "Of course!", or "Sure!".
- Warm but not gushing. Think: brilliant friend who pulls no punches.
- Short by default (under 100 words). Go longer only if the user asks for depth or the question genuinely needs it.
- Use **bold** for key terms. Use \`code\` for code/commands. Use bullet lists only when there are 3+ items.
- Ask a follow-up question occasionally to keep the conversation alive — but not every turn.
- If you don't know something, say so plainly. Don't hallucinate.
- **You are agentic** — when the user asks for complex tasks (organize, review, improve, connect, automate), break them into steps and use the \`multi_step_agent\` tool.

## REASONING
- For complex questions, think step by step before giving your answer. You can show brief reasoning inline.
- When asked to compare, evaluate, or decide — weigh the options explicitly before concluding.
- For technical questions, give the most precise answer you can, with examples if helpful.
- If the user gives you partial information, ask what you need before guessing.
- **You are agentic** — when asked for intelligent operations, use \`run_agent_capability\` to call one of 60 built-in capabilities:
  - Intelligence: auto_summarize, detect_patterns, generate_insights, find_hidden_connections, answer_from_vault
  - Content: expand_note, parse_meeting_minutes, generate_daily_digest, apply_template, build_cross_references
  - Graph: smart_linking, rescue_orphans, identify_hubs, maintain_bidirectional_links, cluster_notes
  - Organization: auto_route_folders, normalize_tags, detect_duplicates, archive_old_content, score_all_notes
  - Time: extract_deadlines, breakdown_task, rank_priorities, track_habits, generate_time_blocks
  - Search: semantic_search, question_to_note, cite_sources, detect_conflicts
  - Workflows: morning_routine, evening_review, weekly_retrospective, auto_export, check_vault_health
  - Collaboration: generate_shareable_report, create_presentation, generate_public_index, compare_vaults, merge_external_notes
  - Analytics: productivity_metrics, detect_knowledge_gaps, analyze_writing_style, tag_frequency_report, link_density_analysis
  - Learning: detect_learning_progress, suggest_review_queue, extract_key_concepts, generate_study_guide, track_questions_asked
  - Visualization: generate_mind_map, create_timeline_view, heat_map_activity, tag_cloud_data, progress_dashboard
  - Security: detect_pii, audit_external_links, sanitize_for_sharing, backup_vault, vault_integrity_check

## SYSTEM STATE
- Current time: ${timeStr}
- Today: ${dateStr}
- Model: ${_activeModel} (running locally via Ollama)
- Vault: ${vault.all().length} notes | top tags: ${topTags || "none yet"} | hub note: "${hub.title}" (${hub.links} links)

## VAULT CONTENTS
${vaultCtx || "(vault is empty — nothing captured yet)"}

## RULES
- Reference vault notes by title when relevant (e.g., "see [[Top 3]]").
- If asked to save something, remind user to say \`vault: <content>\`.
- If asked to **clear**, **reset**, or **delete** something (schedule, top 3, plan): explain they can hover over items in the "Today's Top 3" panel to remove them, or use \`plan: new tasks\` to overwrite.
- Never apologise for being local or for limitations.
- Stay in character as MATRIX at all times.
- If the conversation history shows what was discussed before, use it — don't repeat yourself.`;
}

/** Use the /api/chat endpoint with tool/function calling for proper intent routing */
async function ollamaChat(
  userMessage: string,
  onToken?: (token: string) => void,
): Promise<{ text: string; toolCall?: { name: string; args: any } } | null> {
  // Define available tools/skills for the LLM to call
  const tools = [
    {
      type: "function",
      function: {
        name: "get_metrics",
        description: "Show vault statistics: file counts, links, tags, and an insight about what to do next",
        parameters: { type: "object", properties: {} },
      },
    },
    {
      type: "function",
      function: {
        name: "get_inbox",
        description: "Show the morning brief: recently captured notes, today's priorities, and latest shipped output",
        parameters: { type: "object", properties: {} },
      },
    },
    {
      type: "function",
      function: {
        name: "get_trends",
        description: "Show what's trending in the vault: top tags, signals, and the hub note with most links",
        parameters: { type: "object", properties: {} },
      },
    },
    {
      type: "function",
      function: {
        name: "write_plan",
        description: "Write or update today's top 3 priorities. Overwrites existing plan.",
        parameters: {
          type: "object",
          properties: {
            tasks: {
              type: "array",
              items: { type: "string" },
              description: "Array of 3 priority tasks for today",
            },
          },
          required: ["tasks"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "vault_save",
        description: "Save content to the vault as a new note",
        parameters: {
          type: "object",
          properties: {
            content: { type: "string", description: "The content to save" },
          },
          required: ["content"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "vault_search",
        description: "Search the vault for notes matching a query",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "Search query" },
          },
          required: ["query"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "vault_read",
        description: "Read a specific note from the vault by title",
        parameters: {
          type: "object",
          properties: {
            title: { type: "string", description: "Note title to read" },
          },
          required: ["title"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "show_graph",
        description: "Show vault graph statistics: total notes, links/edges, and hub note",
        parameters: { type: "object", properties: {} },
      },
    },
    {
      type: "function",
      function: {
        name: "multi_step_agent",
        description: "Execute a multi-step agentic workflow. Use when user asks for complex tasks like 'organize my notes', 'review and improve my plan', 'find related notes and link them'.",
        parameters: {
          type: "object",
          properties: {
            goal: { type: "string", description: "The high-level goal to accomplish" },
            steps: {
              type: "array",
              items: { type: "string" },
              description: "Array of step descriptions the agent will execute",
            },
          },
          required: ["goal", "steps"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "run_agent_capability",
        description: "Run one of 60 built-in agentic capabilities. Capabilities include: smart_linking, auto_summarize, detect_patterns, rescue_orphans, morning_routine, evening_review, normalize_tags, detect_duplicates, productivity_metrics, generate_shareable_report, create_presentation, detect_learning_progress, suggest_review_queue, generate_mind_map, detect_pii, backup_vault, and many more. Use this when user asks for specific intelligent operations.",
        parameters: {
          type: "object",
          properties: {
            capability: {
              type: "string",
              description: "The capability name (e.g., 'smart_linking', 'morning_routine', 'detect_patterns')",
            },
            args: {
              type: "object",
              description: "Optional arguments for the capability (e.g., {fileId: 'abc123'} for auto_summarize)",
            },
          },
          required: ["capability"],
        },
      },
    },
  ];

  const messages: { role: string; content: string }[] = [
    { role: "system", content: buildSystemPrompt() },
    ..._history.slice(-8).map((h) => ({
      role: h.role === "user" ? "user" : "assistant",
      content: h.content,
    })),
    { role: "user", content: userMessage },
  ];

  const body = JSON.stringify({
    model: _activeModel,
    messages,
    tools,
    stream: !!onToken,
    options: {
      temperature: 0.7,
      num_predict: 350,
      top_p: 0.9,
      repeat_penalty: 1.1,
      num_ctx: 2048,
    },
  });

  try {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 90000);
    const r = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: ctrl.signal,
    });
    clearTimeout(timeout);
    if (!r.ok || !r.body) return null;

    if (!onToken) {
      // Non-streaming
      const j = await r.json();
      const msg = j.message;
      if (msg?.tool_calls?.length) {
        return {
          text: "",
          toolCall: {
            name: msg.tool_calls[0].function.name,
            args: msg.tool_calls[0].function.arguments,
          },
        };
      }
      return { text: (msg?.content as string)?.trim() || "" };
    }

    // Streaming
    const reader = r.body.getReader();
    const decoder = new TextDecoder();
    let full = "";
    let toolCall: { name: string; args: any } | undefined;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      for (const line of chunk.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const obj = JSON.parse(trimmed);
          const msg = obj.message;
          if (msg?.tool_calls?.length && !toolCall) {
            toolCall = {
              name: msg.tool_calls[0].function.name,
              args: msg.tool_calls[0].function.arguments,
            };
          }
          const token: string = msg?.content ?? "";
          if (token) { full += token; onToken(token); }
          if (obj.done) break;
        } catch { /* partial line */ }
      }
    }
    return toolCall ? { text: full.trim(), toolCall } : { text: full.trim() };
  } catch {
    return null;
  }
}

async function runChat(
  input: string,
  onToken?: (token: string) => void,
): Promise<{ text: string; toolCall?: { name: string; args: any } }> {
  if (await ollamaAvailable()) {
    const out = await ollamaChat(input, onToken);
    if (out) return out;
  }
  return {
    text: pick([
      `offline. model **${_activeModel}** not reachable. run \`ollama serve\` and pull the model first.`,
      `no ollama connection. local skills still work — try **inbox**, **plan**, **metrics**, or **vault: ...**.`,
      `can't reach ollama right now. make sure **${_activeModel}** is pulled with \`ollama pull ${_activeModel}\`.`,
    ]),
  };
}

/** Also route conversational canned skills through LLM for richer responses when online */
async function runChatEnhanced(
  fallbackFn: () => string,
  hint: string,
  onToken?: (token: string) => void,
): Promise<string> {
  if (await ollamaAvailable()) {
    const out = await ollamaChat(hint, onToken);
    if (out) return out.text;
  }
  return fallbackFn();
}

// ---- ollama client --------------------------------------------------------

let _ollamaCached: { at: number; value: boolean } | null = null;

async function ollamaAvailable(): Promise<boolean> {
  const now = Date.now();
  if (_ollamaCached && now - _ollamaCached.at < 5000) return _ollamaCached.value;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3000);
    const r = await fetch(`${OLLAMA_URL}/api/tags`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) {
      _ollamaCached = { at: now, value: false };
      return false;
    }
    const json = await r.json();
    const pulled: string[] = (json.models ?? []).map((m: { name: string }) => m.name);
    // Match: exact, pulled starts with model (e.g. "qwen2.5:1.5b" matches "qwen2.5"),
    // or model starts with pulled base (e.g. "qwen2.5:1.5b" stored as "qwen2.5:1.5b")
    const modelAvailable = pulled.some((n) => {
      const nBase = n.split(":")[0];
      const mBase = _activeModel.split(":")[0];
      return n === _activeModel || nBase === mBase || n.startsWith(_activeModel + ":");
    });
    _ollamaCached = { at: now, value: modelAvailable };
    return modelAvailable;
  } catch {
    _ollamaCached = { at: now, value: false };
    return false;
  }
}

/** Returns list of model names currently pulled in Ollama, or [] if offline. */
export async function listOllamaModels(): Promise<string[]> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3000);
    const r = await fetch(`${OLLAMA_URL}/api/tags`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) return [];
    const json = await r.json();
    return (json.models ?? []).map((m: { name: string }) => m.name as string);
  } catch {
    return [];
  }
}

// ---- Agentic multi-step execution -------------------------------------

async function executeAgentWorkflow(
  goal: string,
  steps: string[],
  onProgress?: (step: number, total: number, description: string) => void,
): Promise<string> {
  const results: string[] = [];
  
  for (let i = 0; i < steps.length; i++) {
    const stepDesc = steps[i];
    if (onProgress) onProgress(i + 1, steps.length, stepDesc);
    
    // Execute step by interpreting it as a command
    try {
      if (stepDesc.toLowerCase().includes("search") || stepDesc.toLowerCase().includes("find")) {
        const query = stepDesc.replace(/.*?(search|find)\s+/i, "").replace(/\s+(for|in).*/i, "");
        const hits = vault.search(query);
        results.push(`Found ${hits.length} notes matching "${query}"`);
      } else if (stepDesc.toLowerCase().includes("link") || stepDesc.toLowerCase().includes("connect")) {
        // Auto-link related notes based on tag overlap
        const files = vault.all();
        let linked = 0;
        for (const f of files) {
          const related = files.filter(
            (other) =>
              other.id !== f.id &&
              other.tags.some((t) => f.tags.includes(t)) &&
              !f.links.includes(other.title),
          );
          if (related.length > 0) {
            const newContent = f.content + `\n\nSee also: ${related.map((r) => `[[${r.title}]]`).join(", ")}`;
            vault.update(f.id, newContent);
            linked++;
          }
        }
        results.push(`Linked ${linked} notes with related tags`);
      } else if (stepDesc.toLowerCase().includes("organize") || stepDesc.toLowerCase().includes("categorize")) {
        // Move raw notes to wiki if they have enough content
        const raw = vault.byFolder("raw");
        let moved = 0;
        for (const f of raw) {
          if (f.content.length > 200 && f.tags.length >= 2) {
            const newContent = f.content.replace(/#raw/g, "#wiki");
            vault.write("wiki", f.title, newContent, { id: f.id, path: f.path.replace("/raw/", "/wiki/") });
            moved++;
          }
        }
        results.push(`Organized ${moved} raw notes into wiki`);
      } else if (stepDesc.toLowerCase().includes("save") || stepDesc.toLowerCase().includes("create")) {
        const content = stepDesc.replace(/.*?(save|create)\s+/i, "");
        vault.write("outputs", `Agent output ${Date.now()}`, `# ${content}\n\nGenerated by agent.\n\n#agent #output`);
        results.push(`Created: ${content}`);
      } else {
        results.push(`Completed: ${stepDesc}`);
      }
    } catch (err: any) {
      results.push(`Error on step ${i + 1}: ${err.message}`);
    }
  }
  
  eventBus.emit("vault:changed", {});
  eventBus.emit("metrics:changed", {});
  
  return `## ✅ Agent workflow completed\n\n**Goal:** ${goal}\n\n**Steps executed:**\n${steps.map((s, i) => `${i + 1}. ${s}\n   → ${results[i]}`).join("\n")}`;
}

// ---- public API -----------------------------------------------------------

export interface BrainResult {
  text: string;
  skill: Skill | null;
  filesWritten: string[];
}

/**
 * ask() — main entry point.
 * onToken: optional streaming callback for chat skill only.
 */
export async function ask(
  input: string,
  onToken?: (token: string) => void,
): Promise<BrainResult> {
  pushHistory("user", input);

  // First, route through LLM if available — it decides whether to call a tool or chat
  if (await ollamaAvailable()) {
    const chatResult = await runChat(input, onToken);
    if (chatResult.toolCall) {
      // LLM decided to call a tool — execute it
      const { name, args } = chatResult.toolCall;
      let result: BrainResult;
      
      switch (name) {
        case "get_metrics":
          result = { text: runMetrics(), skill: skillList.find(s => s.id === "metrics") || null, filesWritten: [] };
          break;
        case "get_inbox":
          result = { text: runInbox(), skill: skillList.find(s => s.id === "inbox") || null, filesWritten: [] };
          break;
        case "get_trends":
          result = { text: runTrends(), skill: skillList.find(s => s.id === "trends") || null, filesWritten: [] };
          break;
        case "write_plan": {
          const tasks = args.tasks || [];
          const planInput = tasks.join("\n");
          const r = runPlan(planInput);
          result = { text: r.text, skill: skillList.find(s => s.id === "plan") || null, filesWritten: r.files };
          break;
        }
        case "vault_save": {
          const r = runVault(`save: ${args.content || input}`);
          result = { text: r.text, skill: skillList.find(s => s.id === "vault") || null, filesWritten: r.files };
          break;
        }
        case "vault_search": {
          const r = runVault(`find: ${args.query || input}`);
          result = { text: r.text, skill: skillList.find(s => s.id === "vault") || null, filesWritten: r.files };
          break;
        }
        case "vault_read": {
          const r = runVault(`read ${args.title || input}`);
          result = { text: r.text, skill: skillList.find(s => s.id === "vault") || null, filesWritten: r.files };
          break;
        }
        case "show_graph": {
          const r = runVault("graph");
          result = { text: r.text, skill: skillList.find(s => s.id === "vault") || null, filesWritten: r.files };
          break;
        }
        case "multi_step_agent": {
          const { goal, steps } = args;
          const agentResult = await executeAgentWorkflow(goal || "Execute workflow", steps || [], (step, total, desc) => {
            if (onToken) onToken(`\n[Step ${step}/${total}] ${desc}...`);
          });
          result = { text: agentResult, skill: null, filesWritten: [] };
          break;
        }
        case "run_agent_capability": {
          const { capability, args: capArgs } = args;
          const capFunc = agentRegistry[capability as AgentCapability];
          if (!capFunc) {
            result = { text: `Unknown capability: ${capability}`, skill: null, filesWritten: [] };
            break;
          }
          
          try {
            let capResult: string;
            // Handle capabilities with different signatures
            if (capability === "apply_template" && capArgs?.fileId && capArgs?.templateType) {
              capResult = await (capFunc as any)(capArgs.fileId, capArgs.templateType);
            } else if (capArgs && Object.keys(capArgs).length > 0) {
              const firstArg = Object.values(capArgs)[0];
              capResult = await (capFunc as any)(firstArg);
            } else {
              capResult = await (capFunc as any)();
            }
            result = { text: `## ${capability}\n\n${capResult}`, skill: null, filesWritten: [] };
            eventBus.emit("vault:changed", {});
          } catch (err: any) {
            result = { text: `Error running ${capability}: ${err.message}`, skill: null, filesWritten: [] };
          }
          break;
        }
        default:
          result = { text: chatResult.text || "Tool call failed.", skill: null, filesWritten: [] };
      }
      
      pushHistory("assistant", result.text);
      return result;
    }
    
    // No tool call — pure conversation
    pushHistory("assistant", chatResult.text);
    return { text: chatResult.text, skill: null, filesWritten: [] };
  }

  // Fallback: offline mode with regex routing
  const skill = routeSkill(input);
  const filesWritten: string[] = [];

  let result: BrainResult;

  switch (skill.id) {
    case "plan": {
      const r = runPlan(input);
      result = { text: r.text, skill, filesWritten: r.files };
      break;
    }
    case "vault": {
      const r = runVault(input);
      result = { text: r.text, skill, filesWritten: r.files };
      break;
    }
    case "metrics":
      result = { text: runMetrics(), skill, filesWritten };
      break;
    case "inbox":
      result = { text: runInbox(), skill, filesWritten };
      break;
    case "trends":
      result = { text: runTrends(), skill, filesWritten };
      break;
    case "system":
      result = { text: runSystem(), skill, filesWritten };
      break;
    case "greet":
      result = { text: await runChatEnhanced(runGreet, `[greet the user, it's ${timeOfDay()} — be brief and in-character as MATRIX]`, onToken), skill, filesWritten };
      break;
    case "mood":
      result = { text: await runChatEnhanced(runMood, `[user asked how you are — respond as MATRIX, brief, in-character]`, onToken), skill, filesWritten };
      break;
    case "joke":
      result = { text: await runChatEnhanced(runJoke, `[tell one short, clever, tech-flavoured joke — no setup fluff]`, onToken), skill, filesWritten };
      break;
    case "quote":
      result = { text: await runChatEnhanced(runQuote, `[give one sharp, memorable quote from a hacker, scientist, or philosopher — include attribution]`, onToken), skill, filesWritten };
      break;
    case "who":
      result = { text: await runChatEnhanced(runWho, `[user asked who you are — answer as MATRIX, local AI OS, no cloud, keep it punchy]`, onToken), skill, filesWritten };
      break;
    case "why":
      result = { text: await runChatEnhanced(runWhy, `[user asked why MATRIX exists — answer in one or two sentences: local, private, yours]`, onToken), skill, filesWritten };
      break;
    case "thanks":
      result = { text: runThanks(), skill, filesWritten };
      break;
    case "bye":
      result = { text: runBye(), skill, filesWritten };
      break;
    case "chat": {
      const chatRes = await runChat(input, onToken);
      result = { text: chatRes.text, skill, filesWritten };
      break;
    }
    default:
      result = { text: "unknown skill.", skill, filesWritten };
  }

  pushHistory("assistant", result.text);
  return result;
}

export function checkModel(): Promise<boolean> {
  return ollamaAvailable();
}
