import { useState } from "react";
import { useVault } from "../engine/store";
import type { VaultFile } from "../engine/types";

const FOLDER_COLORS: Record<string, string> = {
  raw: "#ffb86b",
  wiki: "#7afcff",
  outputs: "#00ff9c",
};

export function VaultPanel({
  onOpen,
  selectedId,
}: {
  onOpen: (id: string) => void;
  selectedId: string | null;
}) {
  const files = useVault();
  const [filter, setFilter] = useState<"all" | "raw" | "wiki" | "outputs">("all");
  const [q, setQ] = useState("");

  const filtered = files
    .filter((f) => filter === "all" || f.folder === filter)
    .filter(
      (f) =>
        !q ||
        f.title.toLowerCase().includes(q.toLowerCase()) ||
        f.tags.some((t) => t.toLowerCase().includes(q.toLowerCase())),
    );

  return (
    <div className="bracket flex h-full flex-col bg-[rgba(10,15,20,0.6)] p-3 backdrop-blur-sm">
      <span className="corner-bl" />
      <span className="corner-br" />
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--accent)]">vault // live</span>
        <span className="text-[10px] text-[color:var(--fg-dim)]">{files.length} files</span>
      </div>

      <div className="mb-2 flex gap-1">
        {(["all", "raw", "wiki", "outputs"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`flex-1 border px-1 py-0.5 text-[9px] uppercase tracking-widest transition ${
              filter === k
                ? "border-[color:var(--accent)] bg-[rgba(0,255,156,0.1)] text-[color:var(--accent)]"
                : "border-[rgba(0,255,156,0.15)] text-[color:var(--fg-dim)] hover:text-[color:var(--fg)]"
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="search vault..."
        className="mb-2 border border-[rgba(0,255,156,0.15)] bg-[rgba(0,0,0,0.3)] px-2 py-1 text-[11px] text-[color:var(--fg)] placeholder-[color:var(--fg-dim)] outline-none focus:border-[color:var(--accent)]"
      />

      <div className="flex-1 overflow-y-auto pr-1">
        {filtered.length === 0 && (
          <div className="text-[11px] text-[color:var(--fg-dim)]">no files.</div>
        )}
        {filtered.map((f) => (
          <FileRow key={f.id} file={f} onOpen={onOpen} active={selectedId === f.id} />
        ))}
      </div>
    </div>
  );
}

function FileRow({ file, onOpen, active }: { file: VaultFile; onOpen: (id: string) => void; active: boolean }) {
  return (
    <button
      onClick={() => onOpen(file.id)}
      className={`group mb-1 block w-full border-l-2 px-2 py-1.5 text-left transition ${
        active ? "bg-[rgba(0,255,156,0.1)]" : "hover:bg-[rgba(0,255,156,0.04)]"
      }`}
      style={{ borderLeftColor: FOLDER_COLORS[file.folder] }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] text-[color:var(--fg)]">{file.title}</span>
        <span className="flex-none text-[9px] uppercase text-[color:var(--fg-dim)]">{file.folder}</span>
      </div>
      <div className="mt-0.5 flex items-center gap-2 text-[9px] text-[color:var(--fg-dim)]">
        <span>{new Date(file.updated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        {file.tags.slice(0, 3).map((t) => (
          <span key={t} className="text-[color:var(--violet)]">#{t}</span>
        ))}
      </div>
    </button>
  );
}
