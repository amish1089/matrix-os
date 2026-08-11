import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { vault } from "../engine/vault";
import type { VaultFile } from "../engine/types";

export function NoteReader({
  file,
  onClose,
  onOpenTitle,
}: {
  file: VaultFile;
  onClose: () => void;
  onOpenTitle: (title: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(file.content);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = () => {
    vault.update(file.id, draft);
    setEditing(false);
  };

  const discard = () => {
    setDraft(file.content);
    setEditing(false);
  };

  const handleDelete = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    vault.remove(file.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="bracket relative w-full max-w-2xl max-h-[85vh] overflow-hidden bg-[color:var(--bg-2)] flex flex-col">
        <span className="corner-bl" />
        <span className="corner-br" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[rgba(0,255,156,0.15)] px-4 py-2 flex-shrink-0">
          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--fg-dim)]">
              {file.folder} · {file.path}
            </div>
            <div className="text-[14px] text-[color:var(--accent-2)] glow-cyan">{file.title}</div>
          </div>
          <div className="flex items-center gap-2">
            {!editing ? (
              <>
                <button
                  onClick={() => { setEditing(true); setDraft(file.content); }}
                  className="border border-[rgba(122,252,255,0.3)] px-2 py-0.5 text-[10px] uppercase tracking-widest text-[color:var(--accent-2)] hover:bg-[rgba(122,252,255,0.08)]"
                >
                  edit
                </button>
                <button
                  onClick={handleDelete}
                  className={`border px-2 py-0.5 text-[10px] uppercase tracking-widest transition ${
                    confirmDelete
                      ? "border-[color:var(--danger)] bg-[rgba(255,85,119,0.15)] text-[color:var(--danger)]"
                      : "border-[rgba(255,85,119,0.3)] text-[color:var(--danger)] hover:bg-[rgba(255,85,119,0.08)]"
                  }`}
                >
                  {confirmDelete ? "confirm ×" : "delete"}
                </button>
                {confirmDelete && (
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="border border-[rgba(0,255,156,0.3)] px-2 py-0.5 text-[10px] uppercase tracking-widest text-[color:var(--fg-dim)] hover:text-[color:var(--fg)]"
                  >
                    cancel
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="border border-[rgba(0,255,156,0.3)] px-2 py-0.5 text-[10px] uppercase tracking-widest text-[color:var(--accent)] hover:bg-[rgba(0,255,156,0.1)]"
                >
                  close ×
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={save}
                  className="border border-[color:var(--accent)] bg-[rgba(0,255,156,0.1)] px-2 py-0.5 text-[10px] uppercase tracking-widest text-[color:var(--accent)] hover:bg-[rgba(0,255,156,0.2)]"
                >
                  save ✓
                </button>
                <button
                  onClick={discard}
                  className="border border-[rgba(255,85,119,0.3)] px-2 py-0.5 text-[10px] uppercase tracking-widest text-[color:var(--danger)] hover:bg-[rgba(255,85,119,0.08)]"
                >
                  discard
                </button>
              </>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {editing ? (
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full h-full min-h-[50vh] bg-[rgba(0,0,0,0.4)] px-4 py-3 font-mono text-[12px] leading-relaxed text-[color:var(--fg)] outline-none resize-none border-none"
              spellCheck={false}
              autoFocus
            />
          ) : (
            <div className="vault-md px-4 py-3 text-[12px] leading-relaxed text-[color:var(--fg)]">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  p: ({ children, ...props }) => (
                    <p {...props}>{transformWikilinks(children, onOpenTitle)}</p>
                  ),
                  li: ({ children, ...props }) => (
                    <li {...props}>{transformWikilinks(children, onOpenTitle)}</li>
                  ),
                }}
              >
                {file.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[rgba(0,255,156,0.12)] px-4 py-2 text-[10px] text-[color:var(--fg-dim)] flex-shrink-0">
          updated {new Date(file.updated).toLocaleString()} · {file.links.length} links ·{" "}
          {file.tags.map((t) => `#${t}`).join(" ")}
        </div>
      </div>
    </div>
  );
}

function transformWikilinks(
  children: React.ReactNode,
  onOpen: (t: string) => void,
): React.ReactNode {
  const walk = (c: React.ReactNode): React.ReactNode => {
    if (typeof c === "string") {
      const parts = c.split(/(\[\[[^\]]+\]\])/g);
      if (parts.length === 1) return c;
      return parts.map((p, i) => {
        const m = p.match(/^\[\[([^\]]+)\]\]$/);
        if (m) {
          return (
            <span
              key={i}
              onClick={() => onOpen(m[1].trim())}
              className="wikilink"
            >
              {m[1].trim()}
            </span>
          );
        }
        return <span key={i}>{p}</span>;
      });
    }
    if (Array.isArray(c)) return c.map((x, i) => <span key={i}>{walk(x)}</span>);
    return c;
  };
  return walk(children);
}
