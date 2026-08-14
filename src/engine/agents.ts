/**
 * Agentic Capabilities Plugin System
 * 50 autonomous operations that extend MATRIX's intelligence
 */

import { vault } from "./vault";
import type { VaultFile } from "./types";

// ============================================================================
// HELPER UTILITIES
// ============================================================================

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function similarity(a: string, b: string): number {
  const setA = new Set(a.toLowerCase().split(/\s+/));
  const setB = new Set(b.toLowerCase().split(/\s+/));
  const intersection = new Set([...setA].filter((x) => setB.has(x)));
  return intersection.size / Math.max(setA.size, setB.size);
}

function extractDates(text: string): string[] {
  const patterns = [
    /\d{4}-\d{2}-\d{2}/g,
    /\d{1,2}\/\d{1,2}\/\d{2,4}/g,
    /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{1,2}/gi,
  ];
  const dates: string[] = [];
  patterns.forEach((p) => {
    const matches = text.match(p);
    if (matches) dates.push(...matches);
  });
  return dates;
}

function scoreNoteQuality(file: VaultFile): number {
  let score = 0;
  if (file.content.length > 200) score += 2;
  if (file.content.length > 500) score += 2;
  if (file.tags.length >= 2) score += 2;
  if (file.links.length >= 1) score += 2;
  if (file.content.includes("##")) score += 1;
  if (file.content.match(/```/g)?.length) score += 1;
  return Math.min(10, score);
}

// ============================================================================
// INTELLIGENCE & ANALYSIS (1-5)
// ============================================================================

export async function autoSummarize(fileId: string): Promise<string> {
  const file = vault.get(fileId);
  if (!file || file.content.length < 300) return "Note too short to summarize.";
  
  const lines = file.content.split("\n").filter((l) => l.trim().length > 10);
  const summary = lines.slice(0, 3).join(" ").slice(0, 200);
  
  const newContent = `${file.content}\n\n---\n**Summary:** ${summary}...\n`;
  vault.update(fileId, newContent);
  return `Added summary to [[${file.title}]]`;
}

export async function detectPatterns(): Promise<string> {
  const tagFreq = new Map<string, number>();
  vault.all().forEach((f) => f.tags.forEach((t) => tagFreq.set(t, (tagFreq.get(t) || 0) + 1)));
  
  const recurring = [...tagFreq.entries()]
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  
  return `Detected patterns:\n${recurring.map(([tag, count]) => `- #${tag} appears ${count} times`).join("\n")}`;
}

export async function generateInsights(): Promise<string> {
  const files = vault.all();
  const totalLinks = files.reduce((sum, f) => sum + f.links.length, 0);
  const avgLinks = totalLinks / files.length;
  const recent = files.filter((f) => Date.now() - f.updated < 86400000);
  
  const insights = [
    `You have ${files.length} notes with ${totalLinks} connections.`,
    avgLinks < 1 ? "Most notes are isolated. Try linking related concepts." : "Good interconnection.",
    recent.length > 0 ? `${recent.length} notes updated today — momentum is strong.` : "No recent activity.",
  ];
  
  return insights.join("\n");
}

export async function findHiddenConnections(): Promise<string> {
  const files = vault.all();
  const connections: string[] = [];
  
  for (let i = 0; i < files.length; i++) {
    for (let j = i + 1; j < files.length; j++) {
      const sim = similarity(files[i].content, files[j].content);
      if (sim > 0.3 && !files[i].links.includes(files[j].title)) {
        connections.push(`[[${files[i].title}]] ↔ [[${files[j].title}]] (${Math.round(sim * 100)}% similar)`);
      }
    }
  }
  
  return connections.length
    ? `Hidden connections:\n${connections.slice(0, 5).join("\n")}`
    : "No hidden connections found.";
}

export async function answerFromVault(question: string): Promise<string> {
  const hits = vault.search(question);
  if (!hits.length) return "No relevant notes found.";
  
  const answer = hits
    .slice(0, 3)
    .map((f) => `From [[${f.title}]]:\n${f.content.slice(0, 150)}...`)
    .join("\n\n");
  
  return answer;
}

// ============================================================================
// CONTENT GENERATION (6-10)
// ============================================================================

export async function expandNote(fileId: string): Promise<string> {
  const file = vault.get(fileId);
  if (!file) return "Note not found.";
  
  const expansion = `\n\n## Context\n\nThis note relates to: ${file.tags.map((t) => `#${t}`).join(" ")}\n\n## Next Steps\n- Review and expand\n- Add links to related notes\n`;
  vault.update(fileId, file.content + expansion);
  return `Expanded [[${file.title}]]`;
}

export async function parseMeetingMinutes(rawText: string): Promise<string> {
  const lines = rawText.split("\n").filter((l) => l.trim());
  const actionItems = lines.filter((l) => /action|todo|task|assign/i.test(l));
  const decisions = lines.filter((l) => /decide|agreed|resolved/i.test(l));
  
  const structured = `# Meeting Minutes — ${today()}\n\n## Decisions\n${decisions.map((d) => `- ${d}`).join("\n") || "None recorded"}\n\n## Action Items\n${actionItems.map((a) => `- [ ] ${a}`).join("\n") || "None"}\n\n#meeting #minutes`;
  
  const file = vault.write("wiki", `Meeting ${today()}`, structured);
  return `Created structured minutes: [[${file.title}]]`;
}

export async function generateDailyDigest(): Promise<string> {
  const todayFiles = vault.all().filter((f) => new Date(f.created).toISOString().slice(0, 10) === today());
  const digest = `# Daily Digest — ${today()}\n\n## Created Today\n${todayFiles.map((f) => `- [[${f.title}]]`).join("\n") || "Nothing yet"}\n\n## Summary\nCaptured ${todayFiles.length} notes today.\n\n#digest #daily`;
  
  const file = vault.write("outputs", `Digest ${today()}`, digest);
  return `Generated daily digest: [[${file.title}]]`;
}

export async function applyTemplate(fileId: string, templateType: "meeting" | "project" | "note"): Promise<string> {
  const file = vault.get(fileId);
  if (!file) return "File not found.";
  
  const templates = {
    meeting: `# ${file.title}\n\n## Attendees\n- \n\n## Agenda\n1. \n\n## Notes\n\n## Action Items\n- [ ] \n`,
    project: `# ${file.title}\n\n## Goals\n- \n\n## Status\nIn Progress\n\n## Next Steps\n- \n`,
    note: `# ${file.title}\n\n## Overview\n\n## Details\n\n## Related\n`,
  };
  
  vault.update(fileId, templates[templateType] + `\n\n---\nOriginal:\n${file.content}`);
  return `Applied ${templateType} template to [[${file.title}]]`;
}

export async function buildCrossReferences(): Promise<string> {
  const files = vault.all();
  let updated = 0;
  
  for (const f of files) {
    const related = files.filter(
      (other) =>
        other.id !== f.id &&
        other.tags.some((t) => f.tags.includes(t)) &&
        !f.content.includes(`[[${other.title}]]`),
    );
    
    if (related.length > 0) {
      const refs = `\n\n## See Also\n${related.slice(0, 3).map((r) => `- [[${r.title}]]`).join("\n")}`;
      vault.update(f.id, f.content + refs);
      updated++;
    }
  }
  
  return `Added cross-references to ${updated} notes.`;
}

// ============================================================================
// KNOWLEDGE GRAPH OPERATIONS (11-15)
// ============================================================================

export async function smartLinking(): Promise<string> {
  const files = vault.all();
  let linked = 0;
  
  for (const f of files) {
    const candidates = files.filter((other) => {
      if (other.id === f.id) return false;
      const contentSim = similarity(f.content, other.content);
      const tagOverlap = other.tags.filter((t) => f.tags.includes(t)).length;
      return contentSim > 0.25 || tagOverlap >= 2;
    });
    
    for (const c of candidates.slice(0, 3)) {
      if (!f.content.includes(`[[${c.title}]]`)) {
        vault.update(f.id, f.content + `\n\nRelated: [[${c.title}]]`);
        linked++;
      }
    }
  }
  
  return `Smart-linked ${linked} note pairs based on similarity.`;
}

export async function rescueOrphans(): Promise<string> {
  const files = vault.all();
  const orphans = files.filter((f) => f.links.length === 0);
  let rescued = 0;
  
  for (const orphan of orphans) {
    const candidates = files.filter(
      (other) => other.id !== orphan.id && other.tags.some((t) => orphan.tags.includes(t)),
    );
    if (candidates.length > 0) {
      vault.update(orphan.id, orphan.content + `\n\nSee: [[${candidates[0].title}]]`);
      rescued++;
    }
  }
  
  return `Rescued ${rescued} orphan notes by adding links.`;
}

export async function identifyHubs(): Promise<string> {
  const files = vault.all();
  const hubs = files.filter((f) => f.links.length >= 5).sort((a, b) => b.links.length - a.links.length);
  
  return hubs.length
    ? `Hub notes:\n${hubs.slice(0, 5).map((h) => `- [[${h.title}]] (${h.links.length} links)`).join("\n")}`
    : "No hub notes detected yet.";
}

export async function maintainBidirectionalLinks(): Promise<string> {
  const files = vault.all();
  let added = 0;
  
  for (const f of files) {
    for (const linkTitle of f.links) {
      const target = vault.getByTitle(linkTitle);
      if (target && !target.content.includes(`[[${f.title}]]`)) {
        vault.update(target.id, target.content + `\n\n← [[${f.title}]]`);
        added++;
      }
    }
  }
  
  return `Maintained ${added} bidirectional links.`;
}

export async function clusterNotes(): Promise<string> {
  const files = vault.all();
  const clusters = new Map<string, VaultFile[]>();
  
  files.forEach((f) => {
    const primaryTag = f.tags[0] || "untagged";
    if (!clusters.has(primaryTag)) clusters.set(primaryTag, []);
    clusters.get(primaryTag)!.push(f);
  });
  
  const report = [...clusters.entries()]
    .map(([tag, notes]) => `- ${tag}: ${notes.length} notes`)
    .join("\n");
  
  return `Clusters detected:\n${report}`;
}

// ============================================================================
// ORGANIZATION & CLEANUP (16-20)
// ============================================================================

export async function autoRouteToFolders(): Promise<string> {
  const raw = vault.byFolder("raw");
  let moved = 0;
  
  for (const f of raw) {
    const quality = scoreNoteQuality(f);
    if (quality >= 6) {
      const newContent = f.content.replace(/#raw/g, "#wiki");
      vault.write("wiki", f.title, newContent, { id: f.id, path: f.path.replace("raw/", "wiki/") });
      moved++;
    }
  }
  
  return `Auto-routed ${moved} notes from raw to wiki based on quality score.`;
}

export async function normalizeTags(): Promise<string> {
  const files = vault.all();
  let fixed = 0;
  
  for (const f of files) {
    let content = f.content;
    const changed = content
      .replace(/#TODO/g, "#todo")
      .replace(/#To-Do/g, "#todo")
      .replace(/#important/gi, "#important");
    
    if (changed !== content) {
      vault.update(f.id, changed);
      fixed++;
    }
  }
  
  return `Normalized tags in ${fixed} notes.`;
}

export async function detectDuplicates(): Promise<string> {
  const files = vault.all();
  const dupes: string[] = [];
  
  for (let i = 0; i < files.length; i++) {
    for (let j = i + 1; j < files.length; j++) {
      if (similarity(files[i].content, files[j].content) > 0.8) {
        dupes.push(`[[${files[i].title}]] ≈ [[${files[j].title}]]`);
      }
    }
  }
  
  return dupes.length
    ? `Potential duplicates:\n${dupes.slice(0, 5).join("\n")}\n\nConsider merging.`
    : "No duplicates detected.";
}

export async function archiveOldContent(): Promise<string> {
  const files = vault.all();
  const cutoff = Date.now() - 90 * 86400000; // 90 days
  const old = files.filter((f) => f.updated < cutoff);
  
  old.forEach((f) => {
    vault.update(f.id, f.content + "\n\n#archived");
  });
  
  return `Archived ${old.length} notes older than 90 days.`;
}

export async function scoreAllNotes(): Promise<string> {
  const files = vault.all();
  const scores = files.map((f) => ({ title: f.title, score: scoreNoteQuality(f) }));
  const low = scores.filter((s) => s.score < 5);
  
  return low.length
    ? `Low-quality notes (score < 5):\n${low.slice(0, 5).map((s) => `- [[${s.title}]] (${s.score}/10)`).join("\n")}`
    : "All notes meet quality threshold.";
}

// ============================================================================
// TIME & TASK MANAGEMENT (21-25)
// ============================================================================

export async function extractDeadlines(): Promise<string> {
  const files = vault.all();
  const deadlines: string[] = [];
  
  files.forEach((f) => {
    const dates = extractDates(f.content);
    dates.forEach((d) => deadlines.push(`${d} — [[${f.title}]]`));
  });
  
  return deadlines.length
    ? `Deadlines found:\n${deadlines.slice(0, 10).join("\n")}`
    : "No deadlines detected.";
}

export async function breakdownTask(task: string): Promise<string> {
  const subtasks = [
    `Research and gather information for: ${task}`,
    `Draft initial approach for: ${task}`,
    `Execute and implement: ${task}`,
    `Review and refine: ${task}`,
  ];
  
  return `**Task Breakdown:** ${task}\n\n${subtasks.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;
}

export async function rankPriorities(): Promise<string> {
  const plan = vault.getByTitle("Top 3");
  if (!plan) return "No plan found to rank.";
  
  const tasks = plan.content
    .split("\n")
    .filter((l) => /^\d+\./.test(l.trim()))
    .map((l) => l.replace(/^\d+\.\s*/, ""));
  
  const ranked = tasks.map((t, i) => {
    const urgency = t.toLowerCase().includes("urgent") || t.toLowerCase().includes("asap") ? 10 : 5;
    return { task: t, score: urgency - i };
  });
  
  ranked.sort((a, b) => b.score - a.score);
  
  return `Ranked priorities:\n${ranked.map((r, i) => `${i + 1}. ${r.task}`).join("\n")}`;
}

export async function trackHabits(): Promise<string> {
  const files = vault.all();
  const tagFreq = new Map<string, number[]>();
  
  files.forEach((f) => {
    f.tags.forEach((t) => {
      if (!tagFreq.has(t)) tagFreq.set(t, []);
      tagFreq.get(t)!.push(f.created);
    });
  });
  
  const habits = [...tagFreq.entries()]
    .filter(([, dates]) => dates.length >= 3)
    .map(([tag]) => `#${tag}`);
  
  return habits.length ? `Recurring habits: ${habits.join(", ")}` : "No habits detected yet.";
}

export async function generateTimeBlocks(): Promise<string> {
  const plan = vault.getByTitle("Top 3");
  if (!plan) return "No plan to schedule.";
  
  const tasks = plan.content
    .split("\n")
    .filter((l) => /^\d+\./.test(l.trim()))
    .map((l) => l.replace(/^\d+\.\s*/, ""));
  
  const blocks = tasks.map((t, i) => {
    const startHour = 9 + i * 2;
    return `${startHour}:00-${startHour + 2}:00 — ${t}`;
  });
  
  return `Time blocks:\n${blocks.join("\n")}`;
}

// ============================================================================
// SEARCH & RETRIEVAL (26-30)
// ============================================================================

export async function semanticSearch(query: string): Promise<string> {
  const files = vault.all();
  const results = files
    .map((f) => ({ file: f, score: similarity(query, f.content) }))
    .filter((r) => r.score > 0.2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  
  return results.length
    ? results.map((r) => `- [[${r.file.title}]] (${Math.round(r.score * 100)}%)`).join("\n")
    : "No semantic matches.";
}

export async function questionToNote(question: string): Promise<string> {
  return answerFromVault(question);
}

export async function citeSources(answer: string): Promise<string> {
  const files = vault.all();
  const cited = files.filter((f) => answer.includes(f.title));
  return cited.length ? `\n\nSources: ${cited.map((f) => `[[${f.title}]]`).join(", ")}` : "";
}

export async function trackVersions(_fileId: string): Promise<string> {
  return "Version history not yet implemented (requires persistent storage).";
}

export async function detectConflicts(): Promise<string> {
  const files = vault.all();
  const conflicts: string[] = [];
  
  for (let i = 0; i < files.length; i++) {
    for (let j = i + 1; j < files.length; j++) {
      const contentA = files[i].content.toLowerCase();
      const contentB = files[j].content.toLowerCase();
      if (
        (contentA.includes("true") && contentB.includes("false")) ||
        (contentA.includes("yes") && contentB.includes("no"))
      ) {
        conflicts.push(`[[${files[i].title}]] vs [[${files[j].title}]]`);
      }
    }
  }
  
  return conflicts.length ? `Potential conflicts:\n${conflicts.slice(0, 3).join("\n")}` : "No conflicts detected.";
}

// ============================================================================
// AUTONOMOUS WORKFLOWS (31-35)
// ============================================================================

export async function morningRoutine(): Promise<string> {
  const steps: string[] = [];
  
  steps.push(await generateInsights());
  steps.push(await extractDeadlines());
  steps.push(await rankPriorities());
  
  const routine = `# Morning Routine — ${today()}\n\n${steps.join("\n\n")}`;
  vault.write("outputs", `Morning ${today()}`, routine + "\n\n#routine #morning");
  
  return "Morning routine complete. Check outputs folder.";
}

export async function eveningReview(): Promise<string> {
  const todayFiles = vault.all().filter((f) => new Date(f.created).toISOString().slice(0, 10) === today());
  const review = `# Evening Review — ${today()}\n\n## Accomplished\n- Created ${todayFiles.length} notes\n- Files: ${todayFiles.map((f) => `[[${f.title}]]`).join(", ")}\n\n## Tomorrow\nReview [[Top 3]] and adjust.\n\n#review #evening`;
  
  vault.write("outputs", `Review ${today()}`, review);
  return "Evening review saved.";
}

export async function weeklyRetrospective(): Promise<string> {
  const weekAgo = Date.now() - 7 * 86400000;
  const weekFiles = vault.all().filter((f) => f.created >= weekAgo);
  
  const retro = `# Weekly Retrospective\n\n## This Week\n- Created ${weekFiles.length} notes\n- Top tags: ${[...new Set(weekFiles.flatMap((f) => f.tags))].slice(0, 5).join(", ")}\n\n## Insights\nMomentum is building.\n\n#retrospective #weekly`;
  
  vault.write("outputs", `Retrospective ${today()}`, retro);
  return "Weekly retrospective generated.";
}

export async function autoExport(): Promise<string> {
  vault.downloadMarkdown();
  return "Vault exported to markdown file.";
}

export async function checkVaultHealth(): Promise<string> {
  const files = vault.all();
  const orphans = files.filter((f) => f.links.length === 0).length;
  const lowQuality = files.filter((f) => scoreNoteQuality(f) < 5).length;
  
  const alerts = [];
  if (orphans > 5) alerts.push(`⚠ ${orphans} orphan notes detected`);
  if (lowQuality > 5) alerts.push(`⚠ ${lowQuality} low-quality notes`);
  
  return alerts.length ? alerts.join("\n") : "✓ Vault health is good.";
}

// ============================================================================
// ANALYTICS & REPORTING (41-45)
// ============================================================================

export async function productivityMetrics(): Promise<string> {
  const files = vault.all();
  const today = new Date().toISOString().slice(0, 10);
  const todayCount = files.filter((f) => new Date(f.created).toISOString().slice(0, 10) === today).length;
  
  return `Productivity:\n- Total notes: ${files.length}\n- Created today: ${todayCount}\n- Avg quality: ${(files.reduce((sum, f) => sum + scoreNoteQuality(f), 0) / files.length).toFixed(1)}/10`;
}

export async function detectKnowledgeGaps(): Promise<string> {
  const tagFreq = new Map<string, number>();
  vault.all().forEach((f) => f.tags.forEach((t) => tagFreq.set(t, (tagFreq.get(t) || 0) + 1)));
  
  const sparse = [...tagFreq.entries()].filter(([, count]) => count === 1);
  return sparse.length
    ? `Knowledge gaps (tags with 1 note):\n${sparse.slice(0, 5).map(([tag]) => `#${tag}`).join(", ")}`
    : "No gaps detected.";
}

export async function analyzeWritingStyle(): Promise<string> {
  const files = vault.all();
  const avgLength = files.reduce((sum, f) => sum + f.content.length, 0) / files.length;
  const avgSentenceLength = avgLength / 10; // rough estimate
  
  return `Writing style:\n- Avg note length: ${Math.round(avgLength)} chars\n- Estimated clarity: ${avgSentenceLength < 150 ? "Good" : "Verbose"}`;
}

export async function tagFrequencyReport(): Promise<string> {
  const tagFreq = new Map<string, number>();
  vault.all().forEach((f) => f.tags.forEach((t) => tagFreq.set(t, (tagFreq.get(t) || 0) + 1)));
  
  const sorted = [...tagFreq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  return `Tag frequency:\n${sorted.map(([tag, count]) => `#${tag}: ${count}`).join("\n")}`;
}

export async function linkDensityAnalysis(): Promise<string> {
  const files = vault.all();
  const avgLinks = files.reduce((sum, f) => sum + f.links.length, 0) / files.length;
  
  return `Link density:\n- Avg links per note: ${avgLinks.toFixed(1)}\n- Recommendation: ${avgLinks < 1 ? "Increase linking" : "Good interconnection"}`;
}

// ============================================================================
// COLLABORATION & SHARING (36-40)
// ============================================================================

export async function generateShareableReport(fileId: string): Promise<string> {
  const file = vault.get(fileId);
  if (!file) return "Note not found.";

  const tagBadges = file.tags.map((t) => `<span style="background:#1a1a2e;color:#00ff88;padding:2px 8px;border-radius:4px;font-size:12px">#${t}</span>`).join(" ");
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${file.title}</title>
<style>
  body{font-family:system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;background:#0d0d1a;color:#e0e0e0;line-height:1.7}
  h1{color:#00ff88;border-bottom:1px solid #333;padding-bottom:12px}
  .meta{color:#666;font-size:13px;margin-bottom:24px}
  pre{background:#1a1a2e;padding:16px;border-radius:6px;overflow-x:auto}
  a{color:#00aaff}
</style>
</head>
<body>
<h1>${file.title}</h1>
<div class="meta">${new Date(file.created).toLocaleDateString()} &nbsp;|&nbsp; ${tagBadges}</div>
<div>${file.content.replace(/\n/g, "<br>")}</div>
</body>
</html>`;

  const reportNote = vault.write("outputs", `Report — ${file.title}`, `# Report — ${file.title}\n\n\`\`\`html\n${html}\n\`\`\`\n\n#report #export`);
  return `Generated shareable HTML report: [[${reportNote.title}]]`;
}

export async function createPresentation(fileId: string): Promise<string> {
  const file = vault.get(fileId);
  if (!file) return "Note not found.";

  const lines = file.content.split("\n");
  const slides: string[] = [];
  let currentSlide: string[] = [];

  for (const line of lines) {
    if (line.startsWith("## ") && currentSlide.length > 0) {
      slides.push(currentSlide.join("\n"));
      currentSlide = [line];
    } else if (line.startsWith("# ")) {
      if (currentSlide.length > 0) slides.push(currentSlide.join("\n"));
      currentSlide = [`## Slide: ${line.replace(/^#+\s*/, "")}`];
    } else {
      currentSlide.push(line);
    }
  }
  if (currentSlide.length > 0) slides.push(currentSlide.join("\n"));

  if (slides.length === 0) {
    slides.push(`## ${file.title}\n\n${file.content.slice(0, 200)}`);
  }

  const deck = `# Presentation — ${file.title}\n\n> Generated from [[${file.title}]] — ${slides.length} slides\n\n---\n\n${slides.join("\n\n---\n\n")}\n\n#presentation #slides`;
  const deckFile = vault.write("outputs", `Slides — ${file.title}`, deck);
  return `Created ${slides.length}-slide deck: [[${deckFile.title}]]`;
}

export async function generatePublicIndex(): Promise<string> {
  const wikiFiles = vault.byFolder("wiki");
  const rawFiles = vault.byFolder("raw");
  const outputFiles = vault.byFolder("outputs");

  const wikiSection = wikiFiles.map((f) => `- [[${f.title}]] — ${f.tags.map((t) => `#${t}`).join(" ")}`).join("\n") || "- None";
  const rawSection = rawFiles.slice(0, 10).map((f) => `- [[${f.title}]]`).join("\n") || "- None";
  const outputSection = outputFiles.slice(0, 10).map((f) => `- [[${f.title}]]`).join("\n") || "- None";

  const indexContent = `# Vault Index — ${today()}\n\n> Auto-generated. ${vault.all().length} total notes.\n\n## 📚 Wiki\n${wikiSection}\n\n## 📝 Raw Captures\n${rawSection}\n\n## 📤 Outputs\n${outputSection}\n\n#index #navigation`;

  const indexFile = vault.write("wiki", "Vault Index", indexContent, { path: "wiki/Vault Index.md" });
  return `Generated public index: [[${indexFile.title}]] (${vault.all().length} notes catalogued)`;
}

export async function compareVaults(sinceDays = 7): Promise<string> {
  const now = Date.now();
  const cutoff = now - sinceDays * 86400000;

  const recent = vault.all().filter((f) => f.created >= cutoff);
  const older = vault.all().filter((f) => f.created < cutoff);

  const recentTags = new Set(recent.flatMap((f) => f.tags));
  const olderTags = new Set(older.flatMap((f) => f.tags));
  const newTopics = [...recentTags].filter((t) => !olderTags.has(t));

  return [
    `Vault comparison (last ${sinceDays} days vs before):`,
    `- Notes added: ${recent.length}`,
    `- Notes before: ${older.length}`,
    `- New topics: ${newTopics.length > 0 ? newTopics.map((t) => `#${t}`).join(", ") : "none"}`,
    `- Momentum: ${recent.length > older.length / sinceDays ? "📈 accelerating" : "📉 slowing"}`,
  ].join("\n");
}

export async function mergeExternalNotes(markdown: string): Promise<string> {
  if (!markdown.trim()) return "No content provided to import.";

  // Split on --- or # headers into sections
  const sections = markdown.split(/\n(?=#\s)|(?:\n---\n)/).filter((s) => s.trim().length > 20);
  let imported = 0;

  for (const section of sections.slice(0, 20)) {
    const titleMatch = section.match(/^#\s+(.+)/m);
    const title = titleMatch ? titleMatch[1].trim() : `Import ${today()} ${imported + 1}`;
    const existing = vault.getByTitle(title);

    if (!existing) {
      vault.write("raw", title, `${section.trim()}\n\n#imported #external`);
      imported++;
    }
  }

  return `Imported ${imported} note(s) from external markdown. Check raw folder.`;
}

// ============================================================================
// LEARNING & MEMORY (46-50)
// ============================================================================

export async function detectLearningProgress(): Promise<string> {
  const files = vault.all();
  const tagDepth = new Map<string, { count: number; avgLength: number }>();

  files.forEach((f) => {
    f.tags.forEach((t) => {
      const existing = tagDepth.get(t) ?? { count: 0, avgLength: 0 };
      const newCount = existing.count + 1;
      const newAvg = (existing.avgLength * existing.count + f.content.length) / newCount;
      tagDepth.set(t, { count: newCount, avgLength: newAvg });
    });
  });

  const topics = [...tagDepth.entries()]
    .sort((a, b) => b[1].count * b[1].avgLength - a[1].count * a[1].avgLength)
    .slice(0, 5);

  const report = topics.map(([tag, { count, avgLength }]) => {
    const depth = avgLength > 500 ? "deep" : avgLength > 200 ? "building" : "shallow";
    return `- #${tag}: ${count} notes, avg ${Math.round(avgLength)} chars → ${depth}`;
  });

  return `Learning progress:\n${report.join("\n") || "Not enough data yet."}`;
}

export async function suggestReviewQueue(): Promise<string> {
  const files = vault.all();
  const now = Date.now();
  const sevenDays = 7 * 86400000;
  const thirtyDays = 30 * 86400000;

  // Spaced repetition tiers
  const overdue = files.filter((f) => now - f.updated > thirtyDays);
  const dueForReview = files.filter((f) => now - f.updated > sevenDays && now - f.updated <= thirtyDays);

  const queue: string[] = [];
  overdue.slice(0, 3).forEach((f) => queue.push(`🔴 [[${f.title}]] (${Math.round((now - f.updated) / 86400000)}d ago)`));
  dueForReview.slice(0, 5).forEach((f) => queue.push(`🟡 [[${f.title}]] (${Math.round((now - f.updated) / 86400000)}d ago)`));

  return queue.length
    ? `Review queue (${queue.length} notes):\n${queue.join("\n")}`
    : "All notes are fresh — nothing in the review queue.";
}

export async function extractKeyConcepts(): Promise<string> {
  const files = vault.all();
  const conceptFreq = new Map<string, number>();

  files.forEach((f) => {
    // Extract capitalized noun phrases (2+ words or single capitalized word not at sentence start)
    const matches = f.content.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b/g) ?? [];
    matches.forEach((concept) => {
      if (concept.length > 3) {
        conceptFreq.set(concept, (conceptFreq.get(concept) ?? 0) + 1);
      }
    });
  });

  const topConcepts = [...conceptFreq.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);

  if (topConcepts.length === 0) return "No recurring concepts detected. Vault may need more content.";

  const glossaryContent = [
    `# Key Concepts — ${today()}`,
    ``,
    `> Auto-extracted from ${files.length} vault notes.`,
    ``,
    ...topConcepts.map(([concept, count]) => `## ${concept}\n\n> Mentioned ${count} times across vault.\n\n_Definition: (add your own)_\n`),
    ``,
    `#glossary #concepts`,
  ].join("\n");

  const glossaryFile = vault.write("wiki", "Key Concepts", glossaryContent, { path: "wiki/Key Concepts.md" });
  return `Extracted ${topConcepts.length} key concepts: [[${glossaryFile.title}]]`;
}

export async function generateStudyGuide(tag: string): Promise<string> {
  const targetTag = tag.replace(/^#/, "").toLowerCase();
  const relevant = vault.all().filter((f) => f.tags.map((t) => t.toLowerCase()).includes(targetTag));

  if (relevant.length === 0) return `No notes found with tag #${targetTag}.`;

  const sections = relevant.map((f) => {
    const preview = f.content.split("\n").slice(0, 6).join("\n");
    return `## ${f.title}\n\n${preview}\n\n→ Full note: [[${f.title}]]`;
  });

  const guideContent = [
    `# Study Guide — #${targetTag}`,
    ``,
    `> ${relevant.length} notes compiled on ${today()}.`,
    ``,
    `## Overview`,
    ``,
    `This guide covers all captured knowledge on **#${targetTag}**. Work through each section sequentially.`,
    ``,
    ...sections,
    ``,
    `## Review Checklist`,
    ``,
    ...relevant.map((f) => `- [ ] Review [[${f.title}]]`),
    ``,
    `#study #guide #${targetTag}`,
  ].join("\n");

  const guideFile = vault.write("outputs", `Study Guide — ${targetTag}`, guideContent);
  return `Created study guide for #${targetTag}: [[${guideFile.title}]] (${relevant.length} notes)`;
}

export async function trackQuestionsAsked(): Promise<string> {
  const files = vault.all();
  const questions: Array<{ question: string; from: string }> = [];

  files.forEach((f) => {
    const lines = f.content.split("\n");
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (trimmed.endsWith("?") && trimmed.length > 10 && trimmed.length < 200) {
        questions.push({ question: trimmed, from: f.title });
      }
    });
  });

  if (questions.length === 0) return "No questions found in vault. Try ending lines with `?` to track them.";

  const logContent = [
    `# Questions Log — ${today()}`,
    ``,
    `> ${questions.length} questions extracted from vault.`,
    ``,
    ...questions.slice(0, 30).map((q) => `- **${q.question}**\n  _(from [[${q.from}]])_`),
    ``,
    `#questions #log #learning`,
  ].join("\n");

  const logFile = vault.write("outputs", "Questions Log", logContent);
  return `Tracked ${questions.length} questions: [[${logFile.title}]]`;
}

// ============================================================================
// VISUALIZATION (51-55)
// ============================================================================

export async function generateMindMap(fileId: string): Promise<string> {
  const file = vault.get(fileId);
  if (!file) return "Note not found.";

  const lines = file.content.split("\n");
  const nodes: string[] = [`  root((${file.title}))`];

  let h2Node = "";
  for (const line of lines) {
    if (line.startsWith("## ")) {
      h2Node = line.replace(/^##\s+/, "").replace(/[^a-zA-Z0-9 ]/g, "").trim();
      if (h2Node) nodes.push(`  root --> ${h2Node.replace(/ /g, "_")}[${h2Node}]`);
    } else if (line.startsWith("### ") && h2Node) {
      const h3Node = line.replace(/^###\s+/, "").replace(/[^a-zA-Z0-9 ]/g, "").trim();
      if (h3Node) nodes.push(`  ${h2Node.replace(/ /g, "_")} --> ${h3Node.replace(/ /g, "_")}(${h3Node})`);
    } else if (line.startsWith("- ") && h2Node) {
      const bullet = line.replace(/^-\s+/, "").slice(0, 30).replace(/[^a-zA-Z0-9 ]/g, "").trim();
      if (bullet.length > 2) nodes.push(`  ${h2Node.replace(/ /g, "_")} --> ${bullet.replace(/ /g, "_")}>>${bullet}]`);
    }
  }

  const mermaid = `# Mind Map — ${file.title}\n\n\`\`\`mermaid\nmindmap\n${nodes.join("\n")}\n\`\`\`\n\n#mindmap #visualization`;
  const mapFile = vault.write("outputs", `Mind Map — ${file.title}`, mermaid);
  return `Generated mind map: [[${mapFile.title}]]`;
}

export async function createTimelineView(): Promise<string> {
  const files = vault.all().sort((a, b) => a.created - b.created);

  const groups = new Map<string, string[]>();
  files.forEach((f) => {
    const dateKey = new Date(f.created).toISOString().slice(0, 7); // YYYY-MM
    if (!groups.has(dateKey)) groups.set(dateKey, []);
    groups.get(dateKey)!.push(f.title);
  });

  const timelineContent = [
    `# Timeline View — ${today()}`,
    ``,
    `> ${files.length} notes across ${groups.size} months.`,
    ``,
    ...[...groups.entries()].map(([month, titles]) =>
      `## ${month}\n\n${titles.map((t) => `- [[${t}]]`).join("\n")}`
    ),
    ``,
    `#timeline #history`,
  ].join("\n");

  const timelineFile = vault.write("outputs", "Timeline View", timelineContent);
  return `Created timeline: [[${timelineFile.title}]] (${groups.size} months, ${files.length} notes)`;
}

export async function heatMapActivity(): Promise<string> {
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dayCounts = new Array(7).fill(0);

  vault.all().forEach((f) => {
    const day = new Date(f.created).getDay();
    dayCounts[day]++;
  });

  const max = Math.max(...dayCounts, 1);
  const bars = dayCounts.map((count, i) => {
    const pct = Math.round((count / max) * 10);
    const bar = "█".repeat(pct) + "░".repeat(10 - pct);
    return `${dayNames[i]}  ${bar}  ${count}`;
  });

  const busiest = dayNames[dayCounts.indexOf(Math.max(...dayCounts))];
  return `Activity heat map:\n\n${bars.join("\n")}\n\nBusiest day: **${busiest}**`;
}

export async function tagCloudData(): Promise<string> {
  const tagFreq = new Map<string, number>();
  vault.all().forEach((f) => f.tags.forEach((t) => tagFreq.set(t, (tagFreq.get(t) ?? 0) + 1)));

  const sorted = [...tagFreq.entries()].sort((a, b) => b[1] - a[1]);
  const max = sorted[0]?.[1] ?? 1;

  const cloud = sorted
    .slice(0, 20)
    .map(([tag, count]) => {
      const size = Math.ceil((count / max) * 5);
      return `${"#".repeat(size)} #${tag} (${count})`;
    })
    .join("\n");

  return cloud.length ? `Tag cloud (size = frequency):\n\n${cloud}` : "No tags in vault yet.";
}

export async function progressDashboard(): Promise<string> {
  const files = vault.all();
  const todayStr = today();
  const todayFiles = files.filter((f) => new Date(f.created).toISOString().slice(0, 10) === todayStr);
  const orphans = files.filter((f) => f.links.length === 0).length;
  const avgQuality = files.length
    ? (files.reduce((sum, f) => sum + scoreNoteQuality(f), 0) / files.length).toFixed(1)
    : "0";
  const totalLinks = files.reduce((sum, f) => sum + f.links.length, 0);

  const tagFreq = new Map<string, number>();
  files.forEach((f) => f.tags.forEach((t) => tagFreq.set(t, (tagFreq.get(t) ?? 0) + 1)));
  const topTag = [...tagFreq.entries()].sort((a, b) => b[1] - a[1])[0];

  const dashboardContent = [
    `# Progress Dashboard — ${todayStr}`,
    ``,
    `## 📊 Vault Health`,
    `| Metric | Value |`,
    `|---|---|`,
    `| Total notes | ${files.length} |`,
    `| Created today | ${todayFiles.length} |`,
    `| Avg quality | ${avgQuality}/10 |`,
    `| Total links | ${totalLinks} |`,
    `| Orphan notes | ${orphans} |`,
    `| Top topic | ${topTag ? `#${topTag[0]} (${topTag[1]})` : "—"} |`,
    ``,
    `## 🏆 Today's Activity`,
    todayFiles.length
      ? todayFiles.map((f) => `- [[${f.title}]]`).join("\n")
      : "- Nothing created yet today.",
    ``,
    `## ⚠ Alerts`,
    orphans > 5 ? `- ${orphans} orphan notes need linking` : "- No orphan alerts",
    parseFloat(avgQuality) < 5 ? `- Average quality below 5 — expand your notes` : "- Quality looks healthy",
    ``,
    `#dashboard #metrics`,
  ].join("\n");

  const dashFile = vault.write("outputs", "Progress Dashboard", dashboardContent);
  return `Dashboard generated: [[${dashFile.title}]]`;
}

// ============================================================================
// SECURITY & PRIVACY (56-60)
// ============================================================================

const PII_PATTERNS = [
  { label: "Email", re: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g },
  { label: "Phone", re: /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g },
  { label: "SSN", re: /\b\d{3}-\d{2}-\d{4}\b/g },
  { label: "Credit Card", re: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g },
  { label: "IP Address", re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g },
];

export async function detectPII(): Promise<string> {
  const files = vault.all();
  const findings: string[] = [];

  files.forEach((f) => {
    PII_PATTERNS.forEach(({ label, re }) => {
      const matches = f.content.match(re);
      if (matches?.length) {
        findings.push(`⚠ [[${f.title}]]: ${label} detected (${matches.length} instance${matches.length > 1 ? "s" : ""})`);
      }
    });
  });

  return findings.length
    ? `PII scan complete:\n\n${findings.join("\n")}\n\nUse \`sanitize_for_sharing\` before exporting flagged notes.`
    : "✓ No PII detected across vault.";
}

export async function auditExternalLinks(): Promise<string> {
  const files = vault.all();
  const urlPattern = /https?:\/\/[^\s\)]+/g;
  const found: Array<{ url: string; from: string }> = [];

  files.forEach((f) => {
    const matches = f.content.match(urlPattern) ?? [];
    matches.forEach((url) => found.push({ url, from: f.title }));
  });

  if (found.length === 0) return "No external URLs found in vault.";

  const report = found
    .slice(0, 20)
    .map((item) => `- \`${item.url}\` _(from [[${item.from}]])_`)
    .join("\n");

  return `External link audit (${found.length} URLs):\n\n${report}${found.length > 20 ? `\n\n…and ${found.length - 20} more.` : ""}`;
}

export async function sanitizeForSharing(fileId: string): Promise<string> {
  const file = vault.get(fileId);
  if (!file) return "Note not found.";

  let sanitized = file.content;
  let replacements = 0;

  PII_PATTERNS.forEach(({ label, re }) => {
    const before = sanitized;
    sanitized = sanitized.replace(re, `[REDACTED ${label}]`);
    if (sanitized !== before) replacements++;
  });

  if (replacements === 0) {
    return `[[${file.title}]] has no detectable PII — safe to share as-is.`;
  }

  const cleanFile = vault.write(
    "outputs",
    `${file.title} — Sanitized`,
    `${sanitized}\n\n> ⚠ Sanitized copy. ${replacements} PII pattern(s) redacted.\n\n#sanitized #export`,
  );

  return `Sanitized copy created: [[${cleanFile.title}]] (${replacements} pattern(s) redacted)`;
}

export async function backupVault(): Promise<string> {
  const files = vault.all();
  const snapshot = {
    version: "2.0",
    timestamp: new Date().toISOString(),
    count: files.length,
    files: files.map((f) => ({
      id: f.id,
      path: f.path,
      folder: f.folder,
      title: f.title,
      content: f.content,
      tags: f.tags,
      links: f.links,
      created: f.created,
      updated: f.updated,
    })),
  };

  const json = JSON.stringify(snapshot, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `matrix-backup-${today()}.json`;
  a.click();
  URL.revokeObjectURL(url);

  return `Vault backup downloaded: matrix-backup-${today()}.json (${files.length} notes, ${Math.round(json.length / 1024)}KB)`;
}

export async function vaultIntegrityCheck(): Promise<string> {
  const files = vault.all();
  const allTitles = new Set(files.map((f) => f.title.toLowerCase()));
  const broken: string[] = [];
  let checked = 0;

  files.forEach((f) => {
    f.links.forEach((link) => {
      checked++;
      if (!allTitles.has(link.toLowerCase())) {
        broken.push(`[[${f.title}]] → [[${link}]] (broken)`);
      }
    });
  });

  if (checked === 0) return "No wikilinks found in vault to check.";

  return broken.length
    ? `Integrity check: ${broken.length} broken link(s) found out of ${checked} total:\n\n${broken.slice(0, 10).join("\n")}${broken.length > 10 ? `\n…and ${broken.length - 10} more.` : ""}`
    : `✓ All ${checked} wikilinks resolve correctly.`;
}

// ============================================================================
// AGENT REGISTRY - maps capability name to function
// ============================================================================

export const agentRegistry = {
  // Intelligence & Analysis (1-5)
  auto_summarize: autoSummarize,
  detect_patterns: detectPatterns,
  generate_insights: generateInsights,
  find_hidden_connections: findHiddenConnections,
  answer_from_vault: answerFromVault,
  // Content Generation (6-10)
  expand_note: expandNote,
  parse_meeting_minutes: parseMeetingMinutes,
  generate_daily_digest: generateDailyDigest,
  apply_template: applyTemplate,
  build_cross_references: buildCrossReferences,
  // Knowledge Graph (11-15)
  smart_linking: smartLinking,
  rescue_orphans: rescueOrphans,
  identify_hubs: identifyHubs,
  maintain_bidirectional_links: maintainBidirectionalLinks,
  cluster_notes: clusterNotes,
  // Organization & Cleanup (16-20)
  auto_route_folders: autoRouteToFolders,
  normalize_tags: normalizeTags,
  detect_duplicates: detectDuplicates,
  archive_old_content: archiveOldContent,
  score_all_notes: scoreAllNotes,
  // Time & Task Management (21-25)
  extract_deadlines: extractDeadlines,
  breakdown_task: breakdownTask,
  rank_priorities: rankPriorities,
  track_habits: trackHabits,
  generate_time_blocks: generateTimeBlocks,
  // Search & Retrieval (26-30)
  semantic_search: semanticSearch,
  question_to_note: questionToNote,
  cite_sources: citeSources,
  track_versions: trackVersions,
  detect_conflicts: detectConflicts,
  // Autonomous Workflows (31-35)
  morning_routine: morningRoutine,
  evening_review: eveningReview,
  weekly_retrospective: weeklyRetrospective,
  auto_export: autoExport,
  check_vault_health: checkVaultHealth,
  // Collaboration & Sharing (36-40)
  generate_shareable_report: generateShareableReport,
  create_presentation: createPresentation,
  generate_public_index: generatePublicIndex,
  compare_vaults: compareVaults,
  merge_external_notes: mergeExternalNotes,
  // Analytics & Reporting (41-45)
  productivity_metrics: productivityMetrics,
  detect_knowledge_gaps: detectKnowledgeGaps,
  analyze_writing_style: analyzeWritingStyle,
  tag_frequency_report: tagFrequencyReport,
  link_density_analysis: linkDensityAnalysis,
  // Learning & Memory (46-50)
  detect_learning_progress: detectLearningProgress,
  suggest_review_queue: suggestReviewQueue,
  extract_key_concepts: extractKeyConcepts,
  generate_study_guide: generateStudyGuide,
  track_questions_asked: trackQuestionsAsked,
  // Visualization (51-55)
  generate_mind_map: generateMindMap,
  create_timeline_view: createTimelineView,
  heat_map_activity: heatMapActivity,
  tag_cloud_data: tagCloudData,
  progress_dashboard: progressDashboard,
  // Security & Privacy (56-60)
  detect_pii: detectPII,
  audit_external_links: auditExternalLinks,
  sanitize_for_sharing: sanitizeForSharing,
  backup_vault: backupVault,
  vault_integrity_check: vaultIntegrityCheck,
};

export type AgentCapability = keyof typeof agentRegistry;
