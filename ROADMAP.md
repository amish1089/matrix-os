# MATRIX OS — Roadmap v2.0

Development plan for capabilities, infrastructure, and experience.

---

## ✅ Completed in v2.0

### New Capabilities (25 added → 60 total)

**Collaboration & Sharing (36–40)**
- `generate_shareable_report` — styled HTML export from any note
- `create_presentation` — converts note headings into slide outline
- `generate_public_index` — full vault table of contents
- `compare_vaults` — diff vault state over configurable time window
- `merge_external_notes` — imports raw markdown into vault

**Learning & Memory (46–50)**
- `detect_learning_progress` — measures knowledge depth by tag + note length
- `suggest_review_queue` — spaced repetition: flags notes stale 7/30 days
- `extract_key_concepts` — noun-phrase extraction → glossary stub
- `generate_study_guide` — compiles all notes for a given tag into a guide
- `track_questions_asked` — harvests `?` lines from vault into a question log

**Visualization (51–55)**
- `generate_mind_map` — outputs Mermaid mindmap syntax from any note
- `create_timeline_view` — chronological note grouping by month
- `heat_map_activity` — note creation frequency by day of week
- `tag_cloud_data` — frequency-weighted tag representation
- `progress_dashboard` — single-note summary of all vault health metrics

**Security & Privacy (56–60)**
- `detect_pii` — scans for email, phone, SSN, credit card, IP patterns
- `audit_external_links` — collects all `http://` URLs for review
- `sanitize_for_sharing` — redacts PII patterns before export
- `backup_vault` — timestamped JSON snapshot download
- `vault_integrity_check` — verifies all `[[wikilinks]]` resolve

### Documentation
- Full args/returns columns in capability tables
- Quality scoring reference table
- Direct invocation and multi-step workflow examples

---

## 🔄 In Progress

### `track_versions` (capability 29)
- **Status:** Stub only — returns informational message
- **Blocker:** Requires persistent storage beyond localStorage
- **Plan:** IndexedDB-backed diff snapshots per fileId
- **Effort:** Medium

### Mermaid rendering in NoteReader
- `generate_mind_map` outputs valid Mermaid syntax but UI doesn't render it yet
- **Plan:** Add `mermaid` npm package, detect ` ```mermaid ` blocks in NoteReader
- **Effort:** Small

---

## 🗓️ v2.1 — Near Term

### Capability Improvements

| Capability | Improvement | Priority |
|---|---|---|
| `auto_summarize` | Use LLM when Ollama available, not just first 3 lines | High |
| `find_hidden_connections` | TF-IDF instead of Jaccard set similarity | High |
| `breakdown_task` | Use LLM to generate context-aware subtasks | High |
| `detect_conflicts` | Deeper semantic contradiction detection | Medium |
| `merge_external_notes` | Support Obsidian vault zip import | Medium |
| `generate_study_guide` | Add quiz questions at end of each section | Low |

### Infrastructure

- **Capability parameters UI** — CommandDeck should show arg inputs for capabilities that need `fileId` or `tag`
- **Capability history** — log last 20 capability runs with their outputs to a `_agent_log` note
- **Streaming results** — pipe long-running capability outputs token by token via `onToken` callback
- **Batch execution** — run multiple capabilities in sequence with a single command

### New Capabilities (61–65 planned)

| # | Capability | Command | Description |
|---|---|---|---|
| 61 | `generate_flashcards` | "make flashcards" | Q&A pairs from note headings and bullets |
| 62 | `extract_action_items` | "what are my todos?" | Scrapes `- [ ]` lines across all notes |
| 63 | `suggest_tags` | "tag this note" | Recommends tags based on content similarity |
| 64 | `note_to_tweet_thread` | "make a thread" | Converts note into tweetable chunks ≤ 280 chars |
| 65 | `generate_readme` | "make a readme" | Scaffolds a README from wiki notes |

---

## 🗓️ v3.0 — Mid Term

### Architecture

- **Persistent vector embeddings** — store note embeddings in IndexedDB for true semantic search without full re-computation on every query
- **Scheduled capabilities** — cron-style hooks: `morning_routine` auto-fires at 8am if page is open
- **Undo stack** — every write-modifying capability logs the previous content for one-level undo
- **Capability chaining DSL** — simple pipeline syntax:
  ```
  score_all_notes | filter(score < 5) | expand_note | smart_linking
  ```

### New Domains

**Integrations (66–70)**
- `import_from_obsidian` — full vault zip import with frontmatter parsing
- `export_to_notion` — Notion API export (requires token)
- `sync_calendar_tasks` — iCal/CalDAV read-only import of events
- `fetch_web_clip` — save URL content as raw note (with DOM extraction)
- `github_issue_to_note` — convert GitHub issues to task notes

**AI Enhancement (71–75)**
- `rewrite_for_clarity` — LLM rewrites note in cleaner prose
- `generate_analogies` — explains concept by generating 3 analogies
- `devil_s_advocate` — argues against your top ideas for stress-testing
- `socratic_drill` — generates follow-up questions to deepen a note
- `predict_next_topics` — forecasts likely next areas of interest from patterns

---

## 🗓️ v4.0 — Long Term

### Multi-Agent Architecture

Replace single `agentRegistry` with a pluggable agent system:

```
MatrixOS
  ├── CoreAgent (current brain.ts)
  ├── VaultAgent (all vault ops)
  ├── AnalyticsAgent (reporting, metrics)
  ├── LearningAgent (spaced repetition, progress)
  ├── CollaborationAgent (sharing, export)
  └── SecurityAgent (PII, integrity, backup)
```

Each agent:
- Has its own context window slice
- Can delegate to other agents via message passing
- Runs on a lightweight worker thread

### Storage Evolution

| Version | Storage | Limits |
|---|---|---|
| v1 | localStorage JSON | ~5MB, no history |
| v2 | localStorage + blob downloads | ~5MB, manual backup |
| v3 | IndexedDB | ~50MB+, versioned |
| v4 | OPFS (Origin Private File System) | GB-scale, file-level access |

### Model Strategy

| Scenario | Model | Use |
|---|---|---|
| Offline | Rule router (current) | 100% local, no GPU |
| Light | qwen2.5:1.5b / phi3:mini | Fast, low-VRAM |
| Standard | mistral 7B | Balanced quality |
| Power | deepseek-r1:7b | Complex reasoning |
| Future | Distilled fine-tune on vault | Personalized MATRIX |

---

## 🐛 Known Issues

| Issue | Severity | Fix Target |
|---|---|---|
| `auto_route_folders` uses hardcoded path replace (fragile) | Medium | v2.1 |
| `detect_conflicts` uses naive boolean word matching | Low | v2.1 |
| `breakdown_task` generates static subtasks regardless of domain | Medium | v2.1 |
| `track_versions` is a stub — returns static message | Medium | v2.1 |
| No error boundary around capability execution in brain.ts | Medium | v2.1 |
| LLM sometimes calls `run_agent_capability` with wrong args shape | Medium | v2.1 |

---

## 📏 Principles

These guide every capability added to MATRIX:

1. **Local first** — capabilities run without any network request unless explicitly exporting
2. **Non-destructive by default** — modifications always preserve originals (new note or append)
3. **Deterministic fallbacks** — every LLM-enhanced path has a rule-based fallback
4. **Fast enough to feel instant** — any capability touching < 100 notes must complete in < 100ms
5. **Composable** — every capability is a pure `async (args) => string` function, easy to chain
6. **Auditable** — every write operation is logged with the originating capability name
