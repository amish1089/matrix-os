# MATRIX Agentic Capabilities v2.0

60 autonomous capabilities across 12 domains.

**Status:** ✅ 60 Implemented &nbsp;|&nbsp; 🔄 In Progress &nbsp;|&nbsp; 💡 Planned

---

## 🧠 Intelligence & Analysis (1–5) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 1 | `auto_summarize` | "summarize this note" | `fileId: string` | Updated note path | Appends executive summary to notes > 300 chars |
| 2 | `detect_patterns` | "what patterns do you see?" | — | Pattern report | Finds tags appearing 3+ times across vault |
| 3 | `generate_insights` | "give me insights" | — | Insight string | Analyzes vault health: link density, activity, volume |
| 4 | `find_hidden_connections` | "find hidden connections" | — | Connection list | Detects semantic similarity > 30% between notes |
| 5 | `answer_from_vault` | "what did I write about X?" | `question: string` | Cited excerpts | Keyword-searches vault, returns top 3 excerpts |

---

## 📝 Content Generation (6–10) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 6 | `expand_note` | "expand this note" | `fileId: string` | Updated note path | Adds #Context and #Next Steps sections |
| 7 | `parse_meeting_minutes` | "parse these meeting notes" | `rawText: string` | New wiki file | Structures transcript into decisions + action items |
| 8 | `generate_daily_digest` | "daily digest" | — | New outputs file | Summarizes today's created notes into digest |
| 9 | `apply_template` | "apply meeting template" | `fileId`, `type: meeting\|project\|note` | Updated note | Formats note with structured template |
| 10 | `build_cross_references` | "add cross-references" | — | Count updated | Links notes sharing tags with See Also sections |

---

## 🔗 Knowledge Graph (11–15) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 11 | `smart_linking` | "link related notes" | — | Linked count | Auto-links by content similarity > 25% or 2+ shared tags |
| 12 | `rescue_orphans` | "rescue orphan notes" | — | Rescued count | Finds isolated notes, links to tag-matched neighbors |
| 13 | `identify_hubs` | "show hub notes" | — | Hub list | Returns notes with 5+ outbound links |
| 14 | `maintain_bidirectional_links` | "fix backlinks" | — | Added count | Adds reverse links wherever one-way links exist |
| 15 | `cluster_notes` | "cluster my notes" | — | Cluster report | Groups notes by primary tag, returns counts |

---

## 🗂️ Organization & Cleanup (16–20) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 16 | `auto_route_folders` | "organize my notes" | — | Moved count | Promotes raw notes scoring ≥ 6/10 to wiki |
| 17 | `normalize_tags` | "fix my tags" | — | Fixed count | Standardizes casing: #TODO → #todo, etc. |
| 18 | `detect_duplicates` | "find duplicates" | — | Dupe pairs | Flags note pairs with > 80% content similarity |
| 19 | `archive_old_content` | "archive old notes" | — | Archived count | Appends #archived to notes untouched for 90 days |
| 20 | `score_all_notes` | "quality check" | — | Low-score list | Rates notes 0–10, flags those below 5 |

---

## ⏰ Time & Task Management (21–25) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 21 | `extract_deadlines` | "what are my deadlines?" | — | Date list | Regex-extracts all date patterns from all notes |
| 22 | `breakdown_task` | "break down this task" | `task: string` | Subtask list | Splits goal into 4 standard execution phases |
| 23 | `rank_priorities` | "rank my priorities" | — | Ranked list | Re-orders Top 3 items by urgency signal words |
| 24 | `track_habits` | "what are my habits?" | — | Habit list | Detects tags appearing in 3+ notes (recurring topics) |
| 25 | `generate_time_blocks` | "schedule my day" | — | Block schedule | Maps Top 3 tasks to 2-hour blocks starting at 9am |

---

## 🔍 Search & Retrieval (26–30) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 26 | `semantic_search` | "search for X semantically" | `query: string` | Ranked matches | Finds notes by Jaccard similarity to query |
| 27 | `question_to_note` | "which note talks about X?" | `question: string` | Relevant excerpts | Maps free-form question to best-matching notes |
| 28 | `cite_sources` | (automatic) | `answer: string` | Citation string | Appends [[links]] for vault notes mentioned in answer |
| 29 | `track_versions` | — | `fileId: string` | Status message | Version history stub (requires persistent storage) |
| 30 | `detect_conflicts` | "find conflicting info" | — | Conflict pairs | Flags note pairs with opposing boolean signals |

---

## 🤖 Autonomous Workflows (31–35) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 31 | `morning_routine` | "morning routine" | — | Composite report | Runs insights → deadlines → priorities, saves to outputs |
| 32 | `evening_review` | "evening review" | — | Review file | Summarizes today's notes, preps tomorrow pointer |
| 33 | `weekly_retrospective` | "weekly retro" | — | Retro file | Analyzes past 7 days: note count, top tags, momentum |
| 34 | `auto_export` | "export vault" | — | Browser download | Exports full vault as concatenated markdown file |
| 35 | `check_vault_health` | "health check" | — | Alert list | Flags orphan notes > 5 and low-quality notes > 5 |

---

## 🤝 Collaboration & Sharing (36–40) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 36 | `generate_shareable_report` | "share this note" | `fileId: string` | HTML string | Renders note as styled HTML with title, tags, content |
| 37 | `create_presentation` | "make slides from this" | `fileId: string` | Slide deck note | Converts note headings and bullets into slide outline |
| 38 | `generate_public_index` | "make an index" | — | Index file | Creates navigable table of contents for all wiki notes |
| 39 | `compare_vaults` | "what changed recently?" | `since?: number` | Diff report | Compares current vault state to N days ago by count/tags |
| 40 | `merge_external_notes` | "import this" | `markdown: string` | Import report | Parses and imports raw markdown into vault as raw notes |

---

## 📊 Analytics & Reporting (41–45) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 41 | `productivity_metrics` | "productivity report" | — | Metrics string | Notes total, created today, average quality score |
| 42 | `detect_knowledge_gaps` | "where are my gaps?" | — | Sparse tag list | Identifies topics with only 1 note (under-explored) |
| 43 | `analyze_writing_style` | "analyze my writing" | — | Style report | Reports avg note length and verbosity estimate |
| 44 | `tag_frequency_report` | "tag report" | — | Tag frequency | Top 10 tags by usage count |
| 45 | `link_density_analysis` | "link analysis" | — | Density report | Avg links per note with recommendation |

---

## 🧠 Learning & Memory (46–50) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 46 | `detect_learning_progress` | "track my learning" | — | Progress report | Measures knowledge growth by tag depth and note expansion |
| 47 | `suggest_review_queue` | "what should I review?" | — | Review queue | Spaced-repetition style queue: notes not touched in 7+ days |
| 48 | `extract_key_concepts` | "build my glossary" | — | Glossary note | Extracts capitalized noun phrases and creates definition stubs |
| 49 | `generate_study_guide` | "make a study guide" | `tag: string` | Study guide file | Creates structured learning doc from all notes with that tag |
| 50 | `track_questions_asked` | "what have I asked?" | — | Question log | Scans notes for `?` lines and collects them into a log |

---

## 🎨 Visualization (51–55) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 51 | `generate_mind_map` | "mind map this" | `fileId: string` | Mermaid diagram | Converts note structure into Mermaid mindmap syntax |
| 52 | `create_timeline_view` | "show my timeline" | — | Timeline note | Orders all notes chronologically with date markers |
| 53 | `heat_map_activity` | "activity heat map" | — | Activity report | Groups note creation by day of week, shows busiest days |
| 54 | `tag_cloud_data` | "tag cloud" | — | Cloud data | Returns tags sorted by frequency for visual rendering |
| 55 | `progress_dashboard` | "show my dashboard" | — | Dashboard note | Compiles metrics, habits, health, and links into one note |

---

## 🔐 Security & Privacy (56–60) ✅

| # | Capability | Command | Args | Returns | Description |
|---|---|---|---|---|---|
| 56 | `detect_pii` | "scan for personal info" | — | PII report | Flags notes containing email patterns, phone numbers |
| 57 | `audit_external_links` | "check my links" | — | Link audit | Extracts all `http://` URLs from vault for review |
| 58 | `sanitize_for_sharing` | "sanitize this note" | `fileId: string` | Clean copy | Strips PII patterns before sharing; saves as new note |
| 59 | `backup_vault` | "backup my vault" | — | Backup file | Timestamped JSON snapshot of the full vault |
| 60 | `vault_integrity_check` | "check vault integrity" | — | Integrity report | Verifies all [[links]] resolve to real notes |

---

## 🎯 How to Use

Ask MATRIX in natural language — it routes to the right capability automatically:

```
"organize my notes"          → auto_route_folders
"run my morning routine"     → morning_routine
"find hidden connections"    → find_hidden_connections
"make slides from this"      → create_presentation
"what should I review?"      → suggest_review_queue
"scan for personal info"     → detect_pii
```

---

## 🔧 Direct Invocation (Advanced)

Call any capability directly via the LLM's function calling:

```ts
run_agent_capability({
  capability: "generate_study_guide",
  args: { tag: "machine-learning" }
})
```

Multi-step workflows with chaining:

```ts
multi_step_agent({
  goal: "Prepare weekly review",
  steps: [
    "Run weekly_retrospective",
    "Run detect_knowledge_gaps",
    "Run suggest_review_queue",
    "Run progress_dashboard"
  ]
})
```

---

## 📐 Quality Scoring Reference

Notes are scored 0–10 across 5 dimensions:

| Dimension | Points | Threshold |
|---|---|---|
| Content length > 200 chars | +2 | — |
| Content length > 500 chars | +2 | — |
| Tags count ≥ 2 | +2 | — |
| Links count ≥ 1 | +2 | — |
| Has `##` headings | +1 | — |
| Has code blocks | +1 | — |
| **Total** | **10** | ≥ 6 → wiki-worthy |
